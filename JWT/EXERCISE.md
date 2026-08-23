# JWT: Revocation & Blacklisting Challenge 🏋️‍♂️

JWTs are stateless: once signed, they are valid until their expiration date (`exp`). If a user logs out, their Access Token is still valid for 15 minutes!

To solve this, we can implement **Token Revocation**. In this exercise, you will create a simple blocklist mechanism using a simulated **Redis cache** in TypeScript.

---

## 🎯 The Task
Build two backend handlers:
1. **`logoutHandler`:** Takes the current user's `accessToken` and **stores it in the Redis blacklist** with a TTL matching the token's remaining time.
2. **`checkBlacklistMiddleware`:** Checks if the incoming authorization token is blacklisted. If yes, it returns `401 Unauthorized` immediately.

---

## 🏗️ Starting Code Template (TypeScript)

```typescript
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Simulated In-Memory Redis Cache
export const redisBlacklist = new Set<string>();

export interface AuthenticatedRequest extends Request {
  user?: any;
  token?: string; // Storing the raw token string
}
```

---

## 💡 Reveal the Blacklisting Solution

<details>
<summary><b>👉 Click here to reveal the Blacklist implementation</b></summary>

### 🛠️ Token Blacklisting Solution (TypeScript)

```typescript
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Simulated In-Memory Redis Cache
export const redisBlacklist = new Set<string>();

export interface AuthenticatedRequest extends Request {
  user?: any;
  token?: string; // Holds raw token string for blacklisting
}

const JWT_SECRET = process.env.ACCESS_TOKEN_SECRET || "access-secret-123";

// ==========================================
// 1. BLACKLIST CHECKING MIDDLEWARE
// ==========================================
export const checkBlacklist = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  // Check if token exists in Redis blacklist
  if (redisBlacklist.has(token)) {
    return res.status(401).json({
      success: false,
      message: "Token has been revoked. Please log in again."
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    req.token = token; // Store raw token for logout handler
    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid token" });
  }
};

// ==========================================
// 2. LOGOUT & REVOCATION CONTROLLER
// ==========================================
export const logout = async (req: AuthenticatedRequest, res: Response) => {
  const token = req.token;

  if (!token) {
    return res.status(400).json({ message: "No token provided." });
  }

  try {
    // Decode token to find expiration timestamp (exp is in seconds)
    const decoded = jwt.decode(token) as jwt.JwtPayload;
    
    if (decoded && decoded.exp) {
      const nowInSeconds = Math.floor(Date.now() / 1000);
      const remainingTime = decoded.exp - nowInSeconds;

      if (remainingTime > 0) {
        // Add token to Redis blacklist with a TTL equal to remaining lifetime
        // (In real Redis: await redis.set(token, "revoked", "EX", remainingTime))
        redisBlacklist.add(token);
        console.log(`Token blacklisted for ${remainingTime} seconds.`);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Logged out. Token successfully revoked."
    });
  } catch (error) {
    return res.status(500).json({ message: "Error revoking token." });
  }
};
```
</details>
