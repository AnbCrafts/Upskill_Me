# Comprehensive Git Commands Reference Guide 📖

This guide lists Git commands for almost every development situation and sub-situation, sorted by workflow category.

---

## 🛠️ 1. Setup & Configuration

### Check Git version
```bash
git --version
```

### Set global username
```bash
git config --global user.name "Your Name"
```

### Set global email
```bash
git config --global user.email "your.email@example.com"
```

### List all configuration settings
```bash
git config --list
```

### Set default branch name (to main)
```bash
git config --global init.defaultBranch main
```

---

## 🚀 2. Basic Workflows (Starting & Saving)

### Initialize a new local Git repository
```bash
git init
```

### Clone a remote project
```bash
git clone <repo_url>
```

### Clone a project into a specific directory name
```bash
git clone <repo_url> <directory_name>
```

### Clone a specific branch only
```bash
git clone --branch <branch_name> --single-branch <repo_url>
```

### Check status of working directory
```bash
git status
```

### Add a specific file to the staging area
```bash
git add <file_path>
```

### Add all changes (modified and new files) to staging
```bash
git add .
```

### Add only tracked files (ignore new files)
```bash
git add -u
```

### Commit staged changes with a message
```bash
git commit -m "Your commit message"
```

### Add and commit all modified tracked files in one command
```bash
git commit -am "Your commit message"
```

### Push local commits to remote branch
```bash
git push origin <branch_name>
```

### Push and set upstream tracking (for new branches)
```bash
git push -u origin <branch_name>
```

### Pull latest changes from remote (Fetches + Merges)
```bash
git pull
```

---

## 🌿 3. Branching, Switching & Merging

### List local branches
```bash
git branch
```

### List all local and remote branches
```bash
git branch -a
```

### Create a new branch
```bash
git branch <branch_name>
```

### Switch to an existing branch
```bash
git checkout <branch_name>
# OR (modern syntax)
git switch <branch_name>
```

### Create a new branch and switch to it immediately
```bash
git checkout -b <branch_name>
# OR (modern syntax)
git switch -c <branch_name>
```

### Delete a merged local branch safely
```bash
git branch -d <branch_name>
```

### Force delete an unmerged local branch
```bash
git branch -D <branch_name>
```

### Rename current branch
```bash
git branch -m <new_branch_name>
```

### Delete a remote branch on GitHub/GitLab
```bash
git push origin --delete <branch_name>
```

### Merge a branch into your current active branch
```bash
git merge <branch_name>
```

---

## ⚔️ 4. Handling Conflicts & Automatic Merging Strategies
*Situations where Git encounters merge conflicts, and you want to decide how to resolve them automatically without opening files manually.*

### Merge another branch, keeping OUR changes on conflict files (Ours)
```bash
git merge -X ours <branch_name>
```
*Note: If there are conflicts, Git automatically uses your current branch's version of the conflicting lines and resolves the merge.*

### Merge another branch, keeping THEIR changes on conflict files (Theirs)
```bash
git merge -X theirs <branch_name>
```
*Note: Git automatically uses the incoming branch's version of conflicting lines.*

### Checkout a specific conflicted file keeping OUR version
```bash
git checkout --ours <file_path>
```

### Checkout a specific conflicted file keeping THEIR version
```bash
git checkout --theirs <file_path>
```

### Add the resolved files after choosing ours/theirs to finish the merge
```bash
git add <file_path>
git commit -m "Resolved conflicts using ours/theirs"
```

### Abort an ongoing merge due to too many conflicts
```bash
git merge --abort
```

---

## 🏗️ 5. Rebasing Workflows & Strategies

### Rebase current branch on top of main branch
```bash
git rebase main
```

### Rebase current branch, automatically keeping OUR changes in conflicts
```bash
git rebase -X ours main
```
*Warning: During a rebase, "ours" refers to the upstream branch (e.g., main) you are rebasing onto.*

### Rebase current branch, automatically keeping THEIR changes in conflicts
```bash
git rebase -X theirs main
```
*Warning: During a rebase, "theirs" refers to your feature branch being replayed.*

### Interactive rebase of the last N commits
```bash
git rebase -i HEAD~N
```

### Continue rebase after manually resolving a conflict
```bash
git rebase --continue
```

### Skip the conflicting commit during rebase
```bash
git rebase --skip
```

### Abort an ongoing rebase and return to previous state
```bash
git rebase --abort
```

---

## 📦 6. Stashing (Saving Temporary Work)

### Stash all modified tracked files
```bash
git stash
```

### Stash modified AND untracked files (new files)
```bash
git stash -u
```

### Stash files with a custom description/name
```bash
git stash save "Work in progress description"
# OR (modern syntax)
git stash push -m "Work in progress description"
```

### List all saved stashes
```bash
git stash list
```

### Pop the latest stash (applies changes and deletes it from list)
```bash
git stash pop
```

### Apply the latest stash but KEEP it in the stash list
```bash
git stash apply
```

### Apply a specific stash from the list (e.g., index 1)
```bash
git stash apply stash@{1}
```

### View what changes are inside the latest stash
```bash
git stash show -p
```

### Delete the latest stash without applying it
```bash
git stash drop
```

### Delete a specific stash from list (e.g., index 2)
```bash
git stash drop stash@{2}
```

### Clear all stashes from history
```bash
git stash clear
```

### Create a new branch directly from a stash
```bash
git stash branch <new_branch_name> stash@{0}
```

---

## 🩹 7. Cherry-Picking (Applying Specific Commits)

### Apply a specific commit hash to the current branch
```bash
git cherry-pick <commit_hash>
```

### Apply a range of commits (from commit A to commit B, exclusive of A)
```bash
git cherry-pick <commit_A>..<commit_B>
```

### Apply a range of commits inclusive of commit A
```bash
git cherry-pick <commit_A>^..<commit_B>
```

### Continue cherry-pick after resolving conflicts
```bash
git cherry-pick --continue
```

### Abort cherry-pick and revert to original state
```bash
git cherry-pick --abort
```

---

## 🗑️ 8. Undoing Changes & Recovering History

### Discard unstaged changes in a specific file (Undo edits)
```bash
git checkout -- <file_path>
# OR (modern syntax)
git restore <file_path>
```

### Unstage a staged file (removes it from git add)
```bash
git reset HEAD <file_path>
# OR (modern syntax)
git restore --staged <file_path>
```

### Amend/Modify your last commit (e.g., fix message or add files)
```bash
git commit --amend -m "Updated commit message"
```

### Undo last commit but KEEP changes in staging area
```bash
git reset --soft HEAD~1
```

### Undo last commit and KEEP changes in working directory (unstaged)
```bash
git reset HEAD~1
```

### Undo last commit and DESTROY all changes (Warning: Destructive!)
```bash
git reset --hard HEAD~1
```

### Force push your rewritten history to GitHub after a reset/rebase
```bash
git push origin <branch_name> --force
# OR (safer version - fails if others have pushed)
git push origin <branch_name> --force-with-lease
```

### Revert a commit by creating a new inverse commit (Safe for pushed code)
```bash
git revert <commit_hash>
```

### Recover lost commits using the Reflog
```bash
# 1. View HEAD movements
git reflog
# 2. Reset back to the index state (e.g. HEAD@{3})
git reset --hard HEAD@{3}
```

---

## 🔍 9. History Inspection & Debugging

### View basic commit history
```bash
git log
```

### View commit history as a clean one-line list
```bash
git log --oneline
```

### View history as a graph of branches and merges
```bash
git log --graph --oneline --decorate --all
```

### View commits that filter by a specific file
```bash
git log --oneline <file_path>
```

### Search commit messages for a specific keyword
```bash
git log --grep="bugfix"
```

### View what changes were made in a specific commit
```bash
git show <commit_hash>
```

### Compare working directory changes against staged files
```bash
git diff
```

### Compare staged changes against repository commits
```bash
git diff --staged
```

### Compare two branches
```bash
git diff <branch_A>..<branch_B>
```

### See who modified each line of a file (Line-by-line history)
```bash
git blame <file_path>
```

### Binary search to find which commit introduced a bug (Bisect)
```bash
# Start bisecting
git bisect start
# Mark current commit as bad (broken)
git bisect bad
# Mark an older commit hash as good (working)
git bisect good <working_commit_hash>
# Git will checkout mid-points. Run your code and mark:
git bisect good   # or git bisect bad
# To exit and return to normal:
git bisect reset
```

---

## ☁️ 10. Remote Repository Management

### List configured remote repositories
```bash
git remote -v
```

### Add a new remote repository connection
```bash
git remote add origin <repo_url>
```

### Rename a remote
```bash
git remote rename <old_name> <new_name>
```

### Remove a remote connection
```bash
git remote remove <remote_name>
```

### Change the URL of a remote
```bash
git remote set-url origin <new_repo_url>
```

### Download objects and references from remote (No merge)
```bash
git fetch
```

### Fetch remote branches and delete local references to deleted remote branches (Prune)
```bash
git fetch -p
```

---

## 🏷️ 11. Tags (Releases & Versions)

### List all tags
```bash
git tag
```

### Create a lightweight tag at current commit
```bash
git tag v1.0.0
```

### Create an annotated tag with a message
```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
```

### Push a specific tag to remote repository
```bash
git push origin v1.0.0
```

### Push all local tags to remote
```bash
git push origin --tags
```

### Delete a local tag
```bash
git tag -d v1.0.0
```

### Delete a remote tag
```bash
git push origin --delete tag v1.0.0
```

---

## 🧹 12. Utilities & Cleanup

### Dry-run showing which untracked files will be deleted by clean
```bash
git clean -n
```

### Delete all untracked files from working directory
```bash
git clean -f
```

### Delete untracked files AND untracked directories
```bash
git clean -fd
```

### Show path to Git's internal directory (normally .git)
```bash
git rev-parse --git-dir
```

### Prune all loose, unreachable objects from database (Garbage Collection)
```bash
git gc --prune=now
```
