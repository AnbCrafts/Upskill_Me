# SQL Optimization: Detailed Study Notes 📚

Writing correct SQL queries is easy; writing queries that run in milliseconds under millions of records requires a deep understanding of database engines.

---

## 1. How Database Indexing Works (B-Trees)
An index is a separate data structure that stores copies of columns sorted in a **B-Tree** (Balanced Tree) structure.

```
                  [ Root Node: 50 ]
                 /                 \
     [ Leaf Node: 10, 20 ]     [ Leaf Node: 60, 70 ]
     (Points to rows 1-20)     (Points to rows 60-100)
```

* **The lookup math:** If you have 1,000,000 users, finding one by email with a full scan requires checking all 1,000,000 rows (\(O(N)\)). Using a B-Tree index, it only takes around \(\log_2(1,000,000) \approx 20\) comparisons (\(O(\log N)\)).
* **Selectivity Rule:** An index is only useful if it narrows down the results significantly. Column selectivity is the ratio of unique values to total rows.
  * **High Selectivity (Good for Index):** `email`, `social_security_number`, `uuid`.
  * **Low Selectivity (Bad for Index):** `gender`, `status` (active/inactive). The engine will usually ignore the index and run a full table scan because filtering out 50% of the table via index traversal is slower than loading the whole table directly.
* **The Cost of Indexes:** Indexes are stored on disk. Every time you run `INSERT`, `UPDATE`, or `DELETE`, the database engine must rebuild parts of the B-Tree. Too many indexes will crash your write speed.

---

## 2. Reading EXPLAIN Query Plans
Prefixing a query with `EXPLAIN` (or `EXPLAIN ANALYZE` in PostgreSQL/MySQL) shows the path the engine will take. Here are the core scan types to look for in the execution plan output:

### 🔴 Seq Scan (Sequential Scan / Full Table Scan)
* **What it means:** The database is reading the entire table from disk, row by row.
* **Verdict:** Bad for large tables. This indicates a missing index.

### 🟡 Index Scan
* **What it means:** The engine navigates the B-Tree index to find the pointer to the matching row, then loads that specific row from disk.
* **Verdict:** Good. Very fast when retrieving a small percentage of rows.

### 🟢 Index Only Scan
* **What it means:** The query requested columns that are already stored directly inside the index itself (e.g., `SELECT email FROM users WHERE email = 'test@example.com'`). The engine never has to read the actual table block on disk.
* **Verdict:** Excellent. The fastest scan type.

---

## 3. Database Normalization vs. Denormalization

### 📐 Normalization (Standard SQL Design)
Structuring data to eliminate redundancy and maintain integrity:
* **1NF:** Remove multi-valued columns (each cell must hold an atomic value).
* **2NF:** Remove partial key dependencies (attributes must depend on the entire primary key, not part of it).
* **3NF:** Remove transitive dependencies (non-key columns must not depend on other non-key columns).

### ⚡ Denormalization (The Scaling Secret)
* **What it is:** Purposely adding redundant data to speed up reads.
* **Why it's used:** Joins are expensive. In a read-heavy app (like an e-commerce dashboard), instead of joining `orders` and `order_items` and summing prices every time a page loads, you store a pre-calculated `total_price` column in the `orders` table.
* **Trade-off:** Faster reads, but you must write logic to keep the redundant data synced when updates occur.

---

## 4. ACID & Concurrency Control
Transactions allow you to run multiple SQL operations as a single unit.

* **Atomicity:** "All or nothing". If one query in the transaction fails, the entire transaction is rolled back.
* **Consistency:** The database state must transition from one valid state to another, upholding all constraints/rules.
* **Isolation:** Uncommitted transactions must not interfere with each other.
* **Durability:** Once committed, data is permanently saved (even if the server loses power).

### 🔒 Transaction Isolation Levels & Concurrency Bugs:
Databases let you choose how isolated transactions are, balancing speed vs data integrity:

| Isolation Level | Dirty Reads | Non-Repeatable Reads | Phantom Reads | Speed |
| :--- | :---: | :---: | :---: | :--- |
| **Read Uncommitted** | ❌ Allowed | ❌ Allowed | ❌ Allowed | 🏎️ Fastest |
| **Read Committed** | ✅ Prevented | ❌ Allowed | ❌ Allowed | 🚗 Fast (Default in Postgres) |
| **Repeatable Read** | ✅ Prevented | ✅ Prevented | ❌ Allowed | 🚙 Moderate |
| **Serializable** | ✅ Prevented | ✅ Prevented | ✅ Prevented | 🐌 Slowest |

* **Dirty Read:** Transaction A reads changes made by Transaction B before Transaction B commits. If B rolls back, A has read fake data.
* **Non-Repeatable Read:** Transaction A reads a row. Transaction B updates that row. Transaction A reads it again and gets different values.
* **Phantom Read:** Transaction A reads a set of rows matching a query. Transaction B inserts a *new* row matching the query. Transaction A re-runs the query and gets "phantom" rows.

---

## 🔗 Next Steps
* See how to write indexes, analyze slow queries, and handle transactions: [EXAMPLES.md](file:///f:/Practice/SQL_Optimization/EXAMPLES.md)
* Try the query optimization challenge: [EXERCISE.md](file:///f:/Practice/SQL_Optimization/EXERCISE.md)
