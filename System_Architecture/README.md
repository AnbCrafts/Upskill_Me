# System Architecture Cheat Sheet & Overview 🏗️

System Architecture is the conceptual model that defines the structure, behavior, and scalability of a software system. Mid/Senior developers design architectures that handle traffic spikes and scale horizontally.

---

## ⚡ Core Architecture Patterns & Terms

### 1. Monolithic vs. Microservices
* **Monolith:** The entire application (auth, database, payments, frontend) is built and deployed as a **single unit**.
  * *Best For:* Startups, MVPs, small teams (fast to build and deploy).
* **Microservices:** The application is split into **independent services** (e.g., Auth Service, Payment Service) communicating over APIs or message queues.
  * *Best For:* Large teams, high scalability requirements, complex business domains.

### 2. Vertical vs. Horizontal Scaling
* **Vertical Scaling (Scale Up):** Adding more CPU, RAM, or SSD to your existing server. (Fast, but has a physical limit and creates a single point of failure).
* **Horizontal Scaling (Scale Out):** Adding more server instances (machines) to share the load. (Requires a Load Balancer, but has infinite scale potential).

---

## ⚡ Key Scalability Components

| Component | What it is | Primary Purpose | Real-World Metaphor |
| :--- | :--- | :--- | :--- |
| **Load Balancer** | A router (like NGINX) that distributes traffic across servers. | Prevents any single server from overloading; ensures high availability. | A host at a restaurant directing guests to empty tables. |
| **Message Queue** | An async buffer (RabbitMQ, Kafka, BullMQ) for service communication. | Decouples systems; handles heavy background tasks asynchronously. | A post office holding letters until the postman is ready to deliver. |
| **CDN** | A global network of servers (Cloudflare) caching static files. | Speeds up asset loading by serving files from the nearest physical server. | Local grocery stores stocking goods so you don't travel to the main farm. |
| **Read Replicas** | Copy databases that sync with the primary database. | Offloads read queries from the primary database to speed up performance. | Printing copies of a newspaper so everyone doesn't read the original copy. |

---

## 📂 Next Steps in this Folder
* Learn about database scaling, NGINX routing, and event-driven queues: [DETAILED_NOTES.md](file:///f:/Practice/System_Architecture/DETAILED_NOTES.md)
* Look at NGINX load balancer configs and BullMQ message queue scripts: [EXAMPLES.md](file:///f:/Practice/System_Architecture/EXAMPLES.md)
* Design a scalable video streaming architecture: [EXERCISE.md](file:///f:/Practice/System_Architecture/EXERCISE.md)
