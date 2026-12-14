# 02. Composite Index Key Ordering & Covering Indexes (`INCLUDE`)

**Target Engine:** Microsoft SQL Server (T-SQL)  
**Practice Script:** [ImpConcepts.sql](./ImpConcepts.sql)

---

## 1. The Problem

Consider a common high-frequency query:
```sql
SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;
```

Three common indexing mistakes degrade this query:
1. **Wrong key column order (`(OrderDate DESC, CustomerID, Status)`):** B-Tree keys are sorted strictly **left-to-right**. When `OrderDate` leads the index and isn't in the `WHERE` clause, SQL Server cannot seek by `CustomerID = 5` and falls back to an **Index Scan**.
2. **Missing sort column (`(CustomerID, Status)` only):** SQL Server can locate `(5, 'Paid')`, but `OrderDate` isn't sorted inside that slice, forcing an extra **Sort** operator (memory grant + risk of `tempdb` spill on large sets).
3. **Missing selected columns (`TotalAmount`):** Even when seeking `(CustomerID, Status)`, the index only stores `(CustomerID, Status, OrderID)`. For every matching row, SQL Server must perform a **Key Lookup (Clustered)** to fetch `OrderDate` and `TotalAmount`.
   * **The Tipping Point:** If the estimated cost of Key Lookups exceeds scanning the table pages sequentially (which happens easily even at ~1–5% selectivity—or on small tables), SQL Server **ignores your non-covering index altogether** and falls back to a `Clustered Index Scan` + `Sort`.

---

## 2. The Solution

Design the index using the **ESR (Equality → Sort → Range)** rule combined with **`INCLUDE`**:

1. **Equality columns first (most selective first):** `(CustomerID, Status)`—`CustomerID` (50 distinct values) narrows the B-Tree faster than `Status` (4 values).
2. **Sort / Range column next in the key:** `OrderDate DESC`—rows matching `(CustomerID = 5, Status = 'Paid')` are now pre-sorted in the B-Tree, completely eliminating the `Sort` operator.
3. **Remaining `SELECT` columns in `INCLUDE (...)`:** `INCLUDE (TotalAmount)`—stores `TotalAmount` only at the leaf level without bloating upper B-Tree branch pages or hitting key-size limits.
   * *Note:* `OrderID` is automatically present in the leaf level because it is the **Clustered Index key** (`PRIMARY KEY`), so you don't need to repeat it in `INCLUDE`.

```sql
CREATE NONCLUSTERED INDEX IX_Orders_Cust_Status_Date_Cover
ON dbo.Orders (CustomerID, Status, OrderDate DESC)
INCLUDE (TotalAmount);
```

---

## 3. Sample Code (`ImpConcepts.sql` Tables)

Turn on **Include Actual Execution Plan** (`Ctrl+M` in SSMS) before running:

```sql
SET STATISTICS IO, TIME ON;

-- ============================================================================
-- STEP 1: Bad Key Order (Sort column first) -> Index Scan
-- ============================================================================
CREATE NONCLUSTERED INDEX IX_Orders_BadOrder
ON dbo.Orders (OrderDate DESC, CustomerID, Status);
GO

SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;

DROP INDEX IX_Orders_BadOrder ON dbo.Orders;
GO

-- ============================================================================
-- STEP 2: Non-Covering Index (Equality only)
-- Optimizer may fall back to Clustered Index Scan (Tipping Point).
-- Use WITH (INDEX(...)) to inspect the Key Lookup + Sort cost it avoided.
-- ============================================================================
CREATE NONCLUSTERED INDEX IX_Orders_Cust_Status
ON dbo.Orders (CustomerID, Status);
GO

-- Unhinted (often tips to Clustered Index Scan + Sort on small/medium tables):
SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;

-- Hinted (exposes the exact Index Seek + Key Lookup + Sort):
SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders WITH (INDEX(IX_Orders_Cust_Status))
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;

DROP INDEX IX_Orders_Cust_Status ON dbo.Orders;
GO

-- ============================================================================
-- STEP 3: Optimal Covering Index (Equality -> Sort + INCLUDE) -> 100% Index Seek
-- ============================================================================
CREATE NONCLUSTERED INDEX IX_Orders_Cust_Status_Date_Cover
ON dbo.Orders (CustomerID, Status, OrderDate DESC)
INCLUDE (TotalAmount);
GO

SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;

-- Optional cleanup before moving to Concept #3:
DROP INDEX IF EXISTS IX_Orders_Cust_Status_Date_Cover ON dbo.Orders;
GO
```

---

## 4. What Changes After Applying the Solution

| Index Strategy | Execution Plan | Memory / I/O Impact |
| :--- | :--- | :--- |
| **Bad Key Order** `(OrderDate DESC, CustomerID, Status)` | `Index Scan` / `Clustered Index Scan` | Scans all rows because `CustomerID` is not a leading key |
| **Non-Covering** `(CustomerID, Status)` | Either `Clustered Index Scan + Sort` (Tipping Point) or `Index Seek + Key Lookup + Sort` | Extra random page reads per row + memory grant for `Sort` |
| **Covering (ESR + `INCLUDE`)** `(CustomerID, Status, OrderDate DESC) INCLUDE (TotalAmount)` | **100% `Index Seek (NonClustered)`** | **0 Key Lookups**, **0 `Sort` operators**, ~2 logical reads |
