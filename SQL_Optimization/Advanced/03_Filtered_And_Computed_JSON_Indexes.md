# 03. Filtered Indexes & Computed Column JSON Indexing

**Target Engine:** Microsoft SQL Server (T-SQL)  
**Practice Script:** [ImpConcepts.sql](./ImpConcepts.sql)

---

## 1. The Problem

### A. Indexing Cold Historical Rows Alongside Hot Queues
In `dbo.Orders` (2,000 rows; imagine 50M rows in production), most rows are historical (`Shipped`, `Cancelled`, `IsArchived = 1`). Only **40 rows (2%)** are active unarchived pending orders (`Status = 'Pending' AND IsArchived = 0`).
* A standard nonclustered index on `(Status, IsArchived, OrderDate)` indexes **100% of the table**—wasting storage and buffer pool RAM and slowing down every `INSERT`/`UPDATE` on archived orders.

### B. Searching Inside JSON Payloads (`NVARCHAR(MAX)`)
In `dbo.JobQueue`, `Payload` stores JSON such as `{"orderId": 101, "priority": "high"}`.
* Running `WHERE JSON_VALUE(Payload, '$.priority') = 'high'` works functionally without altering the table, **but cannot use a B-Tree index**—forcing a full scan that parses JSON on the CPU for every single row.
* You cannot create an index directly on `JSON_VALUE(...)` in `CREATE INDEX`, and adding an un-casted computed column produces `NVARCHAR(4000)` (8,000 bytes)—which exceeds SQL Server's **1,700-byte nonclustered index key limit**.

---

## 2. The Solution

### A. Filtered Indexes (`CREATE INDEX ... WHERE ...`)
Index only the hot subset:
```sql
CREATE NONCLUSTERED INDEX IX_Orders_Filtered_Pending
ON dbo.Orders (OrderDate)
INCLUDE (CustomerID, TotalAmount)
WHERE Status = 'Pending' AND IsArchived = 0;
```

#### Critical Edge Case: Parameterized Queries vs. Filtered Indexes
* When you run `WHERE Status = @st`, SQL Server wants **one reusable execution plan** for any value `@st` might hold (`'Pending'`, `'Shipped'`, `'Paid'`). Because `'Shipped'` rows do **not** exist inside `IX_Orders_Filtered_Pending`, reusing a filtered-index plan would return wrong results.
* As a result, SQL Server **refuses to use the filtered index** for variable predicates (`@st`), raising a yellow `UnmatchedIndexes` warning and falling back to a scan.
* **Workaround for dynamic low-cardinality statuses:** Use **Dynamic SQL** (`EXEC sp_executesql`) to bake the validated status in as a **literal** (`WHERE Status = 'Pending'`)—only after validating against an allowlist (`IF @dynStatus NOT IN (...) THROW ...`) to prevent SQL injection and avoid plan-cache bloat.

#### How T-SQL Quote Escaping Works in Dynamic SQL
In T-SQL, single quotes `'` delimit strings, so **two single quotes (`''`) inside a string represent one literal `'`**:
* `WHERE Status = '''` $\rightarrow$ `''` emits one literal `'`, and the 3rd `'` closes the first string chunk.
* `REPLACE(@dynStatus, '''', '''''')` $\rightarrow$ `''''` means `'`, and `''''''` means `''`. This escapes any stray single quote inside `@dynStatus` so it stays inside the literal.
* `+ N'''` $\rightarrow$ `N'` opens the next Unicode string chunk (`sp_executesql` requires `NVARCHAR`) and `''` emits the closing `'` after `'Pending'`.

---

### B. Indexing JSON via Bounded `PERSISTED` Computed Columns
1. Expose the hot JSON key as a **`CAST`-bounded** `PERSISTED` computed column (e.g., `VARCHAR(20)` so the key stays small and matches `'high'` without `CONVERT_IMPLICIT`).
2. Create a standard nonclustered index on the computed column.

> **Important SQL Server Rule (`Msg 10609`):**  
> A computed column **can** be an index key, **but cannot be referenced inside a filtered index's `WHERE` clause** (e.g., `WHERE PriorityVal IS NOT NULL` fails with `Msg 10609`). Omit the `WHERE` filter on computed-column indexes.

### Architecture FAQ: What If a JSON Payload Has 20+ Fields?
**Never create computed columns for every JSON field.** Follow this rule:
* **1–3 hot filter / sort / join / `UNIQUE` keys:** Promote them to **real table columns** (cleanest) or **persisted computed columns + indexes** (when storing raw external webhook/event JSON).
* **Display-only / variable metadata:** Leave it inside `Payload` (`NVARCHAR(MAX)`).
* **Need ad-hoc search across dozens of unpredictable keys?** Use a SQL Server **Full-Text Index**, a child attribute `(EntityID, AttrKey, AttrValue)` table, Elasticsearch/OpenSearch, or **PostgreSQL (`JSONB` + `GIN` index)** which indexes all JSON keys automatically.

---

## 3. Sample Code (`ImpConcepts.sql` Tables)

Turn on **Include Actual Execution Plan** (`Ctrl+M` in SSMS) before running:

```sql
SET STATISTICS IO, TIME ON;

-- ============================================================================
-- PART A: Filtered Index vs. Full Index (dbo.Orders)
-- ============================================================================
DROP INDEX IF EXISTS IX_Orders_Full_Status ON dbo.Orders;
DROP INDEX IF EXISTS IX_Orders_Filtered_Pending ON dbo.Orders;
GO

CREATE NONCLUSTERED INDEX IX_Orders_Full_Status
ON dbo.Orders (Status, IsArchived, OrderDate)
INCLUDE (CustomerID, TotalAmount);

CREATE NONCLUSTERED INDEX IX_Orders_Filtered_Pending
ON dbo.Orders (OrderDate)
INCLUDE (CustomerID, TotalAmount)
WHERE Status = 'Pending' AND IsArchived = 0;
GO

-- 1) Compare actual rows stored inside each index (2,000 vs 40)
SELECT
    i.name AS IndexName,
    ps.row_count AS IndexedRows
FROM sys.indexes i
JOIN sys.dm_db_partition_stats ps
  ON i.object_id = ps.object_id AND i.index_id = ps.index_id
WHERE i.object_id = OBJECT_ID('dbo.Orders')
  AND i.name IN ('IX_Orders_Full_Status', 'IX_Orders_Filtered_Pending');

-- 2) Drop full index so only the Filtered Index competes
DROP INDEX IX_Orders_Full_Status ON dbo.Orders;
GO

-- 3) Literal query -> Clean Index Seek on IX_Orders_Filtered_Pending
SELECT OrderID, CustomerID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE Status = 'Pending'
  AND IsArchived = 0
ORDER BY OrderDate;

-- 4) Variable query -> Cannot match Filtered Index -> Clustered Index Scan + warning!
DECLARE @st VARCHAR(20) = 'Pending';
SELECT OrderID, CustomerID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE Status = @st
  AND IsArchived = 0
ORDER BY OrderDate;

-- 5) Dynamic SQL workaround (with allowlist guard) -> Index Seek on Filtered Index
DECLARE @dynStatus VARCHAR(20) = 'Pending';
IF @dynStatus NOT IN ('Pending', 'Paid', 'Shipped', 'Cancelled')
    THROW 50001, 'Invalid order status.', 1;

DECLARE @sql NVARCHAR(MAX) = N'
    SELECT OrderID, CustomerID, OrderDate, TotalAmount
    FROM dbo.Orders
    WHERE Status = ''' + REPLACE(@dynStatus, '''', '''''') + N'''
      AND IsArchived = 0
    ORDER BY OrderDate;';
EXEC sp_executesql @sql;
GO

-- ============================================================================
-- PART B: Indexing JSON via PERSISTED Computed Column (dbo.JobQueue)
-- ============================================================================
IF COL_LENGTH('dbo.JobQueue', 'PriorityVal') IS NULL
BEGIN
    ALTER TABLE dbo.JobQueue
    ADD PriorityVal AS CAST(JSON_VALUE(Payload, '$.priority') AS VARCHAR(20)) PERSISTED;
END
GO

DROP INDEX IF EXISTS IX_JobQueue_Priority ON dbo.JobQueue;
GO

-- Note: No WHERE clause here (computed columns cannot appear in filtered index WHERE -> Msg 10609)
CREATE NONCLUSTERED INDEX IX_JobQueue_Priority
ON dbo.JobQueue (PriorityVal)
INCLUDE (JobType, Status);
GO

SELECT JobID, JobType, Status, PriorityVal
FROM dbo.JobQueue WITH (INDEX(IX_JobQueue_Priority))
WHERE PriorityVal = 'high';
GO

-- Optional cleanup before moving to Concept #4:
/*
DROP INDEX IF EXISTS IX_Orders_Filtered_Pending ON dbo.Orders;
DROP INDEX IF EXISTS IX_JobQueue_Priority ON dbo.JobQueue;
ALTER TABLE dbo.JobQueue DROP COLUMN IF EXISTS PriorityVal;
*/
```

---

## 4. What Changes After Applying the Solution

| Scenario | Before | After |
| :--- | :--- | :--- |
| **Index Storage (`dbo.Orders`)** | Full index holds **2,000 rows** (100% of table) | Filtered index holds **40 rows** (98% smaller, fewer write updates) |
| **Variable vs. Literal (`@st` vs `'Pending'`)** | `WHERE Status = @st` triggers `Clustered Index Scan` + `UnmatchedIndexes` warning | Literal or allowlisted Dynamic SQL hits `IX_Orders_Filtered_Pending` (`Index Seek`) |
| **JSON Query (`dbo.JobQueue`)** | `WHERE JSON_VALUE(Payload, '$.priority') = 'high'` scans & parses JSON per row | `PriorityVal` computed column + index enables direct **`Index Seek`** |
