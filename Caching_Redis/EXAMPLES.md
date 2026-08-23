# Caching in Action: Express & Redis (Cache-Aside) 🛠️

Below is a complete, production-ready implementation of a **Cache-Aside** caching system using **TypeScript**, **Express**, and the official **`redis`** client library (v4+).

---

## 1. Redis Client Setup (`redisClient.ts`)

Centralizes connection setup and exports the client.

```typescript
import { createClient } from "redis";

// Create and configure the Redis client
const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

redisClient.on("error", (err) => console.error("Redis Client Error:", err));
redisClient.on("connect", () => console.log("Successfully connected to Redis!"));

// Connect asynchronously (usually called when bootstrapping your Express app)
(async () => {
  await redisClient.connect();
})();

export default redisClient;
```

---

## 2. Express Controller: Cache-Aside Read (`GET`)

Implements the standard caching pipeline: check cache -> database query on miss -> update cache with a TTL.

```typescript
import { Request, Response, NextFunction } from "express";
import redisClient from "./redisClient";

// Simulated Database call
async function fetchUserFromDatabase(userId: string) {
  console.log(`[DB] Fetching user ${userId} from Postgres...`);
  // Simulate slow DB response (500ms latency)
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (userId === "404") return null;
  return { id: userId, username: "dev_ninja", role: "admin" };
}

export const getUserById = async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const cacheKey = `user:${id}`;

  try {
    // 1. Check Redis Cache
    const cachedUser = await redisClient.get(cacheKey);

    if (cachedUser) {
      console.log(`[Redis] Cache Hit for key: ${cacheKey}`);
      // Parse the JSON string back into an object and return
      return res.status(200).json(JSON.parse(cachedUser));
    }

    console.log(`[Redis] Cache Miss for key: ${cacheKey}`);

    // 2. Query Postgres Database
    const user = await fetchUserFromDatabase(id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // 3. Save to Redis Cache with a TTL (Time to Live) of 1 hour (3600 seconds)
    // We stringify the object since Redis keys store strings
    await redisClient.set(cacheKey, JSON.stringify(user), {
      EX: 3600, // Expire in 3600 seconds (1 hour)
    });

    // 4. Return database result to client
    return res.status(200).json(user);
  } catch (error) {
    // If Redis fails, don't crash the server. Log error and fallback to DB.
    console.error("Cache system failed:", error);
    try {
      const user = await fetchUserFromDatabase(id);
      return res.status(200).json(user);
    } catch (dbError) {
      next(dbError);
    }
  }
};
```

---

## 3. Express Controller: Cache Invalidation Write (`PUT`)

Ensures that whenever data is modified, the cache is immediately invalidated to prevent stale data reads.

```typescript
import { Request, Response, NextFunction } from "express";
import redisClient from "./redisClient";

async function updateUserInDatabase(userId: string, updateData: any) {
  console.log(`[DB] Updating user ${userId} in Postgres...`);
  return { id: userId, ...updateData };
}

export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const cacheKey = `user:${id}`;

  try {
    // 1. Update primary database
    const updatedUser = await updateUserInDatabase(id, req.body);

    // 2. Invalidate cache (Delete key)
    // Deleting ensures the next read will hit the DB and cache the fresh data.
    await redisClient.del(cacheKey);
    console.log(`[Redis] Evicted stale cache key: ${cacheKey}`);

    return res.status(200).json({
      message: "User updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};
```
