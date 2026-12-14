# 05. Keyset (Cursor) Pagination vs. `OFFSET / FETCH`

**Target Engine:** Microsoft SQL Server (T-SQL)  
**Practice Script:** [ImpConcepts.sql](./ImpConcepts.sql)

---

## 1. The Problem

Most applications paginate lists using `OFFSET ... FETCH`:
```sql
SELECT OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
ORDER BY OrderDate DESC, OrderID DESC
OFFSET 990 ROWS FETCH NEXT 10 ROWS ONLY; -- Page 100
```

This fails at scale for two reasons:
1. **Linear $O(N)$ degradation:** Even with a perfect covering index, `OFFSET 990` forces SQL Server to physically read and discard **all 990 skipped rows** before returning 10 rows. Page 1 is fast, while Page 50,000 reads hundreds of thousands of rows.
2. **Page Drift (duplicate or skipped rows):** If a user reads Page 1 (`OrderDate DESC`) and 2 new orders are inserted before they click "Next", Page 2 (`OFFSET 10`) shifts and displays the bottom 2 rows from Page 1 *again*.

### Common Bug When Fixing It Naively
If you switch to `WHERE OrderDate < @LastOrderDate`, any rows sharing that exact timestamp get **silently skipped** (in `dbo.Orders`, 5 orders share `'2026-11-20 12:00:00'`).  
And if you try `WHERE OrderDate <= @LastOrderDate AND OrderID < @LastOrderID`, any row on an **older date** with a **larger `OrderID`** (e.g., `('2026-11-20 11:00:00', 1950)` after `('2026-11-20 12:00:00', 1500)`) gets **silently skipped** too!

---

## 2. The Solution (Keyset / Cursor Pagination)

Seek directly past the last seen row using a **deterministic unique tie-breaker (`OrderID`)** + a **covering index**:

### Step 1: Create a Matching Covering Index
```sql
CREATE NONCLUSTERED INDEX IX_Orders_OrderDate_OrderID
ON dbo.Orders (OrderDate DESC, OrderID DESC)
INCLUDE (CustomerID, Status, TotalAmount);
```

### Step 2: Use the T-SQL Keyset Seek Predicate
*(PostgreSQL/MySQL allow tuple syntax `(OrderDate, OrderID) < (@d, @id)`. In T-SQL, expand it explicitly.)*

```sql
WHERE OrderDate <= @LastOrderDate
  AND (
        OrderDate < @LastOrderDate
     OR (OrderDate = @LastOrderDate AND OrderID < @LastOrderID)
  )
```

#### Why `<` AND `=` Inside `(...)`, Plus `<=` Outside `(...)`?
They solve **two different problems**:

1. **Inside `(...)` — Logical Correctness (Tie-Breaking):**
   A row belongs on the next page after `(@LastOrderDate, @LastOrderID)` in `DESC` order if and only if:
   * Its `OrderDate` is **strictly older** (`OrderDate < @LastOrderDate` — any `OrderID` allowed), **OR**
   * Its `OrderDate` is **equal** (`OrderDate = @LastOrderDate`) **AND** its `OrderID` is **smaller** (`OrderID < @LastOrderID`).
2. **Outside `(...)` — SQL Server Optimizer Seek Bound (`OrderDate <= @LastOrderDate`):**
   Mathematically, `<=` is redundant—the result set is identical with or without it. However, SQL Server's optimizer often struggles to turn a standalone `OR` (`A < x OR (A = x AND B < y)`) into one tight seek starting point, scanning from the top of the index (`2026-12-01`) down to `@LastOrderDate` or splitting into two seeks.  
   Adding `OrderDate <= @LastOrderDate AND (...)` gives the optimizer a single clean SARGable leading boundary (`Seek Predicate: OrderDate <= @LastOrderDate`), jumping straight to `@LastOrderDate` in **1 Index Seek** and stopping as soon as `TOP (10)` is satisfied.

> **Tradeoff / Limitation:** Keyset pagination is built for **Next / Previous / Infinite Scroll / Cursor APIs** (`next_cursor` token). It does not support jumping directly to arbitrary page numbers (e.g., "Jump to Page 47").

---

## 3. Sample Code (`ImpConcepts.sql` Tables)

Turn on **Include Actual Execution Plan** (`Ctrl+M` in SSMS) before running:

```sql
SET STATISTICS IO, TIME ON;

DROP INDEX IF EXISTS IX_Orders_OrderDate_OrderID ON dbo.Orders;

CREATE NONCLUSTERED INDEX IX_Orders_OrderDate_OrderID
ON dbo.Orders (OrderDate DESC, OrderID DESC)
INCLUDE (CustomerID, Status, TotalAmount);
GO

-- ============================================================================
-- 1) OFFSET / FETCH (Page 100 -> reads & discards 990 rows; 1,000 rows read)
-- ============================================================================
SELECT OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
ORDER BY OrderDate DESC, OrderID DESC
OFFSET 990 ROWS FETCH NEXT 10 ROWS ONLY;
GO

-- ============================================================================
-- 2) NAIVE Keyset (BUGGY: skips orders 1464, 1064, 664, 264 on same timestamp!)
-- ============================================================================
DECLARE @LastOrderDate DATETIME2(0) = '2026-11-20 12:00:00';
DECLARE @LastOrderID   INT          = 1500;

SELECT TOP (10) OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
WHERE OrderDate < @LastOrderDate
ORDER BY OrderDate DESC, OrderID DESC;

-- ============================================================================
-- 3) OR-only Keyset (Correct rows, but watch Seek Predicates / Rows Read)
-- ============================================================================
SELECT TOP (10) OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
WHERE OrderDate < @LastOrderDate
   OR (OrderDate = @LastOrderDate AND OrderID < @LastOrderID)
ORDER BY OrderDate DESC, OrderID DESC;

-- ============================================================================
-- 4) PRODUCTION Keyset (Deterministic tie-breaker + tight Index Seek via <=)
-- Preserves 1464, 1064, 664, 264 AND reads only ~10 rows regardless of depth!
-- ============================================================================
SELECT TOP (10) OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
WHERE OrderDate <= @LastOrderDate
  AND (
        OrderDate < @LastOrderDate
     OR (OrderDate = @LastOrderDate AND OrderID < @LastOrderID)
  )
ORDER BY OrderDate DESC, OrderID DESC;
GO

-- Optional cleanup before moving to Concept #6:
-- DROP INDEX IF EXISTS IX_Orders_OrderDate_OrderID ON dbo.Orders;
```

---

## 4. What Changes After Applying the Solution

| Approach | Correctness Under Duplicate Dates & Inserts | Rows Read for Page 100 | Scaling Complexity |
| :--- | :--- | :--- | :--- |
| **`OFFSET 990 FETCH 10`** | Suffers from page drift (duplicates/skips) on concurrent inserts | **1,000 rows** (reads 990 just to discard) | $O(N)$ — gets slower every page |
| **Naive `< @LastOrderDate`** | **Buggy:** skips remaining rows sharing `@LastOrderDate` | ~10 rows | $O(\log N)$ |
| **Keyset (`<=` + `OR` tie-breaker)** | **100% deterministic:** zero skips, zero duplicates, immune to new inserts | **~10 rows** | **$O(\log N)$ constant** at any depth |
