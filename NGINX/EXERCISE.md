# NGINX: Reverse Proxy Practice Challenge 🏋️‍♂️

In this exercise, you will practice writing a clean NGINX configuration block to serve static files from disk and proxy API traffic to a backend Node.js application.

---

## 🎯 The Requirement
You need to write a virtual host server block config file (`/etc/nginx/sites-available/api.conf`) that meets these specifications:

1. **Host Info:** Listens on port `80` (HTTP) matching the domain `api.practice.com`.
2. **Static Route:** Requests starting with `/static/` must be served directly from the local directory `/var/www/my-api/static` on the server disk.
3. **API Proxy Route:** All other requests (`/`) must be proxied to a Node.js process running locally on port `4000`.
4. **Header Injection:** You must forward the original host name, the client's real IP address, and the request protocol (`http` or `https`) to the backend.

---

## 🏗️ Starting Code Template (Fill in the blanks)

```nginx
server {
    # 1. Fill in port and server domain name details
    listen 80;
    server_name 

    # 2. Fill in the static location block mapping to '/var/www/my-api/static'
    location /static/ {
        alias 
        expires 7d;
        access_log off;
    }

    # 3. Fill in the default root location block proxying to port 4000
    location / {
        proxy_pass 
        
        # 4. Fill in headers to pass real client details
        proxy_set_header Host 
        proxy_set_header X-Real-IP 
        proxy_set_header X-Forwarded-For 
        proxy_set_header X-Forwarded-Proto 
    }
}
```

---

## 💡 Reveal the NGINX Configuration Solution

<details>
<summary><b>👉 Click here to reveal the completed NGINX configuration</b></summary>

### 🛠️ The Completed Configuration Solution

```nginx
server {
    # 1. Listening on default HTTP port for domain
    listen 80;
    server_name api.practice.com;

    # 2. Routing static files directly from local disk directory
    location /static/ {
        alias /var/www/my-api/static/;
        expires 7d;
        access_log off;
    }

    # 3. Proxying dynamic calls to Node.js backend
    location / {
        proxy_pass http://127.0.0.1:4000;
        
        # 4. Standard proxy headers setup
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
</details>
