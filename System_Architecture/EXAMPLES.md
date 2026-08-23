# Architecture in Action: NGINX & BullMQ Queue Configurations 🛠️

Below are concrete, production-grade configurations and code snippets showing load balancing and asynchronous task queuing in **TypeScript**.

---

## 1. NGINX Load Balancer Configuration (`nginx.conf`)

This configuration balances HTTP traffic across three Node.js server processes running on different ports on the same machine.

```nginx
# Configuration file located at /etc/nginx/nginx.conf

events {
    worker_connections 1024; # Maximum concurrent connections per worker
}

http {
    # 1. Define the upstream cluster of backend servers
    upstream backend_servers {
        # Defaults to Round Robin.
        # To use other algorithms, uncomment one of these:
        # least_conn; # Route to server with fewest active connections
        # ip_hash;    # Route same user IP to the same server

        server 127.0.0.1:3001 weight=3; # weight=3 means it receives 3x more traffic
        server 127.0.0.1:3002;
        server 127.0.0.1:3003;
    }

    # 2. Configure the main listener server
    server {
        listen 80; # Listen on public port 80 (HTTP)
        server_name myapp.com;

        location / {
            # Proxy incoming traffic to our upstream cluster defined above
            proxy_pass http://backend_servers;

            # Forward client headers so Node knows the real client IP
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

---

## 2. Node.js Message Queue (BullMQ + Redis)

This pattern uses **BullMQ** (a robust Redis-backed queue library for Node) to handle heavy tasks (like sending PDF reports or transcoding images) in the background.

First, install the library:
```bash
npm install bullmq ioredis
```

### A. The Producer (Adding Jobs to Queue from Express)
```typescript
// producer.ts
import express from "express";
import { Queue } from "bullmq";
import IORedis from "ioredis";

const app = express();
app.use(express.json());

// 1. Establish connection to Redis
const redisConnection = new IORedis("redis://localhost:6379");

// 2. Create the Job Queue
const reportQueue = new Queue("ReportGeneration", { connection: redisConnection });

app.post("/api/reports/generate", async (req, res) => {
  const { userId, reportType } = req.body;

  try {
    // 3. Add heavy task job to the queue
    const job = await reportQueue.add("generatePDF", {
      userId,
      reportType,
      timestamp: Date.now()
    }, {
      attempts: 3, // Automatically retry 3 times if the job fails
      backoff: 5000 // Wait 5 seconds before retrying
    });

    // 4. Respond instantly to the client! No waiting for PDF compile.
    return res.status(202).json({
      success: true,
      message: "Report generation request accepted. Processing in background.",
      jobId: job.id
    });
  } catch (error) {
    return res.status(500).json({ error: "Failed to queue job." });
  }
});

app.listen(3000, () => console.log("Web server running on port 3000"));
```

### B. The Worker (Processing Queue Jobs in Background)
This script runs as a separate Node.js process (often on a different, cheaper worker server).

```typescript
// worker.ts
import { Worker, Job } from "bullmq";
import IORedis from "ioredis";

const redisConnection = new IORedis("redis://localhost:6379");

// Simulated slow PDF compilation function
async function compilePDF(userId: string, reportType: string) {
  console.log(`[Worker] Generating ${reportType} report for user ${userId}...`);
  await new Promise((resolve) => setTimeout(resolve, 8000)); // 8 seconds task
  console.log(`[Worker] PDF created and uploaded to S3 bucket.`);
}

// Create and start the queue Worker
const emailWorker = new Worker(
  "ReportGeneration", // Must match Queue name exactly
  async (job: Job) => {
    // This function executes when a job is pulled from the queue
    const { userId, reportType } = job.data;
    await compilePDF(userId, reportType);
  },
  { connection: redisConnection }
);

emailWorker.on("completed", (job) => {
  console.log(`[Worker Success] Job ${job.id} has completed successfully.`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`[Worker Failure] Job ${job?.id} failed with error:`, err.message);
});

console.log("Background Queue Worker is active and waiting for jobs...");
```
