# NGINX Configuration: Line-By-Line Guide 📚

An NGINX configuration file is structured in a tree format using nested blocks. Here is an explanation of every core block and field used in web configurations.

---

## 1. Global Context (The Root)
These settings are defined at the very top of the file, outside any brackets.

* **`user www-data;`**
  * *Meaning:* Specifies the Linux user account that executes the NGINX worker processes. For security reasons, this should never be `root`.
* **`worker_processes auto;`**
  * *Meaning:* Sets the number of worker processes. `auto` detects your server's CPU cores and spawns one process per core, maximizing hardware utilization.
* **`error_log /var/log/nginx/error.log warn;`**
  * *Meaning:* Defines where server errors are logged and the severity logging level (`warn`, `error`, `crit`).

---

## 2. The `events {}` Block
Configures connection handling at the network layer.

* **`worker_connections 1024;`**
  * *Meaning:* The maximum number of simultaneous active network connections a single worker process can open. With `worker_processes 4` and `worker_connections 1024`, NGINX can handle up to 4096 concurrent users.

---

## 3. The `http {}` Block (The Web Core)
Wraps all configurations for handling web traffic.

* **`include /etc/nginx/mime.types;`**
  * *Meaning:* Loads file extension definitions so NGINX knows that a `.css` file is a stylesheet and `.js` is JavaScript, sending the correct `Content-Type` headers to browsers.
* **`gzip on;`**
  * *Meaning:* Enables Gzip compression. NGINX will compress HTML, CSS, and JS files on-the-fly before sending them, saving bandwidth and doubling page load speed.

---

## 4. The `upstream {}` Block (App Clusters)
Defines a group of backend application servers.

* **`upstream node_app { server 127.0.0.1:5000; }`**
  * *Meaning:* Creates a virtual server pool named `node_app` pointing to your Node.js app running locally on port 5000. You can list multiple servers here for load balancing.

---

## 5. The `server {}` Block (Virtual Host)
Defines a single website or API host. You can have multiple server blocks to host multiple domains on the same server.

* **`listen 80;`**
  * *Meaning:* The port NGINX watches for incoming traffic. Port 80 is the standard port for unencrypted web traffic (HTTP). Port 443 is for secure traffic (HTTPS).
* **`server_name myapp.com www.myapp.com;`**
  * *Meaning:* Tells NGINX to match incoming requests for these specific domain names to this server block.

---

## 6. The `location {}` Block (Routing & Proxying)
Specifies how to handle URL paths matching a pattern (e.g. `/` or `/api/` or `/images/`).

* **`proxy_pass http://node_app;`**
  * *Meaning:* Forwards the incoming request to the upstream application servers. NGINX acts as a **Reverse Proxy**.
* **`proxy_set_header` Directives:**
  When NGINX acts as a proxy, it is the proxy *making* the request to your Node app. Therefore, your Node app sees the caller IP as `127.0.0.1` (localhost). To pass along the real client details, we inject headers:
  * **`proxy_set_header Host $host;`**: Passes the original domain name requested by the client (needed if Node handles multi-tenant hosts).
  * **`proxy_set_header X-Real-IP $remote_addr;`**: Passes the actual public IP address of the user who loaded the page.
  * **`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`**: An array of client IPs tracking the path the request took (crucial for audit logs and geo-blocking).
  * **`proxy_set_header X-Forwarded-Proto $scheme;`**: Passes the protocol used (`http` or `https`). This tells Node if the connection is secure.

---

## 🔗 Next Steps
* See complete NGINX config files for Node, Python, and SSL: [EXAMPLES.md](file:///f:/Practice/NGINX/EXAMPLES.md)
* Write a custom server proxy configuration block: [EXERCISE.md](file:///f:/Practice/NGINX/EXERCISE.md)
