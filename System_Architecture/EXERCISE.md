# System Design: Photo Sharing Platform Challenge 🏋️‍♂️

In this exercise, you will practice designing a scalable system architecture. You are tasked with designing the backend infrastructure for a **Photo Sharing Application** (like Instagram).

---

## 🎯 The Requirements

### 📈 Scale & Metrics:
* **Uploads:** 100 photos uploaded per second (average size: 3MB).
* **Reads:** 10,000 feed requests per second.
* **Requirements:**
  1. Uploaded images must be converted to `.webp` format and resized into thumbnails (150x150) and mobile-resolution sizes in the background.
  2. The homepage feed (images of followed users) must load in under 200ms.
  3. The system must never crash during marketing traffic spikes.

---

## 🏃‍♂️ Your Task
Outline the architectural components required to build this system. Detail what handles:
1. Entry point routing and server load balancing.
2. Static asset storage (where do the raw 3MB images go?).
3. Asynchronous image resizing (so the user doesn't wait for transcoding).
4. Core data storage (usernames, user relationships, post metadata).
5. Speeding up feeds to under 200ms.

---

## 💡 Reveal the System Design Solution

<details>
<summary><b>👉 Click here to reveal the Architecture Blueprint & Mermaid Diagram</b></summary>

### 📐 The Architecture Blueprint

```mermaid
graph TD
    User([User Client]) -->|1. Request| DNS[DNS / Cloudflare CDN]
    DNS -->|2. Route static assets| S3[AWS S3 Bucket / CDN]
    DNS -->|3. Route API calls| LB[NGINX Load Balancer]
    
    LB -->|Load Balance| API[API Servers Cluster]
    
    API -->|4. Save Metadata| DB[(PostgreSQL Master DB)]
    DB -->|Replicate| ReadDB[(Read Replicas)]
    ReadDB -->|Query feeds| API
    
    API -->|5. Cache feeds| Redis[(Redis Cache)]
    Redis -->|Fast feed read| API
    
    API -->|6. Upload image| S3
    API -->|7. Queue processing task| MQ[Message Queue - BullMQ/RabbitMQ]
    
    MQ -->|8. Pull task| Worker[Background Worker Servers]
    Worker -->|9. Pull raw image| S3
    Worker -->|10. Resize & Save webp| S3
    Worker -->|11. Update DB metadata| DB
```

### 🧠 Component Breakdown & Rationale:

#### 1. DNS & CDN (Cloudflare)
* **Rationale:** Resolves user requests and caches static assets (images) globally close to users. If a user in London views a photo hosted in New York, the CDN serves the cached image from a London data center, reducing latency.

#### 2. NGINX Load Balancer
* **Rationale:** Distributes incoming API traffic across a cluster of multiple Node.js application servers. If one server crashes, NGINX routes traffic to active nodes, preventing downtime.

#### 3. Object Storage (AWS S3)
* **Rationale:** Databases are bad at storing files. We upload the raw images directly to S3 storage, saving only the resulting **S3 URL string** in our database records.

#### 4. Message Queue (BullMQ/Redis) & Background Workers
* **Rationale:** Image resizing is CPU-intensive. When an image is uploaded, the API server adds a task `{ imageId: "img-123" }` to the queue and responds `201 Success` to the user immediately. Dedicated Worker servers pull tasks from the queue, download the raw image, resize it, save the new versions to S3, and update the DB status when complete.

#### 5. Primary Database + Read Replicas (PostgreSQL)
* **Rationale:** Separates write operations (uploads) from read operations (feeds). Write queries hit the Primary database. Replicas copy the primary and handle the 10,000 read queries/sec, keeping the primary database from locking up.

#### 6. Redis Feed Caching
* **Rationale:** Calculating feeds (joining users, follower lists, and posts) for 10,000 reads/sec is too slow for SQL databases. We pre-calculate and cache user feeds directly in Redis. When a user requests their feed, it loads from memory in under 50ms.
</details>
