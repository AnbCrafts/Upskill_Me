# PostgreSQL Mastery Exercises 🏋️‍♂️

Test your PostgreSQL skills across 6 progressive real-world challenges. Try writing each query yourself first before checking the solutions below!

---

## Challenge 1: Postgres Types, `ILIKE` & Safe Math (Beginner)
Given table `call_audits(id TEXT, org_id TEXT, filename TEXT, quality_score NUMERIC, demeanor_label TEXT)`:
* Write a query for `'default-org'` that:
  1. Matches filenames containing `"whatsapp"` **case-insensitively**.
  2. Returns the `average_score` (defaulting to `0` if there are no rows).
  3. Computes the percentage of `'RED'` calls safely so it **never** throws a division-by-zero error when `total_calls = 0`.

---

## Challenge 2: Atomic Upsert (`ON CONFLICT`) (Beginner/Intermediate)
Given `daily_usage(org_id TEXT, usage_date DATE, tokens_used INT, PRIMARY KEY (org_id, usage_date))`:
* Write a single query that inserts `5000` tokens for `'org-1'` on today's date (`CURRENT_DATE`), **or** if a row for today already exists, adds `5000` to the existing `tokens_used` and returns the new total.

---

## Challenge 3: `JSONB` Querying & Partial Update (Intermediate)
Given `call_audits(id TEXT, org_id TEXT, rubric_config JSONB)`:
1. Write a `SELECT` query that finds all calls in `'default-org'` where `rubric_config` contains `{"aiProvider": "groq"}` and returns the nested `sensitivity` value as plain `TEXT`.
2. Write an `UPDATE` query that changes `rubric_config -> 'sensitivity'` to `"strict"` for call `'call-42'`, without overwriting the rest of the JSON object.
3. Write the `CREATE INDEX` statement optimized specifically for `@>` containment queries on `rubric_config`.

---

## Challenge 4: Full-Text Search with `tsvector` + GIN (Intermediate/Advanced)
Given `transcript_segments(id TEXT, call_id TEXT, org_id TEXT, speaker TEXT, text TEXT)`:
1. Add a stored generated `tsvector` column named `search_vector` using the `'english'` dictionary.
2. Create a `GIN` index on `search_vector`.
3. Write a query that searches `'default-org'` for `"cancel subscription"` (using safe user-input parsing), ranks the best matches first, and returns `call_id`, `speaker`, and `text`.

---

## Challenge 5: Arrays (`TEXT[]`) & `unnest` (Advanced)
Given `call_audits(id TEXT, tags TEXT[])`:
1. Write a query returning calls that contain `'escalation'` inside `tags`, plus the **first** tag (`tags[1]`).
2. Write a query that counts how many times **each individual tag** appears across all calls (expanding the arrays into rows).

---

## Challenge 6: Window Functions & Keyset Pagination (Mastery)
1. Using `call_audits(id, org_id, quality_score, created_at)`, write a query that returns **all** calls along with the **previous call's `quality_score`** in the same organization (ordered by `created_at`) so you can see whether each call improved or dropped.
2. Why is `LIMIT 20 OFFSET 50000` slow in PostgreSQL, and how do you rewrite it using **Keyset Pagination**?

---

<details>
<summary><strong>✅ Click to Reveal Solutions</strong></summary>

### Solution 1
```sql
SELECT
  COUNT(*) AS total_calls,
  COALESCE(ROUND(AVG(quality_score), 2), 0) AS average_score,
  COALESCE(
    ROUND((COUNT(*) FILTER (WHERE demeanor_label = 'RED') * 100.0) / NULLIF(COUNT(*), 0), 2),
    0
  ) AS red_pct
FROM call_audits
WHERE org_id = 'default-org'
  AND filename ILIKE '%whatsapp%';
```

### Solution 2
```sql
INSERT INTO daily_usage (org_id, usage_date, tokens_used)
VALUES ('org-1', CURRENT_DATE, 5000)
ON CONFLICT (org_id, usage_date)
DO UPDATE SET tokens_used = daily_usage.tokens_used + EXCLUDED.tokens_used
RETURNING tokens_used;
```

### Solution 3
```sql
-- 1. Query JSONB
SELECT
  id,
  rubric_config ->> 'sensitivity' AS sensitivity
FROM call_audits
WHERE org_id = 'default-org'
  AND rubric_config @> '{"aiProvider": "groq"}'::jsonb;

-- 2. Partial update
UPDATE call_audits
SET rubric_config = jsonb_set(rubric_config, '{sensitivity}', '"strict"'::jsonb)
WHERE id = 'call-42';

-- 3. Optimized GIN index
CREATE INDEX idx_rubric_config_gin
ON call_audits USING GIN (rubric_config jsonb_path_ops);
```

### Solution 4
```sql
-- 1. Generated column
ALTER TABLE transcript_segments
ADD COLUMN search_vector tsvector
GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;

-- 2. GIN index
CREATE INDEX idx_segments_fts ON transcript_segments USING GIN (search_vector);

-- 3. Ranked search
SELECT
  call_id,
  speaker,
  text,
  ts_rank(search_vector, websearch_to_tsquery('english', 'cancel subscription')) AS rank
FROM transcript_segments
WHERE org_id = 'default-org'
  AND search_vector @@ websearch_to_tsquery('english', 'cancel subscription')
ORDER BY rank DESC;
```

### Solution 5
```sql
-- 1. Filter by tag & get first element (1-indexed!)
SELECT id, tags[1] AS primary_tag
FROM call_audits
WHERE 'escalation' = ANY(tags);

-- 2. Count frequency of every tag across all rows
SELECT tag, COUNT(*) AS frequency
FROM call_audits, unnest(tags) AS tag
GROUP BY tag
ORDER BY frequency DESC;
```

### Solution 6
```sql
-- 1. Compare each call against the previous call in the same org
SELECT
  org_id,
  id,
  created_at,
  quality_score,
  LAG(quality_score, 1) OVER (PARTITION BY org_id ORDER BY created_at) AS prev_score,
  quality_score - LAG(quality_score, 1) OVER (PARTITION BY org_id ORDER BY created_at) AS score_delta
FROM call_audits;

-- 2. Keyset Pagination:
-- OFFSET 50000 still scans and discards 50,000 rows.
-- Keyset pagination jumps directly via index using the last seen (created_at, id):
SELECT id, quality_score, created_at
FROM call_audits
WHERE org_id = 'default-org'
  AND (created_at, id) < ('2026-11-29 12:00:00+00', 'call-500')
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

</details>
