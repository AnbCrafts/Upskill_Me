/*
================================================================================
  INDUSTRY-GRADE SQL SERVER (T-SQL) PRACTICE WORKBENCH
  Target Engine : Microsoft SQL Server (2016+ / SSMS)
  How to Use    :
    1. Run SECTION A (Schema & Seed Data) once to create tables & ~6,000+ rows.
    2. Work through SECTION B point by point. Turn ON "Include Actual Execution Plan"
       (Ctrl+M in SSMS) and SET STATISTICS IO, TIME ON to inspect real costs.
================================================================================
*/

-- Optional: Create/switch to a dedicated practice DB
-- CREATE DATABASE SqlAdvancedPractice;
-- GO
-- USE SqlAdvancedPractice;
-- GO

SET NOCOUNT ON;
GO

/* ============================================================================
   SECTION A: SCHEMA SETUP & REALISTIC SEED DATA
   ============================================================================ */

DROP TABLE IF EXISTS dbo.OrderItems;
DROP TABLE IF EXISTS dbo.Orders;
DROP TABLE IF EXISTS dbo.Customers;
DROP TABLE IF EXISTS dbo.JobQueue;
DROP TABLE IF EXISTS dbo.Employees;
DROP TABLE IF EXISTS dbo.WalletAccounts;
GO

-- 1. Customers (with soft-delete & tier for filtered index / invariant practice)
CREATE TABLE dbo.Customers (
    CustomerID    INT IDENTITY(1,1) PRIMARY KEY,
    Email         VARCHAR(150)  NOT NULL,
    FullName      NVARCHAR(100) NOT NULL,
    Tier          VARCHAR(20)   NOT NULL DEFAULT 'Free', -- Free | Pro | Enterprise
    CreatedAt     DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
    DeletedAt     DATETIME2(3)  NULL
);

-- 2. Orders (2,000 rows: good for execution plans, keyset pagination, window frames)
CREATE TABLE dbo.Orders (
    OrderID       INT IDENTITY(1,1) PRIMARY KEY,
    CustomerID    INT           NOT NULL REFERENCES dbo.Customers(CustomerID),
    OrderDate     DATETIME2(0)  NOT NULL,
    Status        VARCHAR(20)   NOT NULL, -- Pending | Paid | Shipped | Cancelled
    TotalAmount   DECIMAL(12,2) NOT NULL,
    DiscountPct   DECIMAL(5,2)  NOT NULL DEFAULT 0.00,
    Notes         NVARCHAR(200) NULL,
    IsArchived    BIT           NOT NULL DEFAULT 0
);

-- 3. OrderItems (4,000 rows: good for covering indexes & joins)
CREATE TABLE dbo.OrderItems (
    OrderItemID   INT IDENTITY(1,1) PRIMARY KEY,
    OrderID       INT           NOT NULL REFERENCES dbo.Orders(OrderID),
    ProductSKU    VARCHAR(40)   NOT NULL,
    Quantity      INT           NOT NULL,
    UnitPrice     DECIMAL(10,2) NOT NULL
);

-- 4. JobQueue (for UPDLOCK + READPAST worker queue pattern)
CREATE TABLE dbo.JobQueue (
    JobID         INT IDENTITY(1,1) PRIMARY KEY,
    JobType       VARCHAR(50)   NOT NULL,
    Payload       NVARCHAR(MAX) NOT NULL, -- JSON payload
    Status        VARCHAR(20)   NOT NULL DEFAULT 'Pending', -- Pending | Processing | Done | Failed
    Attempts      INT           NOT NULL DEFAULT 0,
    CreatedAt     DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME(),
    LockedAt      DATETIME2(3)  NULL
);

-- 5. Employees (self-referencing hierarchy for Recursive CTEs)
CREATE TABLE dbo.Employees (
    EmployeeID    INT PRIMARY KEY,
    FullName      NVARCHAR(100) NOT NULL,
    Role          VARCHAR(50)   NOT NULL,
    ManagerID     INT           NULL REFERENCES dbo.Employees(EmployeeID),
    Salary        DECIMAL(12,2) NOT NULL
);

-- 6. WalletAccounts (for Isolation Levels, Deadlocks & Optimistic Concurrency)
CREATE TABLE dbo.WalletAccounts (
    AccountID     INT PRIMARY KEY,
    OwnerName     NVARCHAR(100) NOT NULL,
    Balance       DECIMAL(14,2) NOT NULL CHECK (Balance >= 0),
    Version       INT           NOT NULL DEFAULT 1,
    UpdatedAt     DATETIME2(3)  NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- Seed Customers (50 rows; 5 soft-deleted)
;WITH E1(N) AS (SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1
                UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1),
     E2(N) AS (SELECT 1 FROM E1 a CROSS JOIN E1 b),
     Nums(N) AS (SELECT TOP (50) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) FROM E2)
INSERT INTO dbo.Customers (Email, FullName, Tier, CreatedAt, DeletedAt)
SELECT
    CONCAT('user', N, '@company.com'),
    CONCAT(N'Customer ', N),
    CASE WHEN N % 10 = 0 THEN 'Enterprise'
         WHEN N % 3  = 0 THEN 'Pro'
         ELSE 'Free' END,
    DATEADD(DAY, -N * 5, SYSUTCDATETIME()),
    CASE WHEN N % 10 = 9 THEN DATEADD(DAY, -N, SYSUTCDATETIME()) ELSE NULL END
FROM Nums;

-- Seed Orders (2,000 rows; includes intentional duplicate OrderDates for tie-breaking & RANGE vs ROWS)
;WITH E1(N) AS (SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1
                UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1),
     E2(N) AS (SELECT 1 FROM E1 a CROSS JOIN E1 b),
     E4(N) AS (SELECT 1 FROM E2 a CROSS JOIN E2 b),
     Tally(N) AS (SELECT TOP (2000) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) FROM E4)
INSERT INTO dbo.Orders (CustomerID, OrderDate, Status, TotalAmount, DiscountPct, Notes, IsArchived)
SELECT
    ((N - 1) % 50) + 1,
    -- Modulo 400 creates multiple orders sharing identical timestamps
    DATEADD(HOUR, -(N % 400), CAST('2026-12-01T12:00:00' AS DATETIME2(0))),
    CASE
        WHEN N % 20 = 0 THEN 'Pending'
        WHEN N % 7  = 0 THEN 'Cancelled'
        WHEN N % 3  = 0 THEN 'Paid'
        ELSE 'Shipped'
    END,
    CAST(((N * 37) % 950) + 25.50 AS DECIMAL(12,2)),
    CASE WHEN N % 5 = 0 THEN 10.00 ELSE 0.00 END,
    CASE WHEN N % 4 = 0 THEN N'Priority express shipment' ELSE NULL END,
    CASE WHEN N <= 1200 THEN 1 ELSE 0 END
FROM Tally;

-- Seed OrderItems (4,000 rows; 2 items per order)
;WITH E1(N) AS (SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1
                UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1 UNION ALL SELECT 1),
     E2(N) AS (SELECT 1 FROM E1 a CROSS JOIN E1 b),
     E4(N) AS (SELECT 1 FROM E2 a CROSS JOIN E2 b),
     Tally(N) AS (SELECT TOP (4000) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) FROM E4)
INSERT INTO dbo.OrderItems (OrderID, ProductSKU, Quantity, UnitPrice)
SELECT
    ((N - 1) % 2000) + 1,
    CONCAT('SKU-', RIGHT(CONCAT('000', ((N * 13) % 120) + 1), 3)),
    ((N - 1) % 5) + 1,
    CAST(((N * 19) % 200) + 10.00 AS DECIMAL(10,2))
FROM Tally;

-- Seed JobQueue (20 rows with JSON payloads)
INSERT INTO dbo.JobQueue (JobType, Payload, Status, Attempts)
VALUES
    ('SendInvoice',    N'{"orderId": 101, "priority": "high"}',   'Pending', 0),
    ('SendInvoice',    N'{"orderId": 102, "priority": "normal"}', 'Pending', 0),
    ('SyncWarehouse',  N'{"warehouse": "BLR-1", "batch": 14}',    'Pending', 0),
    ('FraudCheck',     N'{"orderId": 105, "amount": 940.00}',     'Pending', 0),
    ('SendInvoice',    N'{"orderId": 108, "priority": "high"}',   'Processing', 1),
    ('SyncWarehouse',  N'{"warehouse": "DEL-2", "batch": 15}',    'Pending', 0),
    ('FraudCheck',     N'{"orderId": 112, "amount": 120.00}',     'Done', 1),
    ('SendInvoice',    N'{"orderId": 115, "priority": "normal"}', 'Pending', 0),
    ('EmailReceipt',   N'{"customerId": 12, "template": "v2"}',   'Pending', 0),
    ('RebuildMetrics', N'{"date": "2026-12-01"}',                 'Failed', 3);

-- Seed Employees (Hierarchy)
INSERT INTO dbo.Employees (EmployeeID, FullName, Role, ManagerID, Salary)
VALUES
    (1,  N'Aarav Mehta',   'CEO',              NULL, 350000.00),
    (2,  N'Neha Kapoor',   'VP Engineering',   1,    240000.00),
    (3,  N'Rohan Verma',   'VP Operations',    1,    230000.00),
    (4,  N'Priya Nair',    'Staff Engineer',   2,    180000.00),
    (5,  N'Kabir Sharma',  'Eng Manager',      2,    175000.00),
    (6,  N'Isha Patel',    'Senior DBA',       4,    155000.00),
    (7,  N'Devansh Joshi', 'Backend Engineer', 5,    130000.00),
    (8,  N'Simran Kaur',   'Backend Engineer', 5,    128000.00),
    (9,  N'Vikram Rao',    'Ops Lead',         3,    140000.00),
    (10, N'Ananya Das',    'Ops Analyst',      9,     95000.00);

-- Seed WalletAccounts
INSERT INTO dbo.WalletAccounts (AccountID, OwnerName, Balance, Version)
VALUES
    (1, N'Alice',   5000.00, 1),
    (2, N'Bob',     3000.00, 1),
    (3, N'Charlie', 1500.00, 1),
    (4, N'Diana',   8000.00, 1);
GO

SELECT * FROM dbo.Customers;
SELECT * FROM dbo.Orders;
SELECT * FROM dbo.OrderItems;
SELECT * FROM dbo.JobQueue;
SELECT * FROM dbo.Employees;
SELECT * FROM dbo.WalletAccounts;

/* ============================================================================
   SECTION B: INDUSTRY-GRADE CONCEPTS & PRACTICE QUERIES
   ============================================================================ */

-- Enable I/O and time diagnostics before running your practice queries:
-- SET STATISTICS IO, TIME ON;


/* ----------------------------------------------------------------------------
   1. SARGability (Search ARGument-able Predicates)
   ----------------------------------------------------------------------------
   A predicate is SARGable when the query optimizer can use an index Seek
   instead of scanning every row. Wrapping an indexed column in a function
   (e.g., YEAR(OrderDate) = 2026), leading wildcards (LIKE '%express'), or
   causing implicit type conversions (comparing VARCHAR to NVARCHAR/INT) breaks
   SARGability and forces expensive Index/Table Scans.
   Always transform the literal/parameter side of the comparison, never the column.
*/
-- Query Section:
-- Task: Create an index on dbo.Orders(OrderDate). Write a NON-SARGable query
--       to find orders from '2026-11-25' (using CAST/CONVERT on the column),
--       compare its Execution Plan & logical reads against a SARGable range
--       rewrite (>= '2026-11-25' AND < '2026-11-26').


SET STATISTICS IO, TIME ON;

-- Step 1: Create a supporting index on OrderDate
CREATE NONCLUSTERED INDEX IX_Orders_OrderDate
ON dbo.Orders (OrderDate);
GO

-- ============================================================================
-- BAD (Non-SARGable): Wraps OrderDate in a function -> forces a SCAN
-- Watch Messages tab ("logical reads") & Execution Plan ("Index Scan")
-- ============================================================================
SELECT OrderID, OrderDate
FROM dbo.Orders
WHERE DATEDIFF(DAY, OrderDate, '2026-11-25') = 0;

-- ============================================================================
-- GOOD (SARGable): Naked column + half-open range -> triggers an INDEX SEEK
-- Watch logical reads drop and Execution Plan change to "Index Seek"
-- ============================================================================
SELECT OrderID, OrderDate
FROM dbo.Orders
WHERE OrderDate >= '2026-11-25'
  AND OrderDate <  '2026-11-26';
GO


CREATE NONCLUSTERED INDEX IX_Customers_Email
ON dbo.Customers (Email); -- Email is VARCHAR(150)
GO

-- BAD: N'...' is NVARCHAR -> SQL Server wraps Email in CONVERT_IMPLICIT -> Index Scan!
SELECT CustomerID, Email
FROM dbo.Customers
WHERE Email = N'user10@company.com';

-- GOOD: Matching VARCHAR literal -> clean Index Seek (hover the Seek/Scan operator to verify!)
SELECT CustomerID, Email
FROM dbo.Customers
WHERE Email = 'user10@company.com';
GO

--Cleanup after creting indices and testing
DROP INDEX IF EXISTS IX_Orders_OrderDate ON dbo.Orders;
DROP INDEX IF EXISTS IX_Customers_Email ON dbo.Customers;


/* ----------------------------------------------------------------------------
   2. Composite Index Key Ordering & Covering Indexes (INCLUDE)
   ----------------------------------------------------------------------------
   In a composite B-Tree index (colA, colB, colC), keys are sorted left-to-right.
   General ordering rule: Equality columns first -> Sort/Range columns last.
   If a query selects columns not in the index, SQL Server performs a costly
   Key Lookup per row back to the clustered index. Adding non-key columns via
   INCLUDE (...) stores them at the leaf level to achieve a Covering Index
   (100% Index Seek with zero Key Lookups).
*/
-- Query Section:
-- Task: Suppose the hot query filters by CustomerID = 5 AND Status = 'Paid',
--       ordered by OrderDate DESC, and returns (OrderID, TotalAmount).
--       1) Create a plain index on (CustomerID, Status) and observe the Key Lookup.
--       2) Replace it with a properly ordered covering index using INCLUDE, and
--          verify via Execution Plan that the Key Lookup disappears.


SET STATISTICS IO, TIME ON;

-- ============================================================================
-- STEP 1: Bad Key Order (Sort/Range column first) -> Forces Index SCAN
-- ============================================================================
CREATE NONCLUSTERED INDEX IX_Orders_BadOrder
ON dbo.Orders (OrderDate DESC, CustomerID, Status);
GO

SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;
-- Watch Plan: Index Scan (or Clustered Index Scan) — cannot seek CustomerID = 5!

DROP INDEX IX_Orders_BadOrder ON dbo.Orders;
GO

-- ============================================================================
-- STEP 2: Plain Composite Index (Equality only) -> Seek + Key Lookup + Sort
-- ============================================================================
CREATE NONCLUSTERED INDEX IX_Orders_Cust_Status
ON dbo.Orders (CustomerID, Status);
GO

SELECT OrderID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE CustomerID = 5
  AND Status = 'Paid'
ORDER BY OrderDate DESC;
-- Watch Plan: Index Seek + Key Lookup (Clustered) + Sort!
-- Note logical reads in Messages tab (extra reads per lookup).

DROP INDEX IX_Orders_Cust_Status ON dbo.Orders;
GO

-- ============================================================================
-- STEP 3: Optimal Covering Index (Equality -> Sort + INCLUDE)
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
-- Watch Plan: 100% Index Seek ONLY! Zero Key Lookups, zero Sort operators!
-- Watch Messages tab: logical reads drop to ~2 pages.
GO

-- Optional cleanup before moving to #3:
 DROP INDEX IF EXISTS IX_Orders_Cust_Status_Date_Cover ON dbo.Orders;



/* ----------------------------------------------------------------------------
   3. Filtered Indexes & Indexing Computed Columns (JSON / Expressions)
   ----------------------------------------------------------------------------
   Filtered indexes (CREATE INDEX ... WHERE <predicate>) index only a small
   active subset of rows—ideal for status queues ('Pending'), soft deletes
   (DeletedAt IS NULL), or IsArchived = 0—reducing storage and write overhead.
   For expressions or JSON fields (like JobQueue.Payload), SQL Server cannot
   index JSON_VALUE directly in a standard index, so you expose a PERSISTED
   computed column and index that column instead.
*/
-- Query Section:
-- Task A: Create a filtered index on dbo.Orders for active unarchived Pending
--         orders (Status = 'Pending' AND IsArchived = 0) and verify the plan.
-- Task B: Add a computed column PriorityVal AS JSON_VALUE(Payload, '$.priority')
--         to dbo.JobQueue, index it, and query for priority = 'high' using an Index Seek.

SET STATISTICS IO, TIME ON;

-- Step 0: Make sure dbo.Orders actually has 2,000 rows (and dbo.JobQueue has 10)
SELECT COUNT(*) AS OrdersCount FROM dbo.Orders;
SELECT COUNT(*) AS JobQueueCount FROM dbo.JobQueue;
GO

-- ============================================================================
-- PART A (FIXED): Filtered Index vs. Full Index (dbo.Orders)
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

-- 2) Drop the full index so we can clearly observe Filtered Index matching rules
DROP INDEX IX_Orders_Full_Status ON dbo.Orders;
GO

-- 3) Literal query -> Clean Index Seek on IX_Orders_Filtered_Pending (no warning)
SELECT OrderID, CustomerID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE Status = 'Pending'
  AND IsArchived = 0
ORDER BY OrderDate;

-- 4) Local variable -> CANNOT match Filtered Index -> Clustered Index Scan + yellow warning!
DECLARE @st VARCHAR(20) = 'Pending';
SELECT OrderID, CustomerID, OrderDate, TotalAmount
FROM dbo.Orders
WHERE Status = @st
  AND IsArchived = 0
ORDER BY OrderDate;

-- 5) Production workaround when status is dynamic -> Dynamic SQL embeds the literal
DECLARE @dynStatus VARCHAR(20) = 'Pending';
DECLARE @sql NVARCHAR(MAX) = N'
    SELECT OrderID, CustomerID, OrderDate, TotalAmount
    FROM dbo.Orders
    WHERE Status = ''' + REPLACE(@dynStatus, '''', '''''') + N'''
      AND IsArchived = 0
    ORDER BY OrderDate;';
EXEC sp_executesql @sql;
GO


-- ============================================================================
-- PART B (FIXED): Indexing JSON via PERSISTED Computed Column (dbo.JobQueue)
-- Fix: Guarded column add (in case it already exists) + removed WHERE clause
--      on the computed column to avoid Msg 10609.
-- ============================================================================
IF COL_LENGTH('dbo.JobQueue', 'PriorityVal') IS NULL
BEGIN
    ALTER TABLE dbo.JobQueue
    ADD PriorityVal AS CAST(JSON_VALUE(Payload, '$.priority') AS VARCHAR(20)) PERSISTED;
END
GO

DROP INDEX IF EXISTS IX_JobQueue_Priority ON dbo.JobQueue;
GO

CREATE NONCLUSTERED INDEX IX_JobQueue_Priority
ON dbo.JobQueue (PriorityVal)
INCLUDE (JobType, Status);
GO

SELECT JobID, JobType, Status, PriorityVal
FROM dbo.JobQueue WITH (INDEX(IX_JobQueue_Priority))
WHERE PriorityVal = 'high';
GO


-- Optional cleanup before moving to #4:

DROP INDEX IF EXISTS IX_Orders_Full_Status ON dbo.Orders;
DROP INDEX IF EXISTS IX_Orders_Filtered_Pending ON dbo.Orders;
DROP INDEX IF EXISTS IX_JobQueue_Priority ON dbo.JobQueue;
ALTER TABLE dbo.JobQueue DROP COLUMN IF EXISTS PriorityVal;



/* ----------------------------------------------------------------------------
   4. Execution Plans, Cardinality Estimation & Parameter Sniffing
   ----------------------------------------------------------------------------
   SQL Server compiles a query plan using statistics for the parameter values
   seen on the FIRST execution ("parameter sniffing"). If an initial call passes
   a rare value (Index Seek + Nested Loops) and a later call passes a skewed
   value matching 80% of the table, reusing the cached Nested Loop plan causes
   massive logical reads. Knowing when to use OPTION (RECOMPILE), OPTIMIZE FOR,
   or dynamic SQL is essential for stored procedure performance.
*/
-- Query Section:
-- Task: Write a parameterized query or stored procedure on dbo.Orders filtering
--       by Status (notice 'Pending' is 5% of rows while 'Shipped' is ~53%).
--       Inspect Actual vs. Estimated Number of Rows in the execution plan, and
--       test OPTION (RECOMPILE) vs. OPTION (OPTIMIZE FOR UNKNOWN).


SET STATISTICS IO, TIME ON;

-- Confirm data is seeded (should be 2000 and 4000)
SELECT COUNT(*) AS OrdersCount FROM dbo.Orders;
SELECT COUNT(*) AS OrderItemsCount FROM dbo.OrderItems;
GO

-- Supporting non-covering index on Orders(Status) & covering index on OrderItems
DROP INDEX IF EXISTS IX_Orders_Status ON dbo.Orders;
DROP INDEX IF EXISTS IX_OrderItems_OrderID ON dbo.OrderItems;

CREATE NONCLUSTERED INDEX IX_Orders_Status ON dbo.Orders (Status);
CREATE NONCLUSTERED INDEX IX_OrderItems_OrderID ON dbo.OrderItems (OrderID) INCLUDE (ProductSKU, Quantity);
GO

-- ============================================================================
-- STEP 1: Create the Procedure (vulnerable to Parameter Sniffing)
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

-- ============================================================================
-- STEP 2: Sniff 'Pending' FIRST (100 orders), then call 'Shipped' (1,087 orders)
-- Watch Messages tab (logical reads) and hover arrows in Execution Plan!
-- ============================================================================
EXEC dbo.usp_GetOrdersByStatus @Status = 'Pending'; -- Compiles Seek + Key Lookup + Nested Loops
EXEC dbo.usp_GetOrdersByStatus @Status = 'Shipped'; -- REUSES Pending's plan -> massive Key Lookups!
GO

-- ============================================================================
-- STEP 3: Clear ONLY this proc's cached plan (never use DBCC FREEPROCCACHE in prod)
-- Then run 'Shipped' FIRST to see the opposite plan get cached!
-- ============================================================================
EXEC sp_recompile 'dbo.usp_GetOrdersByStatus';
GO

EXEC dbo.usp_GetOrdersByStatus @Status = 'Shipped'; -- Compiles Scan + Hash/Merge Join (much fewer reads!)
EXEC dbo.usp_GetOrdersByStatus @Status = 'Pending'; -- Stuck scanning whole table for 100 rows
GO

-- ============================================================================
-- STEP 4: Compare Fixes — OPTION (RECOMPILE) vs OPTION (OPTIMIZE FOR UNKNOWN)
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

EXEC dbo.usp_GetOrdersByStatus_Recompile @Status = 'Pending'; -- Gets Index Seek + Nested Loops
EXEC dbo.usp_GetOrdersByStatus_Recompile @Status = 'Shipped'; -- Gets Scan + Hash/Merge Join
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
-- Hover over Index/Clustered Scan on Orders -> Estimated Rows = ~500 (2000 / 4 distinct statuses)!
GO

-- Optional cleanup before moving to #5:

DROP PROCEDURE IF EXISTS dbo.usp_GetOrdersByStatus;
DROP PROCEDURE IF EXISTS dbo.usp_GetOrdersByStatus_Recompile;
DROP PROCEDURE IF EXISTS dbo.usp_GetOrdersByStatus_Unknown;
DROP INDEX IF EXISTS IX_Orders_Status ON dbo.Orders;
DROP INDEX IF EXISTS IX_OrderItems_OrderID ON dbo.OrderItems;


/* ----------------------------------------------------------------------------
   5. Keyset (Cursor) Pagination vs. OFFSET / FETCH
   ----------------------------------------------------------------------------
   OFFSET N ROWS FETCH NEXT M ROWS still forces the engine to read and discard
   all N skipped rows—meaning page 500 is dramatically slower than page 1, and
   concurrent inserts cause duplicate/skipped rows across pages.
   Keyset pagination uses a deterministic seek predicate on the last seen sort
   key + unique tie-breaker (e.g., (OrderDate, OrderID) < (@lastDate, @lastId)),
   delivering constant O(log N) performance regardless of page depth.
*/
-- Query Section:
-- Task: Paginate dbo.Orders ordered by OrderDate DESC, OrderID DESC (10 rows/page).
--       1) Write an OFFSET/FETCH query for page 100 and check logical reads.
--       2) Rewrite it using keyset pagination assuming the previous page ended at
--          @LastOrderDate = '2026-11-20 12:00:00', @LastOrderID = 1500.

SET STATISTICS IO, TIME ON;

DROP INDEX IF EXISTS IX_Orders_OrderDate_OrderID ON dbo.Orders;

-- Supporting covering index matching (OrderDate DESC, OrderID DESC)
CREATE NONCLUSTERED INDEX IX_Orders_OrderDate_OrderID
ON dbo.Orders (OrderDate DESC, OrderID DESC)
INCLUDE (CustomerID, Status, TotalAmount);
GO

-- ============================================================================
-- 1) OFFSET / FETCH (Page 100 -> must read & discard 990 rows)
-- Watch logical reads & "Actual Number of Rows Read" on the Index Scan!
-- ============================================================================
SELECT OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
ORDER BY OrderDate DESC, OrderID DESC
OFFSET 990 ROWS FETCH NEXT 10 ROWS ONLY;
GO

-- ============================================================================
-- 2) NAIVE Keyset (BUGGY on duplicate timestamps -> skips rows 1464, 1064, 664, 264!)
-- ============================================================================
DECLARE @LastOrderDate DATETIME2(0) = '2026-11-20 12:00:00';
DECLARE @LastOrderID   INT          = 1500;

SELECT TOP (10) OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
WHERE OrderDate < @LastOrderDate
ORDER BY OrderDate DESC, OrderID DESC;

-- ============================================================================
-- 3) PRODUCTION Keyset Pagination (Deterministic + O(log N) Index Seek)
-- Notice rows 1464, 1064, 664, 264 on '2026-11-20 12:00:00' ARE preserved!
-- ============================================================================
DECLARE @LastOrderDate DATETIME2(0) = '2026-11-20 12:00:00';
DECLARE @LastOrderID   INT          = 1500;
SELECT TOP (10) OrderID, CustomerID, OrderDate, Status, TotalAmount
FROM dbo.Orders
WHERE OrderDate <= @LastOrderDate
  AND (
        OrderDate < @LastOrderDate
     OR (OrderDate = @LastOrderDate AND OrderID < @LastOrderID)
  )
ORDER BY OrderDate DESC, OrderID DESC;
GO

-- Optional cleanup before moving to #6:
-- DROP INDEX IF EXISTS IX_Orders_OrderDate_OrderID ON dbo.Orders;


/* ----------------------------------------------------------------------------
   6. Window Function Frame Semantics (ROWS vs. RANGE)
   ----------------------------------------------------------------------------
   When you write SUM(TotalAmount) OVER (PARTITION BY CustomerID ORDER BY OrderDate),
   SQL Server defaults the frame to RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW.
   RANGE groups all peer rows sharing the exact same OrderDate together, causing
   running totals to jump identically across duplicate timestamps!
   Always specify ROWS BETWEEN ... explicitly when you want row-by-row running
   totals or true sliding windows (e.g., 3-row moving average).
*/
-- Query Section:
-- Task: For CustomerID = 1, compare two columns in the same SELECT:
--       1) RunningTotal_Default (with ORDER BY OrderDate, no explicit frame)
--       2) RunningTotal_Rows (ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
--       Find where duplicate OrderDates cause them to diverge, and add a
--       3-order moving average using ROWS BETWEEN 2 PRECEDING AND CURRENT ROW.




/* ----------------------------------------------------------------------------
   7. CROSS APPLY / OUTER APPLY for Correlated Top-N Per Group
   ----------------------------------------------------------------------------
   APPLY invokes a table-valued expression (or correlated subquery) once per row
   of the outer table. Combined with TOP (N) and a supporting index, CROSS APPLY
   turns "get the latest 3 orders for each customer" into efficient per-customer
   index seeks instead of scanning and ranking the entire Orders table with
   ROW_NUMBER(). OUTER APPLY behaves like LEFT JOIN; CROSS APPLY like INNER JOIN.
*/
-- Query Section:
-- Task: Using dbo.Customers (where DeletedAt IS NULL) and OUTER APPLY, fetch
--       every active customer along with their latest 2 non-cancelled orders
--       (OrderID, OrderDate, TotalAmount). Compare its Execution Plan against
--       a ROW_NUMBER() CTE approach.




/* ----------------------------------------------------------------------------
   8. Recursive CTEs & Cycle / Depth Guards
   ----------------------------------------------------------------------------
   Recursive CTEs traverse trees, org hierarchies, and bill-of-materials graphs
   using an anchor member UNION ALL recursive member. In production, dirty or
   corrupted graph data can introduce cycles (A -> B -> A), causing infinite
   recursion until MAXRECURSION (default 100) aborts the query. Always include a
   depth counter and a path breadcrumb string to detect and stop cycles safely.
*/
-- Query Section:
-- Task: Write a Recursive CTE on dbo.Employees starting from CEO (ManagerID IS NULL)
--       that outputs EmployeeID, FullName, Level (depth), and HierarchyPath
--       (e.g., '1 -> 2 -> 5 -> 7'). Include a cycle guard checking that the
--       current EmployeeID is not already in the path, plus OPTION (MAXRECURSION 50).




/* ----------------------------------------------------------------------------
   9. Distributed Worker Queues with UPDLOCK + READPAST
   ----------------------------------------------------------------------------
   Using a relational table as a job queue fails under concurrency if two workers
   read the same 'Pending' row or block each other on locks. In SQL Server,
   combining WITH (UPDLOCK, READPAST, ROWLOCK) inside a short transaction locks
   the claimed row for update and silently skips rows already locked by other
   workers (equivalent to PostgreSQL/MySQL FOR UPDATE SKIP LOCKED).
*/
-- Query Section:
-- Task: Write an atomic "claim next pending job" statement on dbo.JobQueue using
--       a CTE + TOP (1) + UPDATE ... OUTPUT INSERTED.* with hints
--       WITH (UPDLOCK, READPAST, ROWLOCK) to transition 1 'Pending' job to
--       'Processing', increment Attempts, and set LockedAt = SYSUTCDATETIME().




/* ----------------------------------------------------------------------------
   10. Isolation Levels, Snapshot Isolation & Write Skew
   ----------------------------------------------------------------------------
   Under READ COMMITTED, concurrent transactions can see inconsistent snapshots
   or suffer non-repeatable reads. Even under SNAPSHOT / REPEATABLE READ, two
   transactions can read overlapping state and write to disjoint rows—violating
   a cross-row invariant ("write skew"). Under SERIALIZABLE (or Read Committed
   Snapshot + explicit locking), SQL Server prevents anomalies at the cost of
   range locks or conflict aborts (error 3960).
*/
-- Query Section:
-- Task: Simulate a concurrent balance check across two WalletAccounts (say
--       AccountID 1 and 2) in two SSMS tabs:
--       Tab 1: SET TRANSACTION ISOLATION LEVEL REPEATABLE READ (or SERIALIZABLE);
--              BEGIN TRAN; read balances, wait (WAITFOR DELAY '00:00:05'), update.
--       Tab 2: Attempt conflicting read/update and observe blocking vs.
--              snapshot conflict / deadlock behavior.




/* ----------------------------------------------------------------------------
   11. Deadlock Prevention & Optimistic Concurrency Control
   ----------------------------------------------------------------------------
   Deadlocks happen when Session A locks Row 1 then requests Row 2, while
   Session B locks Row 2 then requests Row 1. Prevent them by always acquiring
   locks in a consistent canonical order (e.g., lower AccountID first).
   Alternatively, use Optimistic Concurrency with a Version (or ROWVERSION)
   column: update only if Version matches, and check @@ROWCOUNT = 1.
*/
-- Query Section:
-- Task A: Write a deadlock-safe transfer script between two WalletAccounts
--         (e.g., @FromID = 3, @ToID = 1) that locks rows in ascending AccountID
--         order regardless of transfer direction.
-- Task B: Write an optimistic update on WalletAccounts (AccountID = 1) that
--         only succeeds if Version = 1, increments Version, and raises an error
--         if @@ROWCOUNT = 0.




/* ----------------------------------------------------------------------------
   12. Atomic Upserts: MERGE Race Conditions vs. Safe Pattern
   ----------------------------------------------------------------------------
   T-SQL's MERGE looks convenient for Upserts, but under default READ COMMITTED,
   two concurrent MERGE statements for a new key can both fail to find a row
   and both try to INSERT—causing Primary Key violation errors (2627).
   The production-safe pattern wraps an UPDATE then conditional INSERT inside
   a transaction using WITH (UPDLOCK, HOLDLOCK) (or SERIALIZABLE) on the lookup.
*/
-- Query Section:
-- Task: Write a concurrency-safe Upsert for dbo.WalletAccounts (given @AccountID,
--       @OwnerName, @DeltaAmount): inside BEGIN TRAN, attempt UPDATE with
--       (UPDLOCK, HOLDLOCK); if @@ROWCOUNT = 0, INSERT the new account; COMMIT.




/* ----------------------------------------------------------------------------
   13. Zero-Downtime Migrations & Lock-Safe DDL
   ----------------------------------------------------------------------------
   Running ALTER TABLE or CREATE INDEX in production can acquire an
   ACCESS EXCLUSIVE (Schema Modification, Sch-M) lock. If a long SELECT is
   running, the DDL waits—and EVERY new query queues behind the DDL, taking
   down the app. Production migrations always set SET LOCK_TIMEOUT, create
   indexes WITH (ONLINE = ON) (Enterprise/Azure SQL), and add constraints
   WITH NOCHECK followed by WITH CHECK CHECK CONSTRAINT in a separate step.
*/
-- Query Section:
-- Task: Write a safe migration script that:
--       1) Sets SET LOCK_TIMEOUT 2000; (fail in 2s instead of blocking traffic).
--       2) Adds a CHECK constraint on dbo.Orders (TotalAmount >= 0) using
--          WITH NOCHECK first, then validates it with CHECK CONSTRAINT.
--       3) Wraps the DDL in TRY...CATCH to handle lock timeout (error 1222).




/* ----------------------------------------------------------------------------
   14. Enforcing Business Invariants at the Database Boundary
   ----------------------------------------------------------------------------
   Application-level checks have race conditions under concurrent requests.
   Enforce critical invariants directly in the schema: e.g., allowing duplicate
   emails for soft-deleted customers while guaranteeing uniqueness among active
   customers using a Filtered Unique Index, and enforcing domain rules with
   CHECK constraints rather than relying solely on app validation.
*/
-- Query Section:
-- Task: Create a Filtered Unique Index on dbo.Customers(Email) WHERE DeletedAt IS NULL.
--       Verify that inserting a duplicate Email for a soft-deleted row
--       (DeletedAt IS NOT NULL) succeeds, while inserting a duplicate Email for
--       an active row (DeletedAt IS NULL) is rejected by SQL Server.
