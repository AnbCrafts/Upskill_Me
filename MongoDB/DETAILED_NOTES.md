# MongoDB & Mongoose: Conceptual Study Notes 📚

Here is a deep-dive analysis of schema architecture, middleware pre-hooks, dynamic references, and data population strategies.

---

## 1. Schema Design: Embedded vs. Referenced Documents
Unlike SQL databases where tables are always separate, MongoDB allows you to nest documents. Selecting the right model is critical for database scaling.

### 📥 A. Embedded Documents (Denormalization)
Storing child data directly inside the parent document as an array or object.
* **Use when:** The child data belongs exclusively to the parent, and the array size is small and bounded (e.g., `User` has `addresses`).
* **Pros:** Extremely fast reads. You fetch the user, and you get all their addresses in a single query.
* **Cons:** MongoDB has a **16MB maximum document size limit**. If you embed an array that grows infinitely (like posts on a user, or logs), your document will eventually crash the database.

### 🔗 B. Referenced Documents (Normalization)
Storing data in separate collections and referencing them via `Schema.Types.ObjectId` (Mongoose refs).
* **Use when:** The child data is large, unbounded, or shared across multiple documents (e.g., `Post` references `User`, or `Comment` references `Post`).
* **Pros:** Prevents document bloat. Keeps document sizes small.
* **Cons:** Requires "joins" (`populate` or `$lookup`) to retrieve the nested details, which requires more CPU power.

---

## 2. Mongoose Middleware: Pre/Post Hooks
Mongoose middleware allows you to intercept actions (like `save`, `validate`, `remove`, `updateOne`) before or after they execute.

```
  Incoming Save Request ──► Pre-Save Hook ──► Validation ──► Save to DB ──► Post-Save Hook
                              (e.g. Hash
                              Password)
```

* **`pre` hooks:** Executed before database operations. Must call `next()` to continue the lifecycle.
  * *Use Case:* Hashing a password using bcrypt before saving it, or creating a slug from a product title.
* **`post` hooks:** Executed after the database operation succeeds.
  * *Use Case:* Sending a welcome email after saving a user.

---

## 3. Dynamic References (`onModel` via `refPath`)
Normally, a schema reference points to a single model (e.g., `ref: 'User'`).
**`refPath`** is a Mongoose feature that allows a field to dynamically reference **different** models based on the value of another field.

### 💡 The Scenario:
You want a unified `Comment` schema. A comment can be placed on a **Post** OR on a **Video**.
Instead of creating two separate fields (`postId` and `videoId`), we use a dynamic reference:

* `commentOnId`: The ID of the item being commented on.
* `onModel`: A string field storing the model name (either `"Post"` or `"Video"`).
* The `commentOnId` field uses `refPath: 'onModel'`. When you call `.populate('commentOnId')`, Mongoose inspects the `onModel` field to determine which collection to query.

---

## 4. Mongoose `.populate()` vs. MongoDB Aggregation `$lookup`

### 🎣 Mongoose `.populate()`
* **How it works:** It is an abstraction layer. Behind the scenes, Mongoose queries the parent collection, gathers all the reference IDs, fires a **separate query** to the referenced collection (e.g. `db.users.find({ _id: { $in: userIds } })`), and binds them together in Node.js application memory.
* **Verdict:** Simple to write, but slow under large scale since it runs multiple queries and handles joining in node space.

### 🏗️ MongoDB `$lookup`
* **How it works:** An aggregation pipeline stage executed directly inside the database engine. It acts like a true SQL `JOIN` on database server memory, returning a combined single payload to Node.
* **Verdict:** Highly performant. Essential for heavy dashboards, analytics, and complex joins.

---

## 🔗 Next Steps
* See how standard queries, filters, and updates are written: [QUERIES.md](file:///f:/Practice/MongoDB/QUERIES.md)
* Learn aggregation pipelines: [AGGREGATION.md](file:///f:/Practice/MongoDB/AGGREGATION.md)
