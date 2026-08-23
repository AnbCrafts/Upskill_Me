# Next.js Full-Stack Directory Structure & Mini-Project Blueprint 🏗️

This guide outlines the standard directory layout for Next.js App Router applications (splitting client and server files) and provides a complete, copy-pasteable **Product Catalog & Review System** mini-project.

---

## 📁 1. Next.js App Router Directory Structure

Below is the industry-standard directory layout using the `src/` directory.

```text
my-next-app/
├── public/                       # Static public assets (images, logos, favicons)
├── src/
│   ├── app/                      # Main App Router (API + Pages)
│   │   ├── api/                  # 🖥️ BACKEND: API Route Handlers
│   │   │   ├── products/
│   │   │   │   └── route.ts      # GET /api/products, POST /api/products
│   │   │   └── products/[id]/
│   │   │       └── route.ts      # GET /api/products/:id, DELETE /api/products/:id
│   │   │
│   │   ├── products/             # 🎨 FRONTEND: Product List Page
│   │   │   └── page.tsx          # Renders /products (Server Component)
│   │   ├── products/[id]/        # 🎨 FRONTEND: Product Detail Page (Dynamic Slug)
│   │   │   └── page.tsx          # Renders /products/:id (Server Component)
│   │   │
│   │   ├── actions/              # 🖥️ BACKEND: Server Actions
│   │   │   └── productActions.ts # "use server" database write functions
│   │   │
│   │   ├── layout.tsx            # Global UI Shell (HTML, Navbars, Footers)
│   │   └── page.tsx              # Homepage / (Server Component)
│   │
│   ├── components/               # 🎨 FRONTEND: Shared Components
│   │   ├── Navbar.tsx            # Server Component Navbar
│   │   └── ReviewSection.tsx     # Client Component ("use client" for interactivity)
│   │
│   ├── lib/                      # 🖥️ BACKEND: DB clients & config helpers (Prisma, Mongo)
│   │   └── db.ts
│   │
│   └── types/                    # Shared TypeScript Types/Interfaces
│       └── index.ts
│
├── .gitignore
├── next.config.js
├── package.json
└── tsconfig.json
```

---

## 🛠️ 2. Mini-Project Code: Product Catalog & Review System

Below is the complete, typed code for the entire system.

---

### 📄 File 1: Shared TypeScript Definitions (`src/types/index.ts`)
```typescript
export interface Review {
  id: string;
  reviewer: string;
  comment: string;
  rating: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  reviews: Review[];
}
```

---

### 📄 File 2: In-Memory Database (`src/lib/db.ts`)
```typescript
import { Product } from "@/types";

// Simulated Database
export const mockDb: Product[] = [
  {
    id: "prod-1",
    name: "Mechanical Keyboard",
    price: 129,
    description: "Premium hot-swappable keyboard with tactile blue switches.",
    reviews: [
      { id: "rev-1", reviewer: "Alice", comment: "Great build quality!", rating: 5 }
    ]
  },
  {
    id: "prod-2",
    name: "Wireless Gaming Mouse",
    price: 79,
    description: "Ultra-lightweight gaming mouse with 20k DPI sensor.",
    reviews: []
  }
];
```

---

### 📄 File 3: Backend API Route (`src/app/api/products/route.ts`)
Handles fetching all products and creating new ones.
```typescript
import { NextResponse } from "next/server";
import { mockDb } from "@/lib/db";

// 1. GET: Fetch all products
export async function GET() {
  return NextResponse.json({ success: true, data: mockDb }, { status: 200 });
}

// 2. POST: Create a product
export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body.name || !body.price) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const newProduct = {
      id: `prod-${Date.now()}`,
      name: body.name,
      price: body.price,
      description: body.description || "",
      reviews: []
    };

    mockDb.push(newProduct);
    return NextResponse.json({ success: true, data: newProduct }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
```

---

### 📄 File 4: Backend API Details Route (`src/app/api/products/[id]/route.ts`)
Handles single product lookup by ID.
```typescript
import { NextResponse } from "next/server";
import { mockDb } from "@/lib/db";

interface Params {
  params: {
    id: string;
  };
}

export async function GET(request: Request, { params }: Params) {
  const { id } = params;
  const product = mockDb.find((p) => p.id === id);

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: product }, { status: 200 });
}
```

---

### 📄 File 5: Frontend List Page (`src/app/products/page.tsx`)
A Server Component fetching products directly from our database/API.
```typescript
import Link from "next/link";
import { mockDb } from "@/lib/db";

export const revalidate = 0; // Disable cache so it always fetches fresh data on load

export default async function ProductListPage() {
  const products = mockDb; // In real app: await fetch('http://localhost:3000/api/products')

  return (
    <main style={{ padding: "40px" }}>
      <h1>Store Catalog</h1>
      <div style={{ display: "grid", gap: "20px", marginTop: "20px" }}>
        {products.map((product) => (
          <div key={product.id} style={{ border: "1px solid #ccc", padding: "20px", borderRadius: "8px" }}>
            <h3>{product.name}</h3>
            <p>Price: ${product.price}</p>
            {/* Navigates to dynamic slug detail route */}
            <Link href={`/products/${product.id}`} style={{ color: "blue", textDecoration: "underline" }}>
              View Details & Reviews →
            </Link>
          </div>
        ))}
      </div>
    </main>
  );
}
```

---

### 📄 File 6: Frontend Dynamic Detail Page (`src/app/products/[id]/page.tsx`)
A Server Component rendering details and hosting the interactive review section.
```typescript
import { notFound } from "next/navigation";
import { mockDb } from "@/lib/db";
import ReviewSection from "@/components/ReviewSection";

interface PageProps {
  params: {
    id: string;
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = params;
  const product = mockDb.find((p) => p.id === id);

  if (!product) {
    notFound();
  }

  return (
    <main style={{ padding: "40px", maxWidth: "600px", margin: "0 auto" }}>
      <h1>{product.name}</h1>
      <h3 style={{ color: "green", margin: "10px 0" }}>Price: ${product.price}</h3>
      <p style={{ fontSize: "1.1rem", marginBottom: "30px" }}>{product.description}</p>
      
      <hr style={{ margin: "30px 0", borderColor: "#eee" }} />

      {/* 
        Interactive Client Component mounted on Server Page.
        We pass the product's database reviews down as props.
      */}
      <ReviewSection initialReviews={product.reviews} productId={product.id} />
    </main>
  );
}
```

---

### 📄 File 7: Interactive Client Component (`src/components/ReviewSection.tsx`)
An interactive component managing reviews input state.
```tsx
"use client"; // 🔒 Browser hooks usage

import React, { useState } from "react";
import { Review } from "@/types";

interface ReviewSectionProps {
  initialReviews: Review[];
  productId: string;
}

export default function ReviewSection({ initialReviews, productId }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewer, setReviewer] = useState("");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewer || !comment) return;

    const newReview: Review = {
      id: `rev-${Date.now()}`,
      reviewer,
      comment,
      rating
    };

    // Update frontend state immediately
    setReviews([...reviews, newReview]);
    
    // Reset form inputs
    setReviewer("");
    setComment("");
    setRating(5);

    console.log(`[Client] Posted review for product ${productId}:`, newReview);
  };

  return (
    <div>
      <h2>Customer Reviews ({reviews.length})</h2>

      {reviews.length === 0 ? (
        <p style={{ color: "gray" }}>No reviews yet. Be the first to review!</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "15px", margin: "20px 0" }}>
          {reviews.map((rev) => (
            <div key={rev.id} style={{ borderBottom: "1px dashed #eee", paddingBottom: "10px" }}>
              <strong>{rev.reviewer}</strong> 
              <span style={{ color: "gold", marginLeft: "10px" }}>{"★".repeat(rev.rating)}</span>
              <p style={{ margin: "5px 0", color: "#555" }}>{rev.comment}</p>
            </div>
          ))}
        </div>
      )}

      {/* Write Review Form */}
      <form onSubmit={handleSubmitReview} style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "30px" }}>
        <h3>Write a Review</h3>
        <input 
          type="text" 
          placeholder="Your Name" 
          value={reviewer} 
          onChange={(e) => setReviewer(e.target.value)}
          required 
          style={{ padding: "8px" }}
        />
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))} style={{ padding: "8px" }}>
          <option value="5">5 Stars (Excellent)</option>
          <option value="4">4 Stars (Good)</option>
          <option value="3">3 Stars (Average)</option>
          <option value="2">2 Stars (Poor)</option>
          <option value="1">1 Star (Terrible)</option>
        </select>
        <textarea 
          placeholder="Write your comment..." 
          value={comment} 
          onChange={(e) => setComment(e.target.value)}
          required 
          style={{ padding: "8px", height: "80px" }}
        />
        <button type="submit" style={{ padding: "10px", cursor: "pointer", backgroundColor: "#000", color: "#fff", border: "none" }}>
          Submit Review
        </button>
      </form>
    </div>
  );
}
```
