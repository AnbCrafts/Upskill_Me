# FastAPI Middleware & CORS Guide 🌐

A **Middleware** is a function that sits between the client and your route handlers—running **before** every request reaches your endpoint and **after** your endpoint returns a response.

---

## 1. What Is CORS & Why Do Browsers Block Requests?

**CORS (Cross-Origin Resource Sharing)** is a browser security rule. If your React frontend runs on `http://localhost:3000` (or `https://app.vercel.app`) and tries to call your FastAPI backend on `http://127.0.0.1:8000` (or `https://api.myapp.com`), the browser considers them **different origins** (different port or domain) and **blocks the response** unless FastAPI explicitly permits it via CORS headers.

> **Important:** Postman, `curl`, and server-to-server calls ignore CORS. **Only web browsers enforce CORS.**

### How Preflight (`OPTIONS`) Requests Work
For non-simple requests (like `POST` with `application/json`, `PUT`, `DELETE`, or custom headers like `Authorization` / `X-API-Key`), the browser automatically sends an **`OPTIONS` preflight request** first:
1. Browser $\rightarrow$ FastAPI: `OPTIONS /products` *(Asking: "Am I allowed to send `POST` with `Content-Type: application/json`?")*
2. `CORSMiddleware` $\rightarrow$ Browser: `200 OK` with `Access-Control-Allow-Origin: http://localhost:3000`
3. Browser $\rightarrow$ FastAPI: Sends the actual `POST /products` request!

---

## 2. Configuring `CORSMiddleware` in FastAPI

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "https://your-production-frontend.vercel.app",
    ],
    allow_credentials=True,     # Required for HttpOnly cookies & Auth headers!
    allow_methods=["*"],        # Allows GET, POST, PUT, PATCH, DELETE, OPTIONS
    allow_headers=["*"],        # Allows Authorization, Content-Type, X-API-Key, etc.
)
```

### ⚠️ The #1 CORS Bug in Production (`allow_origins=["*"]` + `allow_credentials=True`)
* If `allow_credentials=True` (needed for cookies / JWT auth), **you CANNOT set `allow_origins=["*"]`**! Browsers strictly reject wildcard `*` when credentials are enabled.
* Always list **explicit origins** (e.g., read from a `CORS_ORIGINS` env variable).

---

## 3. Express.js vs. FastAPI Middleware Comparison

| Feature | Express.js | FastAPI |
| :--- | :--- | :--- |
| **CORS Setup** | `app.use(cors({ origin: '...', credentials: true }))` | `app.add_middleware(CORSMiddleware, allow_origins=[...], allow_credentials=True)` |
| **GZip Compression** | `app.use(compression())` | `app.add_middleware(GZipMiddleware, minimum_size=1000)` |
| **Allowed Hosts** | Custom check / Helmet | `app.add_middleware(TrustedHostMiddleware, allowed_hosts=["api.myapp.com"])` |
| **HTTPS Redirect** | Proxy / custom middleware | `app.add_middleware(HTTPSRedirectMiddleware)` |

---

## 4. Other Built-In FastAPI Middlewares

```python
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

# 1. Compress responses larger than 1 KB (1000 bytes) automatically
app.add_middleware(GZipMiddleware, minimum_size=1000)

# 2. Reject requests with spoofed Host headers (HTTP Host Header attacks)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["localhost", "127.0.0.1", "api.yourdomain.com"],
)
```

### Middleware Execution Order (LIFO — Onion Model)
When you call `app.add_middleware(...)` multiple times, the **last** middleware added runs **first** on the incoming request (wrapping everything inside it like layers of an onion). Always add **`CORSMiddleware` last** (or near the outside) so even error responses from inner middlewares get proper CORS headers!
