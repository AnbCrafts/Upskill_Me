# Process Managers & Web Servers Deep Dive: PM2, Gunicorn, Uvicorn, & Eventlet 📚

This guide provides a comprehensive deep dive into Node.js and Python production process managers, explaining their command lines, scaling architectures, pros/cons, and how to combine them.

---

## 🟢 Part 1: PM2 (Process Manager 2) for Node.js

PM2 is a production process manager for Node.js applications with a built-in load balancer. It keeps your apps alive forever, reloads them with zero downtime, and simplifies runtime logging.

### ⚙️ Fork Mode vs. Cluster Mode

* **Fork Mode (Default):** Spawns your app as a single thread on a single CPU core. Best for lightweight development or low-traffic services.
* **Cluster Mode:** Spawns multiple instances of your Node app across all available CPU cores. PM2 intercepts incoming requests on the target port and automatically routes them to available workers. This maximizes server capacity.

---

### 📋 Essential PM2 Commands Reference

| Command | Action | Production Best Practice |
| :--- | :--- | :--- |
| `pm2 start app.js --name "api"` | Starts app in **Fork Mode** (Single instance). | Useful for lightweight utilities or background cron scripts. |
| `pm2 start app.js -i max --name "api"` | Starts app in **Cluster Mode** scaling to max CPU cores. | **Production Standard** for web backends/frontends. |
| `pm2 list` / `pm2 status` | Displays all active, stopped, or crashed processes. | Run this to quickly check restarts count and RAM usage. |
| `pm2 reload api` | Restarts workers sequentially with **Zero-Downtime**. | **Never use `restart` in production.** Use `reload` to preserve active users. |
| `pm2 restart api` | Kills all workers instantly and starts them again. | Causes a 5-second downtime. Only use during major config updates. |
| `pm2 show api` / `pm2 describe api` | Details process directories, uptime, and env states. | Use to verify if env variables are correctly loaded. |
| `pm2 monit` | Opens a real-time console dashboard for CPU/RAM. | Use during traffic spikes to inspect resource leaks. |
| `pm2 save` | Saves current process list. | Run this after any start/stop command so it persists reboots. |
| `pm2 startup` | Generates a system script to start PM2 on VPS reboot. | Run once during initial server configuration. |

### ⚖️ PM2 Pros & Cons
* **Pros:**
  * Zero-downtime reloads.
  * Simple terminal dashboard monitoring.
  * Auto-restarts apps instantly if they encounter unhandled exceptions.
* **Cons:**
  * Runs a background node watcher daemon which consumes ~50MB of RAM itself.
  * Less native for Python systems compared to Systemd/Gunicorn.

---
---

## 🐍 Part 2: Python Web Servers (Gunicorn, Uvicorn, Eventlet)

Python applications cannot communicate directly with HTTP requests. They need a gateway to translate network bytes into python variables.

```
 NGINX (HTTP) ──► Gateway Server (WSGI/ASGI) ──► Python App (Django/FastAPI)
```

---

### 1. Gunicorn (WSGI HTTP Server)
* **What it is:** A pre-fork worker model server. A master process spawns synchronous worker processes.
* **Best For:** Synchronous frameworks like **Django** and **Flask**.
* **Pros:** High process reliability. If a worker hangs or crashes, Gunicorn terminates and restarts it. Very low memory footprint.
* **Cons:** Sync only. Cannot handle long-lived open connections like WebSockets or SSE (Server-Sent Events) efficiently.

### 2. Uvicorn (ASGI HTTP Server)
* **What it is:** An asynchronous server built on `uvloop` (high-performance event loop) and `httptools`.
* **Best For:** Asynchronous frameworks like **FastAPI** and **Starlette**.
* **Pros:** Blazing fast. Can handle WebSockets, asynchronous operations, and huge request loads.
* **Cons:** Lacks clustering and multi-core process management by default.

### 3. Eventlet (Coroutine Concurrency)
* **What it is:** A concurrent networking library using greenlets to yield execution during blocking I/O (e.g. database reads).
* **Best For:** Real-time web applications using **Flask-SocketIO**.
* **Pros:** Allows standard sync Python code to handle thousands of concurrent WebSocket connections.
* **Cons:** Requires "monkey patching" standard libraries which can occasionally conflict with newer python packages.

---
---

## ⚔️ Part 3: Combining Process Managers & Runtimes

---

### 🟢 Scenario A: Gunicorn + Uvicorn (FastAPI Production Standard)
For production FastAPI deployments, the gold standard is combining both:
* **Gunicorn** acts as the **Master Process Controller** (monitoring workers, scaling, handling OS reload signals).
* **Uvicorn** acts as the **Worker Executor** inside Gunicorn to run the async Python code.

#### ⚙️ The Execution Command:
```bash
# -w 4 -> Spawn 4 workers (Formula: 2 * CPU_Cores + 1)
# -k uvicorn.workers.UvicornWorker -> Load the Uvicorn ASGI worker class
gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 127.0.0.1:8000
```

---

### 🟢 Scenario B: Using PM2 to Manage Python Apps (When & Why)

Can you run Python apps under PM2? **Yes.**
```bash
# Start FastAPI under PM2 inside a virtual env
pm2 start "venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000" --name "fastapi-app"
```

#### ⚖️ When is it a GOOD idea?
* **Single-Dashboard Monitoring:** If you host a Node.js frontend and a Python backend on the same small VPS, running both under PM2 allows you to monitor and control both from a single terminal dashboard using `pm2 status` and `pm2 logs`.
* **Simple scripts:** Managing python task scripts that need to be auto-restarted on crash.

#### ⚖️ When is it a BAD idea? (Use Gunicorn + Systemd instead)
* **Production Scaling:** PM2 cannot natively scale Python ASGI processes using its built-in cluster load balancer. If you try to run `-i max` on a Python uvicorn command in PM2, it will fail because PM2 only understands Node.js clusters.
* **Resource Optimization:** Gunicorn is written natively in Python and is highly optimized. Running Python under PM2 forces your server to run the Node.js PM2 monitoring daemon *plus* the Python virtual env, wasting memory.
* **System Integrations:** Systemd (Linux services) is more secure, has better system startup prioritization, and is the native way to manage daemon processes in Linux enterprise environments.
