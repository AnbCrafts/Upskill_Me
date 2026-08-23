# Express: Advanced Concepts & Optimization 📚

This guide details the middleware pipeline, asynchronous error handling, production routing patterns, and graceful shutdown architectures.

---

## 1. The Middleware Pipeline (Request Lifecycle)
Express applications are essentially a stack of **middleware functions**. A middleware has access to the `req` object, the `res` object, and the `next` middleware function in the application’s request-response cycle.

```
  Request ──► CORS ──► Rate Limiter ──► JSON Parser ──► Auth Guard ──► Controller ──► Response
```

* **Important Rule:** Order of declaration matters! If you place `express.json()` *after* a route handler, `req.body` will be `undefined` inside that handler.
* **Short-circuiting:** If a middleware does not call `next()`, the request is halted. You must send a response (e.g., `res.status(401).send()`) to prevent the client's browser from waiting indefinitely.

---

## 2. Asynchronous Error Catching (The `catchAsync` Utility)
In Express (v4), unhandled promise rejections inside async controllers will not be caught by Express. The request will hang until it times out, and your server logs will warn about an unhandled rejection.

### ❌ The Junior Anti-Pattern
Wrapping every single controller block in repetitive try/catch boilerplate:
```typescript
export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.params.id);
    res.json(user);
  } catch (error) {
    next(error); // Passes to error handler
  }
};
```

###  The Senior Solution (Higher-Order Function Wrapper)
We write a generic `catchAsync` function that wraps our controller. If the promise resolves, it executes. If it rejects (throws an error), it automatically catches it and passes it to `next(error)`!
```typescript
const catchAsync = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Now you can write clean, try/catch-free controllers:
export const getProfile = catchAsync(async (req: Request, res: Response) => {
  const user = await User.findById(req.params.id);
  res.json(user);
});
```

---

## 3. Global Error Handling Middleware
Express identifies error-handling middlewares by checking their parameter count. They **must have exactly 4 parameters**: `(err, req, res, next)`.

* **🚨 The Catch:** If you omit `next` (even if you never call it), Express sees only 3 parameters and treats the function as a standard middleware. It will fail to capture database or controller crashes!

---

## 4. Production Optimization Secrets

### 📦 A. Gzip Compression
Text payloads (large JSON APIs) can be compressed on the server using **Gzip** and decompressed by the browser automatically.
* **Why use it:** Reduces bandwidth usage by up to 70%, accelerating API response times.
* **Implementation:** Import `compression` and run `app.use(compression())` at the top of your middleware stack.

### 🔌 B. Graceful Shutdown (High Availability)
When you deploy updates or reboot your VPS, the OS sends a `SIGTERM` signal to kill the Node.js process.
* **The Problem:** If you kill the process instantly, you cut off database connections and abort active client transactions (e.g., mid-payment), throwing server crashes.
* **The Solution:** Listen to `SIGTERM` and `SIGINT` signals. Tell the Express server to stop accepting new requests, wait for active requests to finish processing, close database connections, and only then shut down the process safely.

---

## 🔗 Next Steps
* See implementations of custom typings, async wrappers, and graceful shutdowns: [EXAMPLES.md](file:///f:/Practice/Express/EXAMPLES.md)
* Write your first custom logging and auth middleware: [EXERCISE.md](file:///f:/Practice/Express/EXERCISE.md)
