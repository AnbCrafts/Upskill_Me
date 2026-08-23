# Mongoose Operators & Aggregation Reference: Complete Code Recipes 🚀

This file contains production-ready schema declarations, query operators, and aggregation pipelines. It contains fully written, clean code templates with SQL comparisons, single-document lookups, and multi-document relational query flows.

---

## 🏗️ 1. Mongoose Schema Definitions (Three Approaches Explained)

In JavaScript/TypeScript, there are three common ways to write Mongoose schemas.
1. **Method A: TypeScript Explicit Interface (Traditional):** You write an interface contract first. This gives your editor perfect autocomplete.
2. **Method B: TypeScript Inferred Types (Modern):** You write the Mongoose schema first, and tell TypeScript to automatically infer (guess) the type, preventing double-writing code.
3. **Method C: Vanilla JavaScript (No Types):** Simply declaring the schema with zero TypeScript types.

---

### 🟢 Method A: Explicit Interface (Traditional TypeScript)
*Why we use it:* It acts as a strict contract. If you write `user.namee` instead of `user.name`, your IDE will instantly mark it red.

```typescript
import { Schema, model, Document, Types } from "mongoose";

// 1. Define the TypeScript contract extending Mongoose's Document
export interface IUser extends Document {
  name: string;
  email: string;
  age: number;
  status: "active" | "inactive" | "pending";
  phoneNumber?: string;
}

// 2. Define the schema, telling Mongoose to validate using the interface
const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    age: { type: Number, required: true },
    status: { type: String, required: true, enum: ["active", "inactive", "pending"] },
    phoneNumber: { type: String },
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);


export interface IJob extends Document {
  title: string;
  salaryBudget: number;
  status: "open" | "closed";
  userId: Types.ObjectId;
}

const jobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true },
    salaryBudget: { type: Number, required: true },
    status: { type: String, required: true, enum: ["open", "closed"] },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const Job = model<IJob>("Job", jobSchema);
```

---

### 🟢 Method B: Inferred Types (Modern TypeScript)
*Why we use it:* You define the schema, and Mongoose dynamically extracts the TypeScript type. You don't have to duplicate the properties inside an interface block.

```typescript
import { Schema, model, InferSchemaType } from "mongoose";

// 1. Write the schema first
const productSchema = new Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, enum: ["electronics", "apparel"] }
}, { timestamps: true });

// 2. Automatically infer the TypeScript type from the schema definition!
type ProductType = InferSchemaType<typeof productSchema>;

// Now ProductType is automatically created as:
// { name: string; price: number; category?: "electronics" | "apparel"; }

export const Product = model("Product", productSchema);
```

---

### 🟢 Method C: Vanilla JavaScript Schema (No Types)
*Why we use it:* Pure Node.js development without compilation pipelines.

```javascript
const mongoose = require("mongoose");

// No interfaces or types. Just pass the schema options directly.
const articleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  views: { type: Number, default: 0 }
}, { timestamps: true });

const Article = mongoose.model("Article", articleSchema);
module.exports = { Article };
```


---

## 🔍 2. Mongoose Query Operators with SQL Equivalents

---

### 🟢 Operator 1: `$gt` (Greater Than)
* **SQL Keyword:** `>`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find other users older than User 123's age
SELECT * FROM users WHERE age > (SELECT age FROM users WHERE id = 123);

-- Multiple: Find users older than the poster of Job 456
SELECT * FROM users WHERE age > (
  SELECT u.age FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
// Task: Fetch user 123, then query other users older than them.
export const getUsersOlderThanUser = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    age: { $gt: targetUser.age }
  });
};

// --- S2: Multiple Related Documents ---
// Task: Fetch job 456, find the poster, then query users older than the poster.
export const getUsersOlderThanJobPoster = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    age: { $gt: poster.age }
  });
};
```

---

### 🟢 Operator 2: `$gte` (Greater Than or Equal)
* **SQL Keyword:** `>=`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users matching or older than User 123
SELECT * FROM users WHERE age >= (SELECT age FROM users WHERE id = 123);

-- Multiple: Find users matching or older than the poster of Job 456
SELECT * FROM users WHERE age >= (
  SELECT u.age FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersAgeGteUser = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    age: { $gte: targetUser.age }
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersAgeGteJobPoster = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    age: { $gte: poster.age }
  });
};
```

---

### 🟢 Operator 3: `$lt` (Less Than)
* **SQL Keyword:** `<`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users younger than User 123
SELECT * FROM users WHERE age < (SELECT age FROM users WHERE id = 123);

-- Multiple: Find users younger than the poster of Job 456
SELECT * FROM users WHERE age < (
  SELECT u.age FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersYoungerThanUser = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    age: { $lt: targetUser.age }
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersYoungerThanJobPoster = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    age: { $lt: poster.age }
  });
};
```

---

### 🟢 Operator 4: `$lte` (Less Than or Equal)
* **SQL Keyword:** `<=`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users matching or younger than User 123
SELECT * FROM users WHERE age <= (SELECT age FROM users WHERE id = 123);

-- Multiple: Find users matching or younger than the poster of Job 456
SELECT * FROM users WHERE age <= (
  SELECT u.age FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersAgeLteUser = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    age: { $lte: targetUser.age }
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersAgeLteJobPoster = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    age: { $lte: poster.age }
  });
};
```

---

### 🟢 Operator 5: `$in` (In Array)
* **SQL Keyword:** `IN`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users matching User 123's status or 'active'
SELECT * FROM users WHERE status IN ((SELECT status FROM users WHERE id = 123), 'active');

-- Multiple: Find users matching the status of the poster of Job 456
SELECT * FROM users WHERE status IN (
  SELECT u.status FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersMatchingUserStatus = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    status: { $in: [targetUser.status, "active"] }
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersMatchingJobPosterStatus = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    status: { $in: [poster.status] }
  });
};
```

---

### 🟢 Operator 6: `$nin` (Not In Array)
* **SQL Keyword:** `NOT IN`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users who do not match User 123's status
SELECT * FROM users WHERE status NOT IN ((SELECT status FROM users WHERE id = 123));

-- Multiple: Find users who do not match the status of the poster of Job 456
SELECT * FROM users WHERE status NOT IN (
  SELECT u.status FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersNotMatchingUserStatus = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    status: { $nin: [targetUser.status] }
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersNotMatchingJobPosterStatus = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    status: { $nin: [poster.status] }
  });
};
```

---

### 🟢 Operator 7: `$or` (Logical Or)
* **SQL Keyword:** `OR`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users matching User 123's status OR matching name 'John'
SELECT * FROM users WHERE status = (SELECT status FROM users WHERE id = 123) OR name = 'John';

-- Multiple: Find users matching the status of the poster of Job 456 OR are aged 30
SELECT * FROM users WHERE status = (
  SELECT u.status FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
) OR age = 30;
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersOrQuery = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    $or: [
      { status: targetUser.status },
      { name: "John" }
    ]
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersOrJobPosterQuery = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    $or: [
      { status: poster.status },
      { age: 30 }
    ]
  });
};
```

---

### 🟢 Operator 8: `$and` (Logical And)
* **SQL Keyword:** `AND`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users matching User 123's status AND are older than 25
SELECT * FROM users WHERE status = (SELECT status FROM users WHERE id = 123) AND age > 25;

-- Multiple: Find users matching the status of the poster of Job 456 AND are older than 25
SELECT * FROM users WHERE status = (
  SELECT u.status FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
) AND age > 25;
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersAndQuery = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    $and: [
      { status: targetUser.status },
      { age: { $gt: 25 } }
    ]
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersAndJobPosterQuery = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    $and: [
      { status: poster.status },
      { age: { $gt: 25 } }
    ]
  });
};
```

---

### 🟢 Operator 9: `$exists` (Checking Field Presence)
* **SQL Keyword:** `IS NULL` / `IS NOT NULL`

#### 💻 SQL Query (Single / Multiple)
```sql
-- Single: Find users where phoneNumber is not null and status matches User 123
SELECT * FROM users WHERE phone_number IS NOT NULL AND status = (SELECT status FROM users WHERE id = 123);

-- Multiple: Find users where phoneNumber is not null and status matches poster of Job 456
SELECT * FROM users WHERE phone_number IS NOT NULL AND status = (
  SELECT u.status FROM users u JOIN jobs j ON u.id = j.user_id WHERE j.id = 456
);
```

#### 💻 Mongoose Query
```typescript
// --- S1: Single Document ---
export const getUsersWithPhoneAndStatus = async (userId: string) => {
  const targetUser = await User.findById(userId);
  if (!targetUser) return [];

  return await User.find({
    phoneNumber: { $exists: true },
    status: targetUser.status
  });
};

// --- S2: Multiple Related Documents ---
export const getUsersWithPhoneAndPosterStatus = async (jobId: string) => {
  const job = await Job.findById(jobId);
  if (!job) return [];

  const poster = await User.findById(job.userId);
  if (!poster) return [];

  return await User.find({
    phoneNumber: { $exists: true },
    status: poster.status
  });
};
```

---

## 🏗️ 3. Aggregation Pipeline Queries with SQL Comparisons

---

### 📊 Aggregation 1: Group and Join (Lookup, Unwind, Group, Sum)
* **Objective:** Group all jobs by user (poster), count the total budget posted, calculate average budget, join the user details, and return names.

#### 💻 SQL Query
```sql
SELECT 
  u.name AS poster_name,
  SUM(j.salary_budget) AS total_budget,
  AVG(j.salary_budget) AS average_budget,
  COUNT(j.id) AS jobs_count
FROM jobs j
JOIN users u ON j.user_id = u.id
GROUP BY u.id, u.name
ORDER BY total_budget DESC;
```

#### 💻 Mongoose Aggregation
```typescript
export const getPosterBudgetStats = async () => {
  const pipeline = [
    // 1. Group jobs by user ID, computing sum and average budgets
    {
      $group: {
        _id: "$userId",
        totalBudget: { $sum: "$salaryBudget" },
        avgBudget: { $avg: "$salaryBudget" },
        jobsCount: { $sum: 1 }
      }
    },
    // 2. Join users collection
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "userProfile"
      }
    },
    // 3. Flatten array to single object
    {
      $unwind: "$userProfile"
    },
    // 4. Project/Shape final response object
    {
      $project: {
        _id: 0,
        userId: "$_id",
        posterName: "$userProfile.name",
        totalBudget: 1,
        avgBudget: { $round: ["$avgBudget", 2] },
        jobsCount: 1
      }
    },
    // 5. Sort by budget descending
    {
      $sort: { totalBudget: -1 }
    }
  ];

  return await Job.aggregate(pipeline);
};
```

---

### 📊 Aggregation 2: Projecting with Conditionals (`$project` + `$cond` / SQL `CASE`)
* **Objective:** Get all jobs. If the budget is greater than 100,000, mark tier as "High-Tier", else "Standard-Tier".

#### 💻 SQL Query
```sql
SELECT 
  title,
  salary_budget,
  CASE 
    WHEN salary_budget >= 100000 THEN 'High-Tier'
    ELSE 'Standard-Tier'
  END AS salary_tier
FROM jobs;
```

#### 💻 Mongoose Aggregation
```typescript
export const getJobsWithBudgetTiers = async () => {
  const pipeline = [
    {
      $project: {
        _id: 1,
        title: 1,
        salaryBudget: 1,
        salaryTier: {
          $cond: {
            if: { $gte: ["$salaryBudget", 100000] },
            then: "High-Tier",
            else: "Standard-Tier"
          }
        }
      }
    }
  ];

  return await Job.aggregate(pipeline);
};
```
