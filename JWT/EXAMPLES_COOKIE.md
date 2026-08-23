# JWT in Action: Cookie-Based Architecture (HTTPOnly Cookies) 🛠️

In this architecture, tokens are stored inside browser cookies with the `httpOnly` flag. The browser automatically appends these cookies to requests, protecting them from XSS theft.

---

## 1. Cookie Configurations (`cookieConfig.ts`)
To protect against CSRF attacks, cookies must be configured with secure flags.

```typescript
import { CookieOptions } from "express";

const isProduction = process.env.NODE_ENV === "production";

export const accessTokenCookieOptions: CookieOptions = {
  httpOnly: true, // 🔒 Crucial: JavaScript cannot access this cookie (Stops XSS)
  secure: isProduction, // 🔒 Send only over HTTPS in production
  sameSite: "lax", // 🔒 Protects against standard CSRF attacks
  maxAge: 15 * 60 * 1000, // Expires in 15 minutes (matches Access Token expiry)
};

export const refreshTokenCookieOptions: CookieOptions = {
  ...accessTokenCookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000, // Expires in 7 days (matches Refresh Token expiry)
};
```

---

## 2. Authentication Middleware (`cookieAuthMiddleware.ts`)
Reads the cookie value using Express `cookie-parser` middleware.

```typescript
import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, TokenPayload } from "./jwtUtils";

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export const authenticateCookieToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  // 1. Read token from cookies (requires 'cookie-parser' middleware in express app setup)
  const token = req.cookies.accessToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication cookie missing. Please log in."
    });
  }

  try {
    // 2. Verify token
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: "Expired or invalid authentication session."
    });
  }
};
```

---

## 3. Cookie Controllers (`cookieAuthController.ts`)
Setting cookies during Login, clearing them on Logout, and refreshing them.

```typescript
import { Request, Response } from "express";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "./jwtUtils";
import { accessTokenCookieOptions, refreshTokenCookieOptions } from "./cookieConfig";

// 1. LOGIN: Setting tokens inside cookies
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  // ... authenticate user database validation ...

  const userPayload = { userId: "user-999", role: "user" };

  const accessToken = generateAccessToken(userPayload);
  const refreshToken = generateRefreshToken(userPayload);

  // Set tokens as cookies in response
  res.cookie("accessToken", accessToken, accessTokenCookieOptions);
  res.cookie("refreshToken", refreshToken, refreshTokenCookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logged in successfully."
  });
};

// 2. LOGOUT: Clearing cookies
export const logout = async (req: Request, res: Response) => {
  // Clear the cookies by setting their values to empty and immediately expiring them
  res.clearCookie("accessToken", accessTokenCookieOptions);
  res.clearCookie("refreshToken", refreshTokenCookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully."
  });
};

// 3. REFRESH: Auto-reading and setting new tokens in cookies
export const refreshCookies = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    
    // Generate fresh tokens
    const newAccessToken = generateAccessToken({ userId: decoded.userId, role: decoded.role });
    const newRefreshToken = generateRefreshToken({ userId: decoded.userId, role: decoded.role });

    // Update both cookies
    res.cookie("accessToken", newAccessToken, accessTokenCookieOptions);
    res.cookie("refreshToken", newRefreshToken, refreshTokenCookieOptions);

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully."
    });
  } catch (error) {
    // If refresh token is expired, clear cookies immediately
    res.clearCookie("accessToken", accessTokenCookieOptions);
    res.clearCookie("refreshToken", refreshTokenCookieOptions);
    return res.status(403).json({ message: "Invalid refresh session." });
  }
};
```
