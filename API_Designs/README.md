# API Designs Cheat Sheet & Overview 🌐

An API (Application Programming Interface) is the bridge that allows different software applications to communicate. Mid/Senior developers design clean, predictable, and scalable interfaces.

---

## ⚡ The Four Main API Paradigms

| API Paradigm | Protocol / Tech | Communication Model | Best For | Pros | Cons |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REST** | HTTP | Request-Response (Stateless) | General web/mobile apps, CRUD APIs. | Simple, standard, cacheable, highly supported. | Over-fetching / Under-fetching of data. |
| **GraphQL** | HTTP | Request-Response (Client-specified query) | Complex data graphs, dashboards, mobile clients. | Clients request *only* the fields they need. | Hard to cache, complex backend resolvers, N+1 query risk. |
| **gRPC** | HTTP/2 + Protobuf | Request-Response & Streaming | Microservice-to-microservice communication. | High speed, type safety, low CPU/bandwidth footprint. | Hard to call directly from browsers, not human-readable raw payloads. |
| **WebSockets** | TCP | Bidirectional (Persistent) | Real-time chat, live notifications, gaming. | Instant push communication from server to client. | Hard to scale, requires maintaining active connections. |

---

## 💡 REST Status Codes Cheat Sheet

* **`200 OK`**: Request succeeded (default for GET/PUT).
* **`201 Created`**: Resource created successfully (default for POST).
* **`204 No Content`**: Request succeeded, but no data returned (default for DELETE).
* **`304 Not Modified`**: Cached response is still valid (performance helper).
* **`400 Bad Request`**: Client-side error (invalid payload or params).
* **`401 Unauthorized`**: Authentication missing or invalid (no token).
* **`403 Forbidden`**: Authenticated, but lacks permissions (access denied).
* **`404 Not Found`**: Resource does not exist.
* **`429 Too Many Requests`**: Client exceeded rate limits.
* **`500 Internal Server Error`**: Unexpected server-side crash.

---

## 📂 Next Steps in this Folder
* Read REST best practices, GraphQL schema concepts, and Webhook flows: [DETAILED_NOTES.md](file:///f:/Practice/API_Designs/DETAILED_NOTES.md)
* Look at code recipes for REST Express controllers, GraphQL schemas, and WebSockets: [EXAMPLES.md](file:///f:/Practice/API_Designs/EXAMPLES.md)
* Design a clean REST API schema yourself: [EXERCISE.md](file:///f:/Practice/API_Designs/EXERCISE.md)
