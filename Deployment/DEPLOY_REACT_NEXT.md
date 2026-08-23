# React & Next.js Production Deployment Guide 🚀

This guide walks through deploying React (Vite) and Next.js applications on a VPS using PM2, with and without NGINX.

---

## 1. REACT DEPLOYMENT (Vite on Port 8085)

### 📦 Setup & Upload Workflow

#### Option 1: Via Git Repository
```bash
cd /var/www
git clone git@github.com:user/react-app.git my-react-app
cd my-react-app
npm install
npm run build # Compiles files into the 'dist/' directory
```

#### Option 2: Via Uploaded ZIP File
```bash
# 1. (From Local Terminal) Upload the zip file
scp ./my-react-app.zip root@your_server_ip:/tmp/

# 2. (Inside VPS) Unzip and compile
cd /var/www
unzip /tmp/my-react-app.zip -d my-react-app
cd my-react-app
npm install
npm run build
```

---

### 🚀 Launching React under PM2
We run Vite's production preview server on port `8085` managed by PM2:

```bash
# Start Vite preview server under PM2
pm2 start "npm run preview -- --port 8085 --host 0.0.0.0" --name "react-preview-8085"

# Save PM2 process list so it restarts if VPS reboots
pm2 save
```

---

### 🛡️ Deployment Methods

#### Method A: Without NGINX (Direct Access)
To access the app directly via the port, you must open it in the VPS firewall.
```bash
# Open port 8085 to public
sudo ufw allow 8085
# Access in browser: http://your_server_ip:8085
```

#### Method B: With NGINX (Secure Reverse Proxy - Recommended)
Block public port access and route standard HTTP port 80 to it.
```bash
# 1. Close port 8085 from public access
sudo ufw deny 8085

# 2. Create NGINX configuration
sudo nano /etc/nginx/sites-available/react-app
```
*Paste this config:*
```nginx
server {
    listen 80;
    server_name my-react-app.com www.my-react-app.com;

    location / {
        proxy_pass http://127.0.0.1:8085; # Proxies to the local PM2 React server
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
*Enable the config and reload NGINX:*
```bash
sudo ln -s /etc/nginx/sites-available/react-app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

### 🔄 Post-Deployment Update Commands
Every time you push new code to GitHub, run these commands on the server to deploy the updates:

```bash
cd /var/www/my-react-app
git pull origin main
npm install # Installs any new packages
npm run build # Re-compiles static files
pm2 restart react-preview-8085 # Restart process to load updates
```

---
---

## 2. NEXT.JS DEPLOYMENT (Next.js on Port 3000)

### 📦 Setup & Upload Workflow

```bash
cd /var/www
git clone git@github.com:user/next-app.git my-next-app
cd my-next-app
npm install
npm run build # Compiles Next.js inside the '.next' folder
```

---

### 🚀 Launching Next.js under PM2
Next.js is a server-rendered app, so running it requires a Node environment. We start the server on port `3000`:

```bash
# Start Next.js server under PM2
pm2 start "npm run start -- -p 3000" --name "next-app-3000"

# Save PM2 settings
pm2 save
```

---

### 🛡️ Deployment Methods

#### Method A: Without NGINX (Direct Access)
```bash
# Open port 3000 in firewall
sudo ufw allow 3000
# Access in browser: http://your_server_ip:3000
```

#### Method B: With NGINX (Secure Reverse Proxy - Recommended)
```bash
# 1. Close port 3000 in firewall
sudo ufw deny 3000

# 2. Create NGINX configuration
sudo nano /etc/nginx/sites-available/next-app
```
*Paste this config:*
```nginx
server {
    listen 80;
    server_name my-next-app.com www.my-next-app.com;

    location / {
        proxy_pass http://127.0.0.1:3000; # Proxies to Next.js process
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
*Activate and reload:*
```bash
sudo ln -s /etc/nginx/sites-available/next-app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

### 🔄 Post-Deployment Update Commands
Run these commands to pull changes and deploy code updates to your live Next.js application:

```bash
cd /var/www/my-next-app
git pull origin main
npm install
npm run build # Re-compiles Next.js code
pm2 restart next-app-3000 # Restart to load changes
```
