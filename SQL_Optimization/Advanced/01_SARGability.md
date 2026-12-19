# 01. SARGability (Search ARGument-able Predicates)

**Target Engine:** Microsoft SQL Server (T-SQL)  
**Practice Script:** [ImpConcepts.sql](./ImpConcepts.sql)

---

## 1. The Problem

A B-Tree index stores column values in sorted order (e.g., `OrderDate` from oldest to newest). A predicate is **SARGable** (*Search ARGument-able*) when the query optimizer can navigate that B-Tree using an **Index Seek** rather than scanning every row.

When you apply a function, calculation, leading wildcard, or mismatched data type to an indexed column, the engine cannot look up the transformed value directly in the B-Tree—it must read every row, evaluate the expression, and then filter.

### Common SARGability Killers
1. **Wrapping indexed columns in functions or math:**
   * `WHERE YEAR(OrderDate) = 2026`
   * `WHERE DATEDIFF(DAY, OrderDate, '2026-11-25') = 0`
   * `WHERE TotalAmount * 1.18 > 500`
2. **Implicit type conversions:**
   * Passing an `NVARCHAR` literal (`N'user10@company.com'`) against a `VARCHAR` column (`Email`). Because `NVARCHAR` has higher data-type precedence than `VARCHAR` in SQL Server, the engine implicitly wraps the column in `CONVERT_IMPLICIT(nvarchar(150), Email)`, breaking the Index Seek.
3. **Leading wildcards:**
   * `WHERE Notes LIKE '%express'` cannot use B-Tree prefix ordering (unlike `'Priority%'`).

> **SQL Server Nuance (`CAST(col AS DATE)`):**  
> SQL Server has a special optimizer rule (`GetRangeThroughConvert`) that can sometimes convert `CAST(OrderDate AS DATE) = '2026-11-25'` into a dynamic range seek. However, `DATEDIFF`, `YEAR()`/`MONTH()`/`DAY()`, and `CONVERT(VARCHAR, ...)` are **never** SARGable and always force a Scan. Writing explicit ranges is universally reliable across every expression and SQL dialect.

---

## 2. The Solution

1. **Keep the indexed column "naked"** on one side of the comparison—move all calculations or conversions to the literal/parameter side.
2. **Use half-open ranges (`>=` and `<`) for date filtering:**
   ```sql
   WHERE OrderDate >= '2026-11-25'
     AND OrderDate <  '2026-11-26'
   ```
   *Why not `BETWEEN '2026-11-25 00:00:00' AND '2026-11-25 23:59:59'`?*  
   It misses fractional seconds (e.g., `.500` in `DATETIME2`), and `23:59:59.999` rounds up into the next day on legacy `DATETIME`.
3. **Match parameter/literal data types to the column schema** (`VARCHAR` `'...'` vs. `NVARCHAR` `N'...'`). In application code (e.g., ADO.NET / Dapper / EF), ensure string parameters match column types instead of defaulting everything to `NVARCHAR(MAX)`.

---

## 3. Sample Code (`ImpConcepts.sql` Tables)

Turn on **Include Actual Execution Plan** (`Ctrl+M` in SSMS) before running:

```sql
SET STATISTICS IO, TIME ON;

-- Step 1: Create supporting indexes
CREATE NONCLUSTERED INDEX IX_Orders_OrderDate
ON dbo.Orders (OrderDate);

CREATE NONCLUSTERED INDEX IX_Customers_Email
ON dbo.Customers (Email); -- Email is VARCHAR(150)
GO

-- ============================================================================
-- CASE A: Date Filtering
-- ============================================================================

-- BAD (Non-SARGable): Function on column -> Index Scan
SELECT OrderID, OrderDate
FROM dbo.Orders
WHERE DATEDIFF(DAY, OrderDate, '2026-11-25') = 0;

-- GOOD (SARGable): Naked column + half-open range -> Index Seek
SELECT OrderID, OrderDate
FROM dbo.Orders
WHERE OrderDate >= '2026-11-25'
  AND OrderDate <  '2026-11-26';

-- ============================================================================
-- CASE B: Implicit Type Conversion
-- ============================================================================

-- BAD (Non-SARGable): NVARCHAR literal vs VARCHAR column -> Index Scan + CONVERT_IMPLICIT warning
SELECT CustomerID, Email
FROM dbo.Customers
WHERE Email = N'user10@company.com';

-- GOOD (SARGable): Matching VARCHAR literal -> Index Seek
SELECT CustomerID, Email
FROM dbo.Customers
WHERE Email = 'user10@company.com';
GO

-- Optional cleanup before moving to Concept #2
DROP INDEX IF EXISTS IX_Orders_OrderDate ON dbo.Orders;
DROP INDEX IF EXISTS IX_Customers_Email ON dbo.Customers;
GO
```

---

## 4. What Changes After Applying the Solution

| Metric / Observation | Non-SARGable (Before) | SARGable (After) |
| :--- | :--- | :--- |
| **Execution Plan Operator** | `Index Scan` (reads every leaf page in the index) | `Index Seek` (jumps straight to matching range/key) |
| **Plan Warnings** | Yellow warning triangle on `SELECT` for `CONVERT_IMPLICIT` (Case B) | No conversion warnings |
| **Logical Reads (`STATISTICS IO`)** | Reads **all** pages of the index regardless of match count | Reads only **2–3 pages** (tree depth + matching leaf page) |
| **Scale Behavior** | Degrades linearly ($O(N)$) as table grows to millions of rows | Stays fast ($O(\log N)$) as table grows |

> **Bonus Tip — Avoiding Key Lookups:**  
> Notice the sample selects `(OrderID, OrderDate)` instead of `SELECT *`. Because `OrderID` is the Clustered Index key, it is automatically stored inside `IX_Orders_OrderDate`. If you select non-indexed columns (`TotalAmount`, `Notes`) for many matching rows (~6%+ of the table), SQL Server may hit the **Tipping Point** and choose a `Clustered Index Scan` over hundreds of `Key Lookups`—which leads directly into **Concept #2: Composite & Covering Indexes (`INCLUDE`)**.
