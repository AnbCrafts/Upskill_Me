# Web Application Security & OWASP Cheat Sheet 🛡️

Web application security requires securing both the **API/network layer** and the **Database storage layer**. This guide outlines critical vulnerabilities (OWASP Top 10) and practical defensive strategies.

---

## ⚡ The OWASP Top 10 Web Risks (Quick Reference)

| Risk | What is it? | Technical Issue | Senior Fix |
| :--- | :--- | :--- | :--- |
| **Injection** | Unsanitized inputs executed as code. | Passing `req.body` directly to database query filters or raw SQL strings. | Parameterized queries (SQL) or query sanitization packages (NoSQL). |
| **Broken Auth** | Poorly implemented session/token logic. | Storing plain text passwords; predictable JWT secret keys; weak session limits. | Hash passwords with `bcrypt`; use strong 256-bit JWT secrets; set short TTLs. |
| **Broken Object Level Auth (BOLA / IDOR)** | Accessing resources without ownership check. | Fetching records by ID directly from URL params without checking user ownership. | Validate that `req.user.id === resource.ownerId` before sending data. |
| **Security Misconfiguration** | Default/weak server settings. | Exposing stack traces in production; open CORS (`Access-Control-Allow-Origin: *`). | Helmet middleware; configure explicit CORS whitelists; hide verbose errors. |
| **Sensitive Data Exposure** | Plaintext database records. | Storing credit card numbers, passwords, or emails without encryption at rest. | Encrypt columns using AES-256-GCM; hash passwords using `bcrypt`. |
| **Rate Limiting Deficit** | Brute force or DDoS vulnerability. | Leaving routes open to unlimited requests, allowing password cracking. | Apply `express-rate-limit` middleware on auth/sensitive endpoints. |

---

## 🛠️ Essential Node.js Security Packages
Run this in your terminal to install core defensive libraries:

```bash
npm install helmet cors express-rate-limit mongo-sanitize xss
```

---

## 📂 Next Steps in this Folder
* Learn exploit mechanics and API/DB security theory: [DETAILED_NOTES.md](file:///f:/Practice/Security_OWASP/DETAILED_NOTES.md)
* Look at code recipes for Helmet configs, sanitization, and DB column encryption: [EXAMPLES.md](file:///f:/Practice/Security_OWASP/EXAMPLES.md)
* Audit a buggy, vulnerable API: [EXERCISE.md](file:///f:/Practice/Security_OWASP/EXERCISE.md)
