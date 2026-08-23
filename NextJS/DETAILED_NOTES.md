# Next.js: App Router & Full-Stack Architecture 📚

Next.js combines frontend client views and backend API routes in a single unified system. Here is a conceptual deep dive.

---

## 1. App Router Routing Mechanics

### 🟢 A. Static Routing
Creating folders inside `src/app/` maps directly to URL paths. The file rendering the page must be named `page.tsx`.
* Folder path: `src/app/auth/login/page.tsx` ──► URL: `/auth/login`

### 🟢 B. Dynamic Routing (Slug Pages)
To handle dynamic IDs (like a product detail page or blog post), wrap the folder name in square brackets:
* Folder path: `src/app/products/[id]/page.tsx` ──► URL: `/products/123`
* **How to read the dynamic parameter:** Next.js passes a `params` object containing the folder variable directly to your component properties:
  `const id = params.id`

---

## 2. Server and Client Component Architecture
Next.js utilizes **React Server Components (RSC)**. By default, every component is a Server Component unless you explicitly add `"use client"` at the very top of the file.

### 📐 The Integration Pattern (How to combine them)
* Do not put `"use client"` at the top of your entire layout or page.
* **The Strategy:** Fetch data in your Server Component (e.g. query database or fetch API). Then, import your interactive Client Component and pass the fetched database data down to it as **props**.

---

## 3. Full-Stack API Routes
Next.js allows you to build REST API routes inside the `src/app/api/` folder. Files must be named `route.ts`.
* File path: `src/app/api/users/route.ts` ──► API Endpoint: `/api/users`
* You handle requests by exporting functions matching standard HTTP methods: `GET`, `POST`, `PUT`, `DELETE`, `PATCH`.

---

## 4. Modern State Handling: Server Actions
Server Actions are asynchronous functions that execute **only on the server**. They are defined by adding the `"use server"` directive.

* **How they are used:** You can import and bind a Server Action directly to an HTML Form's `action` parameter or click listener.
* **Why it's a game-changer:** When the form is submitted, Next.js fires an automated API call behind the scenes, runs your function on the server, updates the database, and re-validates the page layout (**`revalidatePath`**). You don't have to write controllers, routes, or local fetch states.

---

## 5. Client State Handling
Because Next.js pages are rendered on the server first:
* **The Hydration warning:** Client state using local storage (e.g. reading theme configurations) must wait for client mounting. Otherwise, the server-side markup won't match the client-side state, throwing a Hydration error.
* **Query Params as State:** Storing filter/sorting states directly in the URL search params (`/search?q=shoes&sort=price`) is highly recommended in Next.js. It ensures pages can be bookmarked and shared with the state intact.

---

## 🔗 Next Steps
* See complete code templates for routes, slug pages, custom hooks, and Server Actions: [EXAMPLES.md](file:///f:/Practice/NextJS/EXAMPLES.md)
* Try the dynamic blog exercise: [EXERCISE.md](file:///f:/Practice/NextJS/EXERCISE.md)
