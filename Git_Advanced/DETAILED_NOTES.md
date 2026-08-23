# Advanced Git: Conceptual Study Notes 🧠

To move beyond junior Git usage, you need to understand **how Git actually represents your files and history under the hood**.

---

## 1. Git's Under-The-Hood Architecture (The Graph)
Many developers think Git tracks file "diffs" over time. **It does not.** Git is a **content-addressable filesystem** built on a **Directed Acyclic Graph (DAG)** of snapshots.

### 📦 Git's 3 Key Objects:
1. **Blobs (Binary Large Objects):** Just the raw file contents. A blob doesn't store the file name or directory; it only stores the data.
2. **Trees:** Represent directories. A tree references other trees (subdirectories) and blobs (files), linking them to their filenames and permissions.
3. **Commits:** A metadata wrapper pointing to a single root **Tree** (the snapshot of your project), the **Parent Commit(s)**, author info, date, and commit message.

```
Commit Hash (e.g., a8c2fd)
   │
   └───► Tree (Root Directory)
          ├───► file1.js ───► Blob (content: "console.log(...)")
          └───► src/ (Sub-Tree)
                 └───► utils.js ───► Blob
```

### 📍 What is a Branch?
In Git, a branch is **not** a folder or a separate line of code. **A branch is simply a text file containing a 40-character commit hash.** It is a lightweight pointer.
* When you run `git branch feature`, Git just creates a new text file at `.git/refs/heads/feature` containing the hash of your current commit.
* **HEAD** is another pointer that simply tells Git which branch pointer you are currently looking at (e.g., `HEAD` points to `refs/heads/feature`).

---

## 2. The Three States of Git
Git manages files across three distinct virtual zones:

```
┌───────────────────┐    git add     ┌───────────────────┐
│ Working Directory │ ─────────────► │   Staging Area    │
│  (Sandbox Files)  │ ◄───────────── │      (Index)      │
└───────────────────┘   git checkout └───────────────────┘
          │                                    │
          │             git commit             │
          └────────────────────────────────────┼────────► ┌───────────────────┐
                                               │          │  Git Repository   │
                                               └────────► │  (.git History)   │
                                                          └───────────────────┘
```

1. **Working Directory:** The actual files you see and edit on your computer's filesystem.
2. **Staging Area (Index):** A single file (`.git/index`) containing a list of the exact files and content changes scheduled to go into your next commit.
3. **Git Repository:** The local database of all your committed snapshots (`.git/objects/`).

---

## 3. Merge vs. Rebase (The History Debate)
When pulling updates from a main branch, you have two options to integrate them: **Merge** or **Rebase**.

### 🤝 Git Merge
* **How it works:** Git takes the tip of the main branch and your branch, finds their common ancestor, and creates a new **"Merge Commit"** tying them together.
* **Pros:** Preserves the exact historical timeline of when things actually happened.
* **Cons:** Can make the Git graph look like a messy subway map (spaghetti history) due to dozens of noisy merge commits.

### 🏗️ Git Rebase
* **How it works:** Git temporarily stashes your feature branch commits, updates your branch tip to the latest commit on main, and then **re-applies** your commits one by one on top of it. It literally rewrites history.
* **Pros:** Creates a clean, linear, straight-line project history. No merge commits.
* **Cons:** Rewrites commit hashes.
* **🚨 The Golden Rule of Rebasing:** *Never rebase commits that have already been pushed to a public/shared branch.* If other developers are working on top of those commits, you will break their history.

---

## 4. Git Reflog (The Ultimate Safety Net)
Have you ever run `git reset --hard` and lost code, or deleted a branch by mistake? 

* Git almost **never** deletes anything immediately. Deleted commits become "dangling commits" but remain in the database for up to 30 days before being garbage collected.
* **`git reflog`** is a log of where your local `HEAD` has pointed over the last few months. Every checkout, commit, pull, reset, and rebase is logged here.
* If you lose a commit, you can run `git reflog`, find the commit hash from before you made the mistake, and run `git reset --hard <hash>` to resurrect it.

---

## 5. Git Hooks (Automation)
Git hooks are scripts that run automatically before or after Git events (like committing or pushing).
* Located in `.git/hooks/`.
* **Common Use Cases:**
  * `pre-commit`: Runs your linter (`eslint`) and test runner (`jest`) before allowing a commit to complete. If tests fail, the commit is blocked.
  * `commit-msg`: Verifies that commit messages follow standard styles (e.g., Conventional Commits like `feat: add login page`).
* Tools like **Husky** make sharing hooks with your team in web projects very easy.

---

## 🔗 Next Steps
* Learn how to solve actual Git emergencies: [EXAMPLES.md](file:///f:/Practice/Git_Advanced/EXAMPLES.md)
* Try the recovery challenges: [EXERCISE.md](file:///f:/Practice/Git_Advanced/EXERCISE.md)
