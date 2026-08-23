# SQL Optimization in Action: Indexing, EXPLAIN, & Transactions 🛠️

Below are practical SQL code recipes showing how to create indexes, analyze query performance, and write database transactions.

---

## 1. Creating and Using Indexes (DDL SQL)

### Single Column Index
Use this on columns frequently searched or sorted.
```sql
CREATE INDEX idx_users_email ON users(email);
```

### Composite Index (Multi-column Index)
Optimizes queries searching on multiple fields.
```sql
CREATE INDEX idx_users_name ON users(last_name, first_name);
```

### 💡 The Left-Prefix Rule (Order Matters!)
An index created on `(last_name, first_name)` works like a physical phone book. It can be used for:
* Queries filtering by `last_name` AND `first_name`.
* Queries filtering by `last_name` alone.
* ❌ **It WILL NOT work** for queries filtering by `first_name` alone (because phone books aren't sorted by first name).

---

## 2. Query Analysis and Optimization (`EXPLAIN`)

### ❌ The Slow Scenario (Missing Index)
You run this query to find active orders for a customer:
```sql
SELECT order_id, order_date, total_amount 
FROM orders 
WHERE customer_id = 45692 AND status = 'shipped';
```

Let's inspect the query execution plan:
```sql
EXPLAIN SELECT order_id, order_date, total_amount FROM orders WHERE customer_id = 45692 AND status = 'shipped';
```

### 🚨 Plan Output (Postgres Style)
```text
Seq Scan on orders  (cost=0.00..843.00 rows=1 width=24)
  Filter: ((customer_id = 45692) AND ((status)::text = 'shipped'::text))
```
* **The Problem:** `Seq Scan on orders`. The database engine is checking all 843 pages of the table, reading every single order.

###  The Optimization (Adding the Composite Index)
We add an index covering `customer_id` (and optionally `status`):
```sql
CREATE INDEX idx_orders_customer_status ON orders(customer_id, status);
```

Now let's re-run the `EXPLAIN` query:
```sql
EXPLAIN SELECT order_id, order_date, total_amount FROM orders WHERE customer_id = 45692 AND status = 'shipped';
```

### 🟢 Updated Plan Output
```text
Index Scan using idx_orders_customer_status on orders  (cost=0.42..8.44 rows=1 width=24)
  Index Cond: ((customer_id = 45692) AND ((status)::text = 'shipped'::text))
```
* **The Result:** The database engine directly jumps to the matching row using `Index Scan`. Execution time drops from milliseconds to microseconds.

---

## 3. Writing Secure Transactions (ACID)
Simulating a money transfer between two users. Either both accounts update, or the transaction rolls back.

```sql
-- 1. Start the transaction block
BEGIN;

-- 2. Subtract $100 from Account A
UPDATE bank_accounts 
SET balance = balance - 100.00 
WHERE account_id = 'acc-111' AND balance >= 100.00;

-- 3. Add $100 to Account B
UPDATE bank_accounts 
SET balance = balance + 100.00 
WHERE account_id = 'acc-222';

-- 4. In a application controller, check if both updates succeeded. 
-- If yes, save the changes permanently:
COMMIT;

-- 5. If any step failed (e.g., Account A had insufficient funds or server crashed),
-- discard all changes:
ROLLBACK;
```
