# JWT Architecture: Conceptual Study Notes 📚

JSON Web Tokens allow servers to authenticate requests without storing session records in memory. Here is how they work under the hood.

---

## 1. Anatomy of a JWT
A JWT is a string split into three parts separated by dots (`.`): `xxxxx.yyyyy.zzzzz`

```
  Base64(Header)  .  Base64(Payload)  .      Signature
  ┌────────────┐     ┌─────────────┐     ┌───────────────┐
  │ {"alg":..} │  .  │ {"id":123}  │  .  │ HMACSHA256(..)│
  └────────────┘     └─────────────┘     └───────────────┘
```

1. **Header (Type & Algorithm):**
   * Tells the server how the token is signed.
   * Example: `{"alg": "HS256", "typ": "JWT"}` encoded in Base64Url.
2. **Payload (Claims/Data):**
   * Stores the user data (like `userId` and `role`) and metadata (like `iat` - issued at, and `exp` - expiration time).
   * Example: `{"sub": "12345", "role": "admin", "exp": 1787493200}`.
3. **Signature (Security Seal):**
   * Created by combining the encoded header, the encoded payload, and a private secret key using the specified algorithm (like HS256).
   * Formula: `HMACSHA256(base64Url(header) + "." + base64Url(payload), secret)`
   * **Why it's secure:** If a hacker modifies the payload (e.g. changing their role to `"admin"`), the signature will no longer match. The server detects this tampering instantly and rejects the request.

---

## 2. Symmetric vs. Asymmetric Signing
* **Symmetric Signing (HS256):** The same secret key is used by the server to sign the token and to verify it. (Best for single-server/monolith backends).
* **Asymmetric Signing (RS256):** The authentication server signs the token using a **Private Key**, and other microservices verify the signature using a public **Public Key**. (Best for SSO - Single Sign-On and distributed microservices).

---

## 3. Mitigating XSS and CSRF Attacks

### ⚔️ XSS (Cross-Site Scripting)
* **The Threat:** Attackers inject malicious JavaScript into your site (e.g. via an unescaped comment box). If your JWT is stored in `localStorage`, the script runs `localStorage.getItem("token")` and sends it to the attacker's server.
* **The Mitigation:** Store tokens in **HTTPOnly Cookies**. These cookies are managed entirely by the browser; JavaScript cannot read or access them.

### ⚔️ CSRF (Cross-Site Request Forgery)
* **The Threat:** Browsers send cookies automatically on every request. If your JWT is in a cookie, and a user clicks a malicious link pointing to `your-app.com/api/delete-account`, the browser will attach the authentication cookie automatically.
* **The Mitigation:**
  1. Set the cookie flags: `SameSite=Lax` or `SameSite=Strict`. This stops the browser from sending cookies on cross-origin requests.
  2. Ensure your backend only allows modifications via `POST/PUT/PATCH/DELETE` methods, and require a custom HTTP header (like `X-Requested-With`) which cannot be set automatically by standard HTML forms.

---

## 4. Advanced: Refresh Token Rotation (RTR)
What if a user's Refresh Token is stolen? Under normal circumstances, the thief can generate new access tokens indefinitely. To prevent this, we use **Refresh Token Rotation (RTR)**:

1. When a client sends a `RefreshToken-A` to get a new access token, the server returns `AccessToken-B` **AND** a brand-new `RefreshToken-B`.
2. The server invalidates `RefreshToken-A`.
3. **Breach Detection:** If an attacker steals `RefreshToken-A` and tries to reuse it, the server detects that the token was already used. Assuming a hack occurred, the server instantly invalidates **all** active refresh tokens in that user session family, forcing both the attacker and the real user to log out.

---

## 🔗 Next Steps
* See how to write Header-based JWT auth: [EXAMPLES_NON_COOKIE.md](file:///f:/Practice/JWT/EXAMPLES_NON_COOKIE.md)
* See how to write Cookie-based JWT auth: [EXAMPLES_COOKIE.md](file:///f:/Practice/JWT/EXAMPLES_COOKIE.md)
