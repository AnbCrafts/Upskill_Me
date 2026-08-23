# Next.js in Action: Routing, Components, APIs, & Actions 🛠️

Below are complete, production-grade files showing routing, Server/Client components, API endpoints, and Server Actions in **TypeScript**.

---

## 1. Dynamic Routing & Component Integration (RSC + Client Component)

This demonstrates how a **Server Component** fetches database records and passes them to an interactive **Client Component**.

### 💻 A. The Server Page (`src/app/posts/[id]/page.tsx`)
This page is rendered on the server. We fetch database records directly using `async/await` inside the component.

```typescript
import { notFound } from "next/navigation";
import LikeButton from "@/components/LikeButton";

interface Post {
  id: string;
  title: string;
  content: string;
  likes: number;
}

// Simulated database fetch function
async function fetchPostFromDb(id: string): Promise<Post | null> {
  // Direct DB query simulation
  console.log(`[Server] Querying database for post ${id}...`);
  if (id === "404") return null;
  return {
    id,
    title: `Introduction to Next.js - Post ${id}`,
    content: "Next.js App Router uses Server Components by default. This content was loaded directly on the server.",
    likes: 42
  };
}

interface PageProps {
  params: {
    id: string;
  };
}

export default async function PostDetailPage({ params }: PageProps) {
  // Read dynamic slug parameters directly
  const { id } = params;
  
  const post = await fetchPostFromDb(id);

  if (!post) {
    notFound(); // Triggers the nearest 404 page
  }

  return (
    <main style={{ padding: "40px" }}>
      <h1>{post.title}</h1>
      <p style={{ fontSize: "1.2rem", margin: "20px 0" }}>{post.content}</p>
      
      {/* 
        We pass server-fetched data as a prop to a client component.
        This keeps page load fast, but still enables browser interactivity!
      */}
      <LikeButton initialLikes={post.likes} postId={post.id} />
    </main>
  );
}
```

### 💻 B. The Client Component (`src/components/LikeButton.tsx`)
This file uses `"use client"` at the very top. It has state hooks and event click listeners.

```tsx
"use client"; // 🔒 Enforces running this component in the browser

import React, { useState } from "react";

interface LikeButtonProps {
  initialLikes: number;
  postId: string;
}

export default function LikeButton({ initialLikes, postId }: LikeButtonProps) {
  // Standard React state hook
  const [likes, setLikes] = useState<number>(initialLikes);
  const [hasLiked, setHasLiked] = useState<boolean>(false);

  const handleLike = () => {
    if (hasLiked) {
      setLikes(likes - 1);
    } else {
      setLikes(likes + 1);
      // In real apps, you would trigger a fetch call or server action to update the DB
      console.log(`[Client] User liked post ${postId}`);
    }
    setHasLiked(!hasLiked);
  };

  return (
    <button 
      onClick={handleLike} 
      style={{
        padding: "10px 20px",
        backgroundColor: hasLiked ? "blue" : "gray",
        color: "white",
        border: "none",
        cursor: "pointer"
      }}
    >
      {hasLiked ? "❤️ Liked" : "🤍 Like"} ({likes})
    </button>
  );
}
```

---

## 2. Full-Stack API Route (`src/app/api/posts/route.ts`)
A backend API route handling standard REST methods and returning structured JSON payloads.

```typescript
import { NextResponse } from "next/server";

// Simulated Database
const database = [
  { id: "1", title: "First Post" }
];

// 1. GET: Fetch list
export async function GET(request: Request) {
  // Parse URL search parameters if needed:
  const { searchParams } = new URL(request.url);
  const limit = searchParams.get("limit");

  console.log(`[API GET] Fetching posts list. Limit: ${limit}`);
  
  return NextResponse.json({
    success: true,
    data: database
  }, { status: 200 });
}

// 2. POST: Create a record
export async function POST(request: Request) {
  try {
    // Read and parse JSON request body
    const body = await request.json();

    if (!body.title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const newPost = {
      id: String(database.length + 1),
      title: body.title
    };

    database.push(newPost);
    console.log("[API POST] Saved new post:", newPost);

    return NextResponse.json({ success: true, data: newPost }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
```

---

## 3. Server Actions (Database updates without API Routes)
This setup allows form submissions to execute server-side database code directly.

### 💻 A. Server Action Definition (`src/app/actions/postActions.ts`)
```typescript
"use server"; // 🔒 Enforces running functions in this file ONLY on the server

import { revalidatePath } from "next/cache";

// Simulated Database save
async function savePostToDatabase(title: string, content: string) {
  console.log(`[Server Action DB] Saving post: "${title}"...`);
}

// The Action Function (accepts standard HTML FormData)
export async function createPostAction(formData: FormData) {
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;

  if (!title || !content) {
    throw new Error("Missing required fields.");
  }

  // Save to database directly
  await savePostToDatabase(title, content);

  // Clear Next.js cache and refresh the homepage layout
  revalidatePath("/");
}
```

### 💻 B. UI Form Bindings (`src/app/posts/create/page.tsx`)
We pass our Server Action function directly to the `<form>`'s `action` parameter. No event listeners or `fetch()` wrappers required!

```tsx
import { createPostAction } from "@/app/actions/postActions";

export default function CreatePostPage() {
  return (
    <div style={{ padding: "40px" }}>
      <h2>Create New Post</h2>
      
      {/* The form calls the server action directly on submit */}
      <form action={createPostAction} style={{ display: "flex", flexDirection: "column", gap: "10px", width: "300px" }}>
        <input 
          type="text" 
          name="title" 
          placeholder="Enter title" 
          required 
          style={{ padding: "8px" }}
        />
        <textarea 
          name="content" 
          placeholder="Enter content" 
          required 
          style={{ padding: "8px", height: "100px" }}
        />
        <button type="submit" style={{ padding: "10px", cursor: "pointer" }}>
          Submit Post
        </button>
      </form>
    </div>
  );
}
```
