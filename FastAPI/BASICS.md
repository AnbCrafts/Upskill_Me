# FastAPI Basics: Why FastAPI for AI, Architecture Choices & Python-to-JS Guide 📘

FastAPI combines **Python's AI/ML ecosystem** with **Node.js-level async I/O speed** and **automatic TypeScript-like validation**.

---

## 1. Comparison 1: FastAPI vs. Node.js (Express) — Especially for AI Services

Node.js is great for general CRUD APIs and WebSocket apps (`Socket.io`), **but FastAPI wins decisively for AI services** for 5 concrete reasons:

| Factor | Node.js / Express | FastAPI (Python) |
| :--- | :--- | :--- |
| **AI & ML Ecosystem** | Secondary ports; many ML libraries don't exist in JS. | **Python-first:** `PyTorch`, `Whisper`, `HuggingFace`, `LangChain`, `NumPy`, `SciPy`, `google-genai`, and `groq` launch here first. |
| **Local GPU / Model Inference** | Cannot run CUDA/PyTorch models natively (must spawn Python subprocesses anyway). | Native **CUDA / PyTorch / ONNX** inference directly inside the same process. |
| **Structured LLM Outputs (Pydantic)** | Requires external libs (`Zod`) wired manually. | **Pydantic** is built into FastAPI *and* natively accepted by Gemini/OpenAI/Groq SDKs to enforce strict JSON schemas from LLMs. |
| **CPU / Heavy Processing** | **Single-threaded Event Loop:** heavy audio, math, or JSON parsing freezes *all* other users. | Supports `async def` for fast LLM network calls **plus** `def` threadpools / `asyncio.to_thread()` / worker processes for CPU work. |
| **API Documentation** | Must write Swagger/OpenAPI YAML manually. | Auto-generates interactive **Swagger UI (`/docs`)** and **ReDoc (`/redoc`)** directly from your code. |

### When to Choose Which?
* **Choose Node.js/Express:** Simple REST CRUD, real-time chat (`Socket.io`), or lightweight SaaS where you only forward basic text prompts to OpenAI/Gemini APIs.
* **Choose FastAPI:** Audio/video AI processing (`ffmpeg`, Whisper), RAG pipelines (`pgvector`, embeddings), multi-agent workflows, custom ML inference, or Python-heavy backends.

---

## 2. Comparison 2: Monolith (Together) vs. Decoupled AI Microservice Architecture

Should your AI engine live inside your main backend server, or run as a separate microservice?

| Dimension | Option A: Together (Modular Monolith) | Option B: Decoupled AI Microservice |
| :--- | :--- | :--- |
| **Best Stage / Workload** | MVP stage, 1–2 devs, cloud API calls only, light traffic. | Production scale, heavy audio/video (`ffmpeg`), local GPU models, or mixed stack (Node.js main + FastAPI AI). |
| **Hardware Cost** | Must pay for GPU / High-RAM for the *entire* backend. | **Cost Isolation:** Main API runs on a cheap 1–2 vCPU node; AI service runs on dedicated GPU/High-RAM (or scales to zero on Modal/Cloud Run). |
| **Fault Isolation** | If an AI job hits OOM (Out of Memory), the whole API (logins, dashboards) crashes. | If an AI worker crashes, the main web API stays **100% online** (`200 OK`). |
| **Scaling** | Must scale everything together. | Scale AI workers independently during traffic spikes. |
| **Complexity** | Simple (1 repo, 1 deploy, zero network hops). | Requires shared storage (S3 / R2), a job queue (Redis / SQS), and shared PostgreSQL. |

### Production Decoupled Architecture Blueprint

```text
  [ React Frontend ]
          │
          ▼
┌───────────────────────────────┐        Job Message        ┌──────────────────────┐
│   Main Backend (Node/FastAPI) │ ────────────────────────► │  Queue (Redis / SQS) │
│   Cheap 1-2 vCPU Server       │                           └──────────┬───────────┘
│  - Auth, RBAC, CRUD, SSE      │                                      │
└───────────────┬───────────────┘                                      ▼
                │                                           ┌──────────────────────┐
                │  Upload Media (URL/Key)                   │  FastAPI AI Service  │
                ▼                                           │  GPU / High-RAM Node │
        ┌───────────────┐                                   │  - FFmpeg / Whisper  │
        │  S3 / R2      │ ◄────────── Read Media ───────────│  - Gemini / Groq     │
        └───────────────┘                                   └──────────┬───────────┘
                                                                       │
                                                                       ▼
                                                            ┌──────────────────────┐
                                                            │      PostgreSQL      │
                                                            └──────────────────────┘
```

> **Golden Rule for Decoupled Services:** **Never pass huge audio/video binaries over HTTP between your main backend and AI service.** Upload the file once to **S3 / Cloudflare R2**, send only the lightweight `file_key` + `job_id` to the AI service via Redis/HTTP, and let the AI service write results back to **PostgreSQL**.

---

## 3. Python-for-JS/TS-Developers Cheat Sheet

If you already know JavaScript/TypeScript, you already understand 80% of FastAPI's syntax:

| Concept | JavaScript / TypeScript | Python (FastAPI) |
| :--- | :--- | :--- |
| **Package Manager** | `npm install express` / `package.json` | `pip install fastapi uvicorn` / `requirements.txt` |
| **Virtual Env** | `node_modules/` (automatic per folder) | `python -m venv .venv` (isolate dependencies per project) |
| **Type Hints** | `function add(a: number, b: number): number` | `def add(a: int, b: int) -> int:` |
| **Optional / Nullable** | `string \| null` | `Optional[str] = None` (or `str \| None = None`) |
| **Async / Await** | `async function fetch() { await ... }` | `async def fetch(): await ...` |
| **Object / Dictionary** | `{ name: "Anubhaw", age: 22 }` | `{"name": "Anubhaw", "age": 22}` |
| **Schema Validation** | `const UserSchema = z.object({ ... })` | `class UserSchema(BaseModel): ...` |
| **Decorators / Routes** | `app.get("/health", handler)` | `@app.get("/health")`<br>`def handler(): ...` |

---

## 4. Comparison 3: FastAPI vs. Flask

| Feature | Flask *(2010)* | FastAPI *(2018)* |
| :--- | :--- | :--- |
| **Server Protocol** | **WSGI** (Synchronous — 1 request per thread; blocks while waiting on DB/AI APIs). | **ASGI** (Asynchronous — `async/await`, high concurrency, native SSE & WebSockets). |
| **Validation** | None built-in (must manually check `request.json` or install Marshmallow). | **Pydantic built-in** (automatic validation + `422` error formatting). |
| **API Docs (Swagger)** | Must install extra plugins (`flasgger`) and write YAML comments. | **Auto-generated `/docs` & `/redoc`** out of the box. |
| **Speed** | Slower for I/O-bound workloads (AI APIs, microservices). | **2x–4x faster** on async I/O; comparable to Node.js / Go. |
| **Best Use Case** | Simple legacy web apps, server-rendered HTML (Jinja2), quick prototypes. | **Modern REST APIs, AI/ML microservices, real-time streaming.** |

---

## 5. Key Python & FastAPI Syntax Explained (For JS/TS Devs)

1. **`BaseModel` (Pydantic):**
   * Like a **TypeScript `interface` + `Zod` validation** combined. Unlike TypeScript (which disappears at compile time), `BaseModel` validates real JSON at runtime and rejects bad data with `422`.
2. **List Comprehension (`[p for p in items if ...]`):**
   * Python's shorthand for JS `.filter()`:
   ```python
   # Python:
   items = [p for p in items if p["category"].lower() == category.lower()]
   # JS Equivalent:
   # items = items.filter(p => p.category.toLowerCase() === category.toLowerCase());
   ```
3. **List Slicing (`items[:limit]`):**
   * Identical to JS `items.slice(0, limit)`.
   * `items[1:3]` $\rightarrow$ `items.slice(1, 3)` | `items[-1]` $\rightarrow$ last element.
4. **All 4 Meanings of `:` in Python:**
   * `limit: int = 10` $\rightarrow$ **Type hint** (`limit` is an `int`)
   * `items[:limit]` $\rightarrow$ **Slice** (from index `0` up to `limit`)
   * `def health():` / `if x:` $\rightarrow$ **Starts a code block** (replaces `{ }` in JS)
   * `{"id": 1}` $\rightarrow$ **Dictionary key-value separator**
5. **What `category: str | None = None` Means:**
   * Split around `=`:
     * Before `=` (`category: str | None`) = **Type** (`string` or `null`).
     * After `=` (`= None`) = **Default value** if not passed in the URL query string.

---

## 6. Step-by-Step Project Setup & Commands (Windows PowerShell)

### Step 1: Create & Activate Virtual Environment (`.venv`)
```powershell
mkdir fastapi_practice && cd fastapi_practice
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
*(If Windows blocks `Activate.ps1`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then re-run `.\.venv\Scripts\Activate.ps1`.)*

### Step 2: Create `requirements.txt` & Install
```text
fastapi
uvicorn[standard]
python-dotenv
sqlalchemy
psycopg[binary]
```
```powershell
pip install -r requirements.txt
```

### Step 3: Create `main.py` & Run
```python
from fastapi import FastAPI

app = FastAPI(title="My First FastAPI Service")

@app.get("/")
def root():
    return {"message": "Welcome to FastAPI!", "docs": "/docs"}

@app.get("/health")
def health_check():
    return {"status": "healthy", "engine": "FastAPI"}

@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "query": q}
```

```powershell
uvicorn main:app --reload --port 8000
```
* Open **`http://127.0.0.1:8000/docs`** $\rightarrow$ Interactive Swagger UI is generated automatically!
* Note: Visiting `http://127.0.0.1:8000/` without a `@app.get("/")` route returns `404 Not Found` (which is normal until you define `/`).
* Calling `/items/abc` automatically returns `422 Unprocessable Entity` because `item_id: int` failed runtime validation.
