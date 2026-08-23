# API Endpoint Controller Logic Recipes 🧠

This guide provides clean, production-ready logic patterns for common controller requirements like searching, partial updates, soft deletes, and role-based field filtering. 

Examples are shown in **TypeScript** using **MongoDB/Mongoose** (the most common JS/TS stack), but the logic concepts apply to any database (SQL, etc.).

---

## 1. Advanced Search, Filtering & Pagination Logic
This pattern handles pagination math, optional filters, case-insensitive partial searches using **Regular Expressions (Regex)**, and counts total records efficiently.

### 💡 The Code Template
```typescript
import { Request, Response, NextFunction } from "express";
import { UserModel } from "../models/User"; // Mongoose model

export const searchUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Extract and sanitize query parameters with defaults
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, parseInt(req.query.limit as string) || 10);
    const skip = (page - 1) * limit;

    const searchStr = (req.query.search as string) || "";
    const roleFilter = req.query.role as string;
    const statusFilter = req.query.status as string;

    // 2. Dynamically build the database query object
    const query: Record<string, any> = {
      isDeleted: { $ne: true } // Ignore soft-deleted records
    };

    // 3. Partial, Case-Insensitive Search using Regex
    if (searchStr) {
      // Regex pattern: matches searchStr anywhere in name or email, case-insensitively
      const searchRegex = new RegExp(searchStr, "i"); 
      query.$or = [
        { name: searchRegex },
        { email: searchRegex }
      ];
    }

    // 4. Match exact filters if provided
    if (roleFilter) query.role = roleFilter;
    if (statusFilter) query.status = statusFilter;

    // 5. Run count and find IN PARALLEL (Performance Optimizer!)
    // Using Promise.all is twice as fast as waiting for count, then waiting for find.
    const [totalCount, data] = await Promise.all([
      UserModel.countDocuments(query),
      UserModel.find(query)
        .select("-password") // Exclude sensitive fields
        .sort({ createdAt: -1 }) // Newest first
        .skip(skip)
        .limit(limit)
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    // 6. Return envelope structure
    return res.status(200).json({
      success: true,
      metadata: {
        totalCount,
        totalPages,
        currentPage: page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      data
    });
  } catch (error) {
    next(error);
  }
};
```

---

## 2. Dynamic Partial Update Logic (PATCH/PUT)
*Junior mistake:* Saving whatever the client sends directly to the database. This allows malicious users to update their user `role` to `'admin'`, change their `userId`, or corrupt metadata.

### 💡 The Code Template
```typescript
import { Request, Response, NextFunction } from "express";
import { UserModel } from "../models/User";

export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;

  try {
    // 1. Define fields that are ALLOWED to be updated
    const allowedUpdates = ["name", "price", "description", "inStock"];
    
    // 2. Build update payload by filtering the request body
    const updates: Record<string, any> = {};
    for (const key of Object.keys(req.body)) {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    }

    // 3. If no valid fields are provided, reject immediately
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid update fields provided."
      });
    }

    // 4. Update the database dynamically (returns the newly updated document)
    const updatedProduct = await UserModel.findByIdAndUpdate(
      id,
      { $set: updates }, // Only updates the specified fields
      { new: true, runValidators: true } // Return new document & run schema validators
    );

    if (!updatedProduct) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    return res.status(200).json({
      success: true,
      data: updatedProduct
    });
  } catch (error) {
    next(error);
  }
};
```

---

## 3. Soft Delete Logic
*Rule of thumb:* Never run raw `DELETE` or `REMOVE` SQL queries in production unless GDPR or cleanups require it. Accidental deletions ruin logs. Use **Soft Deletes** by updating a flag.

### 💡 The Code Template
```typescript
export const softDeleteUser = async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;

  try {
    // Flag the record with the deletion timestamp instead of deleting the row
    const user = await UserModel.findByIdAndUpdate(
      id,
      { 
        $set: { 
          isDeleted: true,
          deletedAt: new Date()
        } 
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(204).send(); // 204 No Content (Standard successful delete code)
  } catch (error) {
    next(error);
  }
};
```

---

## 4. Role-Based Field Filtering
Different user roles should see different data fields. For example, an Admin should see billing histories, while a regular user should only see names.

### 💡 The Code Template
```typescript
export const getProfile = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Convert mongoose document to raw JavaScript object
    const userObject = user.toObject();

    // Check the logged-in user's role (usually populated via JWT middleware)
    const requesterRole = req.user.role; 

    if (requesterRole !== "admin") {
      // Stripping sensitive details for non-admins
      delete userObject.password;
      delete userObject.billingAddress;
      delete userObject.internalNotes;
    }

    return res.status(200).json({
      success: true,
      data: userObject
    });
  } catch (error) {
    next(error);
  }
};
```
