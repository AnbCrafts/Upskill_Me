# Next.js Cheat Sheet & Overview 🚀

Next.js is a full-stack React framework that compiles your UI on the server, resulting in faster page loads, clean SEO optimization, and unified full-stack routing (frontend + backend in one repo).

---

## ⚡ Initializing a Next.js Project
Run the following command in your terminal to bootstrap a modern Next.js project:

```bash
npx create-next-app@latest my-next-app
```

### 💡 Recommendation Prompts Checklist:
* **Would you like to use TypeScript?** `Yes` (For type safety)
* **Would you like to use ESLint?** `Yes` (For code quality checks)
* **Would you like to use Tailwind CSS?** `Yes` (Standard styles framework)
* **Would you like to use `src/` directory?** `Yes` (Keeps project files organized)
* **Would you like to use App Router?** `Yes` (Mandatory: Modern folder-based routing)
* **Would you like to customize the default import alias (@/*)?** `Yes` (Allows clean imports like `import Button from "@/components/Button"`)

---

## ⚡ Server vs. Client Components

| Feature | Server Components (Default) | Client Components (`"use client"`) |
| :--- | :--- | :--- |
| **Where it runs** | Runs **only on the server**. | Runs on the server initially, then in the browser. |
| **Data Fetching** | Can fetch database/API data directly using async/await. | Must fetch data using `useEffect` or SWR/React Query. |
| **React Hooks** | ❌ Cannot use `useState`, `useEffect`, or Context. | ✅ Can use all React Hooks. |
| **Interactivity** | ❌ No event listeners (e.g. no `onClick`, `onSubmit`). | ✅ Full browser interactivity. |
| **Bundle Size** | Zero browser JS impact (super fast!). | Adds to client-side JS bundle size. |

---

## ⚡ File-Based Routing Conventions

Under the **App Router** (`src/app/`), folders define routes, and specific file names define layout states:

* **`layout.tsx`**: Defines shared wrapper layouts (navbars, footers) that persist across page transitions.
* **`page.tsx`**: The main page view (makes the route accessible publicly).
* **`route.ts`**: A backend API route handler (returns JSON, handles REST methods).
* **`loading.tsx`**: Optional. Automatically wraps the page in a React Suspense loader during data fetch.

---

## 📂 Next Steps in this Folder
* Learn about slug routing, state handling, and Server Actions: [DETAILED_NOTES.md](file:///f:/Practice/NextJS/DETAILED_NOTES.md)
* Look at code recipes for routing, client hooks, API routes, and Server Actions: [EXAMPLES.md](file:///f:/Practice/NextJS/EXAMPLES.md)
* Build a dynamic blog page with comments: [EXERCISE.md](file:///f:/Practice/NextJS/EXERCISE.md)
