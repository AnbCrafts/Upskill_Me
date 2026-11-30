# PostgreSQL Mastery Exercises 🏋️‍♂️

Test your PostgreSQL skills on your **`postgres_mastery`** practice database ([`practice_setup.sql`](./practice_setup.sql)). Try writing each query yourself in SQL Shell (`psql`) before revealing the solutions!

---

## Challenge 1: `ILIKE`, `COALESCE`, `NULLIF` & `FILTER` (Beginner)
Using `customers` and `orders`:
1. Find all customers whose `email` or `city` matches `"kol"` **case-insensitively**.
2. For each customer `id`, compute:
   * `total_orders`
   * `average_order_value` (defaulting to `0` if none)
   * `cancelled_pct` using `NULLIF` so it **never** crashes with division-by-zero.

---

## Challenge 2: Atomic Upsert (`ON CONFLICT`) (Beginner/Intermediate)
Using `page_views(page_slug, view_date, views)`:
* Write a single query that inserts `10` views for `'/products/headphones'` on `CURRENT_DATE`, **or** if that page already has a row for today, adds `10` to the existing `views` and returns the new total.

---

## Challenge 3: `JSONB` Querying & Partial Update (Intermediate)
Using `products(id, name, specs)`:
1. Write a `SELECT` query that finds all products where `specs` contains `{"wireless": true}` and returns the `brand` as plain `TEXT`.
2. Write an `UPDATE` query that changes `specs -> 'refresh_hz'` to `165` for `'4K Monitor 27"'` without overwriting the other keys.

---

## Challenge 4: Full-Text Search with `tsvector` + GIN (Intermediate/Advanced)
Using `reviews(id, product_id, rating, comment, search_vector)`:
* Write a query that searches `search_vector` for `"wireless"` or `"delivery"` (using `websearch_to_tsquery`), ranks the best matches first (`ts_rank`), and returns `product_id`, `rating`, and `comment`.

---

## Challenge 5: Arrays (`TEXT[]`) & `unnest` (Advanced)
Using `products(id, name, tags)`:
1. Return all products that contain `'gaming'` inside `tags`, along with their **first** tag (`tags[1]`).
2. Write a query that counts how many products use **each individual tag** across the entire catalog.

---

## Challenge 6: Window Functions, Partial Indexes & `EXPLAIN ANALYZE` (Mastery)
1. Using `orders(id, customer_id, total_amount, ordered_at)`, write a query that returns **all** non-cancelled orders along with the **previous order's `total_amount`** (`LAG`) and a **running revenue total** (`SUM() OVER`).
2. Create a **Partial Index** named `idx_pending_orders` on `orders (ordered_at DESC)` covering **only** `'PENDING'` orders.
3. Run `EXPLAIN (ANALYZE, BUFFERS)` on your `reviews` search query from Challenge 4, and explain why Postgres might choose `Seq Scan` on a 4-row table (and how to temporarily test the index with `enable_seqscan`).

---

<details>
<summary><strong>✅ Click to Reveal Solutions</strong></summary>

### Solution 1
```sql
-- 1. Case-insensitive match
SELECT id, full_name, city, email
FROM customers
WHERE city ILIKE '%kol%' OR email ILIKE '%kol%';

-- 2. Safe conditional aggregation
SELECT
  customer_id,
  COUNT(*) AS total_orders,
  COALESCE(ROUND(AVG(total_amount), 2), 0) AS average_order_value,
  COALESCE(
    ROUND((COUNT(*) FILTER (WHERE status = 'CANCELLED') * 100.0) / NULLIF(COUNT(*), 0), 2),
    0
  ) AS cancelled_pct
FROM orders
GROUP BY customer_id;
```

### Solution 2
```sql
INSERT INTO page_views (page_slug, view_date, views)
VALUES ('/products/headphones', CURRENT_DATE, 10)
ON CONFLICT (page_slug, view_date)
DO UPDATE SET views = page_views.views + EXCLUDED.views
RETURNING page_slug, view_date, views;
```

### Solution 3
```sql
-- 1. Query JSONB
SELECT
  id,
  name,
  specs ->> 'brand' AS brand
FROM products
WHERE specs @> '{"wireless": true}'::jsonb;

-- 2. Partial update
UPDATE products
SET specs = jsonb_set(specs, '{refresh_hz}', '165'::jsonb)
WHERE name = '4K Monitor 27"'
RETURNING name, specs;
```

### Solution 4
```sql
SELECT
  product_id,
  rating,
  comment,
  ts_rank(search_vector, websearch_to_tsquery('english', 'wireless OR delivery')) AS rank
FROM reviews
WHERE search_vector @@ websearch_to_tsquery('english', 'wireless OR delivery')
ORDER BY rank DESC;
```

### Solution 5
```sql
-- 1. Filter by tag & get first element (1-indexed!)
SELECT name, tags[1] AS primary_tag
FROM products
WHERE 'gaming' = ANY(tags);

-- 2. Count frequency of every tag across all products
SELECT tag, COUNT(*) AS product_count
FROM products, unnest(tags) AS tag
GROUP BY tag
ORDER BY product_count DESC;
```

### Solution 6
```sql
-- 1. Window Functions: LAG + Running Total
SELECT
  id,
  customer_id,
  ordered_at::DATE AS order_date,
  total_amount,
  LAG(total_amount, 1, 0) OVER (ORDER BY ordered_at) AS prev_order_amount,
  SUM(total_amount) OVER (ORDER BY ordered_at) AS running_revenue
FROM orders
WHERE status <> 'CANCELLED'
ORDER BY ordered_at;

-- 2. Partial Index
CREATE INDEX idx_pending_orders
ON orders (ordered_at DESC)
WHERE status = 'PENDING';

-- 3. EXPLAIN ANALYZE + testing index scan on tiny tables
SET enable_seqscan = off;

EXPLAIN (ANALYZE, BUFFERS)
SELECT product_id, rating, comment
FROM reviews
WHERE search_vector @@ websearch_to_tsquery('english', 'wireless OR delivery');

SET enable_seqscan = on;
-- On a 4-row table, Seq Scan is faster (1 disk page), so Postgres skips the GIN index
-- unless enable_seqscan = off or the table grows to thousands of rows.
```

</details>
