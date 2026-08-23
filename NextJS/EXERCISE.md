# Next.js: Dynamic Route & Comment Section Challenge 🏋️‍♂️

In this exercise, you will practice combining **Server Components** (for routing and page content) and **Client Components** (for interactive comment inputs) to build a dynamic blog post page.

---

## 🎯 The Requirement

You need to implement two components:

### 1. The Blog Page (`src/app/blog/[slug]/page.tsx`)
This is a **Server Component** representing a dynamic post.
* Read the `slug` parameter from the URL params.
* Render a header `<h1>` showing the capitalized slug name.
* Import and render the interactive `CommentSection` client component at the bottom of the page.

### 2. The Comment Section Component (`src/components/CommentSection.tsx`)
This is an interactive **Client Component** (marked with `"use client"`).
* Maintain a local list of comments in state (array of strings).
* Render a text input and a "Submit" button.
* When the button is clicked, append the input comment to the state array and clear the input field.

---

## 🏗️ Starting Code Templates

### A. The Server Page (`src/app/blog/[slug]/page.tsx`)
```typescript
import CommentSection from "@/components/CommentSection";

interface PageProps {
  params: {
    slug: string;
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  // Your code here...
}
```

### B. The Client Component (`src/components/CommentSection.tsx`)
```tsx
"use client";

import React, { useState } from "react";

export default function CommentSection() {
  // Your code here...
}
```

---

## 💡 Reveal the Solution

<details>
<summary><b>👉 Click here to reveal the completed Next.js code</b></summary>

### 🛠️ The Completed Code Solution (TypeScript)

#### 1. The Server Page (`src/app/blog/[slug]/page.tsx`)
```typescript
import React from "react";
import CommentSection from "@/components/CommentSection";

interface PageProps {
  params: {
    slug: string;
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = params;

  // Capitalize slug for display title
  const formattedTitle = slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return (
    <main style={{ padding: "40px", maxWidth: "600px", margin: "0 auto" }}>
      <h1>{formattedTitle}</h1>
      <p style={{ margin: "20px 0", color: "#444", lineHeight: "1.6" }}>
        Welcome to the article about {formattedTitle}. This text is statically pre-rendered 
        on the server side for maximum performance and SEO reach.
      </p>

      <hr style={{ margin: "40px 0", borderColor: "#eee" }} />

      {/* Mounting the interactive client-side comment portal */}
      <CommentSection />
    </main>
  );
}
```

#### 2. The Client Component (`src/components/CommentSection.tsx`)
```tsx
"use client"; // Enforce browser runtime for hooks and click handlers

import React, { useState } from "react";

export default function CommentSection() {
  const [comments, setComments] = useState<string[]>([
    "Great article! Very clear.",
    "Looking forward to the next part."
  ]);
  const [newComment, setNewComment] = useState<string>("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim() === "") return;

    // Append new comment to array
    setComments([...comments, newComment.trim()]);
    // Clear input
    setNewComment("");
  };

  return (
    <div>
      <h3>Comments ({comments.length})</h3>

      {/* Render comments list */}
      <ul style={{ paddingLeft: "20px", marginBottom: "20px" }}>
        {comments.map((comment, index) => (
          <li key={index} style={{ marginBottom: "8px", color: "#555" }}>
            {comment}
          </li>
        ))}
      </ul>

      {/* Form for new comments */}
      <form onSubmit={handleSubmit} style={{ display: "flex", gap: "10px" }}>
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a public comment..."
          style={{ padding: "8px", flex: 1, border: "1px solid #ccc" }}
        />
        <button type="submit" style={{ padding: "8px 16px", cursor: "pointer" }}>
          Comment
        </button>
      </form>
    </div>
  );
}
```
</details>
