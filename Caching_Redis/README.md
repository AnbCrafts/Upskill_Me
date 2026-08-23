# Caching & Redis Cheat Sheet & Overview ⚡

Caching is the process of storing copies of data in a high-speed data storage layer (usually in-memory) so that future requests can be served faster. **Redis** (Remote Dictionary Server) is the industry standard for caching.

---

## ⚡ Redis Key-Value Store TL;DR

| Data Type | Description | Best Used For | Useful Command |
| :--- | :--- | :--- | :--- |
| **Strings** | Binary-safe text or numbers (max 512MB). | HTML pages, API JSON responses, locks. | `SET`, `GET`, `INCR` |
| **Hashes** | Fields and values (like a JS object). | User profiles, session storage. | `HSET`, `HGET`, `HGETALL` |
| **Lists** | Lists of strings sorted by insertion order. | Message queues, activity logs. | `LPUSH`, `RPOP`, `LRANGE` |
| **Sets** | Unordered collections of unique strings. | Tracking unique visitors, tagging systems. | `SADD`, `SISMEMBER`, `SINTER` |
| **Sorted Sets** | Sets where every member is associated with a score. | Leaderboards, rate limiters. | `ZADD`, `ZRANGE`, `ZREVRANK` |

---

## 💡 Caching Strategies at a Glance

* **Cache-Aside (Lazy Loading):** The application queries the cache. If it misses, it fetches from the DB, stores it in the cache, and returns it. (Most common strategy).
* **Write-Through:** The application writes data directly to the cache, which immediately writes it to the database. (Guarantees cache is always fresh).
* **Write-Behind (Write-Back):** The application writes to the cache, which holds it and asynchronously updates the database in batches later. (Fastest write speed, but risk of data loss if the cache server crashes).

---

## ⚠️ Cache Hazards (Top Interview Questions)

1. **Cache Avalanche:** When a massive amount of cached data expires at the exact same time, causing all traffic to hit the database at once. 
   * *Fix:* Add random variance (jitter) to your TTLs (e.g. `base_ttl + random(1 to 5) minutes`).
2. **Cache Penetration:** When malicious or bad requests query data that *never* exists in the database (e.g., ID `-999`), bypassing the cache entirely and hitting the DB every time.
   * *Fix:* Cache "null" values with a short TTL, or use a Bloom Filter.
3. **Cache Stampede (Dogpiling):** When a highly popular key expires, and thousands of concurrent requests all detect the cache miss and query the database *simultaneously*.
   * *Fix:* Implement locking mechanisms so only the first request queries the DB and populates the cache while others wait.

---

## 📂 Next Steps in this Folder
* Learn about cache invalidation, write patterns, and details of cache issues: [DETAILED_NOTES.md](file:///f:/Practice/Caching_Redis/DETAILED_NOTES.md)
* Inspect TypeScript recipes for Cache-Aside pipelines and Redis clients: [EXAMPLES.md](file:///f:/Practice/Caching_Redis/EXAMPLES.md)
* Build a reusable caching wrapper function: [EXERCISE.md](file:///f:/Practice/Caching_Redis/EXERCISE.md)
