# FastAPI Background Tasks Guide ⚙️

**`BackgroundTasks`** lets your FastAPI endpoint **send the HTTP response immediately** (e.g., `202 Accepted` in `<10ms`) while running follow-up work **in the background** inside the same process.

---

## 1. Why Use `BackgroundTasks`?

Without background tasks:
```text
User clicks "Place Order" -> Save to DB (20ms) -> Send Email (2,000ms) -> Call Webhook (1,500ms) -> User waits 3.5s!
```
With **`BackgroundTasks`**:
```text
User clicks "Place Order" -> Save to DB (20ms) -> Return 202 Accepted to User immediately!
                                                      └──► [Background] Send Email + Call Webhook
```

---

## 2. How to Write a Background Task

```python
import time
from fastapi import FastAPI, BackgroundTasks

app = FastAPI()

def write_audit_log(user_email: str, action: str):
    time.sleep(2)  # Simulates slow network/file work
    print(f"[BG TASK] Logged '{action}' for {user_email}")

@app.post("/orders", status_code=202)
def create_order(email: str, background_tasks: BackgroundTasks):
    # 1. Schedule the task (does NOT block here!)
    background_tasks.add_task(write_audit_log, email, "ORDER_PLACED")

    # 2. Response is sent immediately; write_audit_log runs right after!
    return {"status": "accepted", "message": "Order queued!"}
```

* **Can you attach multiple tasks?** Yes! Call `background_tasks.add_task(...)` multiple times; they execute **in order**.
* **Can `Depends()` add background tasks too?** Yes! Any dependency can accept `background_tasks: BackgroundTasks` and schedule cleanup/logging tasks.

---

## 3. Sync vs. Async Background Tasks
* **`def my_task(...)` (Sync):** FastAPI automatically runs it in AnyIO's **worker threadpool** so it won't block other incoming HTTP requests.
* **`async def my_task(...)` (Async):** FastAPI runs it on the **main Event Loop** (only use `async def` if your task uses `await httpx...` or `await asyncio.sleep()`, never blocking `time.sleep()`!).

---

## 4. ⚠️ The #1 Database Gotcha with `BackgroundTasks`

**NEVER pass `db: Session = Depends(get_db)` into a background task!**

```python
# ❌ CRASHES! `get_db()` closes `db` as soon as the HTTP response is sent!
@app.post("/bad")
def bad_route(bg: BackgroundTasks, db: Session = Depends(get_db)):
    bg.add_task(update_db_later, db)   # db will be CLOSED when this runs!
    return {"ok": True}

# ✅ CORRECT: Open a fresh `SessionLocal()` inside the background task itself!
def update_db_later(order_id: int):
    db = SessionLocal()
    try:
        # Run SQL safely here & commit
        db.commit()
    finally:
        db.close()
```

---

## 5. When to Use `BackgroundTasks` vs. a Real Queue (Celery / Redis / Worker)

| Feature | FastAPI `BackgroundTasks` | Dedicated Queue (`Redis` + `Celery` / `RQ` / `SQS`) |
| :--- | :--- | :--- |
| **Setup Complexity** | **Zero** (built into FastAPI). | Requires running Redis/SQS + separate worker process. |
| **Best For** | Short tasks (**1–10 seconds**): emails, audit logs, webhook notifications. | Heavy/long tasks (**30s – 30 min**): 500 MB audio/video processing, AI pipelines, retries. |
| **Crash / Restart Survival** | **Lost if server restarts** (lives in process RAM only). | **Persistent** (survives restarts, supports automatic retries & dead-letter queues). |
| **CPU / Memory Isolation** | Shares RAM/CPU with your web API. | Runs on separate worker/GPU machines. |
