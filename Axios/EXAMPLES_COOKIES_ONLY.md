# Axios with Cookies-Only Architecture (Token-Blind Client) 🍪

If your backend stores both Access and Refresh tokens in **HTTPOnly cookies**, your frontend JavaScript is completely "token-blind." JavaScript cannot read, edit, or copy the tokens.

This is the **most secure** architecture because it is immune to XSS token theft.

---

## 💡 How Axios Works in this Setup

1. **No Request Interceptor needed:** You do not need to read local storage or append `Authorization: Bearer <token>` headers. The browser automatically attaches cookies to every request.
2. **`withCredentials: true` is Mandatory:** You must tell Axios to include cookies in cross-origin requests.
3. **Token-Blind Refreshing:** When a request returns a `401 Unauthorized` (indicating the access cookie has expired), the response interceptor catches it, hits the `/refresh` endpoint (which automatically sends the refresh cookie), receives the new cookies set via `Set-Cookie` headers, and replays the original request.

---

## 🛠️ The Axios Instance (`apiClientCookies.ts`)

Here is how to write the 401 auto-refresh response interceptor when utilizing cookies only. Notice there is **no reference** to local storage or token headers.

```typescript
import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

const cookieClient = axios.create({
  baseURL: "https://api.myapp.com",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  // 🔒 MANDATORY: Tells Axios to include httpOnly cookies (like accessToken/refreshToken)
  withCredentials: true, 
});

interface FailedRequestQueue {
  resolve: () => void;
  reject: (error: any) => void;
}

let isRefreshing = false;
let failedQueue: FailedRequestQueue[] = [];

const processQueue = (error: any) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(); // Replay queued requests
    }
  });
  failedQueue = [];
};

// ==========================================
// RESPONSE INTERCEPTOR: Token-Blind Refresh Loop
// ==========================================
cookieClient.interceptors.response.use(
  (response: AxiosResponse) => response, // Pass successful responses straight through
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // If Access Cookie is expired, server returns 401
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // 1. If refresh is already in progress, queue this request
      if (isRefreshing) {
        return new Promise<void>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            // Replay the request. The browser will automatically attach the new cookie!
            return cookieClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        console.log("[Cookie Client] Access cookie expired. Refreshing...");

        // 2. Call refresh endpoint.
        // We use raw 'axios' to avoid interceptor loop.
        // The browser automatically attaches the 'refreshToken' cookie.
        // The server returns a 'Set-Cookie' header updating the 'accessToken' cookie.
        await axios.post(
          "https://api.myapp.com/auth/refresh",
          {},
          { withCredentials: true } 
        );

        // 3. Resolve all other blocked requests in queue
        processQueue(null);
        isRefreshing = false;

        // 4. Replay original request (browser automatically attaches new cookie)
        return cookieClient(originalRequest);
      } catch (refreshError) {
        // 5. If refresh fails (session expired), clear queue and redirect
        processQueue(refreshError);
        isRefreshing = false;
        console.error("[Cookie Client] Refresh cookie expired. Please log in.");
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default cookieClient;
```

---

## 🎨 How to Use it in Frontend Components
Because cookies are automated, making calls from your components is incredibly clean. You don't have to keep track of state tokens!

```typescript
import cookieClient from "./apiClientCookies";

// Get user profile
async function loadProfile() {
  try {
    // No headers to add. Cookies are handled behind the scenes.
    const response = await cookieClient.get("/users/profile");
    console.log("Profile Data:", response.data);
  } catch (error) {
    console.error("Failed to load profile:", error);
  }
}
```
