# 04b. SQL Server Query Hints: Complete `OPTION (...)` Reference

**Target Engine:** Microsoft SQL Server (T-SQL)  
**Practice Script:** [ImpConcepts.sql](./ImpConcepts.sql)  
**Related:** [04_Execution_Plans_And_Parameter_Sniffing.md](./04_Execution_Plans_And_Parameter_Sniffing.md)

---

## 1. What Is `OPTION (...)` and Why Is It Used?

In T-SQL, **`OPTION (...)`** is the **statement-level Query Hint clause**, always placed at the very end of a `SELECT`, `INSERT`, `UPDATE`, `DELETE`, or `MERGE` statement.

* **Table Hints** (e.g., `WITH (INDEX(...))`, `WITH (UPDLOCK, READPAST)`) apply to **one specific table**.
* **`OPTION (...)`** controls how the **Query Optimizer & Execution Engine** compile and execute the **entire statement**—governing parameter sniffing, plan caching, CPU thread count (`MAXDOP`), memory grants, join algorithms, streaming priority, and recursion depth.

You can combine multiple hints in a single clause separated by commas:
```sql
SELECT ...
FROM dbo.Orders
WHERE ...
OPTION (RECOMPILE, MAXDOP 2);
```

---

## 2. All Key Values Used Inside `OPTION (...)`

### A. Plan Compilation & Parameter Sniffing Hints
| Value | What It Does | Production Use Case & Tradeoff |
| :--- | :--- | :--- |
| **`RECOMPILE`** | Compiles a brand-new plan on every run using current parameter values and **does not cache** it. | Fixes severe parameter sniffing & lets local variables match filtered indexes. *Tradeoff:* Burns CPU on 10,000+ QPS queries. |
| **`OPTIMIZE FOR (@p = 'val')`** | Compiles and caches the plan **as if `@p` were `'val'`**, ignoring what value ran first. | Protects the dominant/heavy case while keeping plan caching intact. |
| **`OPTIMIZE FOR UNKNOWN`** *(or `OPTIMIZE FOR (@p UNKNOWN)`)* | Ignores the sniffed value and estimates cardinality using **average column density** (`TotalRows / DistinctValues`). | Prevents extreme-skew plan caching without `RECOMPILE` CPU overhead. |
| **`KEEPFIXED PLAN`** | Prevents SQL Server from auto-recompiling a query solely because `#temp` table stats changed. | Stops recompile storms inside hot loops modifying `#temp` tables. |
| **`KEEP PLAN`** | Relaxes the recompilation threshold for temporary tables to match permanent tables. | Reduces unnecessary recompiles on temp-table-heavy ETL procedures. |

---

### B. CPU Parallelism & Memory Grant Hints
| Value | What It Does | Production Use Case & Tradeoff |
| :--- | :--- | :--- |
| **`MAXDOP N`** | Caps the query to at most **`N` CPU threads** (`MAXDOP 1` forces single-threaded execution). | Stops one heavy report from starving all CPU cores (`MAXDOP 2`/`4`), or eliminates parallel coordination overhead (`CXPACKET`) on fast OLTP queries (`MAXDOP 1`). |
| **`MAX_GRANT_PERCENT = N`** | Caps Sort/Hash workspace memory grant at `N%` of available query memory (e.g., `10`). | Prevents a single massive analytical query from exhausting RAM and causing `RESOURCE_SEMAPHORE` waits. |
| **`MIN_GRANT_PERCENT = N`** | Guarantees at least `N%` workspace memory grant. | Prevents `tempdb` spills on Sort/Hash operators when row count is underestimated. |

---

### C. Recursion & Row-Streaming Hints
| Value | What It Does | Production Use Case & Tradeoff |
| :--- | :--- | :--- |
| **`MAXRECURSION N`** | Sets max recursion iterations for a Recursive CTE (`0`–`32767`; default is `100`; `0` = unlimited). | Always set an explicit safety ceiling (e.g., `MAXRECURSION 50`) on tree/graph queries so cyclic data fails fast instead of hanging. |
| **`FAST N`** | Optimizes the plan to return the **first `N` rows** as quickly as possible (favoring `Nested Loops` over blocking `Sort`/`Hash` operators). | Improves time-to-first-row for UI grids or streaming consumers, even if reading *all* rows would take slightly longer. |

---

### D. Physical Join, Aggregation & Plan Shape Overrides *(Use Sparingly)*
| Value | What It Does | Production Use Case & Tradeoff |
| :--- | :--- | :--- |
| **`LOOP JOIN` / `MERGE JOIN` / `HASH JOIN`** | Forces SQL Server to use that join algorithm for every join in the query. | Emergency override when bad stats choose the wrong join; prefer fixing stats/indexes because hard hints rot as data grows. |
| **`HASH GROUP` / `ORDER GROUP`** | Forces `GROUP BY` to use either a `Hash Match (Aggregate)` or `Stream Aggregate`. | Specialized tuning for memory vs. pre-sorted stream aggregation. |
| **`FORCE ORDER`** | Forces joins to execute in the exact left-to-right order written in the `FROM` clause. | Last-resort fix for complex 8+ table reporting queries where the optimizer picks a poor join order. |

---

### E. Modern Named Optimizer Hints (`USE HINT`) *(SQL Server 2016 SP1+)*
`USE HINT ('...')` replaces legacy numeric trace flags with readable names:
* **`USE HINT ('DISABLE_PARAMETER_SNIFFING')`** — modern equivalent of `OPTIMIZE FOR UNKNOWN`.
* **`USE HINT ('ENABLE_HIST_AMENDMENT_FOR_ASC_KEYS')`** — fixes cardinality underestimates on newly inserted "today" rows in ascending date/ID columns before auto-stats update.
* **`USE HINT ('FORCE_LEGACY_CARDINALITY_ESTIMATION')`** — falls back to the pre-2014 Cardinality Estimator when the modern CE misestimates correlated columns.
* **`USE HINT ('DISALLOW_BATCH_MODE')`** — disables Batch Mode on Rowstore (SQL 2019+) if it causes memory-grant issues on a specific query.

---

## 3. Sample Code: With vs. Without `OPTION (...)` (`ImpConcepts.sql` Tables)

Turn on **Include Actual Execution Plan** (`Ctrl+M` in SSMS) and `SET STATISTICS IO, TIME ON;` before running:

```sql
SET STATISTICS IO, TIME ON;

-- ============================================================================
-- EXAMPLE 1: Parameter Sniffing — Without OPTION vs. With OPTION
-- ============================================================================
DECLARE @Status VARCHAR(20) = 'Shipped';

-- WITHOUT OPTION: Local variable @Status is NOT sniffed at compile time!
-- SQL Server blindly guesses average density (~500 rows) instead of ~1,087.
SELECT o.OrderID, o.CustomerID, o.TotalAmount, oi.ProductSKU
FROM dbo.Orders o
JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
WHERE o.Status = @Status;

-- WITH OPTION (RECOMPILE): SQL Server embeds 'Shipped' at compile time ->
-- Estimated Rows jumps accurately to ~1,087 (or 100 if @Status = 'Pending').
SELECT o.OrderID, o.CustomerID, o.TotalAmount, oi.ProductSKU
FROM dbo.Orders o
JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
WHERE o.Status = @Status
OPTION (RECOMPILE);

-- WITH OPTION (OPTIMIZE FOR (@Status = 'Pending')):
-- Forces the optimizer to compile as if @Status = 'Pending' (Estimated = 100)
-- even though runtime @Status is 'Shipped'!
SELECT o.OrderID, o.CustomerID, o.TotalAmount, oi.ProductSKU
FROM dbo.Orders o
JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
WHERE o.Status = @Status
OPTION (OPTIMIZE FOR (@Status = 'Pending'));
GO

-- ============================================================================
-- EXAMPLE 2: Parallelism Control — Without MAXDOP vs. With MAXDOP 1
-- ============================================================================
-- WITHOUT OPTION: Optimizer may spin up multiple threads (Parallelism icon)
-- if query cost exceeds "cost threshold for parallelism".
SELECT CustomerID, COUNT(*) AS OrderCount, SUM(TotalAmount) AS Revenue
FROM dbo.Orders
GROUP BY CustomerID
ORDER BY Revenue DESC;

-- WITH OPTION (MAXDOP 1): Forces single-threaded execution (no Parallelism / CXPACKET)
SELECT CustomerID, COUNT(*) AS OrderCount, SUM(TotalAmount) AS Revenue
FROM dbo.Orders
GROUP BY CustomerID
ORDER BY Revenue DESC
OPTION (MAXDOP 1);
GO

-- ============================================================================
-- EXAMPLE 3: Join & Streaming Hints — FAST N and Join Shape Overrides
-- ============================================================================
-- WITHOUT OPTION: Optimizer optimizes for total query throughput (often Hash Match)
SELECT o.OrderID, c.FullName, o.TotalAmount
FROM dbo.Orders o
JOIN dbo.Customers c ON o.CustomerID = c.CustomerID
ORDER BY o.OrderDate DESC;

-- WITH OPTION (FAST 10): Optimizes for returning the FIRST 10 rows immediately
-- (favors Nested Loops / non-blocking operators to avoid waiting on full Hash/Sort)
SELECT o.OrderID, c.FullName, o.TotalAmount
FROM dbo.Orders o
JOIN dbo.Customers c ON o.CustomerID = c.CustomerID
ORDER BY o.OrderDate DESC
OPTION (FAST 10);

-- WITH OPTION (LOOP JOIN): Forces Nested Loops instead of Hash/Merge Join
-- (Compare Execution Plan operator & logical reads against default plan!)
SELECT o.OrderID, c.FullName, o.TotalAmount
FROM dbo.Orders o
JOIN dbo.Customers c ON o.CustomerID = c.CustomerID
OPTION (LOOP JOIN);
GO

-- ============================================================================
-- EXAMPLE 4: Recursion Safety — Without MAXRECURSION vs. With MAXRECURSION
-- ============================================================================
;WITH OrgCTE AS (
    SELECT EmployeeID, FullName, ManagerID, 0 AS Depth
    FROM dbo.Employees
    WHERE ManagerID IS NULL
    UNION ALL
    SELECT e.EmployeeID, e.FullName, e.ManagerID, o.Depth + 1
    FROM dbo.Employees e
    JOIN OrgCTE o ON e.ManagerID = o.EmployeeID
)
-- WITHOUT OPTION: Default cap is 100 levels (Msg 530 if depth > 100).
-- WITH OPTION (MAXRECURSION 5): Fails immediately if depth exceeds 5!
SELECT EmployeeID, FullName, ManagerID, Depth
FROM OrgCTE
OPTION (MAXRECURSION 5);
GO

-- ============================================================================
-- EXAMPLE 5: Combining Multiple Hints + USE HINT
-- ============================================================================
DECLARE @st VARCHAR(20) = 'Paid';
SELECT o.OrderID, o.TotalAmount, oi.ProductSKU
FROM dbo.Orders o
JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
WHERE o.Status = @st
OPTION (MAXDOP 1, USE HINT ('DISABLE_PARAMETER_SNIFFING'));
GO
```

---

## 4. Before vs. After Comparison Summary

| Hint Tested | Before (No `OPTION`) | After (With `OPTION`) |
| :--- | :--- | :--- |
| **`RECOMPILE`** | Local variable `@Status` uses blind average estimate (~500 rows) | Exact runtime value is inspected; plan & row estimate match actual data (`100` vs `1,087`) |
| **`OPTIMIZE FOR (@p = 'val')`** | Sniffs whichever parameter ran first | Predictably compiles for the chosen value every time |
| **`OPTIMIZE FOR UNKNOWN`** | Sniffs first parameter (risks bad skew caching) | Always estimates via average density; avoids extreme-skew regressions |
| **`MAXDOP 1`** | May spawn parallel worker threads on costly scans/sorts | Strictly 1 CPU thread—eliminates parallel thread overhead & CPU spikes |
| **`FAST 10`** | Optimizes for total batch completion (blocking `Hash`/`Sort`) | Prefers streaming `Nested Loops` to emit the first 10 rows immediately |
| **`LOOP JOIN` / `HASH JOIN`** | Optimizer picks join operator from cost model | Forces the exact join operator specified (use only as a last resort) |
| **`MAXRECURSION N`** | Hardcoded default limit of `100` recursion levels | Enforces custom depth ceiling `N` (`0` = unlimited) to catch runaway loops fast |
| **`MAX_GRANT_PERCENT`** | Heavy query can grab up to ~25% of workspace memory | Memory grant capped at `N%`, protecting concurrent queries from memory starvation |

> **Golden Production Rule:** Never add `OPTION` hints blindly. Diagnose the Execution Plan first—reach for `RECOMPILE`, `OPTIMIZE FOR`, `MAXDOP`, and `MAXRECURSION` for real workload control, and avoid locking join/order hints (`LOOP JOIN`, `FORCE ORDER`) permanently unless absolutely necessary.
