# Express in Action: JavaScript & TypeScript Blueprints 🛠️

Below are complete, production-grade configurations and code snippets in both **TypeScript (TS)** and **JavaScript (JS)**.

---

## 1. Extending the Express `Request` Interface (Custom Properties)
Middlewares often append properties to the `Request` object (like `req.user` after JWT validation).

### 🔵 The TypeScript Way
TS requires explicit types. We must declare these custom fields in a `.d.ts` file so the compiler doesn't throw errors.

#### `src/@types/express/index.d.ts`
```typescript
declare namespace Express {
  export interface Request {
    user?: {
      id: string;
      role: string;
    };
    token?: string;
  }
}
```

#### `src/middleware/auth.ts`
```typescript
import { Request, Response, NextFunction } from "express";

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // TypeScript knows 'user' is a valid property now!
  req.user = { id: "user-123", role: "admin" };
  req.token = "raw-jwt-string";
  next();
};
```

### 🟡 The JavaScript Way
JavaScript is dynamically typed. You don't need any interfaces or configuration files. You can attach any property to the `req` object on the fly.

#### `src/middleware/auth.js`
```javascript
const authMiddleware = (req, res, next) => {
  // Directly attach fields. No compilation checks!
  req.user = { id: "user-123", role: "admin" };
  req.token = "raw-jwt-string";
  next();
};

module.exports = { authMiddleware };
```

---

## 2. The `catchAsync` Wrapper Utility
A higher-order function that wraps async controllers to catch rejected promises and forward them to the global error middleware automatically.

### 🔵 The TypeScript Way
```typescript
// catchAsync.ts
import { Request, Response, NextFunction } from "express";

type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<any>;

export const catchAsync = (fn: AsyncRequestHandler) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
```

### 🟡 The JavaScript Way
```javascript
// catchAsync.js
const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = { catchAsync };
```

---

## 3. Global Error Handling Middleware
The central database or validation error catcher. It **must** have exactly 4 parameters.

### 🔵 The TypeScript Way
```typescript
// errorHandler.ts
import { Request, Response, NextFunction } from "express";

export interface CustomError extends Error {
  statusCode?: number;
}

export const globalErrorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction // Required in signature
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "An unexpected server error occurred.";

  console.error(`[Error] Code ${statusCode}: ${err.stack}`);

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
};
```

### 🟡 The JavaScript Way
```javascript
// errorHandler.js
const globalErrorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "An unexpected server error occurred.";

  console.error(`[Error] Code ${statusCode}: ${err.stack}`);

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
};

module.exports = { globalErrorHandler };
```

---

## 4. Graceful Shutdown Implementation
Ensures active database connections close and active requests finish before shutting down the server.

### 🔵 The TypeScript Way
```typescript
// server.ts
import express from "express";
import { createServer } from "http";

const app = express();
const server = createServer(app);
const activeServer = server.listen(3000);

const handleGracefulShutdown = (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);

  activeServer.close(async (err) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log("HTTP server closed.");
    // Close DB pools here...
    process.exit(0);
  });
};

process.on("SIGTERM", () => handleGracefulShutdown("SIGTERM"));
process.on("SIGINT", () => handleGracefulShutdown("SIGINT"));
```

### 🟡 The JavaScript Way
```javascript
// server.js
const express = require("express");
const http = require("http");

const app = express();
const server = http.createServer(app);
const activeServer = server.listen(3000);

const handleGracefulShutdown = (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);

  activeServer.close(async (err) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log("HTTP server closed.");
    // Close DB pools here...
    process.exit(0);
  });
};

process.on("SIGTERM", () => handleGracefulShutdown("SIGTERM"));
process.on("SIGINT", () => handleGracefulShutdown("SIGINT"));
```
