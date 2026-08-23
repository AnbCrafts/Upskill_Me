# Mongoose in Action: Schemas, Hooks, Dynamic Refs, & Lookups 🛠️

Below is a complete TypeScript file showing Mongoose schema declarations, pre-save hooks, dynamic references (`refPath`), and queries.

---

## 1. Schema Definitions with Pre-Save Hooks & Dynamic References

```typescript
import { Schema, model, Document } from "mongoose";
import bcrypt from "bcrypt";

// ==========================================
// 1. USER SCHEMA (Pre-Save Password Hashing)
// ==========================================
export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  isPasswordCorrect(password: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true },
    password: { type: String, required: true },
  },
  { 
    timestamps: true // Senior Tip: Automatically creates 'createdAt' and 'updatedAt'
  }
);

// 🔒 Pre-Save Hook: Automatically hashes passwords before writing to the database
userSchema.pre("save", async function (next) {
  // Only hash password if it is modified or new
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password!, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// 🔒 Instance Method: Verify passwords on user login
userSchema.methods.isPasswordCorrect = async function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.password);
};

export const User = model<IUser>("User", userSchema);


// ==========================================
// 2. JOB SCHEMA (Standard References)
// ==========================================
export interface IJob extends Document {
  title: string;
  description: string;
  userId: Schema.Types.ObjectId; // Reference field
}

const jobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, index: true },
    description: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true }, // References User model
  },
  { timestamps: true }
);

// Senior Tip: Adding a compound index to speed up search filtering on title and creation date
jobSchema.index({ title: 1, createdAt: -1 });

export const Job = model<IJob>("Job", jobSchema);


// ==========================================
// 3. COMMENT SCHEMA (Dynamic References / refPath)
// ==========================================
export interface IComment extends Document {
  content: string;
  commentOnId: Schema.Types.ObjectId; // Can point to a Job OR a Blog Post
  onModel: "Job" | "Post"; // Dynamically determines the target model
}

const commentSchema = new Schema<IComment>(
  {
    content: { type: String, required: true },
    // Points to the model stored in 'onModel' property
    commentOnId: { type: Schema.Types.ObjectId, required: true, refPath: "onModel" },
    onModel: { type: String, required: true, enum: ["Job", "Post"] }, // Limits targets
  },
  { timestamps: true }
);

export const Comment = model<IComment>("Comment", commentSchema);
```

---

## 2. Searching and Querying in Related Documents

Below are service functions demonstrating lookup mechanics.

```typescript
// ==========================================
// A. Standard populate() Lookup (Search User from Job)
// ==========================================
export async function getJobDetailsWithPoster(jobId: string) {
  return await Job.findById(jobId)
    .populate("userId", "name email") // Swap user ID with name & email details
    .exec();
}

// ==========================================
// B. Dynamic populate() Lookup (Comment -> Dynamic Target)
// ==========================================
export async function getCommentDetails(commentId: string) {
  // Mongoose automatically checks 'onModel' field to see whether to populate from Job or Post!
  return await Comment.findById(commentId)
    .populate("commentOnId") 
    .exec();
}

// ==========================================
// C. Database-level aggregation lookup (Most Performant)
// ==========================================
export async function getJobPosterProfile(jobId: string) {
  const result = await Job.aggregate([
    { 
      $match: { _id: jobId } 
    },
    {
      $lookup: {
        from: "users", // Target collection name (must be pluralized)
        localField: "userId",
        foreignField: "_id",
        as: "poster"
      }
    },
    { 
      $unwind: "$poster" 
    },
    {
      $project: {
        title: 1,
        "poster.name": 1,
        "poster.email": 1
      }
    }
  ]);
  return result[0] || null;
}
```
