# Node.js & Python Backend Production Deployment Guide 🚀

This guide outlines deploying Node.js (Express) and Python (FastAPI/Flask) backend applications using PM2 or Systemd services, with and without NGINX.

---

## 1. NODE.JS BACKEND DEPLOYMENT (Express on Port 5000)

### 📦 Setup & Upload Workflow
```bash
# 1. Clone code
cd /var/www
git clone git@github.com:user/node-backend.git node-api
cd node-api

# 2. Install production dependencies
npm install --production

# 3. If using TypeScript, compile code:
# npm install --only=dev (temporary install devDeps)
# npm run build
```

---

### 🚀 Launching Node.js: Process Management Options
Node.js is single-threaded. You have two options for starting your Express backend under PM2 on port `5000`:

#### ⚡ Option 1: Fork Mode (Single-instance - Default)
Runs your app as a single thread on a single CPU core.
```bash
# Start Node app in fork mode with custom env variables
PORT=5000 DB_URI="mongodb://localhost:27017/prod" pm2 start index.js --name "node-api-5000"

# Save process settings
pm2 save
```

#### ⚡ Option 2: Cluster Mode (Multi-instance load balancer)
Spawns multiple instances of your Node app to share the load across all available CPU cores.
```bash
# Start Node app in cluster mode scaling to max CPU cores
PORT=5000 DB_URI="mongodb://localhost:27017/prod" pm2 start index.js -i max --name "node-api-5000"

# Save process settings
pm2 save
```

---


### 🛡️ Deployment Methods

#### Method A: Without NGINX (Direct Access)
```bash
# Open port 5000 in firewall
sudo ufw allow 5000
# Access via URL: http://your_server_ip:5000/api
```

#### Method B: With NGINX (Secure Reverse Proxy - Recommended)
```bash
# 1. Close public port access
sudo ufw deny 5000

# 2. Configure NGINX
sudo nano /etc/nginx/sites-available/node-api
```
*Paste this config:*
```nginx
server {
    listen 80;
    server_name api.mycompany.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
*Activate and reload NGINX:*
```bash
sudo ln -s /etc/nginx/sites-available/node-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

### 🔄 Post-Deployment Update Commands
```bash
cd /var/www/node-api
git pull origin main
npm install --production
pm2 restart node-api-5000 # Restart to load changes
```

---
---

## 2. PYTHON BACKEND DEPLOYMENT (FastAPI/Flask on Port 8000)

### 📦 Setup & Upload Workflow
```bash
cd /var/www
git clone git@github.com:user/python-backend.git python-api
cd python-api

# 1. Create a Python Virtual Environment
python3 -m venv venv

# 2. Activate the virtual environment
source venv/bin/activate

# 3. Install dependencies inside the virtual environment
pip install -r requirements.txt
```

---

### 🚀 Python Application Launching Blueprints

You have multiple options to start, monitor, and scale Python backend applications on a VPS.

---

#### ⚡ Option 1: PM2 Single-Worker (Fork Mode)
Launches a single ASGI Uvicorn process.
```bash
# Start FastAPI under PM2 on port 8000 using a single worker
pm2 start "venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000" --name "python-api-8000"

pm2 save
```

#### ⚡ Option 2: PM2 Multi-Worker (Uvicorn Native Clustering)
*Note: PM2's native cluster flag (`-i max`) is built for Node.js and does not scale Python applications. To scale Python under PM2, we pass Uvicorn's native `--workers` parameter. PM2 manages the Uvicorn master process, which automatically forks worker threads internally.*
```bash
# Start FastAPI under PM2 running 4 parallel workers on port 8000
pm2 start "venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 --workers 4" --name "python-api-8000"

pm2 save
```

---

#### ⚡ Option 3: Raw Uvicorn (Individual ASGI)
Best for running asynchronous web frameworks (FastAPI, Starlette) directly from the command line.
```bash
# Run raw ASGI server
venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000
```

#### ⚡ Option 4: Raw Gunicorn (Individual WSGI)
Best for running synchronous web frameworks (Django, Flask) directly from the command line, spawning 4 worker processes.
```bash
# Run raw WSGI server with 4 workers
venv/bin/gunicorn main:app --bind 127.0.0.1:8000 --workers 4
```

#### ⚡ Option 5: Gunicorn + Uvicorn Workers (Combined ASGI - Production Standard)
Combines Gunicorn's process clustering capabilities with Uvicorn's raw async speed. Spawns 4 workers to run FastAPI.
```bash
# Run Gunicorn calling the Uvicorn ASGI worker class
venv/bin/gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 127.0.0.1:8000
```

#### ⚡ Option 6: Gunicorn + Eventlet Workers (Combined WSGI - Real-Time WebSockets)
Spawns 4 workers utilizing Eventlet's coroutine loop. Best for Flask-SocketIO servers that handle thousands of active TCP socket connections.
```bash
# Run Gunicorn using Eventlet worker class
venv/bin/gunicorn -w 4 -k eventlet main:app --bind 127.0.0.1:8000
```

---

### 🚀 Production Standard: Launching Python via Systemd Services
For production Python APIs, it is best practice to run Gunicorn + Uvicorn (Option 5) inside a native Linux **Systemd Service**.

#### 🧱 1. Create the Systemd service configuration
```bash
sudo nano /etc/systemd/system/python-api.service
```
*Paste this config:*
```ini
[Unit]
Description=Gunicorn daemon serving Python FastAPI App
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/python-api
# Set PATH to virtual environment binaries
Environment="PATH=/var/www/python-api/venv/bin"
# ExecStart launches Gunicorn with 4 Uvicorn workers (Option 5), bound to local port 8000
ExecStart=/var/www/python-api/venv/bin/gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 127.0.0.1:8000

[Install]
WantedBy=multi-user.target
```


#### 🧱 2. Control Gunicorn Service
```bash
# Reload systemd to detect new service file
sudo systemctl daemon-reload

# Start the service
sudo systemctl start python-api

# Enable service to start automatically when VPS reboots
sudo systemctl enable python-api

# Check status logs
sudo systemctl status python-api
```

---

### 🛡️ Deployment Methods

#### Method A: Without NGINX (Direct Access)
Edit the service or PM2 command to bind to `0.0.0.0` (all interfaces) instead of `127.0.0.1` (local only).
```bash
# Open port 8000 in firewall
sudo ufw allow 8000
# Access via URL: http://your_server_ip:8000/docs
```

#### Method B: With NGINX (Secure Reverse Proxy - Recommended)
```bash
# 1. Close public port 8000
sudo ufw deny 8000

# 2. Configure NGINX
sudo nano /etc/nginx/sites-available/python-api
```
*Paste this config:*
```nginx
server {
    listen 80;
    server_name py-api.mycompany.com;

    location / {
        proxy_pass http://127.0.0.1:8000; # Forward to Python port
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
*Enable and reload:*
```bash
sudo ln -s /etc/nginx/sites-available/python-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

### 🔄 Post-Deployment Update Commands

#### If running under PM2:
```bash
cd /var/www/python-api
git pull origin main
source venv/bin/activate
pip install -r requirements.txt
pm2 restart python-api-8000
```

#### If running under Systemd:
```bash
cd /var/www/python-api
git pull origin main
source venv/bin/activate
pip install -r requirements.txt
# Restart Gunicorn service
sudo systemctl restart python-api
```
