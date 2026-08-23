# Advanced Git: Practice Sandbox Exercises 🏋️‍♂️

The best way to master Git is to make mistakes in a safe environment. Follow these exercises to create a local **Git Sandbox** and practice recovery techniques.

---

## 🏗️ Step 0: Set Up your Sandbox
Open a terminal in your workspace and run these commands to set up a clean, isolated Git repository for practice:

```bash
# 1. Create a sandbox directory inside your scratch folder (or any temp space)
mkdir git-sandbox
cd git-sandbox

# 2. Initialize it as a Git repository
git init

# 3. Create a dummy file and make your first commit
echo "console.log('Initial code');" > index.js
git add index.js
git commit -m "initial commit"
```

---

## 🏃‍♂️ Exercise 1: The Reflog Resurrection
*Goal: Intentionally delete a commit, and then resurrect it using the reflog.*

### Step 1: Add a new commit
Add a new feature and commit it:
```bash
echo "const newFeature = () => 'Working!';" >> index.js
git add index.js
git commit -m "feat: implement login button"
```

Verify it's in your log:
```bash
git log --oneline
# You should see two commits.
```

### Step 2: Burn it down (Hard Reset)
Let's delete the commit you just made:
```bash
git reset --hard HEAD~1
```
Check `index.js` or run `git log --oneline`. Your login button code and commit are **gone**.

### Step 3: Resurrect it!
Your challenge is to get that commit back. 

*Try to do it yourself first using `git reflog`!*

<details>
<summary><b>💡 Reveal Solution</b></summary>

1. Run the reflog:
   ```bash
   git reflog
   ```
2. Look for the line that says `commit: feat: implement login button` (usually it will look like `HEAD@{1}`). Note the hash on the left (e.g. `a1b2c3d`).
3. Restore your branch to that commit:
   ```bash
   git reset --hard HEAD@{1} # (or replace with your specific commit hash)
   ```
4. Verify by checking `git log --oneline`. Your commit is back!
</details>

---

## 🏃‍♂️ Exercise 2: The Stash Shuffling
*Goal: Save your uncommitted changes, clear the workspace, and bring them back.*

### Step 1: Make some dirty edits
Modify `index.js` but **do not** commit:
```bash
echo "// Dirty unfinished changes" >> index.js
```
Run `git status` to verify you have modified files.

### Step 2: Stash it
```bash
git stash -u
```
Run `git status`. Your working directory is completely clean now!

### Step 3: Pop it back
Now, bring those changes back to your workspace.

*Try to do it yourself!*

<details>
<summary><b>💡 Reveal Solution</b></summary>

1. List active stashes:
   ```bash
   git stash list
   ```
2. Pop it back:
   ```bash
   git stash pop
   ```
3. Run `git status`. Your dirty changes are back in your working directory!
</details>

---

## 🧹 Cleanup
Once you are done practicing, you can safely delete the `git-sandbox` folder. It won't affect your project files!
