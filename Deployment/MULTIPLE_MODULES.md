# Multi-Module Project Deployment under a Single NGINX Config 🏗️

This guide outlines how to deploy a multi-service application (frontend + multiple microservice backends) on a single server, routing traffic dynamically using a **single, unified NGINX configuration**.

---

## 1. System Architecture Layout
We have three independent modules running on the same server:

```
                  ┌──────────────────────────────────────────────┐
                  │                 NGINX Gate                   │
                  └──────┬──────────────┬──────────────┬─────────┘
                         │ /            │ /api/auth    │ /api/data
                         ▼              ▼              ▼
                 ┌──────────────┐┌──────────────┐┌──────────────┐
                 │ React Static ││  Node Auth   ││ Python Data  │
                 │    Files     ││   Service    ││   Service    │
                 │ (HTML/JS/CSS)││  (Port 3000) ││  (Port 8000) │
                 └──────────────┘└──────────────┘└──────────────┘
```

1. **Module 1 (Frontend):** React (Vite) app compiled as static files located at `/var/www/monorepo/client/dist`.
2. **Module 2 (Auth Service):** Node.js backend API running on port `3000` (managed by PM2).
3. **Module 3 (Data Service):** Python FastAPI backend running on port `8000` (managed by Gunicorn/Systemd).

---

## 2. Deploying the Modules

### 🟢 Step 1: Deploy React Static Files
```bash
cd /var/www/monorepo/client
npm install
npm run build
# Creates files at /var/www/monorepo/client/dist/
```

### 🟢 Step 2: Deploy Node.js Auth Service (PM2 name: "node-auth")
```bash
cd /var/www/monorepo/auth-service
npm install --production
npm run build
PORT=3000 pm2 start dist/server.js --name "node-auth"
```

### 🟢 Step 3: Deploy Python Data Service (Systemd name: "python-data")
Create a systemd unit file running on port `8000`:
```ini
# Location: /etc/systemd/system/python-data.service
[Service]
WorkingDirectory=/var/www/monorepo/data-service
ExecStart=/var/www/monorepo/data-service/venv/bin/gunicorn -w 2 -k uvicorn.workers.UvicornWorker main:app --bind 127.0.0.1:8000
```
Start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl start python-data
sudo systemctl enable python-data
```

---

## 3. The Unified NGINX Configuration File
Instead of setting up multiple subdomains, we route paths on the same domain (`mycompany.com`).

Create the config:
```bash
sudo nano /etc/nginx/sites-available/mycompany.com
```

*Paste this unified config:*
```nginx
server {
    listen 80;
    server_name mycompany.com www.mycompany.com;

    # ==========================================
    # ROUTE 1: Frontend React App (Static files)
    # ==========================================
    # Catches all standard requests (e.g. /, /about, /dashboard)
    location / {
        root /var/www/monorepo/client/dist;
        index index.html;
        # Resolves React Router paths, falling back to index.html
        try_files $uri $uri/ /index.html;
    }

    # ==========================================
    # ROUTE 2: Node.js Auth API
    # ==========================================
    # Catches any request starting with /api/auth/
    location /api/auth/ {
        proxy_pass http://127.0.0.1:3000; # Forward to Node port
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # ==========================================
    # ROUTE 3: Python Data API
    # ==========================================
    # Catches any request starting with /api/data/
    location /api/data/ {
        proxy_pass http://127.0.0.1:8000; # Forward to Python port
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the configuration:
```bash
sudo ln -s /etc/nginx/sites-available/mycompany.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```
Now, users can visit `mycompany.com` to see the React frontend, and React can call `mycompany.com/api/auth` or `mycompany.com/api/data` directly without encountering CORS issues, because they all run on the same domain name!
