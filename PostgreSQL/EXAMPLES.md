# PostgreSQL Production Examples & Real-World Scenarios 🛠️

All queries below are **100% runnable** against your **`postgres_mastery`** practice database ([`practice_setup.sql`](./practice_setup.sql)).

---

## Scenario 1: Customer Analytics Dashboard (`CTE` + `FILTER` + `NULLIF`)
**Goal:** Compute per-customer order stats (total orders, paid/shipped orders, cancelled %, total spend, and average review rating) in one clean query without division-by-zero errors.

```sql
WITH order_stats AS (
  SELECT
    customer_id,
    COUNT(*) AS total_orders,
    COUNT(*) FILTER (WHERE status IN ('PAID', 'SHIPPED')) AS completed_orders,
    COUNT(*) FILTER (WHERE status = 'CANCELLED') AS cancelled_orders,
    COALESCE(SUM(total_amount) FILTER (WHERE status <> 'CANCELLED'), 0) AS net_spend
  FROM orders
  GROUP BY customer_id
),
review_stats AS (
  SELECT
    customer_id,
    COUNT(*) AS total_reviews,
    ROUND(AVG(rating)::NUMERIC, 2) AS avg_rating
  FROM reviews
  GROUP BY customer_id
)
SELECT
  c.id,
  c.full_name,
  c.city,
  COALESCE(os.total_orders, 0) AS total_orders,
  COALESCE(os.completed_orders, 0) AS completed_orders,
  COALESCE(ROUND((os.cancelled_orders * 100.0) / NULLIF(os.total_orders, 0), 1), 0) AS cancel_rate_pct,
  COALESCE(os.net_spend, 0) AS net_spend,
  COALESCE(rs.avg_rating, 0) AS avg_rating
FROM customers c
LEFT JOIN order_stats os ON os.customer_id = c.id
LEFT JOIN review_stats rs ON rs.customer_id = c.id
ORDER BY net_spend DESC;
```

---

## Scenario 2: Full-Text Search Across Product Reviews (`tsvector` + `GIN`)
**Goal:** Search reviews by root meaning/stemming (e.g., searching `"deliver"` matches `"delivery"`), rank by relevance, and return highlighted snippets.

```sql
-- Ranked search query with Google-style input & highlighted snippets
SELECT
  p.name AS product_name,
  r.rating,
  ts_rank(r.search_vector, websearch_to_tsquery('english', 'wireless OR delivery')) AS relevance,
  ts_headline(
    'english',
    r.comment,
    websearch_to_tsquery('english', 'wireless OR delivery'),
    'StartSel=<mark>, StopSel=</mark>, MaxFragments=2'
  ) AS highlighted_snippet
FROM reviews r
JOIN products p ON p.id = r.product_id
WHERE r.search_vector @@ websearch_to_tsquery('english', 'wireless OR delivery')
ORDER BY relevance DESC;
```

---

## Scenario 3: Storing & Querying Dynamic Product Specs with `JSONB`
**Goal:** Filter products by nested JSON attributes, extract text/numeric values, and update a nested property atomically without rewriting the whole column.

```sql
-- 1. Query rows where nested JSON matches criteria (uses idx_products_specs_gin)
SELECT
  id,
  name,
  specs ->> 'brand' AS brand,
  (specs ->> 'wireless')::BOOLEAN AS is_wireless
FROM products
WHERE specs @> '{"wireless": true}'::jsonb;

-- 2. Update a single nested key inside JSONB without touching other keys
UPDATE products
SET specs = jsonb_set(specs, '{battery_hrs}', '35'::jsonb)
WHERE name = 'Noise Cancelling Headphones'
RETURNING name, specs;
```

---

## Scenario 4: Atomic Upserts & Page View Counters (`ON CONFLICT`)
**Goal:** Safely increment daily page view counts without race conditions when multiple requests arrive at once.

```sql
-- Insert first view of the day, or atomically add +1 if (page_slug, view_date) already exists
INSERT INTO page_views (page_slug, view_date, views)
VALUES ('/products/keyboard', CURRENT_DATE, 1)
ON CONFLICT (page_slug, view_date)
DO UPDATE SET views = page_views.views + EXCLUDED.views
RETURNING page_slug, view_date, views;
```
*(Notice `RETURNING` — Postgres returns the updated row in the exact same round-trip!)*

---

## Scenario 5: Working with PostgreSQL Arrays (`TEXT[]`, `ANY`, `unnest`, Loops)
**Goal:** Filter by array tags, access elements (1-indexed!), expand rows with `WITH ORDINALITY`, and loop in PL/pgSQL.

```sql
-- 1. Filter by tag & access 1st element (Postgres arrays are 1-indexed!)
SELECT
  name,
  tags[1] AS primary_tag,
  tags[1:2] AS first_two_tags,
  array_length(tags, 1) AS tag_count
FROM products
WHERE 'wireless' = ANY(tags);

-- 2. Expand array into rows with index (like Python enumerate)
SELECT p.name, t.idx, t.tag
FROM products p
CROSS JOIN LATERAL unnest(p.tags) WITH ORDINALITY AS t(tag, idx);

-- 3. Count how many products use each tag
SELECT tag, COUNT(*) AS product_count
FROM products, unnest(tags) AS tag
GROUP BY tag
ORDER BY product_count DESC;

-- 4. Imperative loop in PL/pgSQL block
DO $$
DECLARE
  categories TEXT[] := ARRAY['Peripherals', 'Displays', 'Audio'];
  cat TEXT;
BEGIN
  FOREACH cat IN ARRAY categories LOOP
    RAISE NOTICE 'Checking category: %', cat;
  END LOOP;
END $$;
```

---

## Scenario 6: Window Functions (Rankings, Running Totals & Trends)
**Goal:** Rank customers by order value and compute running revenue totals + order-over-order changes without collapsing rows.

```sql
-- 1. Rank each customer's orders from highest to lowest
SELECT
  customer_id,
  id AS order_id,
  total_amount,
  DENSE_RANK() OVER (PARTITION BY customer_id ORDER BY total_amount DESC) AS spend_rank
FROM orders;

-- 2. Order timeline: previous order amount + cumulative store revenue
SELECT
  id AS order_id,
  ordered_at::DATE AS order_date,
  total_amount,
  LAG(total_amount, 1, 0) OVER (ORDER BY ordered_at) AS prev_order_amount,
  SUM(total_amount) OVER (ORDER BY ordered_at) AS running_revenue
FROM orders
WHERE status <> 'CANCELLED'
ORDER BY ordered_at;
```

---

## Scenario 7: Concurrency-Safe Stock Deduction (`SELECT ... FOR UPDATE`)
**Goal:** Prevent two simultaneous checkouts from both reading `stock = 1` and overselling a product.

```sql
BEGIN;

-- Lock ONLY this product's row until COMMIT/ROLLBACK
SELECT id, name, stock
FROM products
WHERE id = 2
FOR UPDATE;

-- Deduct stock safely inside the transaction
UPDATE products
SET stock = stock - 1
WHERE id = 2 AND stock >= 1
RETURNING id, name, stock;

COMMIT;
```

---

## Scenario 8: Keyset (Cursor) Pagination vs. Slow `OFFSET`
**Why:** `OFFSET 100000` forces Postgres to read and discard 100,000 rows before returning 2. **Keyset pagination** uses the `(ordered_at, id)` index to jump straight to the next page in $O(\log N)$ time.

```sql
-- ❌ Slow on deep pages
SELECT id, total_amount, ordered_at
FROM orders
ORDER BY ordered_at DESC, id DESC
LIMIT 2 OFFSET 2;

-- ✅ Instant on any page (pass last seen ordered_at & id from Page 1)
-- Page 1:
SELECT id, total_amount, ordered_at
FROM orders
ORDER BY ordered_at DESC, id DESC
LIMIT 2;

-- Page 2 (example using a cutoff timestamp & id):
SELECT id, total_amount, ordered_at
FROM orders
WHERE (ordered_at, id) < (NOW() - INTERVAL '1 day', 4)
ORDER BY ordered_at DESC, id DESC
LIMIT 2;
```

---

## Scenario 9: Query Profiling with `EXPLAIN (ANALYZE, BUFFERS)`
**Goal:** Inspect real execution plans, measure actual millisecond cost, and force index scans on tiny practice tables to observe how GIN/B-Tree indexes work.

```sql
-- 1. Inspect real execution plan & buffer hits
EXPLAIN (ANALYZE, BUFFERS)
SELECT rating, comment
FROM reviews
WHERE search_vector @@ plainto_tsquery('english', 'delivery');

-- 2. On tiny tables (4 rows), Postgres prefers Seq Scan because reading 1 page is faster.
--    Temporarily disable seqscan in your session to see the GIN Index plan in action:
SET enable_seqscan = off;

EXPLAIN (ANALYZE, BUFFERS)
SELECT name, specs ->> 'brand' AS brand
FROM products
WHERE specs @> '{"wireless": true}'::jsonb;

-- 3. Always re-enable sequential scans afterward!
SET enable_seqscan = on;
```
