# PostgreSQL vs SQL Server (T-SQL) — Complete Reference (Basic to Advanced)

> **Purpose:** A practical, side-by-side guide mapping **concepts, symbols, keywords, data types, and sample syntaxes** between **PostgreSQL (PL/pgSQL)** and **Microsoft SQL Server (T-SQL)**—from everyday queries up to advanced production patterns (RLS, partitioning, advisory locks, `SKIP LOCKED`, JSONB, and `pgvector`).

---

## 1. Symbols & Operators

| Symbol / Operator | Meaning in PostgreSQL | SQL Server (T-SQL) Equivalent | Sample PostgreSQL Syntax |
| :--- | :--- | :--- | :--- |
| **`$$ ... $$`** | Dollar-quoting (string delimiter for procedure/function bodies; avoids escaping `'`) | `AS BEGIN ... END` | `CREATE PROCEDURE p() LANGUAGE plpgsql AS $$ BEGIN ... END; $$;` |
| **`:=`** | Variable assignment inside PL/pgSQL | `SET @x = 10;` | `v_total := v_price * v_qty;` |
| **`::`** | Shorthand type cast | `CAST(x AS TYPE)` / `CONVERT()` | `'2026-12-19'::date`, `p_id::text` |
| **`\|\|`** | String / `BYTEA` / Array concatenation | `+` or `CONCAT()` | `'INV-' \|\| to_char(NOW(), 'YYYYMM')` |
| **`p_` / `v_` / `o_`** | Naming convention (no `@` prefix in Postgres) | `@param`, `@var` | `IN p_tenant_id UUID, OUT o_id UUID` |
| **`->` / `->>`** | Extract JSON/JSONB field (`->` returns JSONB, `->>` returns TEXT) | `JSON_VALUE()` / `JSON_QUERY()` | `theme_jsonb->>'primaryColor'` |
| **`@>`** | JSONB / Array "contains" operator | `OPENJSON` / `STRING_SPLIT` | `scopes @> ARRAY['mcp:read']` |
| **`ILIKE`** | Case-insensitive `LIKE` | `LIKE` (on CI collation) | `WHERE name ILIKE '%acme%'` |
| **`IS DISTINCT FROM`** | NULL-safe inequality (`NULL <> 'a'` is `TRUE`) | `IS DISTINCT FROM` (SQL Server 2022+) | `WHERE tenant_id IS NOT DISTINCT FROM p_id` |
| **`@@`** | Full-text search match (`tsvector @@ tsquery`) | `CONTAINS(col, 'term')` | `WHERE fts @@ websearch_to_tsquery('refund')` |
| **`%`** | Trigram fuzzy similarity (`pg_trgm`) | *(No built-in operator)* | `WHERE content % 'refnd policy'` |
| **`<=>`** | Cosine distance (`pgvector`) | `VECTOR_DISTANCE('cosine', ...)` | `ORDER BY embedding <=> $1 ASC` |

---

## 2. Data Types (SQL Server → PostgreSQL)

| SQL Server (T-SQL) | PostgreSQL | Notes & Sample |
| :--- | :--- | :--- |
| `UNIQUEIDENTIFIER` | `UUID` | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` (`NEWID()` → `gen_random_uuid()`) |
| `INT IDENTITY(1,1)` | `SERIAL` / `GENERATED ALWAYS AS IDENTITY` | `id BIGSERIAL PRIMARY KEY` or `id BIGINT GENERATED ALWAYS AS IDENTITY` |
| `VARCHAR(N)` / `NVARCHAR(MAX)` | `TEXT` | In Postgres, `TEXT` is UTF-8, unlimited, and has the exact same speed as `VARCHAR(N)`. |
| *(Collation `CI`)* | `CITEXT` *(extension)* | Case-insensitive text for emails: `email CITEXT UNIQUE` |
| `DATETIMEOFFSET` / `DATETIME2` | `TIMESTAMPTZ` | Always stores UTC; `GETDATE()` → `NOW()` or `CURRENT_TIMESTAMP` |
| `BIT` (`0`/`1`) | `BOOLEAN` (`TRUE`/`FALSE`) | `is_active BOOLEAN NOT NULL DEFAULT TRUE` |
| `NVARCHAR(MAX)` (JSON) | `JSONB` | Binary, indexable JSON (`GIN` index support) |
| `VARBINARY(MAX)` | `BYTEA` | Raw binary bytes: `decode('00', 'hex')` |
| *(Separate join table)* | `TEXT[]`, `UUID[]` | Native arrays: `allowed_origins TEXT[] DEFAULT '{}'` |
| *(No native IP type)* | `INET` / `CIDR` | Native IPv4/IPv6 storage: `ip_address INET` |
| `VECTOR(N)` | `vector(1536)` *(pgvector)* | High-dimensional embeddings with HNSW indexing |

---

## 3. Basic & Intermediate SQL Differences

### A. Pagination (`LIMIT / OFFSET` vs `TOP / FETCH`)
```sql
-- SQL Server
SELECT TOP 10 * FROM invoices ORDER BY created_at DESC;
-- Or: ORDER BY created_at DESC OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;

-- PostgreSQL
SELECT * FROM invoices ORDER BY created_at DESC LIMIT 10 OFFSET 20;
```

### B. Returning Inserted/Updated Rows (`RETURNING` vs `OUTPUT`)
```sql
-- SQL Server
INSERT INTO tenants (name, slug) OUTPUT INSERTED.id VALUES ('Acme', 'acme');

-- PostgreSQL
INSERT INTO tenants (name, slug) VALUES ('Acme', 'acme') RETURNING id;
```

### C. Upsert & Idempotency (`ON CONFLICT` vs `MERGE`)
```sql
-- PostgreSQL (Atomic upsert without MERGE race conditions)
INSERT INTO daily_bot_metrics (metric_date, tenant_id, bot_id, channel, messages_count)
VALUES (CURRENT_DATE, $1, $2, 'widget', 2)
ON CONFLICT (metric_date, tenant_id, bot_id, channel)
DO UPDATE SET
    messages_count = daily_bot_metrics.messages_count + EXCLUDED.messages_count;

-- Idempotent insert (ignore duplicates)
INSERT INTO processed_events (event_id, consumer_name)
VALUES ($1, 'rag_worker')
ON CONFLICT (event_id, consumer_name) DO NOTHING;
```

### D. Conditional Expressions (`COALESCE`, `CASE`, `FILTER`)
```sql
-- PostgreSQL FILTER clause on aggregates (cleaner than CASE WHEN inside SUM/COUNT)
SELECT
    COUNT(*) AS total_msgs,
    COUNT(*) FILTER (WHERE is_grounded = TRUE) AS grounded_msgs
FROM rag_evaluations;
```

---

## 4. Stored Procedures & Functions (PL/pgSQL vs T-SQL)

### Key Keyword Mapping
| Concept | SQL Server (T-SQL) | PostgreSQL (PL/pgSQL) |
| :--- | :--- | :--- |
| Create/Update | `CREATE OR ALTER PROCEDURE` | `CREATE OR REPLACE PROCEDURE` |
| Return Rows | `SELECT ...` inside Procedure | `CREATE OR REPLACE FUNCTION ... RETURNS TABLE (...)` |
| Execute Procedure | `EXEC dbo.sp_name @p1 = 1` | `CALL sp_name(1);` |
| Execute Table Function | `SELECT * FROM dbo.fn_name(1)` | `SELECT * FROM fn_name(1);` |
| Local Variables | `DECLARE @x INT = 0;` anywhere | `DECLARE v_x INT := 0;` before `BEGIN` |
| Discard Query Result | `SELECT 1 FROM ...` | `PERFORM 1 FROM ...;` |
| Conditionals | `IF ... BEGIN ... END ELSE BEGIN ... END` | `IF ... THEN ... ELSIF ... ELSE ... END IF;` |
| Check Row Affected | `IF @@ROWCOUNT = 0` | `IF NOT FOUND THEN` |
| Throw Error | `THROW 50001, 'msg', 1;` | `RAISE EXCEPTION 'msg' USING ERRCODE = '42501';` |

### Sample Procedure (`PROCEDURE` with `IN`/`OUT` parameters)
```sql
CREATE OR REPLACE PROCEDURE sp_example_create_user(
    IN  p_email     CITEXT,
    IN  p_name      TEXT,
    OUT o_user_id   UUID
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    SELECT EXISTS(SELECT 1 FROM users WHERE email = p_email) INTO v_exists;

    IF v_exists THEN
        RAISE EXCEPTION 'User % already exists.', p_email;
    END IF;

    INSERT INTO users (email, full_name, password_hash)
    VALUES (p_email, p_name, 'hash')
    RETURNING id INTO o_user_id;
END;
$$;

-- Calling it:
CALL sp_example_create_user('alice@acme.com', 'Alice', NULL);
```

### Sample Table-Returning Function (`RETURNS TABLE`)
```sql
CREATE OR REPLACE FUNCTION fn_get_active_bots(p_tenant_id UUID)
RETURNS TABLE (bot_id UUID, slug TEXT, status TEXT)
LANGUAGE sql
STABLE
AS $$
    SELECT id, slug, status
    FROM chatbots
    WHERE tenant_id = p_tenant_id AND status = 'live';
$$;

-- Calling it:
SELECT * FROM fn_get_active_bots('10000000-0000-0000-0000-000000000001');
```

---

## 5. Advanced PostgreSQL Patterns (Production / Industry)

### A. Transactions, `SET LOCAL`, and Row-Level Security (RLS)
Unlike SQL Server's `SESSION_CONTEXT`, PostgreSQL's `SET LOCAL` automatically resets when the transaction commits/rolls back—making it **safe with PgBouncer transaction pooling**:
```sql
-- 1. Enable RLS on a table
ALTER TABLE knowledge_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_files FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON knowledge_files
    USING (tenant_id = current_setting('app.tenant_id', true)::uuid)
    WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- 2. Query safely inside a transaction
BEGIN;
SET LOCAL app.tenant_id = '10000000-0000-0000-0000-000000000001';
SELECT id, file_name FROM knowledge_files;
COMMIT;
```

### B. Queue / Outbox Locking (`FOR UPDATE SKIP LOCKED`)
Equivalent to SQL Server's `WITH (UPDLOCK, READPAST)`:
```sql
SELECT id, event_type, payload_jsonb
FROM outbox_events
WHERE status = 'pending'
ORDER BY created_at ASC
LIMIT 50
FOR UPDATE SKIP LOCKED;
```

### C. Transaction-Scoped Advisory Locks
Equivalent to SQL Server's `sp_getapplock`:
```sql
-- Automatically released on COMMIT or ROLLBACK
PERFORM pg_advisory_xact_lock(hashtext(p_tenant_id::text));
```

### D. Declarative Range Partitioning
```sql
CREATE TABLE chat_messages (
    id         UUID NOT NULL DEFAULT gen_random_uuid(),
    tenant_id  UUID NOT NULL,
    content    TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE chat_messages_2026_12 PARTITION OF chat_messages
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');
```

### E. Triggers (`RETURNS TRIGGER`)
In PostgreSQL, trigger logic lives in a `FUNCTION` returning `TRIGGER`, then gets attached via `CREATE TRIGGER`:
```sql
CREATE OR REPLACE FUNCTION fn_block_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Audit logs are immutable (% on %)', TG_OP, TG_TABLE_NAME
        USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER trg_audit_immutable
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION fn_block_audit_mutation();
```

### F. Specialized Indexes & Materialized Views
```sql
-- Partial B-Tree Index (like SQL Server filtered index)
CREATE INDEX idx_active_bots ON chatbots (tenant_id) WHERE status = 'live';

-- Covering Index (Index-Only Scans)
CREATE INDEX idx_sessions_cover ON chat_sessions (tenant_id, last_active_at DESC)
    INCLUDE (channel, message_count);

-- GIN Indexes (Full-Text Search & Trigrams)
CREATE INDEX idx_chunks_fts  ON knowledge_chunks USING gin (fts);
CREATE INDEX idx_chunks_trgm ON knowledge_chunks USING gin (content gin_trgm_ops);

-- HNSW Vector Index (pgvector)
CREATE INDEX idx_chunks_vec  ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- Non-blocking Materialized View Refresh (requires a UNIQUE index on the view)
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_revenue;
```

### G. Query Performance Analysis (`EXPLAIN ANALYZE`)
```sql
-- SQL Server: SET STATISTICS IO, TIME ON;
-- PostgreSQL:
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM knowledge_chunks WHERE tenant_id = $1 LIMIT 10;
```
