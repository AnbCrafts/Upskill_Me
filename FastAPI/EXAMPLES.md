# FastAPI Production Examples & Real-World Patterns 🛠️

Practical, copy-paste-ready FastAPI patterns for validation, PostgreSQL integration, RBAC, SSE streaming, stampede-safe health checks, and decoupled AI microservices.

---

## Example 1: Pydantic v2 Schemas & Strict `response_model`
**Goal:** Validate incoming JSON automatically and strip sensitive fields from responses.

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr, Field

app = FastAPI()

class UserCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: str = Field(pattern=r"^[^@]+@[^@]+\.[^@]+$")
    password: str = Field(min_length=8)

class UserPublicResponse(BaseModel):
    id: int
    full_name: str
    email: str
    # Notice: password_hash is NOT listed here -> FastAPI strips it automatically!

@app.post("/api/users", response_model=UserPublicResponse, status_code=201)
def create_user(payload: UserCreateRequest):
    fake_db_record = {
        "id": 1,
        "full_name": payload.full_name,
        "email": payload.email,
        "password_hash": "scrypt$secret_hash_never_exposed",
    }
    return fake_db_record
```

---

## Example 2: Connecting FastAPI to PostgreSQL (`Depends(get_db)`)
**Goal:** Connect cleanly to your local **`postgres_mastery`** database using SQLAlchemy pooling and guaranteed session cleanup.

```python
import os
from fastapi import FastAPI, Depends
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:your_password@localhost:5432/postgres_mastery"
)

engine = create_engine(
    DATABASE_URL,
    pool_size=20,
    max_overflow=30,
    pool_timeout=30,
    pool_recycle=1800,
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

app = FastAPI()

@app.get("/api/products")
def list_products(category: str | None = None, db: Session = Depends(get_db)):
    if category:
        rows = db.execute(
            text("SELECT id, name, price, stock FROM products WHERE category = :cat"),
            {"cat": category},
        ).mappings().all()
    else:
        rows = db.execute(
            text("SELECT id, name, price, stock FROM products ORDER BY id")
        ).mappings().all()
    return {"items": list(rows)}
```

---

## Example 3: Dependency Injection Auth & RBAC (`ADMIN` vs `MEMBER`)
**Goal:** Enforce authentication and admin permissions declaratively on any route.

```python
from dataclasses import dataclass
from fastapi import FastAPI, Depends, HTTPException, Request

@dataclass
class AuthUser:
    user_id: str
    org_id: str
    role: str  # "ADMIN" | "MEMBER"

def get_current_user(request: Request) -> AuthUser:
    token = request.cookies.get("auth_token") or request.headers.get("authorization", "")
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required.")
    # In production: verify JWT signature and decode user_id, org_id, role
    return AuthUser(user_id="u-1", org_id="org-1", role="ADMIN")

def require_admin(user: AuthUser = Depends(get_current_user)) -> AuthUser:
    if user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin privileges required.")
    return user

app = FastAPI()

@app.get("/api/profile")
def my_profile(user: AuthUser = Depends(get_current_user)):
    return {"userId": user.user_id, "role": user.role}

@app.delete("/api/admin/cache")
def purge_cache(admin: AuthUser = Depends(require_admin)):
    return {"status": "purged", "by": admin.user_id}
```

---

## Example 4: Stampede-Safe Async Health Check (`asyncio.Lock` + TTL Cache)
**Goal:** Keep `/api/health` responding in `<5ms` under 50+ concurrent pings without hammering PostgreSQL on every request.

```python
import asyncio
import time
from fastapi import FastAPI
from sqlalchemy import text

app = FastAPI()
_HEALTH_CACHE = {"ok": True, "checked_at": 0.0}
_HEALTH_TTL = 15.0
_HEALTH_LOCK = asyncio.Lock()

async def check_db_cached() -> bool:
    now = time.monotonic()
    if now - _HEALTH_CACHE["checked_at"] < _HEALTH_TTL:
        return _HEALTH_CACHE["ok"]

    if _HEALTH_LOCK.locked():
        return _HEALTH_CACHE["ok"]  # Serve stale status while 1 probe refreshes

    async with _HEALTH_LOCK:
        if time.monotonic() - _HEALTH_CACHE["checked_at"] < _HEALTH_TTL:
            return _HEALTH_CACHE["ok"]

        def _probe():
            # Run sync DB check in worker thread so Event Loop never blocks
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return True

        try:
            ok = await asyncio.to_thread(_probe)
        except Exception:
            ok = False

        _HEALTH_CACHE["ok"] = ok
        _HEALTH_CACHE["checked_at"] = time.monotonic()
        return ok

@app.get("/api/health")
async def health():
    db_ok = await check_db_cached()
    return {"status": "healthy" if db_ok else "degraded", "db": db_ok}
```

---

## Example 5: Server-Sent Events (SSE) Streaming for AI / Job Progress
**Goal:** Stream live updates to a React `EventSource` client without polling.

```python
import asyncio
import json
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()

@app.get("/api/jobs/{job_id}/events")
async def stream_job_events(job_id: str):
    async def event_generator():
        steps = [
            {"pct": 25, "stage": "Downloading audio from R2"},
            {"pct": 60, "stage": "Transcribing speech"},
            {"pct": 100, "stage": "Completed"},
        ]
        for step in steps:
            payload = json.dumps({"jobId": job_id, **step})
            yield f"data: {payload}\n\n"
            await asyncio.sleep(1.0)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
```

---

## Example 6: Decoupled AI Microservice Call (`httpx` + Pydantic Structured Output)
**Goal:** Main backend delegates heavy AI inference to a separate **FastAPI AI Microservice** cleanly over internal HTTP (passing an object storage key, never raw binaries).

### Main Backend Calling the AI Microservice:
```python
import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

AI_SERVICE_URL = "http://ai-worker.internal:8001"
app = FastAPI()

class AnalyzeRequest(BaseModel):
    job_id: str
    storage_key: str
    preset: str = "sales"

@app.post("/api/analyze")
async def dispatch_to_ai(payload: AnalyzeRequest):
    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(f"{AI_SERVICE_URL}/v1/infer", json=payload.model_dump())
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="AI service error")
        return resp.json()
```

### Dedicated FastAPI AI Microservice (`ai_service.py`):
```python
from fastapi import FastAPI
from pydantic import BaseModel

ai_app = FastAPI(title="Dedicated AI Inference Service")

class InferenceInput(BaseModel):
    job_id: str
    storage_key: str
    preset: str

class InferenceOutput(BaseModel):
    job_id: str
    score: float
    summary: str

@ai_app.post("/v1/infer", response_model=InferenceOutput)
def run_inference(data: InferenceInput):
    # Note: Plain `def` runs in worker threadpool (or GPU process)
    # 1. Fetch file from S3/R2 using data.storage_key
    # 2. Run Whisper / Gemini / PyTorch model
    return InferenceOutput(
        job_id=data.job_id,
        score=4.5,
        summary=f"Analyzed {data.storage_key} with preset={data.preset}",
    )
```
