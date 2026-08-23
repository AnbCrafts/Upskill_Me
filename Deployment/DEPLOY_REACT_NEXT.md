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

### 📂 Understanding the React Directory Mismatch
When you clone or upload your React repository, your folder structure looks like this:
```text
/var/www/my-react-app/            <-- Project Root (where package.json sits)
├── src/
├── package.json
└── dist/                         <-- Build Directory (created AFTER running 'npm run build')
    ├── index.html                <-- The entry file
    └── assets/                   <-- Stylesheets, JS bundles, images
```
Your compiled code (assets and `index.html`) is **not** in the project root; it is nested inside the `/dist` directory. Therefore, NGINX or PM2 must target `/var/www/my-react-app/dist` directly, not the root `/var/www/my-react-app`.

---

### 🚀 Launching React: The Two Production Methods

React is a static Single Page Application (SPA). It doesn't run a backend node process. In production, you have two ways to serve it:

#### ⚡ Method 1: Serving Static Files Directly via NGINX (Gold Standard - Recommended)
Since NGINX is a web server, it can serve the static files in `/dist` directly from disk. **This does not require PM2 or any Node processes to run in the background, saving server memory.**

1. Block ports in the firewall (only port 80/443 remain open):
   ```bash
   sudo ufw allow 'Nginx Full'
   ```
2. Create NGINX site config:
   ```bash
   sudo nano /etc/nginx/sites-available/react-app
   ```
   *Paste this config, pointing the `root` directly to the `/dist` directory:*
   ```nginx
   server {
       listen 80;
       server_name my-react-app.com www.my-react-app.com;

       # Point NGINX directly to the nested build folder
       root /var/www/my-react-app/dist;
       index index.html;

       location / {
           # Directs all client requests to index.html for React Router to handle
           try_files $uri $uri/ /index.html;
       }
   }
   ```
3. Enable and reload NGINX:
   ```bash
   sudo ln -s /etc/nginx/sites-available/react-app /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

---

#### ⚡ Method 2: Serving via PM2 Static Server (If you need React bound to port 8085)
If you want to run React on a specific port (like `8085`) and proxy it via NGINX (useful if you are testing local servers or mapping multiple ports), you use PM2's built-in static server module:

1. Launch PM2 static server:
   ```bash
   # Run from the project root directory (/var/www/my-react-app)
   # Syntax: pm2 serve <build_directory> <port> --spa
   pm2 serve dist 8085 --spa --name "react-app-8085"

   # Save PM2 processes
   pm2 save
   ```
   *Note: The `--spa` flag redirects all paths back to index.html so React Router doesn't return 404s.*

2. Configure NGINX to proxy to port 8085:
   ```nginx
   server {
       listen 80;
       server_name my-react-app.com www.my-react-app.com;

       location / {
           proxy_pass http://127.0.0.1:8085; # Forward to the PM2 port
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
3. Reload NGINX:
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

---

### 🛡️ Alternatives for React Deployments
If you don't want to manage a VPS (Virtual Private Server), here are the serverless/managed alternatives:
1. **PaaS (Vercel, Netlify, Render):** Automatically connects to your GitHub repository. Every time you push, it builds and serves your static files globally with zero server configurations.
2. **Cloud Object Storage (AWS S3 + CloudFront):** You upload your `/dist` files to a secure storage bucket (S3) and serve it globally through a Content Delivery Network (CloudFront). Highly scalable and cheap.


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

### 🚀 Launching Next.js: Process Management Options
Next.js is a server-rendered app, so running it requires a Node environment. You have three options for starting it under PM2 on port `3000`:

#### ⚡ Option 1: Fork Mode (Single-instance - Default)
Spawns a single Node.js process running on a single CPU core. Best for small VPS instances or low-traffic apps.
```bash
# Start Next.js server under PM2 in fork mode
pm2 start "npm run start -- -p 3000" --name "next-app-3000"

# Save PM2 settings
pm2 save
```

#### ⚡ Option 2: Cluster Mode (Multi-instance - Terminal command)
Spawns multiple instances of your Next.js app to load-balance traffic across all available CPU cores.
```bash
# Start Next.js server in cluster mode, scaling to match all available CPU cores
pm2 start "npm run start -- -p 3000" -i max --name "next-app-3000"

# Save PM2 settings
pm2 save
```

#### ⚡ Option 3: Ecosystem File (Production Standard)
Create an `ecosystem.config.js` file in your project root folder on the server:
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: "next-app-3000",
    script: "./node_modules/next/dist/bin/next",
    args: "start -p 3000",
    exec_mode: "cluster", // Enables load balancer mode
    instances: "max",     // Scales to max CPU cores
    env: {
      NODE_ENV: "production"
    }
  }]
}
```
Run it:
```bash
pm2 start ecosystem.config.js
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

---
---

## 3. NEXT.JS STATIC HTML EXPORTS (output: 'export') ⚡

If you do not need server-side runtime operations, you can compile Next.js into purely static HTML, CSS, and JS files. This allows you to serve the application directly via NGINX without running a PM2 Node.js background process.

### ⚙️ Step 1: Configure `next.config.js`
Enable the export output option in your configuration file:

```javascript
// next.config.js
module.exports = {
  output: 'export', // Tells Next.js to generate static HTML files
  images: {
    unoptimized: true, // Required: Static export does not support Next's on-the-fly Image Optimization API
  },
}
```

When you run `npm run build`, Next.js compiles your routes and saves them as static pages inside a new **`out/`** directory in your project root:
```text
/var/www/my-next-app/
├── package.json
└── out/                         <-- Compiled static folder (contains index.html, static pages, assets)
```

---

### 🚀 Step 2: Configure NGINX Site Config
Since the output is static, NGINX serves the files directly from the `/out` directory. **No PM2 server is required.**

```nginx
server {
    listen 80;
    server_name my-next-app.com www.my-next-app.com;

    # Point NGINX directly to the nested 'out' folder on disk
    root /var/www/my-next-app/out;
    index index.html;

    location / {
        # Redirect missing paths to index.html for client-side routing fallback
        try_files $uri $uri/ $uri.html /index.html;
    }
}
```

---

### ⚖️ Static Export vs. Standard Server Deployment (Pros & Cons)

| Feature | Static HTML Export (`output: 'export'`) | Standard Server Deployment (SSR) |
| :--- | :--- | :--- |
| **Server Requirement** | **None.** Runs directly on NGINX (Static). | **Required.** Must run Node.js process under PM2. |
| **Server RAM Usage** | **0 MB** (Super lightweight). | **~150MB+ per app** (Runs active Node server loop). |
| **API Routes** | ❌ **Unsupported.** No `/api/` files can execute on render. | ✅ **Supported.** Full server-side API endpoints work. |
| **Server Actions** | ❌ **Unsupported.** No `"use server"` DB hooks. | ✅ **Supported.** Executes direct server functions. |
| **Data Fetching** | Compiled **only once** at build time. | Fetched **dynamically** from DB on every page request. |
| **Image Optimization** | ❌ Must disable default `next/image` optimizing api. | ✅ Built-in dynamic image resizing and compression. |
| **Ideal For** | Landing pages, static blogs, portfolio sites, client-only panels. | Dynamic web apps, e-commerce stores, real-time dashboards. |

