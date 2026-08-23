# Axios: Request Timer Interceptor Challenge 🏋️‍♂️

In this exercise, you will build a **Performance Logger Interceptor**. 

When building dashboards, seniors monitor request performance. Your goal is to write a request/response interceptor pair that measures how long (in milliseconds) each HTTP request takes to resolve.

---

## 🎯 The Task
Create an Axios instance with two interceptor hooks:
1. **Request Interceptor:** Captures the current timestamp (`Date.now()`) and stores it inside the request's `config` metadata.
2. **Response Interceptor:** Reads that timestamp, calculates the duration, and logs it to the console (e.g. `[API Performance] GET /users/123 took 254ms`).
3. **Safety:** Make sure it logs the time even if the request fails (in the response error interceptor).

---

## 🏗️ Starting Code Template (TypeScript)

```typescript
import axios from "axios";

const performanceClient = axios.create({
  baseURL: "https://api.example.com",
});

// Configure your interceptors here...
```

---

## 💡 Reveal the Performance Interceptor Solution

<details>
<summary><b>👉 Click here to reveal the Timer Interceptor implementation</b></summary>

### 🛠️ Interceptor Solution (TypeScript)

To pass custom metadata between interceptors, we can extend the default Axios config options or just cast the config dynamically.

```typescript
import axios, { InternalAxiosRequestConfig, AxiosResponse } from "axios";

const performanceClient = axios.create({
  baseURL: "https://api.example.com",
});

// Extend Axios config type to support custom startTime
interface CustomAxiosConfig extends InternalAxiosRequestConfig {
  startTime?: number;
}

// 1. REQUEST INTERCEPTOR: Stamp the request start time
performanceClient.interceptors.request.use(
  (config: CustomAxiosConfig) => {
    config.startTime = Date.now();
    return config;
  },
  (error) => Promise.reject(error)
);

// Helper function to calculate and log duration
const logRequestDuration = (config: CustomAxiosConfig, status: number, isError = false) => {
  if (config?.startTime) {
    const duration = Date.now() - config.startTime;
    const method = config.method?.toUpperCase() || "GET";
    const url = config.url || "";
    const prefix = isError ? "❌ [API Error]" : "✅ [API Success]";
    console.log(`${prefix} ${method} ${url} [Status: ${status}] - Took ${duration}ms`);
  }
};

// 2. RESPONSE INTERCEPTOR: Calculate and log duration
performanceClient.interceptors.response.use(
  (response: AxiosResponse) => {
    logRequestDuration(response.config as CustomAxiosConfig, response.status);
    return response;
  },
  (error) => {
    const status = error.response?.status || 0;
    const config = error.config as CustomAxiosConfig;
    logRequestDuration(config, status, true);
    return Promise.reject(error);
  }
);

export default performanceClient;
```
</details>
