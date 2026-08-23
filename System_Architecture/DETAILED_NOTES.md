# System Architecture: Detailed Study Notes 📚

Building systems that scale to millions of users requires moving beyond single-server structures. This guide examines load balancing, message queues, and database scaling.

---

## 1. Load Balancing & Reverse Proxies (NGINX)
A load balancer sits in front of your servers, intercepting client traffic and distributing it across multiple backends.

```
                  ┌───────────────┐     ┌───────────────┐
                  │               │────►│ Node Server A │
  Client Traffic ─►  Load Balancer │     └───────────────┘
                  │    (NGINX)    │────►│ Node Server B │
                  │               │     └───────────────┘
                  └───────────────┘
```

### ⚙️ Common Routing Algorithms:
1. **Round Robin (Default):** Distributes requests sequentially down the list of servers.
2. **Least Connections:** Routes the request to the server with the lowest number of active connections (ideal for long-running requests).
3. **IP Hash:** Uses the client's IP address to determine which server gets the request. This ensures a specific user always hits the same server (essential if you store session data in local server memory instead of Redis).

---

## 2. Message Queues & Event-Driven Architecture (EDA)
Message queues (BullMQ, RabbitMQ, Apache Kafka) allow servers to communicate asynchronously by sending messages (events) through a buffer.

### 💡 Why use Message Queues?

#### A. Asynchronous Background Processing
* **The Problem:** A user uploads a 500MB video profile. If your Express server handles the video transcoding (resizing) inside the HTTP request, the browser request will timeout and crash.
* **The Solution:** The Express server saves the raw file, adds a `"transcode-video"` job to the Message Queue, and immediately returns a `202 Accepted` status code. A separate **Background Worker Server** listens to the queue, processes the video, and updates the DB when finished.

#### B. Spike Flattening (Load Throttling)
* **The Problem:** During a flash sale, 10,000 customers hit your order button in 1 second. If you try to process all 10,000 SQL inserts and credit card charges immediately, your database and CPU will crash.
* **The Solution:** The web servers push the order requests into a Message Queue. Your database worker services pull orders from the queue at a steady, manageable rate (e.g., 200 orders per second), keeping your database safe.

---

## 3. Database Scaling: Replicas & Sharding
When your database CPU hits 100%, you must scale it.

### 🔄 A. Read/Write Partitioning (Read Replicas)
Most web applications read data (e.g., browse products, read posts) 95% of the time, and write data (e.g., checkout, publish comment) 5% of the time.
* **Primary Database (Master):** Handles all write queries (`INSERT`, `UPDATE`, `DELETE`).
* **Read Replicas (Slaves):** Copies that sync asynchronously with the primary. All read queries (`SELECT`) are sent to the replicas. This offloads 95% of the database strain.

### 🧩 B. Database Sharding
Splitting a single table across multiple separate database servers.
* **How it works:** You select a **Shard Key** (e.g., `Country` or `UserID`).
  * US user data is stored on Database Server A.
  * EU user data is stored on Database Server B.
* **The Catch:** Extremely complex to implement. Queries joining data across shards are slow. Only use this when your single database size exceeds physical hardware limits.

---

## 🔗 Next Steps
* Look at NGINX configs and Node.js Message Queue implementations: [EXAMPLES.md](file:///f:/Practice/System_Architecture/EXAMPLES.md)
* Design a video streaming architecture diagram: [EXERCISE.md](file:///f:/Practice/System_Architecture/EXERCISE.md)
