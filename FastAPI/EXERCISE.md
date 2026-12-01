# FastAPI Mastery Exercises 🏋️‍♂️

Test your FastAPI skills across 6 progressive challenges. Try writing each solution yourself before checking the answers below!

---

## Challenge 1: Pydantic Validation & `response_model` (Beginner)
Create a `POST /api/products` endpoint that:
1. Accepts `name` (min 3 chars), `price` (must be `> 0`), and `internal_cost` (float).
2. Returns a response model containing **only** `id`, `name`, and `price` — making sure `internal_cost` is **never** sent back to the client.

---

## Challenge 2: Spot & Fix the Concurrency Bug (`async def` vs `def`) (Intermediate)
Look at this buggy FastAPI endpoint:
```python
@app.get("/api/report")
async def generate_report():
    time.sleep(4)  # Simulates heavy CPU / sync DB work
    return {"done": True}
```
1. Why does this freeze **every other user** hitting `/api/health` at the same time?
2. Show **two different ways** to fix it properly in FastAPI.

---

## Challenge 3: Dependency Injection & RBAC (Intermediate)
Write two dependencies:
1. `get_api_user`: Reads `X-API-Key` header; if missing or not `"secret-123"`, raises `401 Unauthorized`. Returns `{"user": "anubhaw", "role": "MEMBER"}`.
2. `require_admin`: Depends on `get_api_user`, and raises `403 Forbidden` if `role != "ADMIN"`.

---

## Challenge 4: FastAPI + PostgreSQL (`Depends(get_db)`) (Intermediate/Advanced)
Write a `GET /api/orders/{customer_id}` endpoint that:
1. Uses `Depends(get_db)` with `yield` so the SQLAlchemy session always closes.
2. Queries your **`postgres_mastery`** `orders` table using parameterized SQL (`:cid`) to prevent SQL injection.
3. Raises `404 Not Found` if the customer has no orders.

---

## Challenge 5: SSE Streaming Endpoint (Advanced)
Create `GET /api/ai/stream` using `StreamingResponse` (`media_type="text/event-stream"`) that yields 5 chunks (`"Thinking..."`, `"Analyzing..."`, `"Scoring..."`, `"Formatting..."`, `"Done"`) 0.5 seconds apart as valid SSE `data: ...\n\n` events.

---

## Challenge 6: System Design — Decoupling an AI Service (Mastery)
Your Node.js/Express backend handles user login and orders, and you want to add a **500 MB Audio AI Transcription & QA pipeline**.
1. Should you run `Whisper` + `FFmpeg` inside Node.js or in a decoupled **FastAPI** service? Why?
2. How should the main backend pass the 500 MB audio file to the FastAPI AI service without timing out HTTP requests?

---

<details>
<summary><strong>✅ Click to Reveal Solutions</strong></summary>

### Solution 1
```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()

class ProductIn(BaseModel):
    name: str = Field(min_length=3)
    price: float = Field(gt=0)
    internal_cost: float = Field(gt=0)

class ProductOut(BaseModel):
    id: int
    name: str
    price: float

@app.post("/api/products", response_model=ProductOut, status_code=201)
def create_product(item: ProductIn):
    return {"id": 101, **item.model_dump()}
```

### Solution 2
1. **Why it freezes:** `async def` runs directly on the single-threaded main Event Loop. Calling blocking `time.sleep(4)` halts the loop so no other request can be processed for 4 seconds.
2. **Two fixes:**
```python
# Fix A: Remove `async` (FastAPI runs `def` in AnyIO's worker threadpool)
@app.get("/api/report")
def generate_report_sync():
    time.sleep(4)
    return {"done": True}

# Fix B: Keep `async def` and offload blocking work with asyncio.to_thread
import asyncio

@app.get("/api/report-async")
async def generate_report_async():
    await asyncio.to_thread(time.sleep, 4)
    return {"done": True}
```

### Solution 3
```python
from fastapi import FastAPI, Depends, Header, HTTPException

app = FastAPI()

def get_api_user(x_api_key: str | None = Header(default=None)):
    if x_api_key != "secret-123":
        raise HTTPException(status_code=401, detail="Invalid or missing API key")
    return {"user": "anubhaw", "role": "MEMBER"}

def require_admin(user: dict = Depends(get_api_user)):
    if user["role"] != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin role required")
    return user

@app.delete("/api/admin/reset")
def reset(admin: dict = Depends(require_admin)):
    return {"ok": True}
```

### Solution 4
```python
from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

@app.get("/api/orders/{customer_id}")
def get_customer_orders(customer_id: int, db: Session = Depends(get_db)):
    rows = db.execute(
        text("SELECT id, total_amount, status, ordered_at FROM orders WHERE customer_id = :cid"),
        {"cid": customer_id},
    ).mappings().all()
    if not rows:
        raise HTTPException(status_code=404, detail="No orders found for this customer.")
    return {"customer_id": customer_id, "orders": list(rows)}
```

### Solution 5
```python
import asyncio
import json
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()

@app.get("/api/ai/stream")
async def stream_ai():
    async def gen():
        for msg in ["Thinking...", "Analyzing...", "Scoring...", "Formatting...", "Done"]:
            yield f"data: {json.dumps({'message': msg})}\n\n"
            await asyncio.sleep(0.5)

    return StreamingResponse(gen(), media_type="text/event-stream")
```

### Solution 6
1. **Use a decoupled FastAPI AI service:** Python natively supports `Whisper`, `PyTorch`/CUDA, `FFmpeg`, and Pydantic structured outputs, whereas Node.js's single-threaded event loop would block on heavy audio processing and cannot run local PyTorch/GPU models natively. Decoupling also isolates expensive GPU/High-RAM hardware strictly to the AI service and keeps Node.js logins/CRUD online even if an AI job hits OOM.
2. **Pass a storage key via queue, never raw binaries over HTTP:** Upload the 500 MB file from the client/main backend to **S3 or Cloudflare R2**, push a lightweight JSON message (`{"jobId": "...", "storageKey": "..."}`) into **Redis / SQS**, return `202 Accepted` immediately, and let the FastAPI AI worker download from S3/R2, process, and write the final report to **PostgreSQL**.

</details>
