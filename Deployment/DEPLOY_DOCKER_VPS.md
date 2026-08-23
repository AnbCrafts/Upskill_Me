# Docker VPS Production Deployment Guide 🐳

This guide outlines how to install Docker and Docker Compose on a Linux VPS, build and launch containers, configure NGINX reverse proxies, and handle rolling code updates.

---

## 1. Installing Docker & Docker Compose on VPS

Run these commands on your fresh Ubuntu Linux VPS to install the Docker Engine and Docker Compose plugin:

```bash
# 1. Download the official Docker convenience installation script
curl -fsSL https://get.docker.com -o get-docker.sh

# 2. Execute the installation script
sudo sh get-docker.sh

# 3. Add your current system user to the docker group so you don't have to type 'sudo' for every command
sudo usermod -aG docker $USER

# 4. Activate the changes to group memberships
newgrp docker

# 5. Verify installations
docker --version
docker compose version
```

---

## 2. Preparing the Application Code
Ensure your project contains a valid `Dockerfile` (or `docker-compose.yml`) and `.dockerignore` before uploading.

Upload your code to `/var/www/my-containerized-app` on the VPS using Git or Zip upload (see [README.md](file:///f:/Practice/Deployment/README.md) in this folder).

---

## 3. Method A: Deploying a Single Container (Dockerfile)

Use this method if you are running a single application process (e.g. just your Node API server).

```bash
# 1. Navigate to the project root containing your Dockerfile
cd /var/www/my-containerized-app

# 2. Build the Docker Image (named 'node-vps-app')
docker build -t node-vps-app:latest .

# 3. Launch the container in the background (detached)
# Key flags:
# -p 5000:3000 -> Map host port 5000 to container internal port 3000
# --restart always -> Docker automatically restarts container if it crashes or VPS reboots (like PM2)
# --env-file .env -> Injects environment variables from your local VPS file securely
docker run -d \
  -p 5000:3000 \
  --name running-node-app \
  --restart always \
  --env-file .env \
  node-vps-app:latest
```

---

## 4. Method B: Deploying a Multi-Container App (Docker Compose)

Use this method if your app requires multiple services running together (e.g. Node App + PostgreSQL DB + Redis Cache).

```bash
# 1. Create your production environment file on the server
nano .env # Paste production credentials here

# 2. Spin up all services in detached mode, pulling/building images
docker compose up -d --build

# 3. Inspect status of running service containers
docker compose ps
```

---

## 5. Configuring NGINX as the Reverse Proxy
Docker containers run isolated on internal ports. To make them accessible to users on standard HTTP/HTTPS ports (80/443) and enable SSL (Certbot), configure NGINX on the VPS:

1. Close port `5000` (or `8080`) in the firewall so hackers cannot access Docker directly:
   ```bash
   sudo ufw deny 5000
   ```
2. Create NGINX site config:
   ```bash
   sudo nano /etc/nginx/sites-available/my-docker-app
   ```
   *Paste this configuration proxying traffic to the Docker host port:*
   ```nginx
   server {
       listen 80;
       server_name myapp.com www.myapp.com;

       location / {
           proxy_pass http://127.0.0.1:5000; # Forward to the port mapped to Docker
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
3. Enable and reload NGINX:
   ```bash
   sudo ln -s /etc/nginx/sites-available/my-docker-app /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

---

## 6. Updating the Deployment (Hotfixes / Updates)

When you make changes to your codebase and push them to GitHub, run these commands on your VPS to build and deploy updates:

### For Single Container (Method A):
```bash
cd /var/www/my-containerized-app
git pull origin main

# 1. Rebuild the image
docker build -t node-vps-app:latest .

# 2. Stop and remove the old running container
docker stop running-node-app
docker rm running-node-app

# 3. Start the container with the new image
docker run -d -p 5000:3000 --name running-node-app --restart always --env-file .env node-vps-app:latest
```

### For Docker Compose (Method B):
Docker Compose handles updates with **almost zero downtime**. It will build the new image, compare it, stop the old container, and start the new container in a split second, keeping other services (like DBs) running uninterrupted.

```bash
cd /var/www/my-containerized-app
git pull origin main

# Rebuilds updated images, replaces active containers, and clears orphaned items
docker compose up -d --build --remove-orphans
```
