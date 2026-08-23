# API Designs: Detailed Study Notes 📚

Designing a clean API is about predictability, speed, and standard compliance. Here is the deep conceptual dive.

---

## 1. REST API Design Best Practices (The Gold Standard)
REST (Representational State Transfer) is resource-oriented. To design standard REST APIs, follow these strict rules:

### 🏷️ Rule 1: Use Plural Nouns, Never Verbs
Endpoints represent "resources" (nouns), not actions (verbs). Let the HTTP Method define the action.
* ❌ **Bad (Verby):** `POST /api/createUser`, `GET /api/getAllBooks`, `DELETE /api/deleteUser/123`
*  **Good (Resource-Oriented):**
  * `GET /api/users` (List all users)
  * `POST /api/users` (Create a user)
  * `GET /api/users/123` (Get specific user)
  * `DELETE /api/users/123` (Delete specific user)

### 🔄 Rule 2: HTTP Verbs and Idempotency
An HTTP method is **idempotent** if making the same request multiple times yields the exact same server state.
* **GET:** (Idempotent) Fetching data doesn't change anything.
* **PUT:** (Idempotent) Replaces a resource. Sending the exact same replacement payload 5 times results in the same state.
* **DELETE:** (Idempotent) Deleting an item once deletes it. Deleting it again does nothing new (still gone).
* **POST:** (Non-Idempotent) Creating a resource. Sending a POST request 5 times creates 5 separate database records.
* **PATCH:** (Non-Idempotent or Idempotent) Performs partial updates (e.g., incrementing a value like `balance += 10` is non-idempotent).

### 🏷️ Rule 3: Versioning
Always version your APIs to prevent breaking frontend clients when your database schema changes:
* **URL Path Versioning (Most Common):** `https://api.example.com/v1/products`
* **Header Versioning:** Passing `Accept: application/vnd.company.v2+json` in headers.

### 🔍 Rule 4: Filtering, Sorting, and Pagination
Never return thousands of database records at once.
* **Filtering:** `GET /api/orders?status=shipped&payment=paid`
* **Sorting:** `GET /api/orders?sort=-createdAt` (minus means descending)
* **Pagination (Offset-based):** `GET /api/orders?page=2&limit=25`

---

## 2. GraphQL Core & The N+1 Problem
GraphQL solves REST's issues of **Over-fetching** (getting more fields than needed) and **Under-fetching** (needing to hit 3 endpoints to get all data).

### ⚠️ The N+1 Query Problem:
The biggest backend issue in GraphQL.
* **The Scenario:** You query a list of 100 `Books`, and for each book, you want to retrieve its `Author`.
* **The Bug:** Your GraphQL engine fetches the list of books (1 query). Then, for each of the 100 books, it runs a database query to find the author (100 queries). Total = 101 queries (N+1). This crashes database performance.
* **The Solution:** Use **DataLoaders**. DataLoaders batch the requested IDs and fetch all authors in a single query (e.g., `SELECT * FROM authors WHERE id IN (1, 2, 3...)`), reducing queries from N+1 to just 2.

---

## 3. gRPC: High-Performance Microservices
Used inside large backend architectures for server-to-server communication.
* **Protocol Buffers (Protobuf):** Data is serialized into compact binary format rather than heavy text JSON strings, saving bandwidth.
* **HTTP/2:** Supports multiplexing (sending multiple requests over a single TCP connection concurrently) and bidirectional streaming.
* **Type Safety:** You write a `.proto` schema file, and gRPC auto-generates client/server interfaces for JS, Python, Go, C++, etc.

---

## 4. WebSockets vs. Webhooks (Real-Time Flows)

### 🔌 WebSockets:
* **Model:** Bi-directional, persistent TCP connection.
* **Use Case:** Chat client, real-time sports feed, online games.
* **Direction:** Client ◄──► Server.

### 🪝 Webhooks:
* **Model:** One-way HTTP POST triggered by server events.
* **Use Case:** Stripe notifying your server that a user's credit card was charged; GitHub alerting a build server that code was pushed.
* **Direction:** Server ──► External Client URL (registered callback URL).

---

## 🔗 Next Steps
* See REST, GraphQL resolvers, and WebSockets in code: [EXAMPLES.md](file:///f:/Practice/API_Designs/EXAMPLES.md)
* Design a clean REST API structure: [EXERCISE.md](file:///f:/Practice/API_Designs/EXERCISE.md)
