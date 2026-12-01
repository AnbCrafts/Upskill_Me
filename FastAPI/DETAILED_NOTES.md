# FastAPI Mastery: Internals, Concurrency, Pydantic & Production Patterns 🧠

This guide covers the core internals that separate beginner FastAPI tutorials from production-grade backend & AI engineering.

---

## 1. ASGI vs. WSGI (Why FastAPI Is Fast)

* **WSGI** *(Flask, Django traditional)*: Synchronous **1 request per worker thread**. If a request waits 3 seconds for an AI API response, that thread sits completely idle.
* **ASGI** *(FastAPI via **Starlette** + **Uvicorn**)*: Asynchronous event-loop server. While Request A waits on Gemini/OpenAI or PostgreSQL, the event loop immediately serves Requests B, C, D... on the same thread—plus natively supports **Server-Sent Events (SSE)** and **WebSockets**.

---

## 2. `async def` vs. `def` (The #1 FastAPI Concurrency Trap!)

This is one of the **most important FastAPI interview questions**:

| Route Signature | Where FastAPI Runs It | When to Use |
| :--- | :--- | :--- |
| **`async def`** | Directly on the **main Event Loop** (single thread). | Only when using `await` with **true async libraries** (`httpx.AsyncClient`, `asyncpg`, `asyncio.sleep`). |
| **`def` (sync)** | Automatically offloaded to **AnyIO's Threadpool** (default 40 threads). | When using **sync libraries** (`psycopg` sync SQLAlchemy, `requests`, `ffmpeg`, CPU work, `time.sleep`). |

### ⚠️ The Fatal Mistake
```python
# ❌ BAD: Blocks the ENTIRE Event Loop! Every other user freezes!
@app.get("/slow")
async def bad_route():
    time.sleep(5)   # Synchronous blocking call inside async def!
    return {"ok": True}

# ✅ GOOD Option 1: Use plain `def` (FastAPI runs it safely in a worker thread)
@app.get("/good-sync")
def good_sync_route():
    time.sleep(5)
    return {"ok": True}

# ✅ GOOD Option 2: Use `asyncio.to_thread` inside `async def`
@app.get("/good-async")
async def good_async_route():
    await asyncio.to_thread(time.sleep, 5)
    return {"ok": True}
```

---

## 3. Pydantic v2 (Validation, Serialization & AI Schemas)

Pydantic is written in **Rust** under the hood (Pydantic v2), making it up to 20x faster than v1.

* **Request Validation:** Automatically parses JSON, casts types (`"42"` $\rightarrow$ `42`), and returns structured `422 Unprocessable Entity` errors if invalid.
* **`Field(...)` Constraints:** Enforce min/max length, regex, and numeric bounds (`gt=0`, `le=100`).
* **`response_model`:** Filters outgoing data so internal fields (e.g., `password_hash`, `internal_notes`) are **never leaked** to the client.
* **AI Structured Outputs:** Pass a Pydantic `BaseModel` directly to `google-genai` or `openai` SDKs so the LLM is **forced** to return valid, type-safe JSON matching your schema.

---

## 4. Dependency Injection (`Depends`) & `yield` Cleanup

In Express.js, you attach data onto `req.user` via middleware chains. In FastAPI, **`Depends()`** makes dependencies **explicit, typed, reusable, and auto-documented in Swagger**:

1. **Nested Dependencies:** `require_admin` can `Depends(get_current_user)`, which itself `Depends(get_db)`.
2. **Request-Level Caching:** If 3 dependencies in the same request all call `Depends(get_db)`, FastAPI runs `get_db()` **only once** per request and reuses the result!
3. **`yield` Dependencies (Guaranteed Cleanup):**
   ```python
   def get_db():
       db = SessionLocal()
       try:
           yield db        # Passed into your route handler
       finally:
           db.close()      # ALWAYS runs after response, even on exceptions!
   ```

---

## 5. Middleware, CORS & Lifespan Events

* **CORS (`CORSMiddleware`):** Required when your React/Vite frontend (`localhost:3000` or `vercel.app`) calls your FastAPI backend (`localhost:8000` or `run.app`) with cookies (`allow_credentials=True` requires explicit origins—never `["*"]`!).
* **Custom HTTP Middleware (`@app.middleware("http")`):** Runs before & after every request—ideal for adding security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`), request IDs, or response timing (`X-Process-Time`).
* **`lifespan` Context Manager:** Replaces older `@app.on_event("startup")` — runs once on server boot (e.g., recover orphaned jobs, warm up caches) and once on shutdown.

---

## 6. Auth, Cookies & Multi-Tenant RBAC

* **HttpOnly Cookies vs `Authorization: Bearer`:**
  * Store JWTs in **`HttpOnly; SameSite=Lax; Secure`** cookies for browser SPAs (protects against XSS token theft).
  * Also accept `Authorization: Bearer <token>` headers for mobile apps, CLI scripts, and service-to-service calls.
* **Clean RBAC Pattern:**
  * `get_current_user` $\rightarrow$ verifies JWT, returns `AuthUser(user_id, org_id, role)` or raises `401`.
  * `require_admin` $\rightarrow$ calls `Depends(get_current_user)`, checks `user.role == "ADMIN"` or raises `403`.

---

## 7. Background Tasks, SSE Streaming & File Uploads

| Pattern | How FastAPI Does It | Best Use Case |
| :--- | :--- | :--- |
| **`BackgroundTasks`** | Runs a lightweight function *after* returning HTTP `202` / `200` to the user. | Sending welcome emails, logging webhooks. *(Not for heavy 10-min AI jobs—use Redis/Celery/Worker for those!)* |
| **SSE (`StreamingResponse`)** | Yields `data: {...}\n\n` chunks with `media_type="text/event-stream"`. | Streaming LLM tokens word-by-word or live job progress `%` to React `EventSource`. |
| **Byte-Range Streaming** | Reads `Range: bytes=0-1048575` header and returns `206 Partial Content`. | Seeking inside 500 MB audio/video files without downloading the full file. |
| **`UploadFile` / Raw Body** | Uses SpooledTemporaryFile (memory up to threshold, then disk). | Chunked 5 MB resumable uploads (`await request.body()`). |

---

## 8. FastAPI + PostgreSQL Deep Dive (Keywords, Pooling & URLs)

### `create_engine(...)` Parameters Explained
```python
engine = create_engine(
    DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
    pool_recycle=1800,
)
```

| Parameter | What It Does | Why & When to Use It |
| :--- | :--- | :--- |
| **`DATABASE_URL`** | Connection string (driver, user, password, host, port, DB name). | Points SQLAlchemy to your local or cloud Postgres instance. |
| **`pool_size=10`** | Keeps **10 warm, persistent connections** open in memory for reuse. | Avoids paying TCP + SSL handshake cost (~300ms+ on cloud) on every HTTP request. |
| **`max_overflow=20`** | Allows up to **20 extra temporary burst connections** (max 30 total) when all 10 are busy, closing them after the spike. | Handles sudden traffic bursts without wasting permanent Postgres RAM when idle. |
| **`pool_pre_ping=True`** | Sends a tiny liveness check before reusing a pooled connection; reconnects silently if dead. | Essential for cloud DBs (Neon, RDS, Supabase) that drop idle connections—prevents random `SSL connection closed` errors. |
| **`pool_recycle=1800`** | Recycles connections older than **1800 seconds (30 min)**. | Prevents cloud firewalls/load balancers from killing stale sockets mid-query. |

### How This Compares to `mongoose.connect(MONGO_URL)` in Node.js
* `mongoose.connect()` actually creates a hidden connection pool too (default `maxPoolSize: 100`).
* **Why Postgres needs explicit pool tuning more than MongoDB:** PostgreSQL spawns **1 OS process per connection** (~5–10 MB RAM each), and cloud Postgres tiers enforce strict `max_connections` limits. Tuning `pool_size` + `pool_pre_ping` keeps your app fast and prevents connection exhaustion.

### SQLAlchemy Session & Query Keywords Explained
| Code / Keyword | Meaning |
| :--- | :--- |
| **`SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)`** | Session factory. `autocommit=False` wraps writes in safe ACID transactions until `db.commit()`. `autoflush=False` prevents partial SQL writes mid-function. |
| **`yield db`** *(in `get_db`)* | Passes a session to your route, pauses until the response finishes, then **always** runs `finally: db.close()` to return the connection to the pool. |
| **`text("SELECT ...")`** | Required in SQLAlchemy 2.0 for raw SQL strings; pair with `:param` bindings (`{"cat": category}`) to prevent **SQL injection**. |
| **`.mappings()`** | Converts raw result tuples `(1, 'Keyboard', 4999)` into **key-value dictionaries** (`{"id": 1, "name": "Keyboard"}`) for direct JSON serialization. |
| **`.all()` / `.first()`** | `.all()` returns a list of all matching rows; `.first()` returns the first row (or `None`). |
| **`db.commit()`** | Permanently commits an `INSERT`, `UPDATE`, or `DELETE` transaction (`SELECT` queries don't need it). |

### Where to Get Your PostgreSQL `DATABASE_URL`
* **Local PostgreSQL:**
  ```env
  DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/postgres_mastery
  ```
  *(Use port `5432` for default Postgres, or `5434` if running a secondary instance. URL-encode special characters in passwords like `@` $\rightarrow$ `%40`.)*
* **Neon:** Console $\rightarrow$ Connection Details $\rightarrow$ Copy **Pooled connection** URI *(replace `postgresql://` with `postgresql+psycopg://`)*.
* **Supabase:** Project Settings $\rightarrow$ Database $\rightarrow$ Connection String (URI).
* **Render / Railway:** Postgres Service $\rightarrow$ Connect / Variables $\rightarrow$ Copy `DATABASE_URL`.

### Health Check & Production Run Tips
1. **Cache Expensive Health Checks (`Stampede-Safe TTL Cache`):** Never run a remote SQL query on every `/api/health` ping! Cache the DB probe in memory for 15s guarded by `asyncio.Lock()` so concurrent pings return in `<5ms`.
2. **Production Server Command:**
   * Dev: `uvicorn main:app --reload` *(single process)*
   * Production: `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4` *(or `gunicorn -k uvicorn.workers.UvicornWorker` on Linux)*.

---

## 9. Microservices vs. MCP (Model Context Protocol)

| Concept | What It Is | When You Need It |
| :--- | :--- | :--- |
| **Microservice** | Splitting a monolith into **independent backend services** (e.g., Node.js Auth/Orders Service + FastAPI AI Service) talking via HTTP/gRPC/Queues. | Production scale, mixed language stacks, or isolating GPU/High-RAM AI workloads from your main web API. |
| **MCP (Model Context Protocol)** | **"USB-C for AI"** — a standardized JSON-RPC 2.0 protocol (`stdio` or HTTP/SSE) exposing **Tools**, **Resources**, and **Prompts** so **AI Agents / IDEs** (Cursor, Claude) can discover & call external systems. | **Only** when an autonomous AI model/agent needs to *discover and decide* which tools to call (DBs, GitHub, Slack, local files). |

> **Important Distinction:** Normal backend AI apps (like *upload audio $\rightarrow$ call Gemini $\rightarrow$ save to Postgres*) **do NOT need MCP** — your FastAPI code talks directly to PostgreSQL via SQLAlchemy and directly to the LLM SDK. MCP is for **agentic tool-use**.
