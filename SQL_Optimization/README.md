# SQL Optimization Cheat Sheet & Overview 🗄️

Slow database queries are the #1 cause of application lag. Optimizing SQL requires understanding indexing, query plans, database normalization rules, and data structures.

---

## ⚡ SQL Optimization TL;DR

| Concept | What it is | Why it helps | Simple Analogy |
| :--- | :--- | :--- | :--- |
| **Index** | A sorted data structure (B-Tree) pointing to table rows. | Speeds up row lookups from \(O(N)\) full scans to \(O(\log N)\) searches. | The index section at the back of a textbook. |
| **Composite Index** | An index covering **multiple columns** in a specific order. | Optimizes queries filtering by multiple fields (e.g., `WHERE last_name = 'Smith' AND first_name = 'John'`). | A phone book sorted by Last Name first, then First Name. |
| **EXPLAIN** | A command showing how the database engine plans to run a query. | Tells you if a query is using indexes or running slow, full-table scans. | A GPS showing you the exact route it will take before you start driving. |
| **ACID** | 4 rules: **A**tomic, **C**onsistent, **I**solated, **D**urable. | Guarantees database transactions are safe and crash-resistant. | A bank transfer: either both accounts update, or neither does (no in-between state). |

---

## 💡 Quick Rules of Thumb for Slow Queries

1. **Avoid `SELECT *`**: Only request columns you actually need. Less data transferred = less memory used.
2. **Index your Foreign Keys**: Columns used in `JOIN` conditions or `WHERE` clauses should almost always have indexes.
3. **Watch out for Wildcards (`%`)**: Using `LIKE '%keyword'` prevents the database from using indexes. Use `LIKE 'keyword%'` (prefix match) instead, or use Full-Text Search.
4. **Avoid Functions on Indexed Columns**: `WHERE YEAR(created_at) = 2026` bypasses indexes. Use `WHERE created_at >= '2026-01-01' AND created_at <= '2026-12-31'` instead.

---

## 📂 Next Steps in this Folder
* Learn about B-Tree mechanics, EXPLAIN scan types, and transactions: [DETAILED_NOTES.md](file:///f:/Practice/SQL_Optimization/DETAILED_NOTES.md)
* Look at SQL optimization recipes, indexes, and transactions: [EXAMPLES.md](file:///f:/Practice/SQL_Optimization/EXAMPLES.md)
* Refactor a slow, complex database query: [EXERCISE.md](file:///f:/Practice/SQL_Optimization/EXERCISE.md)
