# Security in Action: Middleware, Sanitization, & Encryption 🛠️

Below are complete, production-grade security implementations for Node/Express APIs and databases using **TypeScript**.

---

## 1. API Perimeter Security: CORS, Helmet, & Rate Limiting

Configuring express middleware to secure the network entry point.

```typescript
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();

// 1. Enforce Secure HTTP Response Headers using Helmet
app.use(helmet()); 

// 2. Strict CORS Whitelist Configuration
const allowedOrigins = ["https://myfrontend.com", "https://admin.myfrontend.com"];

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // In production, block requests with no origin (like raw curl or Postman requests)
    if (!origin) {
      return callback(new Error("CORS Policy: Access Denied."));
    }
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error("CORS Policy: Origin Access Denied."));
    }
  },
  credentials: true, // Allow cookies
};

app.use(cors(corsOptions));

// 3. Rate Limiting: Limit requests from the same IP to prevent DDoS
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 100, // Limit each IP to 100 requests per window
  message: "Too many requests from this IP. Please try again after 15 minutes.",
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

app.use("/api/", apiLimiter);
```

---

## 2. NoSQL Injection Prevention Middleware

Interceptors that sanitize request objects to prevent MongoDB query manipulation.

```typescript
import { Request, Response, NextFunction } from "express";
import sanitize from "mongo-sanitize";

// This middleware recursively strips out any keys starting with "$" or "."
export const sanitizeRequestQuery = (req: Request, res: Response, next: NextFunction) => {
  req.body = sanitize(req.body);
  req.query = sanitize(req.query);
  req.params = sanitize(req.params);
  next();
};

// ==========================================
// How it protects you:
// If a user submits: { "email": { "$ne": null } }
// sanitize() strips it, returning: { "email": null }
// ==========================================
```

---

## 3. IDOR / Resource Ownership Check Middleware

Ensures a user cannot view, update, or delete another user's resources just by guessing the database ID.

```typescript
import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../types"; // Extends Request with req.user

// Simulated Database Model fetcher
async function getInvoiceOwnerId(invoiceId: string): Promise<string | null> {
  // Queries DB... returns ownerId (e.g. "user-123")
  return invoiceId === "inv-valid" ? "user-123" : null;
}

export const checkInvoiceOwnership = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const { invoiceId } = req.params;
  const loggedInUserId = req.user?.id; // Decoded from JWT
  const userRole = req.user?.role;

  try {
    const ownerId = await getInvoiceOwnerId(invoiceId);

    if (!ownerId) {
      return res.status(404).json({ message: "Invoice not found." });
    }

    // 🔒 Authorization Rule: Owner or Admin can access
    if (ownerId !== loggedInUserId && userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You do not own this resource."
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};
```

---

## 4. Database Field Encryption (AES-256-GCM)

A secure utility to encrypt and decrypt sensitive fields (e.g., social security numbers or credit cards) in Mongoose.

```typescript
import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const SECRET_KEY = process.env.DB_ENCRYPTION_KEY || "my-ultra-secure-key-32-chars-long!"; // Must be 32 bytes

export class CryptoUtil {
  // Encrypt plaintext into a secure token
  static encrypt(text: string): string {
    const iv = crypto.randomBytes(12); // Initialization Vector (12 bytes for GCM)
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(SECRET_KEY), iv);

    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag().toString("hex"); // Guarantees integrity

    // Combine IV, AuthTag, and Ciphertext separated by colons
    return `${iv.toString("hex")}:${authTag}:${encrypted}`;
  }

  // Decrypt secure token back to plaintext
  static decrypt(encryptedData: string): string {
    const [ivHex, authTagHex, encryptedText] = encryptedData.split(":");
    
    if (!ivHex || !authTagHex || !encryptedText) {
      throw new Error("Invalid encrypted format.");
    }

    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(SECRET_KEY), iv);

    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  }
}
```
