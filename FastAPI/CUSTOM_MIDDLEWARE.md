# FastAPI Custom Middlewares Guide 🛡️

Custom middlewares let you intercept **every incoming request** and **every outgoing response** across your entire API in one place—without repeating code in every route handler.

---

## 1. How `@app.middleware("http")` Works

```text
Incoming Request
       │
       ▼
  [ Custom Middleware: BEFORE call_next(request) ]
       │
       ▼
  await call_next(request)  ──►  [ Your FastAPI Route Handler ]
       │
       ▼
  [ Custom Middleware: AFTER call_next(request) ]
       │
       ▼
Outgoing Response
```

* Anything **before** `await call_next(request)` runs **before** your route (e.g., start timer, check API key, generate `request_id`).
* Anything **after** `await call_next(request)` runs **after** your route returns (e.g., add security headers, log status code & latency).

---

## 2. Example 1: Response Timing (`X-Process-Time`) & Request ID Logging

```python
import time
import uuid
from fastapi import FastAPI, Request

app = FastAPI()

@app.middleware("http")
async def timing_and_request_id_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    start = time.perf_counter()

    # Pass request down to the matching route
    response = await call_next(request)

    elapsed_ms = (time.perf_counter() - start) * 1000
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time"] = f"{elapsed_ms:.2f}ms"

    print(f"[{request_id}] {request.method} {request.url.path} -> {response.status_code} ({elapsed_ms:.2f}ms)")
    return response
```

---

## 3. Example 2: Security Headers Middleware (Helmet.js Equivalent)

In Node.js/Express you use `helmet()`. In FastAPI, a 6-line custom middleware adds the exact same browser protections:

```python
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response
```

---

## 4. Example 3: Early Return / Short-Circuiting (Blocking Requests)

If a middleware detects a bad request (e.g., maintenance mode or IP ban), return a `JSONResponse` directly **without** calling `call_next(request)`:

```python
import os
from fastapi.responses import JSONResponse

@app.middleware("http")
async def maintenance_mode_middleware(request: Request, call_next):
    if os.getenv("MAINTENANCE_MODE") == "true" and request.url.path != "/health":
        return JSONResponse(
            status_code=503,
            content={"detail": "Service temporarily in maintenance mode."},
        )
    return await call_next(request)
```

---

## 5. `Depends()` vs. Custom Middleware — Which Should You Use?

| Use Case | Use Custom Middleware | Use `Depends(...)` |
| :--- | :--- | :--- |
| **Applies globally to EVERY route** (timing, security headers, logging) | ✅ **Best** | Tedious to add to 30 routes |
| **Applies only to specific routes** (e.g. `require_admin`, `get_db`) | ❌ | ✅ **Best** |
| **Needs parsed Path/Query/Body schemas** | ❌ (Middleware sees raw request only) | ✅ **Best** |
| **Shows up in Swagger `/docs` security lock** | ❌ | ✅ **Best** |

---

## 6. Performance Note: `@app.middleware("http")` vs. Pure ASGI Middleware
* `@app.middleware("http")` uses Starlette's `BaseHTTPMiddleware` under the hood, which buffers streaming responses slightly and adds a tiny overhead.
* For **95% of apps** (timing, security headers, logging), `@app.middleware("http")` is clean and fast.
* For **ultra-high-throughput SSE/WebSocket streaming** with zero buffering, write a **pure ASGI middleware class** (`async def __call__(self, scope, receive, send)`).
