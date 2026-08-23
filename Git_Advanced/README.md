# Advanced Git Cheat Sheet & Command Guide 🛠️

This cheat sheet focuses on the commands that save you from daily mistakes, help clean up commit history, and make you collaborate like a pro.

---

## ⚡ Git Commands Reference

### 1. Interactive Rebasing (Cleaning Commit History)
Use interactive rebase to rename, reorder, delete, or squash (combine) commits before pushing them to the remote repository.

```bash
# Rebase the last N commits interactively
git rebase -i HEAD~N
```
*Inside the text editor that opens, you can replace `pick` with:*
* `r` / `reword`: Change the commit message.
* `s` / `squash`: Combine this commit with the previous one.
* `d` / `drop`: Delete the commit completely.

---

### 2. Stashing (Saving Temporary Work)
Save changes that you aren't ready to commit yet, letting you switch branches or pull incoming updates cleanly.

```bash
# Save uncommitted changes to a temp stack
git stash -u   # -u includes untracked files

# View all stashed changes
git stash list

# Apply the latest stash and delete it from the stack
git stash pop

# Apply a specific stash without deleting it (e.g., stash@{1})
git stash apply stash@{1}

# Clear all stashes
git stash clear
```

---

### 3. Cherry-Picking (Stealing Commits)
Copy a specific commit from one branch and apply it to your current branch.

```bash
# Apply a single commit from another branch to current branch
git cherry-pick <commit-hash>

# If there are conflicts, resolve them and run:
git cherry-pick --continue

# To abort the cherry-pick and return to previous state:
git cherry-pick --abort
```

---

### 4. Undoing Mistakes (Reset vs. Revert)
Understand the difference between rewriting local history (`reset`) vs safely recording a new undo commit (`revert`).

```bash
# Undo the last commit, but KEEP your changes staged (Safe local undo)
git reset --soft HEAD~1

# Undo the last commit and DISCARD all changes (Warning: Destructive!)
git reset --hard HEAD~1

# Revert a commit that is already pushed to GitHub (Creates a new 'undo' commit)
git revert <commit-hash>
```

---

### 5. Advanced Log Inspection
Standard `git log` is long and boring. Use this to visualize branching trees:

```bash
# Pretty graph log showing all branches, commits, and tags
git log --graph --oneline --decorate --all

# View the log of all movements, resets, and checkouts (Git's security camera)
git reflog
```

---

## 📂 Next Steps in this Folder
* Understand the deep git architecture, commit trees, and branching models: [DETAILED_NOTES.md](file:///f:/Practice/Git_Advanced/DETAILED_NOTES.md)
* Learn step-by-step solutions to common Git disasters (e.g., committed to wrong branch): [EXAMPLES.md](file:///f:/Practice/Git_Advanced/EXAMPLES.md)
* Test your recovery skills: [EXERCISE.md](file:///f:/Practice/Git_Advanced/EXERCISE.md)
