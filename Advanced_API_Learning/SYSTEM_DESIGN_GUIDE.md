# System Design & Advanced API Engineering Guide (MongoDB + Node.js + Frontend)

A complete, structured reference covering **Security & Vulnerabilities**, **Reliability & Fault Tolerance**, **Performance & Efficiency**, and **Scalability & Multi-User Concurrency** across **Frontend**, **Backend**, and **Database (MongoDB)**—followed by a **Phase-by-Phase Execution Plan**.

---

## Division 1: Frontend

### 1.1 Security & Vulnerabilities

| Issue / Attack | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **XSS (Cross-Site Scripting — Stored, Reflected, DOM)** | Attacker injects malicious JavaScript (e.g., via a task title `<script>...</script>`) that executes in another user's browser to steal data or act as them. | Rely on framework auto-escaping (React JSX); never use `dangerouslySetInnerHTML` or `innerHTML` with raw user input; sanitize any rich HTML with **DOMPurify**; enforce a strict **Content Security Policy (CSP)**. |
| **Token Theft via XSS (`localStorage`)** | Storing JWTs in `localStorage` or `sessionStorage` exposes them to any JavaScript running on the page (including XSS or compromised third-party scripts). | Store **Refresh Tokens** in `HttpOnly`, `Secure`, `SameSite=Strict/Lax` cookies (unreadable by JS). Keep short-lived **Access Tokens** in memory only. |
| **CSRF (Cross-Site Request Forgery)** | A malicious site tricks a logged-in user's browser into sending an authenticated request (with cookies automatically attached) to your API. | Set `SameSite=Lax` or `Strict` on auth cookies; use **Anti-CSRF double-submit tokens** or require a custom header (`X-Requested-With`) checked by the backend. |
| **UI-Only Access Control** | Hiding an "Admin" or "Delete" button in the UI without backend enforcement—an attacker can still call the API directly via `curl` or DevTools. | Treat frontend route/button hiding as UX only. Handle `401 Unauthorized` (refresh token or redirect to login) and `403 Forbidden` (show access-denied UI) cleanly. |
| **Open Redirects** | Redirecting to an unvalidated `?next=` URL after login sends users to a phishing site. | Validate redirect targets against an allowlist of relative paths or trusted origins before navigating. |
| **Secret Leakage in Bundles** | Putting API secrets, DB URIs, or signing keys in frontend env vars (`VITE_*`, `NEXT_PUBLIC_*`) exposes them to anyone viewing the JS bundle. | Never store secrets in frontend code or public env vars. Proxy third-party secret calls through your backend. |
| **Client-Side Flooding** | Uncontrolled `useEffect` loops, un-debounced search inputs, or double-clicking submit buttons spam your backend and waste resources. | **Debounce** search/filter inputs (300–500ms); disable submit buttons while requests are in-flight; clean up effects properly. |

### 1.2 Reliability & Fault Tolerance

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Unhandled UI Crashes** | A single null property or unexpected API response shape crashes the entire React/JS tree to a blank screen. | Wrap routes/sections in **Error Boundaries**; validate API responses defensively; show friendly fallback UIs. |
| **Stale / Race-Condition Requests** | User types fast or navigates away, and an older slow response overwrites a newer response or updates an unmounted component. | Use **`AbortController`** to cancel in-flight `fetch` requests on cleanup/re-query. |
| **Blind Retries Creating Duplicates** | Retrying a failed `POST` request after a network timeout creates duplicate records if the server actually processed the first one. | Only auto-retry safe/idempotent `GET` requests using **exponential backoff + jitter**. For `POST`/`PATCH`, generate a UUID **`Idempotency-Key`** per user action. |
| **Opaque Errors** | Showing generic "Something went wrong" without context makes debugging user reports impossible. | Distinguish **offline**, **`4xx` validation/auth**, and **`5xx` server** errors; display the backend's `requestId` in error toasts so logs can be traced. |

### 1.3 Performance & Efficiency

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Over-fetching / Rendering Huge Lists** | Fetching and rendering 10,000+ items at once freezes the browser main thread and spikes memory. | Use **pagination** or **cursor-based infinite scroll**; use **list virtualization** (e.g., `@tanstack/react-virtual`) for large datasets. |
| **Duplicate Network Requests** | Multiple components mount and independently fetch the same `/api/tasks` endpoint simultaneously. | Use **Request Deduplication & Stale-While-Revalidate** caching (e.g., **TanStack Query** / **SWR**). |
| **Perceived Latency on Mutations** | Waiting 300–500ms for a server round-trip before updating a checkbox or deleting an item feels sluggish. | Use **Optimistic UI Updates**: update the UI immediately, and roll back cleanly if the API returns an error. |
| **Bloated Initial JS Bundle** | Shipping every page, chart library, and admin panel in one bundle slows down First Contentful Paint. | **Code splitting & lazy loading** routes (`React.lazy` / dynamic `import()`); tree-shaking unused exports. |
| **Excessive Re-renders** | Typing in one input re-renders an entire table of hundreds of items. | Keep state local to where it's used; memoize expensive calculations/components only where profiling shows a bottleneck. |

### 1.4 Scalability & Multi-User Concurrency

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Silent Lost Updates (Multi-User Edits)** | Two users open the same task; User A saves, then User B saves and silently overwrites User A's changes. | Handle **`409 Conflict`** responses from the backend gracefully—notify User B and offer a reload/merge option instead of overwriting. |
| **Stale Client Cache After Mutations** | User creates or updates a task, but the list still shows old data because client cache wasn't updated. | **Cache Invalidation** on mutations (e.g., `queryClient.invalidateQueries`) and respecting `ETag` / `Cache-Control` headers. |
| **Blocking on Long-Running Operations** | User clicks "Export" or triggers a heavy background workflow and stares at a frozen spinner until HTTP times out. | Use **Async Job Status** patterns—API returns `202 Accepted` with a `jobId`, and frontend tracks progress via polling, **SSE**, or **WebSockets**. |

---

## Division 2: Backend (Node.js / Express / API Layer)

### 2.1 Security & Vulnerabilities

| Issue / Attack | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **NoSQL / Command Injection** | Attacker sends MongoDB query operators in JSON (e.g., `{ "email": { "$ne": null } }`) to bypass login or extract records, or injects shell commands. | Strict runtime schema validation (**`zod`** / `joi`) rejecting unexpected object types; **`express-mongo-sanitize`** to strip `$` and `.` keys; never pass user input to `eval`, `exec`, or `Function`. |
| **Broken Authentication & Credential Stuffing** | Weak password hashing or leaked passwords allow attackers to crack accounts or reuse credentials from other breaches. | Hash passwords with **`argon2`** or `bcrypt` (high work factor); use short-lived Access JWTs (5–15 min) + **rotating Refresh Tokens** (hashed in DB); support token revocation/blocklist. |
| **Brute Force Attacks** | Automated scripts guess passwords or OTPs thousands of times per second. | **Rate limiting** on `/auth/login` and `/auth/register`, plus **exponential backoff / temporary account lockout** after repeated failures. |
| **IDOR / BOLA (Broken Object Level Auth)** | User A changes `/api/tasks/123` to `/api/tasks/124` and reads, edits, or deletes User B's task because the API only checks `isAuthenticated`, not ownership. | Always scope DB queries by the authenticated user: `{ _id: taskId, userId: req.user.id }`. |
| **BFLA (Broken Function Level Auth)** | A regular user calls an admin-only endpoint (e.g., `DELETE /api/admin/users`) because role checks are missing. | Enforce **RBAC / ABAC** authorization middleware on every privileged route. |
| **Mass Assignment** | Passing `req.body` directly into `Task.create(req.body)` allows an attacker to set `{ "role": "admin" }` or `{ "userId": "victim" }`. | **Whitelist** allowed fields explicitly via `zod` parsed output (`const { title, status } = parsed.data`). |
| **CORS Misconfiguration** | Setting `Access-Control-Allow-Origin: *` with `credentials: true` or reflecting arbitrary `Origin` headers lets malicious sites read authenticated responses. | Maintain an explicit **CORS origin allowlist** via `cors({ origin: [...], credentials: true })`. |
| **Clickjacking, MIME Sniffing & MITM** | Missing security headers or unencrypted HTTP lets attackers frame your app, sniff traffic, or execute scripts. | Use **`helmet`** (`X-Frame-Options`, `X-Content-Type-Options`, `HSTS`, `CSP`); enforce **HTTPS/TLS** in production. |
| **Payload / ReDoS / Resource Exhaustion** | Huge JSON bodies (`100MB`), `limit=999999` pagination, or catastrophic backtracking regexes crash or freeze the Node event loop. | Cap body size (`express.json({ limit: '10kb' })`); enforce `limit <= 100` on pagination; use safe regexes; apply **rate limiting** per IP and per user. |
| **Sensitive Data & Stack Trace Exposure** | Returning `passwordHash`, internal tokens, or full stack traces in `500` errors gives attackers a blueprint of your system. | Strip sensitive fields via **DTOs / projections**; return generic error messages in production while logging full details server-side. |

### 2.2 Reliability & Fault Tolerance

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Inconsistent / Unhandled Errors** | Uncaught async errors crash the Node process or hang the HTTP request forever without sending a response. | **Centralized error-handling middleware**; distinguish **operational errors** (expected `4xx`) vs. **programmer errors** (bugs); return consistent JSON `{ code, message, requestId }`. |
| **Hanging Requests & Cascading Failures** | A slow downstream API or hung DB query ties up all server sockets until the whole service becomes unresponsive. | Set **HTTP request timeouts**, **DB operation timeouts** (`maxTimeMS` in MongoDB), and use a **Circuit Breaker** for external HTTP calls. |
| **Duplicate Writes on Network Retries** | Client retries a `POST` after a timeout, creating two identical tasks or charging a user twice. | Support **`Idempotency-Key` headers**: store key → response in Redis with a TTL and return the cached response on duplicate retries. |
| **Zero-Visibility Failures & Abrupt Restarts** | Server restarts mid-request, dropping active users, and logs are plain `console.log` strings impossible to filter. | Implement `GET /health` (liveness) & `GET /ready` (DB/Redis connectivity); **Graceful Shutdown** on `SIGINT`/`SIGTERM` (stop accepting new requests, drain active ones, close DB pool); **structured JSON logging (`pino`)** with correlation `requestId`. |

### 2.3 Performance & Efficiency

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Blocking the Node.js Event Loop** | Heavy synchronous CPU work (large JSON parsing, crypto, image processing, sync loops) blocks all other concurrent users. | Keep all I/O async; offload heavy CPU tasks to **Worker Threads** or **background job queues**. |
| **Bloated Payloads & Repeated Transfers** | Sending huge uncompressed JSON documents wastes bandwidth and slows down mobile/slow clients. | Enable **Gzip / Brotli compression** (`compression` middleware); return lean DTOs; use HTTP **`ETag`** & **`Cache-Control`** (`304 Not Modified`). |
| **Unbounded List Endpoints** | `GET /api/tasks` returning all documents in the collection spikes memory, serialization time, and network latency. | Enforce mandatory **pagination** (prefer **cursor-based pagination** over large `skip()` offsets). |

### 2.4 Scalability & Multi-User Concurrency

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Stateful Server Bottleneck** | Storing sessions, rate-limit counters, or caches in Node.js memory (`Map`/variables) breaks when you run 2+ server instances behind a load balancer. | Keep API servers **100% stateless**. Externalize sessions, rate limits, and cache to **Redis**, and persistent data to **MongoDB**. |
| **Hot Read Bottlenecks** | Thousands of users repeatedly read the same data, hammering the database CPU. | **Cache-Aside (Lazy Loading)** in **Redis** with TTLs; **invalidate** cache keys on `PATCH`/`DELETE`; prevent **Cache Stampede** with locks/single-flight. |
| **Burst Traffic Overloading API** | A spike in traffic or abusive bot starves legitimate users of CPU and DB connections. | **Distributed Rate Limiting** (Sliding Window / Token Bucket in Redis) + **Load Shedding** (`429 Too Many Requests` / `503 Service Unavailable`). |
| **Slow Synchronous Side Effects** | Sending emails, generating PDFs, or writing analytics/audit logs inside the `POST /api/tasks` request slows down the user's response. | Offload non-critical work to a **Message Queue (`BullMQ` + Redis)** processed by background workers. |
| **Single-Instance Ceiling** | One Node.js process only uses 1 CPU core. | Run multiple stateless instances behind a **Load Balancer (Nginx)** (via Docker Compose / PM2 / Kubernetes). |

---

## Division 3: Database (MongoDB)

### 3.1 Security & Vulnerabilities

| Issue / Attack | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **NoSQL Operator Injection** | Unsanitized `$gt`, `$ne`, `$where`, or `$regex` operators injected into queries bypass auth or dump collections. | Never pass raw user objects into `find()`/`update()`; validate primitive types (`string`, `number`) with `zod`; disable server-side JS execution (`$where`) where possible. |
| **Over-Privileged DB User** | Connecting the API with an Atlas admin/root user means an app compromise gives attackers full cluster drop/admin rights. | **Principle of Least Privilege**: create an application DB user with only `readWrite` on the specific database. |
| **Exposed DB Network & Unencrypted Traffic** | Leaving MongoDB port `27017` open to `0.0.0.0/0` or without TLS allows brute-force and traffic sniffing. | Use **IP Access Lists / VPC Peering** in MongoDB Atlas; enforce **TLS/SSL** connections (enabled by default with `mongodb+srv://`). |
| **Sensitive Fields Stored in Plaintext** | Storing plaintext passwords or unhashed refresh tokens in documents compromises all users if a backup or DB is leaked. | Hash passwords (`argon2`) and refresh tokens (`SHA-256`) before saving; never store raw secrets in documents. |

### 3.2 Reliability & Fault Tolerance

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Partial Writes / Inconsistent State** | Updating two related collections (e.g., creating a task + decrementing a user quota) fails halfway, leaving corrupt state. | Use **Multi-Document ACID Transactions** (`session.withTransaction()`), supported natively on MongoDB Atlas Replica Sets. |
| **Runaway Slow Queries** | One unindexed regex or aggregation query locks resources and degrades the entire cluster. | Set **`maxTimeMS()`** on queries so MongoDB aborts queries that exceed your latency budget. |
| **Data Loss on Single Node Failure** | Running a standalone DB with no replication loses data or causes downtime if the node crashes. | Use a **Replica Set** (automatic in MongoDB Atlas) with appropriate **Write Concern** (`w: "majority"`) and **Read Preference**. |

### 3.3 Performance & Efficiency

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **`COLLSCAN` (Full Collection Scans)** | Without an index, MongoDB reads every single document in a collection to find matches—fast on 100 docs, catastrophic on 100,000+ docs. | Create **Compound Indexes** matching your query + sort pattern (**ESR Rule: Equality, Sort, Range**, e.g., `{ userId: 1, status: 1, createdAt: -1 }`). Verify with **`.explain("executionStats")`** that `stage` is `IXSCAN`, not `COLLSCAN`. |
| **Fetching Full Documents (`SELECT *` equivalent)** | Returning huge documents when the API only needs 3 fields wastes disk I/O, RAM, and network bandwidth. | Use **Projections** (`.find(filter, { projection: { title: 1, status: 1, createdAt: 1 } })`) and `.lean()` (if using Mongoose) to skip heavy hydration. |
| **Slow Deep Offset Pagination (`.skip()`)** | `.skip(50000).limit(20)` forces MongoDB to scan and discard 50,000 index entries on every page. | Use **Cursor-Based (Keyset) Pagination** (`{ _id: { $lt: lastSeenId } }`) for constant $O(1)$ page-fetch performance. |
| **N+1 Query Problem** | Fetching 50 tasks and then running 50 separate `findOne` queries in a loop to get each user's details. | Batch lookups with **`$in`** or use **`$lookup`** aggregation (or denormalize small, rarely changing fields like `authorName`). |
| **Unbounded Document Growth (>16MB Limit)** | Pushing every user activity or comment into an array inside a `User` or `Task` document hits MongoDB's **16MB BSON limit** and causes constant document relocation on disk. | **Schema Design (Referencing vs. Embedding)**: keep unbounded one-to-many data (e.g., `user_activities`) in a separate collection referencing `userId` / `taskId`. |
| **Connection Exhaustion** | Opening a new connection per request or setting `maxPoolSize` too high across multiple API instances overwhelms MongoDB. | Reuse a single **Connection Pool** per API process and tune **`maxPoolSize`** based on `(DB connection limit) / (number of API instances)`. |

### 3.4 Scalability & Multi-User Concurrency

| Issue | What It Means | Concepts & How to Fix |
| :--- | :--- | :--- |
| **Lost Updates (Write-Write Race Condition)** | Two concurrent `PATCH` requests read `version: 1`, modify different fields, and both write—the second silently overwrites the first. | **Optimistic Concurrency Control**: include `version` in the filter: `findOneAndUpdate({ _id, userId, version }, { $set: updates, $inc: { version: 1 } })`. If `null` is returned, respond with `409 Conflict`. |
| **Read-Modify-Write Races on Counters** | Reading `count = 5` in JS, adding 1, and writing `6` loses increments under concurrent users. | Use **Atomic Operators** (`$inc`, `$push`, `$addToSet`) directly inside `updateOne` / `findOneAndUpdate`. |
| **Write/Read Bottleneck on One Primary** | High read traffic saturates the primary node's CPU/IOPS. | Offload heavy reads to **Redis Cache** first; use **Read Replicas** (`readPreference: "secondaryPreferred"`) for analytics/non-critical reads; **Sharding** (horizontal DB partitioning by shard key like `userId`) at massive scale. |

---

## Part 3: Environment Check (`.env`)

Your `.env` file in `F:\Upskill_Me\Advanced_API_Learning\.env` contains:
- `MONGODB_USERNAME`
- `MONGODB_PASSWORD`
- `MONGODB_URI` (`mongodb+srv://...` pointing to your MongoDB Atlas cluster)

**Important Notes for Your `.env` Setup:**
1. **Append a Database Name to `MONGODB_URI`:** Currently, your `MONGODB_URI` ends at `.mongodb.net` with no database name path. Without it, MongoDB defaults to the `test` database. Append `/advanced_api_learning?retryWrites=true&w=majority` (or pass `dbName` in your driver options).
2. **Protect `.env`:** Add `.env` to `.gitignore` immediately so credentials are never committed to version control.
3. **Atlas Advantage:** Because `mongodb+srv://` connects to a MongoDB Atlas Replica Set, **multi-document ACID transactions** work out of the box without needing extra local `--replSet` configuration.

---

## Part 4: Phase-Wise Execution Plan

Follow this loop in every phase: **Build → Try to Break It → Measure → Fix → Re-measure**.

### Phase 0: Workspace & Infrastructure Setup
- **Goal:** Reproducible project foundation.
- **Tasks:**
  - Initialize Node.js (`npm init -y`), install core packages (`express`, `mongodb` or `mongoose`, `dotenv`, `zod`), and add `.gitignore` (ignoring `node_modules/` and `.env`).
  - Validate `.env` variables at startup with `zod` (fail fast if `MONGODB_URI` or `JWT_SECRET` is missing).
  - Add Redis locally via Docker Compose (`redis:7-alpine`) for Phases 4–5.

### Phase 1: The 4-Endpoint CRUD Core + Minimal Frontend
- **Goal:** Clean layered architecture for 1 resource (`tasks`).
- **Build:**
  - `POST /api/tasks` (Create)
  - `GET /api/tasks` (List with pagination) & `GET /api/tasks/:id` (Read one)
  - `PATCH /api/tasks/:id` (Update)
  - `DELETE /api/tasks/:id` (Delete)
  - Structure: `routes/ → controllers/ → services/ → repositories/`
  - Build a minimal frontend (HTML/JS or React + Vite) calling these 4 endpoints.
- **Verify:** Write integration tests (`vitest` + `supertest`) for all 4 routes and error codes (`400`, `404`).

### Phase 2: Database Efficiency & Baseline Benchmarking
- **Goal:** See how MongoDB behaves at real scale.
- **Seed:** Insert **100,000+ task documents** into MongoDB.
- **Measure (Baseline):** Run `npx autocannon -c 100 -d 20 http://localhost:3000/api/tasks` and record **RPS** and **p50/p95/p99 latency**.
- **Optimize:**
  - Inspect slow queries with `.explain("executionStats")` (spot `COLLSCAN`).
  - Add compound indexes (e.g., `{ userId: 1, createdAt: -1 }`), projections, cursor pagination, and tune `maxPoolSize`.
  - **Re-measure** with `autocannon` and compare before vs. after.

### Phase 3: Security Hardening (Attack Your Own API)
- **Goal:** Eliminate OWASP API Top 10 & Frontend vulnerabilities.
- **Build:**
  - Add Auth (`POST /auth/register`, `/auth/login`, `/auth/refresh`) using `argon2` + `HttpOnly` refresh cookies + in-memory access JWT.
  - Add `zod` validation, `express-mongo-sanitize`, `helmet`, strict `cors`, ownership checks (`userId`), and CSRF protection.
- **Break & Verify:**
  - Test NoSQL injection (`{ "$ne": "" }`), IDOR (User A modifying User B's task), mass assignment (`{ "role": "admin" }`), and XSS payloads in task titles. Write automated tests asserting all attacks fail (`400`/`401`/`403`).

### Phase 4: Reliability & Concurrency Under Multi-User Load
- **Goal:** Make the API safe under network failures and simultaneous users.
- **Build:**
  - Add **Optimistic Locking** (`version` field) on `PATCH /api/tasks/:id` → return `409 Conflict` on stale edits; handle `409` in frontend.
  - Add **`Idempotency-Key`** support on `POST /api/tasks` (backed by Redis).
  - Add `pino` structured logging (`requestId`), `GET /health` & `GET /ready`, `maxTimeMS` DB timeouts, and graceful shutdown (`SIGTERM`/`SIGINT`).
- **Break & Verify:**
  - Use **k6** (or `pytest` + `asyncio`) to simulate concurrent users editing the same task and duplicate `POST` retries.

### Phase 5: Scaling, Caching & Rate Limiting
- **Goal:** Scale horizontally and protect the DB.
- **Build:**
  - **Redis Cache-Aside** on `GET /api/tasks/:id` + invalidation on `PATCH`/`DELETE`.
  - **Distributed Rate Limiter** in Redis (sliding window).
  - **Background Queue (`BullMQ` + Redis)** for `user_activities` audit logs so `POST`/`PATCH`/`DELETE` stay fast.
  - **Horizontal Scaling:** Run **3 stateless API instances** behind **Nginx** load balancer via Docker Compose.
- **Measure (Final Benchmark):**
  - Run `autocannon` and `k6` comparing **1 instance (no cache)** vs. **3 instances + Redis cache**.
  - Kill 1 API container mid-test to verify zero downtime and graceful handling.
