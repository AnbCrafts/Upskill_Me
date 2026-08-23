# Axios Cheat Sheet & Overview 📡

Axios is a lightweight, Promise-based HTTP client for the browser and Node.js. It standardizes network requests, handles automatic JSON transformations, and provides powerful request/response interception hooks.

---

## ⚡ Basic HTTP Methods in Axios

### 🟢 GET Request (Fetching Data)
```typescript
import axios from "axios";

// Query params are passed inside the 'params' object
axios.get("https://api.example.com/users", {
  params: { role: "admin", limit: 5 }
})
.then(response => console.log(response.data))
.catch(error => console.error(error));
```

### 🟢 POST Request (Sending Data)
```typescript
// Payloads are passed directly as the second argument
axios.post("https://api.example.com/users", {
  username: "code_master",
  email: "master@example.com"
})
.then(response => console.log(response.status)) // 201 Created
```

### 🟢 PATCH / PUT Request (Updating Data)
```typescript
axios.patch("https://api.example.com/users/123", {
  status: "active"
});
```

### 🟢 DELETE Request
```typescript
axios.delete("https://api.example.com/users/123");
```

---

## ⚡ Special Features of Axios

1. **Automatic JSON Parsing:** Unlike native `fetch` (where you must run `response.json()`), Axios automatically stringifies outgoing payloads and parses incoming JSON responses.
2. **Interceptors:** Hooks that intercept requests *before* they go out, or responses *before* they reach your `.then()` blocks. (Perfect for auth tokens and error handling).
3. **Instance Creation:** Creates custom API clients with pre-configured Base URLs, default headers, and timeouts.
4. **Cookie Handling (`withCredentials`):** When making requests to a different domain, browsers block cookies by default. Setting `withCredentials: true` tells Axios to send and receive HTTPOnly cookies.

---

## 📂 Next Steps in this Folder
* Learn about interceptor pipelines, cookie flags, and request cancellation: [DETAILED_NOTES.md](file:///f:/Practice/Axios/DETAILED_NOTES.md)
* Inspect the Master Axios Instance (Auto 401 Refresh Token pipeline): [EXAMPLES.md](file:///f:/Practice/Axios/EXAMPLES.md)
* Build a request timer interceptor: [EXERCISE.md](file:///f:/Practice/Axios/EXERCISE.md)
