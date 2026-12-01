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

## 8. FastAPI + PostgreSQL Production Best Practices

1. **Configure SQLAlchemy Pool for Postgres:**
   ```python
   engine = create_engine(
       DATABASE_URL,
       pool_size=20,          # Warm persistent connections
       max_overflow=30,       # Burst capacity under spikes
       pool_timeout=30,       # Wait max 30s before raising timeout
       pool_recycle=1800,     # Refresh stale connections every 30m
       pool_pre_ping=True,    # Verify connection is alive before query
   )
   ```
2. **Cache Expensive Health Checks (`Stampede-Safe TTL Cache`):**
   * Never run a heavy remote SQL query on every `/api/health` load-balancer ping! Cache the DB probe result in memory for 15 seconds guarded by an `asyncio.Lock()` so 50+ concurrent health pings return in `<5ms` without stampeding the database.
3. **Production Server Command:**
   * Dev: `uvicorn main:app --reload` *(single process)*
   * Production: `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4` *(or `gunicorn -k uvicorn.workers.UvicornWorker` on Linux)*.
