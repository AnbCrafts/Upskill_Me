# Production Debugging, Log Auditing, & Port Conflicts 🩺

When deployments fail, seniors debug logically by reading logs and inspecting ports. This guide shows you how to audit PM2, NGINX, and Systemd logs, and how to resolve port conflicts.

---

## 1. Commands for Accessing Logs

### 🟢 A. PM2 Logs (Node/Python)
```bash
# View real-time aggregated logs of all PM2 processes
pm2 logs

# View logs for a specific process (e.g., node-api)
pm2 logs node-api

# View the last 100 lines of logs for a process
pm2 logs node-api --lines 100

# View details (metadata, restarts, folder path) of a process
pm2 describe node-api
```

### 🟢 B. NGINX Logs
```bash
# Monitor the last 100 lines of NGINX server errors (Reverse proxy failures)
sudo tail -n 100 -f /var/log/nginx/error.log

# Monitor incoming client requests and HTTP status codes
sudo tail -n 100 -f /var/log/nginx/access.log
```

### 🟢 C. Systemd Logs (Gunicorn/Uvicorn)
```bash
# Monitor Gunicorn backend service logs
sudo journalctl -u python-api -n 100 -f
```

---

## 2. Deciphering Common Production Errors

### 🚨 Error 1: NGINX `502 Bad Gateway`
* **What NGINX Error Log says:**
  `connect() failed (111: Connection refused) while connecting to upstream...`
* **What it means in plain English:**
  NGINX received the request on port 80/443, tried to hand it off to the backend (e.g. `127.0.0.1:3000`), but the backend server is **dead** or listening on a **different port**.
* **How to fix:**
  1. Check if your PM2/Systemd process is active: `pm2 status` or `sudo systemctl status python-api`.
  2. If it is stopped, check its error logs: `pm2 logs`.
  3. Verify that the port in the NGINX config (`proxy_pass http://127.0.0.1:5000;`) matches the exact port in your application code.

### 🚨 Error 2: NGINX `504 Gateway Timeout`
* **What it means in plain English:**
  NGINX successfully contacted your Node/Python app, but the app took too long (over 60 seconds) to return a response.
* **How to fix:**
  1. Check for infinite loops in your backend code.
  2. Optimize slow database queries (check if indexes are missing).
  3. If your app is processing a heavy task (like generating a report), offload it to a **Message Queue** (see `System_Architecture/` folder).

### 🚨 Error 3: PM2 `errored` Status / Infinite Restart Loop
* **What it means in plain English:**
  The app crashes immediately upon startup. PM2 tries to restart it, it crashes again, leading to an infinite cycle.
* **How to fix:**
  1. Freeze the process: `pm2 stop node-api`.
  2. Inspect the startup crash trace: `pm2 logs node-api --lines 50`.
  3. Look for common crash reasons:
     * **Missing Env Variables:** The code tried to read `process.env.DATABASE_URL` but it was undefined.
     * **Syntax/Import Errors:** Code failed compilation.
     * **Port Conflict:** Another process is already running on the same port.

---

## 3. Resolving Port Conflicts (`EADDRINUSE`)
* **What the crash trace says:**
  `Error: listen EADDRINUSE: address already in use :::3000`
* **What it means in plain English:**
  You are trying to run your app on port 3000, but another program is already running on port 3000.

### 🛠️ The Fix:
```bash
# 1. Find the Process ID (PID) using port 3000
# (You must install 'lsof' first: sudo apt install lsof)
sudo lsof -i :3000

# Output will show something like:
# COMMAND   PID   USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
# node     14502   root   18u  IPv6  84931      0t0  TCP *:3000 (LISTEN)
# Note the PID is 14502.

# 2. Force kill the process holding the port
sudo kill -9 14502

# 3. Restart your app
pm2 start index.js --name "node-api"
```
