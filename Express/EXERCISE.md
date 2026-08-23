# Express: Custom Middlewares Challenge 🏋️‍♂️

In this exercise, you will practice writing custom middlewares in TypeScript by building a **Request Logger** and an **API Key Authorization Guard**.

---

## 🎯 The Requirements

### 1. Request Logger Middleware (`requestLogger.ts`)
Create a middleware that prints details of every incoming request to the console:
* Log format: `[2026-08-23T14:31:00Z] GET /api/users - IP: 127.0.0.1`
* Make sure it calls `next()` so requests don't hang!

### 2. API Key Guard Middleware (`apiKeyGuard.ts`)
Create an authorization middleware that protects routes from unauthorized clients:
* Read a custom HTTP header named `x-api-key`.
* If the key matches the secret value `"secret-gate-999"`, call `next()` to authorize access.
* If the key is missing or incorrect, block the request and return a `401 Unauthorized` JSON response.

---

## 🏗️ Starting Code Template (TypeScript)

```typescript
import { Request, Response, NextFunction } from "express";

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  // Your logger code here...
};

export const apiKeyGuard = (req: Request, res: Response, next: NextFunction) => {
  // Your guard code here...
};
```

---

## 💡 Reveal the Middleware Solutions

<details>
<summary><b>👉 Click here to reveal the completed Middleware code</b></summary>

### 🛠️ The Completed Middleware Implementations (TypeScript)

```typescript
import { Request, Response, NextFunction } from "express";

// ==========================================
// 1. REQUEST LOGGER MIDDLEWARE
// ==========================================
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const ip = req.ip || req.socket.remoteAddress;

  console.log(`[${timestamp}] ${method} ${url} - IP: ${ip}`);

  // Move to the next middleware/controller in the chain
  next();
};

// ==========================================
// 2. API KEY GUARD MIDDLEWARE
// ==========================================
export const apiKeyGuard = (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers["x-api-key"];

  // Check if header is provided
  if (!apiKey) {
    return res.status(401).json({
      success: false,
      message: "Access Denied: Missing API Key in 'x-api-key' header."
    });
  }

  // Validate value
  if (apiKey !== "secret-gate-999") {
    return res.status(401).json({
      success: false,
      message: "Access Denied: Invalid API Key."
    });
  }

  // Key is valid! Authorize and move to the route controller
  next();
};

// ==========================================
// How to register them in your Express App:
// ==========================================
// import express from "express";
// const app = express();

// // Register logger globally
// app.use(requestLogger);

// // Register guard only on specific routes
// app.get("/api/admin/data", apiKeyGuard, (req, res) => {
//   res.json({ data: "Sensitive info" });
// });
```
</details>
