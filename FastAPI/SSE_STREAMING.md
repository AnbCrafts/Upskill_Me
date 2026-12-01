# FastAPI Server-Sent Events (SSE) Streaming Guide 📡

**Server-Sent Events (SSE)** is a standard HTTP mechanism that lets the server **push real-time updates continuously** to the browser over a single open HTTP connection—ideal for **AI token streaming (ChatGPT-style)** and **live job progress bars**.

---

## 1. SSE vs. WebSockets vs. Polling

| Feature | Short Polling (`setInterval`) | **SSE (`text/event-stream`)** | WebSockets (`ws://`) |
| :--- | :--- | :--- | :--- |
| **Direction** | Client asks every 2s ("Done yet?") | **One-way: Server $\rightarrow$ Client** | **Two-way: Client $\leftrightarrow$ Server** |
| **Protocol** | Repeated HTTP requests | **Standard HTTP/1.1 or HTTP/2** | Separate `ws://` upgrade protocol |
| **Auto-Reconnect** | Manual | **Built into browser `EventSource`!** | Manual |
| **Best Use Case** | Simple status checks | **AI token streaming, live progress, notifications** | Chat rooms, multiplayer games, collaborative editing |

---

## 2. How the SSE Wire Format Works

Every SSE message **must** follow this exact text format:
```text
data: {"pct": 40, "stage": "Transcribing audio"}\n\n
```
* Prefix every message with **`data: `**
* End every message with **two newlines (`\n\n`)** — this tells the browser "this event is complete, fire `onmessage` now!"
* Optional fields: `event: progress\n`, `id: 42\n`, `retry: 3000\n`.

---

## 3. FastAPI SSE Endpoint (`StreamingResponse`)

```python
import asyncio
import json
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse

app = FastAPI()

@app.get("/api/jobs/{job_id}/events")
async def stream_job_progress(job_id: str, request: Request):
    async def event_generator():
        stages = [
            {"pct": 20, "stage": "Validating audio"},
            {"pct": 55, "stage": "Transcribing speech"},
            {"pct": 85, "stage": "Scoring rubric"},
            {"pct": 100, "stage": "Completed"},
        ]
        for step in stages:
            # Stop generating if user closed the browser tab!
            if await request.is_disconnected():
                break

            payload = json.dumps({"jobId": job_id, **step})
            yield f"data: {payload}\n\n"
            await asyncio.sleep(0.8)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",   # CRITICAL: Prevents Nginx from buffering SSE!
        },
    )
```

---

## 4. Consuming SSE in React / JavaScript (`EventSource`)

```typescript
const source = new EventSource("http://127.0.0.1:8000/api/jobs/job-123/events", {
  withCredentials: true, // Sends HttpOnly auth cookies if needed
});

source.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(`Progress: ${data.pct}% - ${data.stage}`);

  if (data.pct === 100) {
    source.close(); // Always close once job finishes so browser doesn't auto-reconnect!
  }
};

source.onerror = () => {
  source.close();
};
```

---

## 5. Production SSE Gotchas (Must Know!)
1. **Nginx Buffering (`X-Accel-Buffering: no`):** By default, Nginx buffers responses until 4 KB–8 KB fills up, which makes SSE appear "stuck" until the end. Always return `X-Accel-Buffering: no`!
2. **Always Close `EventSource` on Completion:** Browser `EventSource` **auto-reconnects forever** if the server closes the stream—so send a final `"Completed"` event and call `source.close()` on the frontend!
3. **Check `await request.is_disconnected()`:** Prevents wasting AI/CPU cycles if the user closes their browser tab mid-stream.
4. **Use `async def` + `await asyncio.sleep()`:** Never use blocking `time.sleep()` inside an `async` SSE generator—it would freeze every other user on the server.
