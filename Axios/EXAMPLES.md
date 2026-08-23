# Axios in Action: The Master 401 Refresh Instance 🛠️

Below are complete, production-grade implementations of Axios instances, token refreshing, and request cancellation in **TypeScript**.

---

## 1. The Master Axios Instance (Auto 401 Refresh Pipeline)

This file creates a customized Axios client (`apiClient.ts`) that intercepts 401 errors, refreshes the token, and replays the original requests without user disruption.

```typescript
import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

// 1. Create the base Axios Instance
const apiClient = axios.create({
  baseURL: process.env.API_BASE_URL || "https://api.myapp.com",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Crucial: Send HTTPOnly Cookies to cross-origin server
});

// Mock Storage helper (In real app, read from Redux, Context, or local memory)
let getAccessToken = () => localStorage.getItem("accessToken");
let setAccessToken = (token: string) => localStorage.setItem("accessToken", token);
let clearAuth = () => localStorage.removeItem("accessToken");

// ==========================================
// A. REQUEST INTERCEPTOR: Inject Bearer Token
// ==========================================
apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ==========================================
// B. RESPONSE INTERCEPTOR: Auto-Refresh Queue
// ==========================================
interface FailedRequestQueue {
  resolve: (value: any) => void;
  reject: (reason: any) => void;
}

let isRefreshing = false;
let failedQueue: FailedRequestQueue[] = [];

// Helper to resolve/reject queued requests
const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response, // Pass successful responses straight through
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // Check if error is 401 (Unauthorized) and the request hasn't been retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true; // Mark request so we don't loop indefinitely

      // 1. If token is already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest); // Replay original request
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        console.log("[Axios Interceptor] Token expired. Fetching fresh tokens...");
        // 2. Fire the refresh token API call
        // Note: We use raw 'axios' to avoid interceptor recursion loop!
        const refreshResponse = await axios.post(
          "https://api.myapp.com/auth/refresh",
          {},
          { withCredentials: true } // Submits refresh cookie
        );

        const newAccessToken = refreshResponse.data.accessToken;
        setAccessToken(newAccessToken);

        // 3. Update the failed request header and replay it
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        // 4. Resolve all other blocked requests in the queue
        processQueue(null, newAccessToken);
        isRefreshing = false;

        return apiClient(originalRequest); // Replay the original request
      } catch (refreshError) {
        // 5. If refresh fails, reject queue and log out user
        processQueue(refreshError, null);
        isRefreshing = false;
        clearAuth();
        console.error("[Axios Interceptor] Refresh failed. Session expired.");
        window.location.href = "/login"; // Redirect to login
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
```

---

## 2. Request Cancellation (AbortController)

Prevents race conditions by aborting existing requests when a new search starts.

```typescript
import axios from "axios";

let activeController: AbortController | null = null;

async function fetchSearchResults(searchQuery: string) {
  // 1. If an active request exists, abort/cancel it instantly
  if (activeController) {
    activeController.abort();
    console.log("[Axios] Cancelled previous pending search request.");
  }

  // 2. Create a new controller instance for the current request
  activeController = new AbortController();

  try {
    const response = await axios.get("https://api.myapp.com/search", {
      params: { q: searchQuery },
      signal: activeController.signal, // Attach the cancellation signal
    });
    return response.data;
  } catch (error: any) {
    if (axios.isCancel(error)) {
      console.log("[Axios] Request aborted safely.");
      return null; // Silent return for manual aborts
    }
    // Handle standard network errors
    console.error("Search failed:", error);
    throw error;
  } finally {
    // Reset controller reference if it resolved successfully
    activeController = null;
  }
}
```
