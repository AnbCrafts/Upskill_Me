# Caching & Redis: Detailed Study Notes 📚

RAM is magnitudes faster than hard drives. Moving data into memory (RAM) reduces database load, handles high traffic spikes, and provides sub-millisecond response times.

---

## 1. Disk vs. Memory Latency
* **Relational Databases (MySQL, PostgreSQL):** Write data to persistent disk storage (SSD/HDD) to guarantee ACID properties. Disk searches require disk seeks, which take milliseconds.
* **In-Memory Caches (Redis):** Keep all data directly in RAM. Memory lookups take **microseconds** (1000x faster than disk).
* **Read-to-Write Ratio:** Caching is highly effective when your system reads data much more often than it writes it (e.g., product catalogs, user profiles, configurations).

---

## 2. Cache-Aside Strategy (The Standard Pipeline)
In web development, the **Cache-Aside** (or Lazy Loading) pattern is the most common approach:

### 🔍 Read Workflow:
1. Application receives a request (e.g. `GET /products/123`).
2. App checks Redis for key `product:123`.
3. **Cache Hit:** Redis returns the product JSON data. App returns it immediately. (DB is never touched).
4. **Cache Miss:** Redis returns null. App queries MySQL database.
5. App writes the product data into Redis (with a TTL like 1 hour) for future requests.
6. App returns the data to the client.

### ✏️ Write Workflow (Invalidation):
* When updating product 123, the app must update the MySQL database first, and then **DELETE/DELETE** the key `product:123` from Redis.
* **Why delete instead of update?** If two write operations update the cache concurrently, a race condition could store stale data. Deleting ensures the next read will fetch the fresh database record.

---

## 3. Cache Eviction Policies
What happens when your Redis server runs out of memory (RAM)? Instead of crashing, Redis ejects older data based on a configured **Eviction Policy**:

* **noeviction (Default):** Returns out-of-memory errors when trying to write new data.
* **volatile-lru (Least Recently Used):** Evicts keys that haven't been requested for the longest time, but *only* if they have a TTL set.
* **allkeys-lru:** Evicts *any* key that is least recently used, regardless of whether it has a TTL.
* **volatile-lfu (Least Frequently Used):** Evicts keys that have been requested the lowest number of times.
* **volatile-ttl:** Evicts keys with the shortest remaining Time to Live first.

---

## 4. Solving Caching Hazards

### 🌋 1. Cache Avalanche (Expired Keys Collapse)
* **The Disaster:** You cache 50,000 product categories at midnight with a 24-hour TTL. Exactly 24 hours later, all 50,000 keys expire at the same second. Suddenly, your search traffic spikes and hits the database simultaneously, crashing your database.
* **The Solution:** Add a random offset (Jitter) to the expiration time.
  ```typescript
  // Instead of a flat 24 hours:
  const baseTtl = 24 * 60 * 60; // 24 hours in seconds
  const jitter = Math.floor(Math.random() * 600); // random 0 to 10 minutes
  const finalTtl = baseTtl + jitter;
  ```

### 🎯 2. Cache Penetration (Missing Keys Abuse)
* **The Disaster:** A user requests `GET /users/not-exist-abc`. Your code checks Redis (misses), queries DB (returns null). The user loops this request 10,000 times. Every single request goes directly to the database because nothing is ever cached.
* **The Solution:**
  1. **Cache Empty Results:** Store a dummy value (e.g. `__NULL__`) in Redis with a short TTL (like 5 minutes).
  2. **Bloom Filters:** A space-efficient data structure that can tell you with 100% certainty if a key *does not* exist in the database, blocking the query before it hits the cache or DB.

### 🐎 3. Cache Stampede (Dogpiling)
* **The Disaster:** A key containing the website homepage layout expires. In the millisecond it takes your server to run the database query to rebuild the homepage, 2,000 concurrent user requests hit the server, find the cache empty, and all query the database at once.
* **The Solution:** Use **Mutex Locking**. When a cache miss occurs, the server acquires a lock (e.g., using `SETNX` in Redis). Only the thread holding the lock fetches the DB data and updates the cache, while other threads wait or fetch old stale data.

---

## 🔗 Next Steps
* See Node/TypeScript implementations of the Cache-Aside pattern: [EXAMPLES.md](file:///f:/Practice/Caching_Redis/EXAMPLES.md)
* Build a reusable caching wrapper function: [EXERCISE.md](file:///f:/Practice/Caching_Redis/EXERCISE.md)
