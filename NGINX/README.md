# NGINX Cheat Sheet & CLI Commands 📡

NGINX is a high-performance web server, reverse proxy, load balancer, and HTTP cache. It handles the outer boundary of your application server, receiving client requests and proxying them to Node or Python background processes.

---

## ⚡ NGINX CLI Service Controls
Always run commands with `sudo` on Linux production servers.

### 1. Testing Configurations (The Golden Rule)
Never restart NGINX without testing your configuration files first. A single missing semicolon will crash your server.
```bash
sudo nginx -t
# Output should show: "syntax is ok" and "test is successful"
```

### 2. Service Management
```bash
# Reload NGINX without killing active user connections (Zero-downtime)
sudo systemctl reload nginx
# OR
sudo nginx -s reload

# Restart NGINX fully (Kills active connections)
sudo systemctl restart nginx

# Stop the NGINX server
sudo systemctl stop nginx

# Start the NGINX server
sudo systemctl start nginx

# Check status of NGINX process
sudo systemctl status nginx
```

---

## ⚡ File Locations on Linux (Ubuntu/Debian)

* **`/etc/nginx/nginx.conf`**: The main configuration file.
* **`/etc/nginx/sites-available/`**: Directory containing individual site config files.
* **`/etc/nginx/sites-enabled/`**: Directory containing symbolic links (shortcuts) to site configs that NGINX is actively running.
* **`/var/log/nginx/access.log`**: Log file tracking every incoming HTTP request.
* **`/var/log/nginx/error.log`**: Log file tracking server errors and proxy crashes.

---

## 📂 Next Steps in this Folder
* Learn what every block and keyword inside the NGINX config file means: [DETAILED_NOTES.md](file:///f:/Practice/NGINX/DETAILED_NOTES.md)
* Look at configuration blueprints for Node, Python, and SSL setups: [EXAMPLES.md](file:///f:/Practice/NGINX/EXAMPLES.md)
* Write a custom server configuration block: [EXERCISE.md](file:///f:/Practice/NGINX/EXERCISE.md)
