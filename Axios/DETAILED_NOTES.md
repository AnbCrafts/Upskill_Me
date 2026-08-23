# Axios: Detailed Study Notes 📚

Axios simplifies API integration by wrapping native HTTP requests in a clean, stateful interface. Here is how to configure it like a senior developer.

---

## 1. Request and Response Interceptors
Interceptors work like Express middlewares, but on the client side.

```
                  ┌───────────────┐     ┌───────────────┐
  Component ─────►│    Request    │────►│  API Server   │
                  │  Interceptor  │     └───────┬───────┘
                  └───────────────┘             │
                  ┌───────────────┐             │
  Component ◄─────│   Response    │◄────────────┘
                  │  Interceptor  │
                  └───────────────┘
```

* **Request Interceptor:** Runs *before* the request is sent. Commonly used to inject authorization headers automatically (e.g., reading a token from state and appending `Authorization: Bearer <token>`).
* **Response Interceptor:** Runs *after* the server responds, but *before* it resolves in your `.then()` or `await` blocks. Commonly used to format response schemas globally or capture errors (like 401 Unauthorized or 403 Forbidden).

---

## 2. Cookie Handling Across Domains (`withCredentials`)
By default, browsers block cookies on cross-origin requests (e.g., your frontend runs on `http://localhost:3000` but your backend runs on `https://api.myapp.com`).

* **The Flag:** Setting `withCredentials: true` tells Axios to send the HTTPOnly session/access cookies along with the request, and to allow the browser to save cookies sent back from the backend.
* **🚨 The Backend Catch:** If your frontend uses `withCredentials: true`, your backend CORS configuration **cannot** use wildcard origins (`Access-Control-Allow-Origin: *`). It must specify the exact frontend domain:
  `Access-Control-Allow-Origin: http://localhost:3000`
  `Access-Control-Allow-Credentials: true`

---

## 3. The 401 Auto-Refresh Token Pipeline
Stateless JWT applications require refreshing access tokens automatically.

```
  1. API Call (GET /profile) ──► Server returns 401 (Expired)
  2. Response Interceptor catches 401
  3. Interceptor freezes all other outgoing requests (Queue)
  4. Interceptor calls POST /auth/refresh
  5. On Success:
     a. Save new token
     b. Re-try original GET /profile
     c. Resolve queued requests
  6. On Failure: Log user out
```

* **Queue Management:** If your page loads and fires 5 API calls simultaneously, and the token is expired, all 5 will fail with a 401. Your interceptor must ensure you only call `/refresh` **once**, while queuing the other 4 requests. Once the refresh call succeeds, you run the queue.

---

## 4. Canceling Requests (`AbortController`)
If a user clicks a "Load Search Results" button 10 times rapidly, the browser fires 10 concurrent requests. The database gets hit 10 times, and due to network latency, older requests might resolve *after* newer ones, displaying stale search results (Race Condition).

* **The Fix:** Create an `AbortController` instance. Pass the `signal` in the Axios request config. When the user initiates a new search, trigger `controller.abort()` to instantly kill the ongoing request.

---

## 🔗 Next Steps
* Inspect implementation codes for the 401 Refresh Interceptor and AbortController: [EXAMPLES.md](file:///f:/Practice/Axios/EXAMPLES.md)
* Try the response timer interceptor challenge: [EXERCISE.md](file:///f:/Practice/Axios/EXERCISE.md)
