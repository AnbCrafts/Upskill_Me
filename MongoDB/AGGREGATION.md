# MongoDB Aggregation Pipelines: Deep Dive 🏗️

The Aggregation Pipeline is MongoDB's most powerful querying framework. It processes documents through multi-stage pipelines to transform and group data directly on the database engine.

---

## 1. How the Pipeline Works
Think of it as an **assembly line**. You pass an array of stages to `Model.aggregate([ stage1, stage2, stage3 ])`. Each stage accepts documents, performs an operation, and feeds the resulting documents to the next stage.

---

## 2. Core Aggregation Stages

### 1. `$match` (Filter Documents)
* **Purpose:** Filters documents to pass only the matching ones to the next stage. Should always be the **first stage** in your pipeline (to optimize index usage).
```json
{ "$match": { "status": "active", "age": { "$gte": 21 } } }
```

### 2. `$lookup` (Left Outer Join)
* **Purpose:** Joins documents from another collection.
* **Fields:**
  * `from`: The name of the target collection to join (must be the plural name in the database, e.g. `"users"`, not the Mongoose model name).
  * `localField`: The field in the current document to match.
  * `foreignField`: The field in the target collection to match.
  * `as`: The name of the new array field to output.
```json
{
  "$lookup": {
    "from": "users",
    "localField": "userId",
    "foreignField": "_id",
    "as": "authorDetails"
  }
}
```

### 3. `$unwind` (Flatten Arrays)
* **Purpose:** Deconstructs an array field from the input documents to output a document for each element.
* **Why it's used with `$lookup`:** Because `$lookup` always returns an **array** (e.g. `authorDetails: [...]`). If you know there is only one author, running `$unwind: "$authorDetails"` flattens the array into a single object (`authorDetails: {...}`).
```json
{ "$unwind": "$authorDetails" }
```

### 4. `$group` (Aggregate Data)
* **Purpose:** Groups input documents by a specified identifier (`_id`) and applies accumulator expressions.
* **Accumulators:** `$sum`, `$avg`, `$push` (builds an array), `$first`, `$last`.
```json
{
  "$group": {
    "_id": "$category",
    "totalRevenue": { "$sum": "$price" },
    "averageRating": { "$avg": "$rating" },
    "productNames": { "$push": "$name" }
  }
}
```

### 5. `$project` (Reshape Payloads)
* **Purpose:** Selects, renames, or calculates new fields.
* Set fields to `1` to include them, `0` to exclude.
```json
{
  "$project": {
    "title": 1,
    "price": 1,
    "userEmail": "$authorDetails.email", // Renames and lifts nested value
    "tax": { "$multiply": ["$price", 0.15] } // Custom calculation
  }
}
```

### 6. `$sort` & `$limit` (Order and Restrict)
* **Purpose:** Sorts (1 for Ascending, -1 for Descending) and restricts counts.
```json
{ "$sort": { "totalRevenue": -1 } },
{ "$limit": 5 }
```

---

## 3. Related Document Query: JobID -> User Profile lookup

Here is the exact aggregation pipeline to search a Job by ID, pull the user profile who posted it, and shape the response.

```typescript
import { ObjectId } from "mongodb";
import { JobModel } from "./models/Job";

export const getJobAndUserProfile = async (jobId: string) => {
  const pipeline = [
    // Stage 1: Match the specific Job by its ID
    {
      $match: { _id: new ObjectId(jobId) }
    },
    // Stage 2: Join the 'users' collection (Mongoose model 'User' maps to 'users' collection)
    {
      $lookup: {
        from: "users",          // target collection name
        localField: "userId",   // field in Job document
        foreignField: "_id",    // field in User document
        as: "postedBy"          // name of output array field
      }
    },
    // Stage 3: Flatten 'postedBy' array into a single object
    {
      $unwind: "$postedBy"
    },
    // Stage 4: Project/Shape response, hiding hashes and unnecessary details
    {
      $project: {
        _id: 1,
        title: 1,
        description: 1,
        createdAt: 1,
        "poster.name": "$postedBy.name",
        "poster.email": "$postedBy.email",
        "poster.avatar": "$postedBy.avatar"
      }
    }
  ];

  const results = await JobModel.aggregate(pipeline);
  return results[0] || null; // aggregate returns an array; return the first matched item
};
```
