# PostgreSQL Production Examples & Real-World Scenarios 🛠️

Practical, copy-paste-ready PostgreSQL recipes covering multi-tenant SaaS analytics, Full-Text Search, `JSONB`, arrays, window functions, and concurrency-safe transactions.

---

## Scenario 1: Multi-Tenant Executive Analytics (`CTE` + `FILTER` + `NULLIF`)
**Goal:** Compute per-workspace KPIs (total calls, red-flag rate %, average score, and commitment resolution %) in a single database round-trip without division-by-zero errors.

```sql
WITH call_metrics AS (
  SELECT
    org_id,
    COUNT(*) AS total_calls,
    COUNT(*) FILTER (WHERE demeanor_label = 'GREEN') AS green_calls,
    COUNT(*) FILTER (WHERE demeanor_label = 'RED') AS red_calls,
    COALESCE(ROUND(AVG(quality_score)::NUMERIC, 2), 0) AS avg_quality_score
  FROM call_audits
  GROUP BY org_id
),
commitment_metrics AS (
  SELECT
    org_id,
    COUNT(*) AS total_promises,
    COUNT(*) FILTER (WHERE status = 'COMPLETED') AS resolved_promises
  FROM commitments
  GROUP BY org_id
)
SELECT
  o.id AS org_id,
  o.name AS workspace_name,
  COALESCE(cm.total_calls, 0) AS total_calls,
  COALESCE(cm.red_calls, 0) AS red_calls,
  COALESCE(ROUND((cm.red_calls * 100.0) / NULLIF(cm.total_calls, 0), 1), 0) AS red_flag_rate_pct,
  COALESCE(cm.avg_quality_score, 0) AS avg_quality_score,
  COALESCE(ROUND((pm.resolved_promises * 100.0) / NULLIF(pm.total_promises, 0), 1), 0) AS commitment_resolution_pct
FROM organizations o
LEFT JOIN call_metrics cm ON cm.org_id = o.id
LEFT JOIN commitment_metrics pm ON pm.org_id = o.id
WHERE o.id = 'default-org';
```

---

## Scenario 2: Full-Text Search Across Call Transcripts (`tsvector` + `GIN`)
**Goal:** Search millions of transcript lines by meaning/stemming (e.g., searching `"refund"` matches `"refunded"` and `"refunding"`), rank by relevance, and return highlighted snippets.

```sql
-- 1. Schema setup with auto-updating Generated Column + GIN Index
ALTER TABLE transcript_segments
ADD COLUMN IF NOT EXISTS search_vector tsvector
GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;

CREATE INDEX IF NOT EXISTS idx_transcript_fts
ON transcript_segments USING GIN (search_vector);

-- 2. Ranked search query with Google-style input & highlighted snippets
SELECT
  call_id,
  speaker,
  start_seconds,
  ts_rank(search_vector, websearch_to_tsquery('english', '"phased pilot" OR refund')) AS relevance,
  ts_headline(
    'english',
    text,
    websearch_to_tsquery('english', '"phased pilot" OR refund'),
    'StartSel=<mark>, StopSel=</mark>, MaxFragments=2'
  ) AS highlighted_snippet
FROM transcript_segments
WHERE org_id = 'default-org'
  AND search_vector @@ websearch_to_tsquery('english', '"phased pilot" OR refund')
ORDER BY relevance DESC
LIMIT 20;
```

---

## Scenario 3: Storing & Querying Dynamic Configs with `JSONB`
**Goal:** Store flexible AI rubric settings inside `call_audits`, filter by nested keys, and update a nested property atomically without rewriting the whole column.

```sql
-- 1. Create a GIN index optimized for containment (@>) queries
CREATE INDEX idx_call_rubric_gin
ON call_audits USING GIN (rubric_config jsonb_path_ops);

-- 2. Query rows where nested JSON matches criteria
SELECT
  id,
  filename,
  rubric_config ->> 'presetId' AS preset,
  (rubric_config #>> '{weights,demeanor}')::INT AS demeanor_weight
FROM call_audits
WHERE org_id = 'default-org'
  AND rubric_config @> '{"aiProvider": "gemini", "sensitivity": "strict"}'::jsonb;

-- 3. Update a single nested key inside JSONB without touching other keys
UPDATE call_audits
SET rubric_config = jsonb_set(rubric_config, '{sensitivity}', '"balanced"'::jsonb)
WHERE id = 'call-123' AND org_id = 'default-org';
```

---

## Scenario 4: Idempotent Seeding & Deduplicated Inserts (`ON CONFLICT`)
**Goal:** Safely seed default workspaces or track daily token usage without race conditions when multiple workers run concurrently.

```sql
-- 1. Seed workspace safely (no error if it already exists)
INSERT INTO organizations (id, name, daily_token_limit, created_at)
VALUES ('default-org', 'Default Workspace', 500000, NOW())
ON CONFLICT (id) DO NOTHING;

-- 2. Atomic daily token usage counter (Insert first call of day, or increment existing)
INSERT INTO org_daily_usage (org_id, usage_date, tokens_used)
VALUES ('default-org', CURRENT_DATE, 4200)
ON CONFLICT (org_id, usage_date)
DO UPDATE SET tokens_used = org_daily_usage.tokens_used + EXCLUDED.tokens_used
RETURNING tokens_used;
```
*(Notice `RETURNING tokens_used` — Postgres lets you return the updated value in the exact same query!)*

---

## Scenario 5: Working with PostgreSQL Arrays (`TEXT[]`, `ANY`, `unnest`, Loops)
**Goal:** Store chunk indices or tags in an array column, access elements (1-indexed!), expand rows, and loop in PL/pgSQL.

```sql
-- 1. Create & query array columns
CREATE TABLE upload_sessions (
  id TEXT PRIMARY KEY,
  received_chunks INT[] DEFAULT '{}'
);

-- Append chunk index 2 atomically
UPDATE upload_sessions
SET received_chunks = array_append(received_chunks, 2)
WHERE id = 'upload-1'
  AND NOT (2 = ANY(received_chunks));  -- Prevent duplicate chunk IDs

-- 2. 1-based indexing & slicing
SELECT
  id,
  received_chunks[1] AS first_chunk,
  received_chunks[1:3] AS first_three,
  array_length(received_chunks, 1) AS total_received
FROM upload_sessions;

-- 3. Expand array into rows with index (like Python enumerate)
SELECT u.id, t.idx, t.chunk_num
FROM upload_sessions u
CROSS JOIN LATERAL unnest(u.received_chunks) WITH ORDINALITY AS t(chunk_num, idx);

-- 4. Imperative loop in PL/pgSQL block
DO $$
DECLARE
  tags TEXT[] := ARRAY['billing', 'escalation', 'refund'];
  tag TEXT;
BEGIN
  FOREACH tag IN ARRAY tags LOOP
    RAISE NOTICE 'Processing tag: %', tag;
  END LOOP;
END $$;
```

---

## Scenario 6: Window Functions (Rankings, Running Totals & Trends)
**Goal:** Rank top-performing calls per organization and compare each day's call volume against the previous day (`LAG`) without collapsing rows.

```sql
-- 1. Top 3 highest-scoring calls per organization
WITH ranked_calls AS (
  SELECT
    org_id,
    id,
    filename,
    quality_score,
    DENSE_RANK() OVER (PARTITION BY org_id ORDER BY quality_score DESC) AS rnk
  FROM call_audits
)
SELECT * FROM ranked_calls WHERE rnk <= 3;

-- 2. Daily call volume + running total + day-over-day change
WITH daily_counts AS (
  SELECT
    created_at::DATE AS call_date,
    COUNT(*) AS calls_today
  FROM call_audits
  WHERE org_id = 'default-org'
  GROUP BY created_at::DATE
)
SELECT
  call_date,
  calls_today,
  LAG(calls_today, 1, 0) OVER (ORDER BY call_date) AS calls_yesterday,
  calls_today - LAG(calls_today, 1, 0) OVER (ORDER BY call_date) AS day_over_day_diff,
  SUM(calls_today) OVER (ORDER BY call_date) AS cumulative_calls
FROM daily_counts
ORDER BY call_date DESC;
```

---

## Scenario 7: Concurrency-Safe Quota Check (`SELECT ... FOR UPDATE`)
**Goal:** Prevent two simultaneous requests from both passing a daily token quota check and overspending the tenant's budget.

```sql
BEGIN;

-- Lock ONLY this organization's row until COMMIT/ROLLBACK
SELECT tokens_used, daily_limit
FROM organizations
WHERE id = 'default-org'
FOR UPDATE;

-- Perform check & deduct safely inside transaction
UPDATE organizations
SET tokens_used = tokens_used + 15000
WHERE id = 'default-org'
  AND tokens_used + 15000 <= daily_limit
RETURNING tokens_used;

COMMIT;
```

---

## Scenario 8: Keyset (Cursor) Pagination vs Slow `OFFSET`
**Why:** `OFFSET 100000` forces Postgres to read and discard 100,000 rows before returning 20. **Keyset pagination** uses an index to jump straight to the next page in $O(\log N)$ time.

```sql
-- ❌ Slow on deep pages (Page 5,000)
SELECT id, filename, created_at
FROM call_audits
WHERE org_id = 'default-org'
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;

-- ✅ Instant on any page (pass last seen created_at & id from previous page)
SELECT id, filename, created_at
FROM call_audits
WHERE org_id = 'default-org'
  AND (created_at, id) < ('2026-11-29 10:00:00+00', 'call-999')
ORDER BY created_at DESC, id DESC
LIMIT 20;
```
