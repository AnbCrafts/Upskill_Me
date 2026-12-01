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

## 4. Your First FastAPI App (5 Lines)

### Setup & Install
```bash
mkdir fastapi_practice && cd fastapi_practice
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Mac/Linux:          source .venv/bin/activate

pip install fastapi uvicorn[standard] pydantic
```

### `main.py`
```python
from fastapi import FastAPI

app = FastAPI(title="My First FastAPI Service")

@app.get("/health")
def health_check():
    return {"status": "healthy", "engine": "FastAPI"}

@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "query": q}
```

### Run & Inspect Swagger UI
```bash
uvicorn main:app --reload --port 8000
```
* Open **`http://127.0.0.1:8000/docs`** $\rightarrow$ Interactive Swagger UI is generated automatically!
* Notice: Calling `/items/abc` automatically returns `422 Unprocessable Entity` because `item_id: int` failed runtime validation.
