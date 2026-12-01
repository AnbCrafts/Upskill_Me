# FastAPI Mastery Cheat Sheet & Overview ⚡

**FastAPI** is a modern, high-performance Python web framework built on top of **Starlette** (ASGI web engine) and **Pydantic** (data validation). It is the industry-standard backend framework for **AI services, ML APIs, and high-concurrency Python microservices**.

---

## ⚡ FastAPI TL;DR

| Concept | What It Is | Why It Matters | Express.js Equivalent |
| :--- | :--- | :--- | :--- |
| **ASGI (`Uvicorn`)** | Asynchronous Server Gateway Interface supporting `async/await`, HTTP/2, SSE, and WebSockets. | Handles thousands of concurrent I/O requests without blocking. | Node.js HTTP server |
| **Pydantic** | Runtime type & schema validation using standard Python type hints. | Rejects invalid payloads (`422`) automatically and powers AI Structured Outputs. | TypeScript + Zod / Joi |
| **`Depends(...)`** | Built-in Dependency Injection system. | Cleanly shares DB sessions (`get_db`), auth/RBAC checks, and rate limits across routes. | Express Middleware (`req.user`) |
| **OpenAPI (`/docs`)** | Auto-generated interactive Swagger UI & ReDoc documentation. | Zero manual Swagger setup—test every endpoint in the browser immediately. | Manual `swagger-jsdoc` |
| **`async def` vs `def`** | Async routes run on the Event Loop; sync `def` routes auto-run in a threadpool. | Prevents sync DB/CPU calls from freezing the main Event Loop. | N/A (Node has 1 thread only) |

---

## 💡 Quick Rules of Thumb for FastAPI

1. **Never put blocking I/O inside `async def`:** If a function uses `time.sleep()`, sync `requests.get()`, or sync SQLAlchemy without `asyncio.to_thread()`, use **`def`** instead of `async def` so FastAPI runs it in a worker threadpool!
2. **Always use `Pydantic` `response_model`:** Prevents accidentally leaking sensitive DB fields (like `password_hash`) in API responses.
3. **Use `yield` in `Depends(get_db)`:** Guarantees database sessions always close (`finally: db.close()`), even if an endpoint crashes.
4. **Decouple heavy AI/GPU work:** Keep FastAPI AI workers separate from your main web server when running heavy FFmpeg, Whisper, or local PyTorch models.

---

## 📂 Learning Roadmap in This Folder

* **Start Here (Fundamentals, Comparisons & Setup):** [BASICS.md](./BASICS.md) — FastAPI vs. Node.js/Express (for AI), Monolith vs. Decoupled AI Microservice, FastAPI vs. Flask, Python-for-JS-Devs syntax (`BaseModel`, list comprehensions, slicing, `:`, `None = None`), & step-by-step setup commands.
* **Mastery & Internals:** [DETAILED_NOTES.md](./DETAILED_NOTES.md) — ASGI, `async def` vs `def` threadpool, Pydantic v2, `Depends` & `yield`, Auth/RBAC, **`create_engine` & SQLAlchemy keywords**, & **Microservices vs. MCP**.
* **Middleware & CORS:** [MIDDLEWARE_AND_CORS.md](./MIDDLEWARE_AND_CORS.md) — Browser CORS, `OPTIONS` preflight, `CORSMiddleware` (`allow_credentials`), `GZipMiddleware`, `TrustedHostMiddleware`, & Express comparison.
* **Custom Middlewares:** [CUSTOM_MIDDLEWARE.md](./CUSTOM_MIDDLEWARE.md) — `@app.middleware("http")`, `call_next`, `X-Process-Time`, security headers, short-circuiting, & `Depends()` vs. Middleware.
* **Background Tasks:** [BACKGROUND_TASKS.md](./BACKGROUND_TASKS.md) — `BackgroundTasks`, `202 Accepted` fire-and-forget, the `get_db()` session-closed gotcha, & `BackgroundTasks` vs. Redis/Celery queues.
* **SSE Streaming:** [SSE_STREAMING.md](./SSE_STREAMING.md) — `StreamingResponse` (`text/event-stream`), `data: ...\n\n` format, React `EventSource`, Nginx `X-Accel-Buffering: no`, & SSE vs. WebSockets.
* **Real-World Code & Scenarios:** [EXAMPLES.md](./EXAMPLES.md) — CRUD, Auth/RBAC, PostgreSQL integration, SSE progress streaming, chunked uploads, & Decoupled AI Microservice patterns.
* **Hands-On Practice:** [EXERCISE.md](./EXERCISE.md) — 6 progressive challenges (Beginner $\rightarrow$ Mastery) with solutions.
