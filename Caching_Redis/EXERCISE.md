# Caching & Redis: Reusable Caching Wrapper Challenge 🏋️‍♂️

In this exercise, you will create a reusable, generic **caching wrapper utility** in TypeScript. 

Writing cache checks directly inside every single controller leads to repetitive code. Creating a generic wrapper encapsulates the caching logic.

---

## 🎯 The Task
Write a function `getOrSetCache` with the following characteristics:

1. **Parameters:**
   * `key`: (string) The Redis cache key.
   * `ttl`: (number) Expiration time in seconds.
   * `fallback`: (function) An async function that fetches the data from the database if the cache misses.
2. **Returns:** The cached or newly fetched data (handling JSON serialization automatically).
3. **Safety:** If Redis is down, it should catch the error, log it, and safely fall back to executing the database fallback function without crashing the request.

---

## 🏗️ Starting Code Template (TypeScript)

```typescript
import redisClient from "./redisClient";

export async function getOrSetCache<T>(
  key: string,
  ttl: number,
  fallback: () => Promise<T>
): Promise<T> {
  // Your code here...
}
```

---

## 💡 Reveal the Caching Wrapper Solution

<details>
<summary><b>👉 Click here to reveal the generic wrapper implementation</b></summary>

### 🛠️ Refactored Reusable Caching Utility (TypeScript)

```typescript
import redisClient from "./redisClient";

export async function getOrSetCache<T>(
  key: string,
  ttl: number,
  fallback: () => Promise<T>
): Promise<T> {
  try {
    // 1. Try to read from Redis
    const cachedData = await redisClient.get(key);

    if (cachedData) {
      console.log(`[Cache Wrapper] Hit for key: ${key}`);
      return JSON.parse(cachedData) as T;
    }

    console.log(`[Cache Wrapper] Miss for key: ${key}. Fetching fallback...`);

    // 2. Fetch from primary source (e.g. database query)
    const freshData = await fallback();

    // 3. Cache the fresh data in Redis with the given TTL
    await redisClient.set(key, JSON.stringify(freshData), {
      EX: ttl,
    });

    return freshData;
  } catch (error) {
    // 4. Fault Tolerance: If Redis fails, log it and run the fallback
    console.error(`[Cache Wrapper Error] Redis failed for key ${key}:`, error);
    return await fallback();
  }
}

// ==========================================
// How to use it in your controllers:
// ==========================================
interface UserProfile { id: string; name: string; email: string }

export const getUserProfile = async (req: any, res: any) => {
  const userId = req.params.id;

  // Extremely clean! No raw cache logic cluttering the controller
  const profile = await getOrSetCache<UserProfile>(
    `profile:${userId}`,
    600, // Cache for 10 minutes
    async () => {
      // Database query definition
      return await db.query(`SELECT * FROM users WHERE id = $1`, [userId]);
    }
  );

  return res.json(profile);
};
```
</details>
