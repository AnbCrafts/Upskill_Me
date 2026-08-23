# Express.js & TypeScript Cheat Sheet 🚀

Express.js is a minimal and flexible Node.js web application framework. Using it with TypeScript provides type safety and autocomplete for requests, responses, and middleware routing.

---

## ⚡ The Core Express Types (Mongoose & Node Context)

In TypeScript, you import these types from the `@types/express` package:

```typescript
import { Request, Response, NextFunction } from "express";
```

### 1. `Request` (The Incoming Packet)
Represents the HTTP request sent by the client. Key properties:
* `req.body`: Contains key-value pairs of data submitted in the request body (requires `express.json()` middleware).
* `req.params`: Contains route parameters (e.g., in `/users/:id`, `req.params.id` retrieves the ID).
* `req.query`: Contains URL query parameters (e.g., in `/search?q=shoes`, `req.query.q` retrieves `"shoes"`).
* `req.headers`: Holds the request headers (like `req.headers.authorization`).
* `req.cookies`: Holds cookie parameters sent by the client (requires `cookie-parser`).
* `req.ip`: The client's IP address.

### 2. `Response` (The Outgoing Packet)
Represents the HTTP response that Express sends when it finishes processing. Key methods:
* `res.status(code)`: Sets the HTTP status code (chainable, e.g. `res.status(201).json(...)`).
* `res.json(data)`: Sends a JSON response. Automatically sets the `Content-Type` header to `application/json`.
* `res.send(body)`: Sends a raw string or buffer response.
* `res.cookie(name, value, options)`: Sets a cookie on the browser.
* `res.clearCookie(name, options)`: Deletes a cookie.
* `res.setHeader(name, value)`: Sets a custom HTTP header.
* `res.sendStatus(code)`: Sets the status code and sends its string representation as the response body (e.g. `res.sendStatus(404)` sends `"Not Found"`).

### 3. `NextFunction` (The Gatekeeper)
A function that, when executed, passes control to the **next** middleware in the queue.
* Running `next()` tells Express to execute the next route handler.
* Running `next(error)` (passing an argument) tells Express to bypass all normal routes and jump directly to the **Global Error Handling Middleware**.

---

## 📂 Next Steps in this Folder
* Learn about middleware chains, async catch wrappers, and graceful shutdowns: [DETAILED_NOTES.md](file:///f:/Practice/Express/DETAILED_NOTES.md)
* Look at code blueprints for global error handlers and custom request extensions: [EXAMPLES.md](file:///f:/Practice/Express/EXAMPLES.md)
* Build a request logger and auth middleware: [EXERCISE.md](file:///f:/Practice/Express/EXERCISE.md)
