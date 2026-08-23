# VPS Server Setup & Package Installation Guide (Scratch to Production) 🛠️

This file lists the exact terminal commands required to configure a fresh Ubuntu Linux VPS (Virtual Private Server) from scratch, install necessary runtimes (Node, Python, NGINX, PM2), configure firewalls, and upload files.

---

## 1. Initial Server Setup & Package List Update
Connect to your fresh VPS server via SSH:
```bash
ssh root@your_server_ip
```

Update the system's package list and upgrade installed software:
```bash
sudo apt update && sudo apt upgrade -y
```

Install standard utility tools:
```bash
sudo apt install build-essential git curl wget unzip ufw -y
```

---

## 2. Installing Runtimes & Server Packages

### 🟢 A. Installing Node.js (Version 18 LTS)
Use NodeSource to install the official LTS version of Node:
```bash
# Download and import the NodeSource GPG key and repository
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -

# Install Node.js and npm
sudo apt install nodejs -y

# Verify installation
node -v
npm -v
```

### 🟢 B. Installing Python 3 & Virtual Environments
Ubuntu comes with Python 3, but we must install the package manager (`pip`) and virtual environments tool (`venv`):
```bash
# Install pip and venv
sudo apt install python3-pip python3-venv -y

# Verify installation
python3 --version
pip3 --version
```

### 🟢 C. Installing PM2 (Process Manager) Globally
Install PM2 globally using npm so it can manage both Node and Python processes:
```bash
sudo npm install pm2 -g

# Verify installation
pm2 -v
```

### 🟢 D. Installing NGINX Web Server
```bash
sudo apt install nginx -y

# Verify status
sudo systemctl status nginx
```

---

## 3. Configuring the UFW Firewall (API Security)
By default, the firewall is disabled. We must configure it to allow SSH, HTTP, and HTTPS, while blocking direct access to our application ports (like 3000, 8085).

```bash
# 1. Allow SSH (Port 22) - WARNING: Never skip this or you will lock yourself out!
sudo ufw allow ssh

# 2. Allow NGINX (Ports 80 HTTP and 443 HTTPS)
sudo ufw allow 'Nginx Full'

# 3. Enable the firewall
sudo ufw enable
# Type 'y' and press Enter to confirm

# 4. Check active firewall rules
sudo ufw status verbose
```

---

## 4. Methods for Uploading Project Code to VPS

### 📦 Method A: Using a Git Repository (Recommended)
Generate SSH keys on the VPS and add them to GitHub/GitLab to clone private repos securely.

```bash
# 1. Generate SSH Key on VPS
ssh-keygen -t ed25519 -C "your.email@example.com"
# Press Enter to save to default path

# 2. Read the public key to copy-paste into GitHub Settings -> SSH Keys
cat ~/.ssh/id_ed25519.pub

# 3. Create target directory and clone
sudo mkdir -p /var/www/my-project
sudo chown -R $USER:$USER /var/www/my-project
cd /var/www/my-project
git clone git@github.com:yourusername/your-repo.git .
```

### 📦 Method B: Uploading ZIP Files from Local PC (SCP / SFTP)
If your code is not hosted on Git, you can zip your folder (excluding `node_modules` or `.venv`) and upload it via secure copy protocol (SCP) from your local terminal.

```bash
# RUN THIS COMMAND IN YOUR LOCAL TERMINAL (Not inside the VPS)
# Syntax: scp <path_to_local_zip> <username>@<vps_ip>:<target_path_on_vps>
scp ./my-project.zip root@138.68.240.12:/tmp/

# BACK INSIDE THE VPS TERMINAL:
# 1. Unzip the file to the web directory
sudo unzip /tmp/my-project.zip -d /var/www/my-project

# 2. Clean up the zip file
rm /tmp/my-project.zip
```

---

## 📂 Next Steps in this Folder
* Learn React & Next.js deployment steps: [DEPLOY_REACT_NEXT.md](file:///f:/Practice/Deployment/DEPLOY_REACT_NEXT.md)
* Learn Node & Python backend deployments: [DEPLOY_BACKEND_NODE_PYTHON.md](file:///f:/Practice/Deployment/DEPLOY_BACKEND_NODE_PYTHON.md)
* Deploy multi-module systems under a single config: [MULTIPLE_MODULES.md](file:///f:/Practice/Deployment/MULTIPLE_MODULES.md)
* Master production debugging and logs: [DEBUGGING_LOGS.md](file:///f:/Practice/Deployment/DEBUGGING_LOGS.md)
