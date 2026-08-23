# JSON Web Tokens (JWT) Cheat Sheet & Secrets 🔐

JSON Web Token (JWT) is an open standard (RFC 7519) that defines a compact, self-contained way for securely transmitting information between parties as a JSON object. It is most commonly used for stateless authentication.

---

## ⚡ Generating Secure JWT Secret Keys via CLI
Never use weak strings like `"my-secret-key"`. Generate a cryptographically strong 256-bit (64-byte) hex string using one of these commands:

### 🟢 Using Node.js (Works on Windows/macOS/Linux)
```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 🟢 Using OpenSSL (Git Bash / WSL / macOS)
```bash
openssl rand -hex 64
```

### 🟢 Using PowerShell natively
```powershell
[byte[]]$bytes = new-object byte[] 64; (new-object System.Security.Cryptography.RNGCryptoServiceProvider).GetBytes($bytes); [System.BitConverter]::ToString($bytes) -replace '-'
```

---

## ⚡ The Two JWT Authentication Architectures

| Feature | Non-Cookie (Bearer Header) | Cookie-Based (httpOnly) |
| :--- | :--- | :--- |
| **Token Location** | Stored in memory / LocalStorage. | Stored in browser's cookie jar. |
| **Transmission** | Sent via header: `Authorization: Bearer <token>` | Sent automatically by browser on every request. |
| **XSS Vulnerability** | ⚠️ High (Malicious JS scripts can steal local storage tokens). | ✅ Low (JS cannot access `httpOnly` cookies). |
| **CSRF Vulnerability**| ✅ None (Headers must be attached manually by JS). | ⚠️ High (Browsers send cookies automatically on cross-origin requests). |
| **SameSite Protection**| N/A | Must set `SameSite=Strict` or `Lax` + `Secure` flags. |

---

## 💡 Access vs. Refresh Tokens Workflow
To balance security and user experience, seniors use **two** tokens:

1. **Access Token:**
   * *Lifespan:* Short (10–15 minutes).
   * *Storage:* In-memory (frontend state).
   * *Purpose:* Passed to API requests to authorize resource access.
2. **Refresh Token:**
   * *Lifespan:* Long (7–30 days).
   * *Storage:* Database/Redis (backend) & HTTPOnly Cookie (frontend).
   * *Purpose:* Exchanged for a *new* Access Token when the old one expires, keeping the user logged in.

---

## 📂 Next Steps in this Folder
* Read JWT structures, security trade-offs, and token revocation mechanics: [DETAILED_NOTES.md](file:///f:/Practice/JWT/DETAILED_NOTES.md)
* Build the Header-based authentication flow: [EXAMPLES_NON_COOKIE.md](file:///f:/Practice/JWT/EXAMPLES_NON_COOKIE.md)
* Build the HTTPOnly Cookie authentication flow: [EXAMPLES_COOKIE.md](file:///f:/Practice/JWT/EXAMPLES_COOKIE.md)
* Try the token generation exercises: [EXERCISE.md](file:///f:/Practice/JWT/EXERCISE.md)
