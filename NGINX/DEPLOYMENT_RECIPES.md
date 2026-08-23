# NGINX Production Deployment Recipes 🚀

This file contains concrete, copy-pasteable NGINX configurations and commands for IP-based routing, domain-based routing, Certbot SSL installation, and real Node/Python PM2 deployments.

---

## 1. Certbot SSL Commands for NGINX
Certbot automates the generation and automatic renewal of SSL certificates from **Let's Encrypt**.

### A. Installing Certbot
Run these commands on your Ubuntu VPS to install Certbot and its NGINX plugin:
```bash
# Update system package index
sudo apt update

# Install Certbot and the NGINX helper plugin
sudo apt install certbot python3-certbot-nginx -y
```

### B. Requesting a Certificate
Certbot will scan your `/etc/nginx/sites-available/` configs, find the matching `server_name` domain, request the certificate, and **automatically edit your NGINX config** to enable HTTPS.
```bash
# Generate SSL certificate for mycompany.com and www.mycompany.com
sudo certbot --nginx -d mycompany.com -d www.mycompany.com
```
*During setup, it will ask for your email (for renewal alerts) and ask if you want to redirect all HTTP traffic to HTTPS (choose **Yes / Redirect**).*

### C. Testing Automatic Renewal
Let's Encrypt certificates expire every 90 days. Certbot automatically adds a systemd timer to renew them. Test the renewal process with a dry-run:
```bash
# Test SSL renewal dry run
sudo certbot renew --dry-run
```

---

## 2. IP-Based vs. Domain-Based Configurations

### 🌐 A. IP-Based Config (Requests hitting the Server's Public IP directly)
Use this if you do not own a domain name yet, and want your website loaded when someone enters your server's IP address (e.g., `138.68.240.12`).

```nginx
# File: /etc/nginx/sites-available/ip-default.conf
server {
    listen 80 default_server; # 'default_server' catches any traffic not matching a domain
    listen [::]:80 default_server;

    # Use underscore '_' to catch any IP address hitting the server
    server_name _; 

    location / {
        proxy_pass http://127.0.0.1:3000; # Forward to your app running locally
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 🌐 B. Domain-Based Config (Requests matching a specific URL)
Routes requests to different folders/ports based on the domain typed in the browser.

```nginx
# File: /etc/nginx/sites-available/domain-app.conf
server {
    listen 80;
    server_name mycompany.com www.mycompany.com; # Matches domain names

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 3. Concrete Deployment Blueprints (No Pseudocode)

---

### 🟢 Scenario 1: Node.js App (PM2 instance name: "node-auth-service")
* **App Port:** `3000`
* **Domain:** `auth.mycompany.com`
* **Execution Command:**
  ```bash
  # Start the node server under PM2 with instance name "node-auth-service"
  pm2 start dist/index.js --name "node-auth-service"
  ```

#### NGINX Config: `/etc/nginx/sites-available/auth.mycompany.com`
```nginx
server {
    listen 80;
    server_name auth.mycompany.com;

    location / {
        proxy_pass http://127.0.0.1:3000; # Points to the local "node-auth-service" port
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSockets support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

---

### 🟢 Scenario 2: Python FastAPI App (Gunicorn systemd name: "gunicorn")
* **Gunicorn Service:** Running a FastAPI app in `/var/www/python-api/main.py`.
* **Unix Socket Path:** `/tmp/gunicorn.sock`
* **Domain:** `api.mycompany.com`

#### Step 1: Create the Systemd service file on Linux:
```ini
# Location: /etc/systemd/system/gunicorn.service
[Unit]
Description=Gunicorn instance to serve FastAPI application
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/python-api
Environment="PATH=/var/www/python-api/venv/bin"
# ExecStart binds Uvicorn worker to the gunicorn.sock socket file
ExecStart=/var/www/python-api/venv/bin/gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind unix:/tmp/gunicorn.sock

[Install]
WantedBy=multi-user.target
```
*Run `sudo systemctl start gunicorn` and `sudo systemctl enable gunicorn` to run it.*

#### Step 2: NGINX Config: `/etc/nginx/sites-available/api.mycompany.com`
```nginx
server {
    listen 80;
    server_name api.mycompany.com;

    location / {
        # Forward requests to the Unix Socket file directly (Faster than localhost:8000!)
        proxy_pass http://unix:/tmp/gunicorn.sock;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

### 🟢 Scenario 3: React Vite App (served on port 8085 or via Static files)
* **Vite preview port:** `8085` (if run via `npm run preview -- --port 8085`)
* **Production Build directory:** `/var/www/my-react-app/dist` (recommended way!)
* **Domain:** `mycompany.com`

#### Option A: Proxying to React Preview Server (Port 8085)
```nginx
# File: /etc/nginx/sites-available/mycompany.com
server {
    listen 80;
    server_name mycompany.com;

    location / {
        proxy_pass http://127.0.0.1:8085; # Proxies to the local React preview server
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### Option B: Serving compiled React static files (Highly Recommended for production!)
Instead of running a Node process on port 8085 for React, NGINX serves the compiled static files directly.
```nginx
# File: /etc/nginx/sites-available/mycompany.com
server {
    listen 80;
    server_name mycompany.com;

    # Point directly to the Vite dist output directory on the server
    root /var/www/my-react-app/dist;
    index index.html;

    location / {
        # Resolves routes inside single-page React Router apps (prevents 404 on page refresh)
        try_files $uri $uri/ /index.html;
    }
}
```
