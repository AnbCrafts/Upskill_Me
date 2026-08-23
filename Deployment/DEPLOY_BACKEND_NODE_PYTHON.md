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

### 🚀 Launching Node.js under PM2
We pass environment variables directly to PM2:

```bash
# Start Node app with custom environment variables
PORT=5000 DB_URI="mongodb://localhost:27017/prod" pm2 start index.js --name "node-api-5000"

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

### 🚀 Method 1: Launching Python under PM2
You can run Python scripts under PM2 by pointing to the virtual environment's binaries:

```bash
# Start FastAPI using Uvicorn inside virtual environment under PM2
pm2 start "venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000" --name "python-api-8000"

# Save PM2 process list
pm2 save
```

---

### 🚀 Method 2: Launching Python via Systemd Services (Gunicorn/Uvicorn)
For Python backends, developers prefer **Systemd** (Linux system services) over PM2 because Gunicorn offers advanced process management models.

#### 💡 Choosing Runtimes (Gunicorn, Uvicorn, Eventlet):
* **Uvicorn (ASGI Server):** Essential for running **Asynchronous** frameworks like FastAPI. High-performance, but lacks process manager properties (it doesn't auto-restart on crashes or load balance by default).
* **Gunicorn (WSGI Server):** Standard process manager for synchronous frameworks (Django, Flask). It monitors processes, restarts crashed workers, and handles clustering.
* **The Gold Combination (Gunicorn + Uvicorn Workers):** We run Gunicorn as the master process manager, and instruct it to use **Uvicorn workers** to process asynchronous FastAPI requests.
* **Eventlet:** Used for concurrent networking (like Socket.io servers in Flask). Uses coroutines instead of standard CPU threads.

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
# ExecStart launches Gunicorn with 4 Uvicorn workers, bound to local port 8000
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
