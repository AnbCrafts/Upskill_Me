# API & Database Security: Conceptual Study Notes 📚

Securing an application requires defense-in-depth: protecting the **API network gateways** and protecting the **Database storage layers**.

---

## 🌐 Part 1: API Layer Security (The Perimeter)

### 1. CORS (Cross-Origin Resource Sharing) Whitelisting
* **The Vulnerability:** By default, browsers prevent scripts on one origin (e.g., `hacker.com`) from reading data from another (e.g., `your-api.com`). If you set `Access-Control-Allow-Origin: *`, you open your API endpoints to data theft from any malicious website your user visits.
* **The Methodology:** Implement a strict **CORS Origin Whitelist**. If the origin header of the request is not in the whitelist, block it immediately.

### 2. Rate Limiting (Brute Force Defense)
* **The Vulnerability:** If you leave your `/api/auth/login` or `/api/auth/forgot-password` endpoints unrestricted, an attacker can automate millions of requests to guess user passwords or exhaust server resources (DDoS).
* **The Methodology:** Limit requests per IP address over a specific timeframe (e.g., max 100 requests per 15 minutes, and max 5 attempts on the login route).

### 3. Helmet.js (HTTP Header Hardening)
* **The Vulnerability:** Browsers read headers to determine security policies. Default headers allow other sites to embed your site in an iframe (Clickjacking), or allow the browser to execute scripts loaded from malicious domains.
* **The Methodology:** Use Helmet.js to enforce secure response headers:
  * `Content-Security-Policy (CSP)`: Dictates which domains the browser is allowed to load scripts, styles, and images from.
  * `X-Frame-Options: DENY`: Prevents your website from being embedded inside another site's iframes (stops clickjacking attacks).

---

## 🗄️ Part 2: Database Layer Security (The Vault)

### 1. SQL & NoSQL Injection Defense

#### 🚫 SQL Injection (SQLi)
* **The Issue:** Concatenating raw user inputs into SQL strings:
  `SELECT * FROM users WHERE username = '` + req.body.username + `'`
  If the input is `' OR 1=1 --`, the query executes as:
  `SELECT * FROM users WHERE username = '' OR 1=1 --'` (always returns true, logging the hacker in).
* **The Methodology:** Always use **Parameterized Queries** (Prepared Statements). The database treats inputs strictly as strings/parameters, never as executable SQL commands.

#### 🚫 NoSQL Injection (MongoDB)
* **The Issue:** Express parses JSON body objects automatically. If you write:
  `User.findOne({ email: req.body.email, password: req.body.password })`
  And a hacker submits this payload:
  `{ "email": { "$ne": null }, "password": { "$ne": null } }`
  Mongoose queries: `find({ email: { $ne: null }, password: { $ne: null } })`. This matches the first user in the database (usually the Admin), bypassing login entirely!
* **The Methodology:** Sanitize input objects before querying. Strip out any keys starting with `$` or `.` using query sanitization libraries like `mongo-sanitize`.

### 2. Protecting Sensitive Data: Hashing vs. Encryption

#### 🔑 Password Hashing (Irreversible)
* **Rule:** Never store passwords in plaintext. If your database is breached, all accounts are compromised.
* **Methodology:** Use a slow hashing algorithm like **Bcrypt** or **Argon2** with a salt. Hashing is a one-way mathematical function; it cannot be reversed. You compare password submissions by re-hashing the input and matching the resulting string.

#### 🔒 Data Encryption (Reversible)
* **Rule:** For sensitive data that *must* be retrieved in plaintext (like bank accounts or tax IDs), hashing won't work because you need to read the data.
* **Methodology:** Use **Symmetric Encryption** (AES-256-GCM) with an encryption key stored securely in environment variables. If the database file is stolen, the data remains unreadable without the key.

---

## 🔗 Next Steps
* See concrete implementations of rate limiters, sanitizers, and database column encryptions: [EXAMPLES.md](file:///f:/Practice/Security_OWASP/EXAMPLES.md)
* Audit and secure an actual API route: [EXERCISE.md](file:///f:/Practice/Security_OWASP/EXERCISE.md)
