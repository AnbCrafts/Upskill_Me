# SQL Optimization: Query Refactoring Challenge 🏋️‍♂️

In this exercise, you will analyze a slow query joining two tables and determine the exact indexes needed to optimize its execution plan.

---

## 📊 The Table Schemas
You have a blogging application database with two tables:

### 1. `users` Table
* `id` (INT, Primary Key)
* `email` (VARCHAR, Unique)
* `status` (VARCHAR - e.g., 'active', 'suspended')
* `created_at` (TIMESTAMP)

### 2. `posts` Table
* `id` (INT, Primary Key)
* `user_id` (INT, Foreign Key referencing `users(id)`)
* `title` (VARCHAR)
* `content` (TEXT)
* `status` (VARCHAR - e.g., 'draft', 'published')
* `published_at` (TIMESTAMP)

---

## 🚨 The Slow Query
Your homepage needs to list the 10 most recent posts from active users:

```sql
SELECT u.email, p.title, p.published_at
FROM users u
JOIN posts p ON u.id = p.user_id
WHERE p.status = 'published' AND u.status = 'active'
ORDER BY p.published_at DESC
LIMIT 10;
```

When this runs on a database with 500,000 users and 2,000,000 posts, it takes **1.8 seconds**, which is far too slow.

---

## 🎯 Your Task
1. Write the SQL statements to create the necessary indexes that will speed up this query.
2. Explain **why** you chose those specific columns and column orders for the indexes.

---

## 💡 Reveal the SQL Optimization Solution

<details>
<summary><b>👉 Click here to reveal the SQL Optimization Solution</b></summary>

### 🛠️ Refactored Indexing Solution

To make this query execute in microseconds, you should create two indexes:

```sql
-- 1. Index on the posts table
CREATE INDEX idx_posts_status_published_user ON posts (status, published_at DESC, user_id);

-- 2. Index on the users table
CREATE INDEX idx_users_status_id_email ON users (status, id, email);
```

### 🧠 Why this is the "Master Stroke" Solution:

#### 1. Optimizing the `posts` index:
* **`status` is first:** The query filters by `p.status = 'published'`. By keeping `status` at the front of the index, we immediately narrow down the search space.
* **`published_at DESC` is second:** The query sorts by `p.published_at DESC`. By adding this to the index in descending order, the database engine reads the B-Tree leaf nodes in pre-sorted order, avoiding an expensive **Filesort** operation in memory.
* **`user_id` is third:** This is the joining column. By including it, the engine gets the `user_id` directly from the index tree without loading the actual post body from disk.

#### 2. Optimizing the `users` index:
* **`status` is first:** The query filters by `u.status = 'active'`.
* **`id` is second:** This is the column used in the `JOIN` condition (`u.id = p.user_id`).
* **`email` is third:** This is the only column from the `users` table requested in the `SELECT` clause.
* **The result (Index-Only Scan):** Because `status`, `id`, and `email` are all inside the index, Postgres can run an **Index Only Scan** on the users table. It never has to read the users table files from disk at all!
</details>
