# MongoDB: Department Aggregation Challenge 🏋️‍♂️

In this exercise, you will practice writing a complex **Aggregation Pipeline** to calculate payroll metrics for a company database.

---

## 📊 The Schema Setup
You have two collections: `employees` and `departments`.

### 1. `employees` Collection
```json
{
  "_id": "emp-1",
  "name": "Jane Smith",
  "salary": 85000,
  "departmentId": "dept-10"
}
```

### 2. `departments` Collection
```json
{
  "_id": "dept-10",
  "name": "Engineering",
  "location": "New York"
}
```

---

## 🎯 Your Task
Write an aggregation pipeline on the `Employee` model that returns a list of departments with:
1. The **Department Name** (joined from the `departments` collection).
2. The **Total Salary** paid to all employees in that department.
3. The **Average Salary** in that department.
4. The **Count** of employees in that department.
5. The list of **Employee Names** belonging to that department.

Sort the final results by `Total Salary` in **descending** order.

---

## 💡 Reveal the Aggregation Solution

<details>
<summary><b>👉 Click here to reveal the Aggregation Pipeline Solution</b></summary>

### 🛠️ Refactored Aggregation Pipeline (TypeScript)

```typescript
import { Schema, model, Document } from "mongoose";

// Models (Types omitted for brevity)
const employeeSchema = new Schema({
  name: { type: String, required: true },
  salary: { type: Number, required: true },
  departmentId: { type: Schema.Types.ObjectId, ref: "Department" }
});

const Employee = model("Employee", employeeSchema);

// ==========================================
// THE AGGREGATION PIPELINE
// ==========================================
export async function getDepartmentPayrollReport() {
  const pipeline = [
    // 1. Group employees by their departmentId and calculate aggregates
    {
      $group: {
        _id: "$departmentId",
        totalSalary: { $sum: "$salary" },
        avgSalary: { $avg: "$salary" },
        employeeCount: { $sum: 1 },
        employeeNames: { $push: "$name" } // Append names to an array
      }
    },
    // 2. Join the 'departments' collection to fetch the department name
    // Note: LocalField is '_id' because the previous stage grouped documents by departmentId
    {
      $lookup: {
        from: "departments", // Name of the target collection
        localField: "_id",
        foreignField: "_id",
        as: "departmentDetails"
      }
    },
    // 3. Flatten the departmentDetails array
    {
      $unwind: "$departmentDetails"
    },
    // 4. Project (reshape) the final keys
    {
      $project: {
        _id: 0, // Exclude grouped ID
        departmentId: "$_id",
        departmentName: "$departmentDetails.name",
        location: "$departmentDetails.location",
        totalSalary: 1,
        avgSalary: { $round: ["$avgSalary", 2] }, // Round average to 2 decimal places
        employeeCount: 1,
        employeeNames: 1
      }
    },
    // 5. Sort by totalSalary descending
    {
      $sort: { totalSalary: -1 }
    }
  ];

  return await Employee.aggregate(pipeline);
}
```
</details>
