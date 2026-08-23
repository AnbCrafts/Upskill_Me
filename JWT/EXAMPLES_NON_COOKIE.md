# JWT in Action: Non-Cookie Architecture (Authorization Header) 🛠️

In this architecture, JWTs are stored in memory or `localStorage` on the frontend, and sent to the server in the `Authorization` header.

---

## 1. Token Utilities (`jwtUtils.ts`)
Using the `jsonwebtoken` library to sign and verify tokens.

```typescript
import jwt from "jsonwebtoken";

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || "access-secret-123";
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || "refresh-secret-123";

export interface TokenPayload {
  userId: string;
  role: string;
}

// Generate a short-lived access token (15 mins)
export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, { expiresIn: "15m" });
}

// Generate a long-lived refresh token (7 days)
export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: "7d" });
}

// Verify Access Token
export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, ACCESS_TOKEN_SECRET) as TokenPayload;
}

// Verify Refresh Token
export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, REFRESH_TOKEN_SECRET) as TokenPayload;
}
```

---

## 2. Authentication Middleware (`authMiddleware.ts`)
Interceptors that verify the incoming Bearer token before routing requests to controllers.

```typescript
import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, TokenPayload } from "./jwtUtils";

// Extend Express Request interface to hold user details
export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export const authenticateToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  // 1. Get header value
  const authHeader = req.headers["authorization"];
  
  // Format should be: "Bearer <token>"
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access token missing. Authentication required."
    });
  }

  try {
    // 2. Verify token
    const decoded = verifyAccessToken(token);
    
    // 3. Attach payload data to request object
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: "Invalid or expired access token."
    });
  }
};
```

---

## 3. Auth Controller & Routes (`authController.ts`)
Handling login, accessing protected data, and refreshing tokens.

```typescript
import { Request, Response } from "express";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "./jwtUtils";
import { AuthenticatedRequest } from "./authMiddleware";

// Simulated database array of active refresh tokens (for revocation validation)
let refreshTokensDb: string[] = [];

// Login Route
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  // ... perform database password checks ...

  const userPayload = { userId: "user-123", role: "admin" };

  // Generate both tokens
  const accessToken = generateAccessToken(userPayload);
  const refreshToken = generateRefreshToken(userPayload);

  // Store refresh token in database/Redis
  refreshTokensDb.push(refreshToken);

  // Return both tokens in response body
  return res.status(200).json({
    success: true,
    accessToken,
    refreshToken
  });
};

// Refresh Access Token Route (exchanging refresh token for new access token)
export const refreshAccessToken = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ message: "Refresh token is required." });
  }

  // Check if token exists in database (otherwise it has been revoked)
  if (!refreshTokensDb.includes(refreshToken)) {
    return res.status(403).json({ message: "Invalid or revoked refresh token." });
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const newAccessToken = generateAccessToken({
      userId: decoded.userId,
      role: decoded.role
    });

    return res.status(200).json({
      success: true,
      accessToken: newAccessToken
    });
  } catch (error) {
    return res.status(403).json({ message: "Invalid or expired refresh token." });
  }
};

// Protected endpoint
export const getDashboardData = (req: AuthenticatedRequest, res: Response) => {
  // Access user details from req.user populated by auth middleware
  return res.status(200).json({
    message: `Hello user ${req.user?.userId}! Here is your admin dashboard data.`
  });
};
```
