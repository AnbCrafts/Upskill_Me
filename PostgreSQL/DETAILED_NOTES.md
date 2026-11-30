# PostgreSQL Mastery: Internals, Important Concepts & Architecture 🧠

This guide covers every core internal mechanism and advanced feature required to master PostgreSQL for production engineering and technical interviews.

---

## 1. Full-Text Search (`tsvector` + `tsquery` + `GIN`)

Standard `LIKE '%keyword%'` forces a **Sequential Scan** across every row and character ($O(N)$), and cannot match word variations (`refund` vs `refunding` vs `refunded`). PostgreSQL's native Full-Text Search solves both.

### How It Works
1. **`tsvector` (The Indexed Document):**
   * Tokenizes text into normalized root words (**lexemes**) via **stemming** and strips stop-words (*"the", "is", "was", "a"*).
   * Example: `to_tsvector('english', 'Customers were requesting multiple refunds')` $\rightarrow$ `'custom':1 'multipl':4 'refund':5 'request':3`.
   * Numbers indicate word positions (used for phrase proximity matching).
2. **`tsquery` (The Search Query):**
   * Converts search terms into boolean lexeme expressions (`&` AND, `|` OR, `!` NOT, `<->` FOLLOWED BY).
   * **`to_tsquery('english', 'refund & webhook')`**: Strict syntax (crashes on raw punctuation).
   * **`plainto_tsquery('english', 'refund webhook')`**: Safe for user search boxes (auto-joins words with `&`).
   * **`websearch_to_tsquery('english', '"phased pilot" OR refund -spam')`**: Supports Google-style quotes, `OR`, and `-` exclusions safely!
3. **`@@` (Match Operator) & `ts_rank()`:**
   * `tsvector @@ tsquery` returns `TRUE` or `FALSE`.
   * `ts_rank(vector, query)` scores relevance by term frequency and proximity.
   * `ts_headline('english', text, query)` returns highlighted HTML snippets (`<b>matched</b>`).

### Generated Stored Column + GIN Index (Production Best Practice)
Instead of recomputing `to_tsvector()` on every query, store it automatically in a **Generated Column** and attach a **GIN Index**:
```sql
ALTER TABLE transcript_segments
ADD COLUMN search_vector tsvector
GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;

CREATE INDEX idx_transcript_fts ON transcript_segments USING GIN (search_vector);
```

---

## 2. PostgreSQL Index Types (Choosing the Right One)

| Index Type | Best For | Operators Supported | Notes |
| :--- | :--- | :--- | :--- |
| **B-Tree** *(Default)* | Numbers, strings, dates, sorting, uniqueness | `=`, `<`, `<=`, `>`, `>=`, `BETWEEN`, `IN`, `LIKE 'abc%'` | Default for `CREATE INDEX`. Cannot accelerate `LIKE '%abc%'`. |
| **GIN** *(Generalized Inverted Index)* | Composite values: **`tsvector`**, **`JSONB`**, **`ARRAY`** | `@@`, `@>`, `?`, `?&`, `?|`, `= ANY()` | Slower writes, **ultra-fast reads** for multi-value columns. |
| **GiST** *(Generalized Search Tree)* | Geospatial (`PostGIS`), ranges (`tstzrange`), fuzzy `pg_trgm` | `&&`, `@>`, `<->` (nearest neighbor) | Balanced tree for overlapping regions/distances. |
| **BRIN** *(Block Range Index)* | Huge append-only time-series tables (logs, events) | `<`, `>`, `BETWEEN` on sorted `created_at` | Stores only min/max per 128-page block; **100x smaller** than B-Tree! |
| **Hash** | Exact equality (`=`) on large strings/UUIDs | `=` only | Smaller than B-Tree for exact lookups; no range sorting. |

### Special High-Impact Index Patterns
* **Composite Index:** `CREATE INDEX idx_calls_org_date ON call_audits (org_id, created_at DESC);`
  * Follows the **Leftmost Prefix Rule**: helps queries filtering on `(org_id)` or `(org_id, created_at)`, but **not** `(created_at)` alone.
* **Partial Index:** Indexes **only** the subset of rows you actually query, keeping the index tiny and fast:
  ```sql
  -- Only index PENDING jobs (ignores millions of COMPLETED jobs)
  CREATE INDEX idx_pending_jobs ON analysis_jobs (created_at)
  WHERE status = 'PENDING';
  ```
* **Expression Index:** `CREATE INDEX idx_users_lower_email ON users (LOWER(email));`

---

## 3. `JSONB` Internals & Indexing

* **`JSON`** stores exact raw text (slow to parse on read).
* **`JSONB`** parses JSON into a **binary tree** on write (supports instant key lookup and indexing).

### Essential `JSONB` Operators
| Operator | Meaning | Example |
| :--- | :--- | :--- |
| `->` | Get field as `JSONB` | `data -> 'user'` |
| `->>` | Get field as `TEXT` | `data ->> 'email'` |
| `#>` / `#>>` | Get nested path as `JSONB` / `TEXT` | `data #>> '{rubric,sensitivity}'` |
| `@>` | Left JSONB contains right JSONB | `data @> '{"role": "ADMIN"}'` |
| `?` | Does key exist? | `data ? 'webhook_url'` |
| `||` | Merge / update two JSONB objects | `data || '{"active": true}'::jsonb` |
| `-` | Remove a key from JSONB | `data - 'temp_token'` |

**Fastest `JSONB` Index (`jsonb_path_ops`):**
```sql
-- Optimized specifically for @> containment queries (smaller & faster than default GIN)
CREATE INDEX idx_rubric_gin ON call_audits USING GIN (rubric_config jsonb_path_ops);
```

---

## 4. Native Arrays (`TEXT[]`, `INT[]`)

* **1-Based Indexing:** `arr[1]` is the first item; `arr[0]` returns `NULL`.
* **Slicing:** `arr[1:3]` returns elements 1 through 3.
* **Membership (`ANY`):** `WHERE 'RED' = ANY(tags)` (note: `'RED'` goes on the **left**!).
* **Containment (`@>`):** `WHERE tags @> ARRAY['RED', 'ESCALATION']`.
* **Expanding to Rows (`unnest`):**
  ```sql
  SELECT idx, val
  FROM unnest(ARRAY['alpha', 'beta', 'gamma']) WITH ORDINALITY AS t(val, idx);
  ```

---

## 5. MVCC, Isolation Levels & `VACUUM`

### MVCC (Multi-Version Concurrency Control)
* Every row in Postgres has hidden system columns (`xmin` = transaction ID that created it, `xmax` = transaction ID that deleted/updated it).
* An `UPDATE` in Postgres does **not** overwrite data in place—it marks the old row (`xmax`) and inserts a **new row version**.
* **Result:** **Readers never block writers, and writers never block readers.** Each transaction sees a consistent snapshot of rows valid at its start time.

### Why `VACUUM` / `AUTOVACUUM` Exists
* Old row versions (**dead tuples**) remain on disk until no active transaction can see them.
* **`AUTOVACUUM`** runs in the background to mark dead tuples as reusable space and update planner statistics (`ANALYZE`).
* Without vacuuming, tables suffer **table bloat** (growing huge on disk despite having few live rows).

### Transaction Isolation Levels
1. **Read Committed *(Postgres Default)*:** Each statement sees data committed *before that statement* began.
2. **Repeatable Read:** The entire transaction sees a frozen snapshot from when `BEGIN` started (prevents non-repeatable reads).
3. **Serializable:** Strictest level; guarantees transactions behave as if run one after another.

---

## 6. Process-Per-Connection & Connection Pooling

* PostgreSQL forks a **separate OS process** per client connection (~5–10 MB RAM + SSL handshake overhead).
* Opening 500 unpooled connections can exhaust RAM or trigger `max_connections` errors.
* **Two-Layer Pooling Strategy:**
  1. **Application Pool (SQLAlchemy / Prisma / `pg`):** Keep `pool_size=20`, `max_overflow=30`, `pool_pre_ping=True`, `pool_recycle=1800`.
  2. **Proxy Pooler (`PgBouncer`):** Sits between apps and Postgres. In **Transaction Pooling** mode (used by Neon `-pooler`), 1,000+ client connections share just 20–50 real Postgres backend processes.

---

## 7. Reading `EXPLAIN (ANALYZE, BUFFERS)`

* **`EXPLAIN query`**: Shows the *estimated* plan (does **not** run the query).
* **`EXPLAIN (ANALYZE, BUFFERS) query`**: Actually **runs** the query and shows real execution times (`actual time=...`) and memory/disk page hits (`shared hit` vs `read`).

**Scan Types (Slowest $\rightarrow$ Fastest):**
1. **`Seq Scan`:** Reads every row on disk. Fine for tiny tables (<1,000 rows); bad on large tables.
2. **`Bitmap Heap Scan`:** Combines multiple indexes or fetches clustered matching pages efficiently.
3. **`Index Scan`:** Traverses index (e.g., B-Tree) and jumps to table pages for matching rows.
4. **`Index Only Scan`:** Fastest! All requested columns are inside the index itself (zero table heap reads).

---

## 8. Window Functions & CTEs

Unlike `GROUP BY` (which collapses rows into one row per group), **Window Functions** compute aggregates *across related rows* while **keeping every individual row intact**.

* **Ranking:** `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`
* **Offset / Time Comparison:** `LAG(col, 1)` (previous row), `LEAD(col, 1)` (next row)
* **Running Totals:** `SUM(amount) OVER (PARTITION BY org_id ORDER BY created_at)`

```sql
-- Rank calls within each organization by quality_score without collapsing rows
SELECT
  org_id,
  filename,
  quality_score,
  ROW_NUMBER() OVER (PARTITION BY org_id ORDER BY quality_score DESC) AS rank_in_org
FROM call_audits;
```

---

## 9. Partitioning & Essential Extensions

### Table Partitioning (When Tables Exceed 50M–100M+ Rows)
Splits one logical table into smaller physical child tables under the hood:
* **Range Partitioning:** Split `audit_logs` by month (`2026_10`, `2026_11`). Dropping old logs is an instant `DROP TABLE` instead of a slow `DELETE`.
* **List Partitioning:** Split by `region` or `tenant_tier`.
* **Hash Partitioning:** Evenly distribute rows across $N$ buckets by `org_id`.

### Must-Know Postgres Extensions
* **`pg_trgm`:** Trigram similarity (`%`, `ILIKE '%abc%'` accelerated with GIN!). Great for typo-tolerant search.
* **`pgvector`:** Store and search AI embeddings (`vector(1536)`) with HNSW / IVFFlat indexes for RAG.
* **`pg_stat_statements`:** Tracks the slowest and most frequent queries across your entire server.
* **`pgcrypto` / `uuid-ossp`:** Native UUID generation (`gen_random_uuid()` built-in since Postgres 13+).
