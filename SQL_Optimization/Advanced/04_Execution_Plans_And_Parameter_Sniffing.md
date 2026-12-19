# 04. Execution Plans, Cardinality Estimation & Parameter Sniffing

**Target Engine:** Microsoft SQL Server (T-SQL)  
**Practice Script:** [ImpConcepts.sql](./ImpConcepts.sql)  
**Companion Reference:** [04b_Query_Hints_OPTION_Clause.md](./04b_Query_Hints_OPTION_Clause.md)

---

## 1. The Problem

When a stored procedure (or parameterized query) executes for the **first time**, SQL Server inspects the incoming parameter value and uses column statistics (the histogram) to estimate how many rows will match (**Cardinality Estimation**). It compiles an execution plan optimized for that estimate and **caches it** for subsequent calls. This is **Parameter Sniffing**.

Parameter sniffing is helpful when values have similar row counts, but causes severe regressions when data is **skewed**:
* In `dbo.Orders` (2,000 rows):
  * `'Pending'` matches **100 rows** (5%)
  * `'Shipped'` matches **~1,087 rows** (~54%)

### Failure Modes
1. **Sniffed `'Pending'` first (the classic outage pattern):**  
   SQL Server compiles an **`Index Seek` + `Key Lookup` + `Nested Loops`** plan for 100 rows. When the next request passes `'Shipped'`, it reuses that cached plan and executes **1,087+ random Key Lookups & Nested Loops** instead of a sequential Scan + Hash/Merge Join—exploding logical reads and latency.
2. **Sniffed `'Shipped'` first:**  
   SQL Server compiles a **`Clustered Index Scan` + `Hash/Merge Join`** plan. Now `'Pending'` (only 100 rows) is forced to scan the entire table on every call.

---

## 2. The Solution

Choose the fix based on query frequency and skew profile:

| Strategy | How It Works | When to Use / Tradeoff |
| :--- | :--- | :--- |
| **`OPTION (RECOMPILE)`** | Skips plan caching; recompiles fresh every execution using the exact runtime parameter's histogram estimate. | **Best for** skewed admin/reporting procs run infrequently (< a few times/sec). *Tradeoff:* Extra compile CPU under high QPS. |
| **`OPTION (OPTIMIZE FOR (@Status = 'Shipped'))`** | Always compiles as if `@Status` were `'Shipped'`, protecting the heavy case. | **Best when** one path dominates or its wrong plan is catastrophic. *Tradeoff:* Rare values share the big plan. |
| **`OPTION (OPTIMIZE FOR UNKNOWN)`** | Ignores the sniffed value and estimates using **average density** (`TotalRows / DistinctValues`, e.g., `2000 / 4 = 500`). | **Best for** moderate, unpredictable skew when you want one stable middle-ground plan without recompile CPU. |
| **Branch to Separate Sub-Procs** | `IF @Status = 'Pending' EXEC dbo.usp_GetPending ... ELSE EXEC dbo.usp_GetOther ...` | **Best for high-QPS OLTP:** Zero recompile CPU **and** each branch caches its own optimal plan. |

> **Tip:** To reset a bad cached plan in production without flushing the entire server's plan cache (`DBCC FREEPROCCACHE`), use **`EXEC sp_recompile 'dbo.usp_GetOrdersByStatus';`**—it only marks that single procedure for recompile.

---

## 3. Sample Code (`ImpConcepts.sql` Tables)

Turn on **Include Actual Execution Plan** (`Ctrl+M` in SSMS) before running:

```sql
SET STATISTICS IO, TIME ON;

DROP INDEX IF EXISTS IX_Orders_Status ON dbo.Orders;
DROP INDEX IF EXISTS IX_OrderItems_OrderID ON dbo.OrderItems;

CREATE NONCLUSTERED INDEX IX_Orders_Status ON dbo.Orders (Status);
CREATE NONCLUSTERED INDEX IX_OrderItems_OrderID ON dbo.OrderItems (OrderID) INCLUDE (ProductSKU, Quantity);
GO

-- ============================================================================
-- STEP 1: Vulnerable Procedure (default Parameter Sniffing)
-- ============================================================================
CREATE OR ALTER PROCEDURE dbo.usp_GetOrdersByStatus
    @Status VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT o.OrderID, o.CustomerID, o.OrderDate, o.TotalAmount,
           oi.ProductSKU, oi.Quantity
    FROM dbo.Orders o
    JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
    WHERE o.Status = @Status;
END
GO

-- Sniff 'Pending' first, then reuse its plan for 'Shipped'
EXEC dbo.usp_GetOrdersByStatus @Status = 'Pending'; -- Compiles Seek + Key Lookup + Nested Loops
EXEC dbo.usp_GetOrdersByStatus @Status = 'Shipped'; -- Reuses Pending's plan -> huge Key Lookups!
GO

-- Reset ONLY this proc's cached plan and reverse the order
EXEC sp_recompile 'dbo.usp_GetOrdersByStatus';
GO

EXEC dbo.usp_GetOrdersByStatus @Status = 'Shipped'; -- Compiles Scan + Hash/Merge Join
EXEC dbo.usp_GetOrdersByStatus @Status = 'Pending'; -- Forced to full-scan for just 100 rows
GO

-- ============================================================================
-- STEP 2: Fixes — OPTION (RECOMPILE) vs. OPTION (OPTIMIZE FOR UNKNOWN)
-- ============================================================================
CREATE OR ALTER PROCEDURE dbo.usp_GetOrdersByStatus_Recompile
    @Status VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT o.OrderID, o.CustomerID, o.OrderDate, o.TotalAmount,
           oi.ProductSKU, oi.Quantity
    FROM dbo.Orders o
    JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
    WHERE o.Status = @Status
    OPTION (RECOMPILE);
END
GO

EXEC dbo.usp_GetOrdersByStatus_Recompile @Status = 'Pending'; -- Seek + Nested Loops (Est: 100, Act: 100)
EXEC dbo.usp_GetOrdersByStatus_Recompile @Status = 'Shipped'; -- Scan + Hash/Merge (Est: ~1087, Act: 1087)
GO

CREATE OR ALTER PROCEDURE dbo.usp_GetOrdersByStatus_Unknown
    @Status VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT o.OrderID, o.CustomerID, o.OrderDate, o.TotalAmount,
           oi.ProductSKU, oi.Quantity
    FROM dbo.Orders o
    JOIN dbo.OrderItems oi ON o.OrderID = oi.OrderID
    WHERE o.Status = @Status
    OPTION (OPTIMIZE FOR UNKNOWN);
END
GO

EXEC dbo.usp_GetOrdersByStatus_Unknown @Status = 'Pending';
EXEC dbo.usp_GetOrdersByStatus_Unknown @Status = 'Shipped';
-- Both executions share one plan with Estimated Rows = ~500 (2000 / 4 distinct statuses)
GO

-- Optional cleanup before moving to Concept #5:
/*
DROP PROCEDURE IF EXISTS dbo.usp_GetOrdersByStatus;
DROP PROCEDURE IF EXISTS dbo.usp_GetOrdersByStatus_Recompile;
DROP PROCEDURE IF EXISTS dbo.usp_GetOrdersByStatus_Unknown;
DROP INDEX IF EXISTS IX_Orders_Status ON dbo.Orders;
DROP INDEX IF EXISTS IX_OrderItems_OrderID ON dbo.OrderItems;
*/
```

---

## 4. What Changes After Applying the Solution

| Execution Scenario | Plan Selected | Estimated vs. Actual Rows (`Orders`) | I/O & Performance Impact |
| :--- | :--- | :--- | :--- |
| **Before (`'Shipped'` reusing `'Pending'` plan)** | `Index Seek + Key Lookup + Nested Loops` | Estimated **100** vs. Actual **1,087** (10x skew) | Massive random Key Lookups & logical reads |
| **After (`OPTION (RECOMPILE)`)** | `'Pending'` gets Seek; `'Shipped'` gets Scan + Hash/Merge | Exact match on both calls (**100/100** & **~1,087/1,087**) | Optimal I/O per parameter at the cost of small compile CPU |
| **After (`OPTION (OPTIMIZE FOR UNKNOWN)`)** | Single middle-ground plan based on average density | Estimated **~500** for both calls | Zero recompile CPU; avoids worst-case extreme-skew plans |
