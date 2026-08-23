# Git Disaster Recovery Recipes: Before & After 🩹

Here are step-by-step terminal guides to solve the most common Git emergencies that developers face.

---

## 🚒 Scenario 1: "I committed directly to `main` instead of a `feature` branch!"
*You finished a feature, ran `git commit`, and suddenly realized you were on the `main` branch. You have NOT pushed to GitHub yet.*

### 🛠️ The Fix (Move commits to a new branch)
```bash
# 1. Create a new branch pointing to your current new commits (but don't switch to it yet)
git branch feature-login

# 2. Reset the local main branch back by 1 commit (this deletes the commit from main)
# Use --soft if you want to keep the files staged, or --hard if you just want main clean
git reset --hard HEAD~1

# 3. Switch to your new branch where your commits are safe
git checkout feature-login
```

---

## 🚒 Scenario 2: "I want to clean up my messy local commits before code review!"
*Your commit history looks like: `feat: add api`, `fix`, `typo`, `argh format work`. You want to combine them into one clean commit `feat: implement user registration api` before pushing.*

### 🛠️ The Fix (Squashing commits)
Let's combine the last 4 commits:
```bash
# 1. Start interactive rebase
git rebase -i HEAD~4
```
A text file will open in your terminal/editor:
```text
pick a1b2c3d feat: add api
pick e5f6g7h fix
pick i9j0k1l typo
pick m3n4o5p argh format work
```
**Change it to this:** (Keep the first one as `pick` and change the rest to `squash` or `s`):
```text
pick a1b2c3d feat: add api
squash e5f6g7h fix
squash i9j0k1l typo
squash m3n4o5p argh format work
```
Save and close the editor. A new window will open asking you to type a combined commit message. Type a clean message and save. Your history is now clean!

---

## 🚒 Scenario 3: "I accidentally ran a hard reset and lost all my commits!"
*You accidentally ran `git reset --hard HEAD~3` or deleted a branch, and now your local commits are completely gone.*

### 🛠️ The Fix (Resurrecting dangling commits via Reflog)
```bash
# 1. View Git's local history log
git reflog
```
You will see a list of actions like this:
```text
a1b2c3d HEAD@{0}: reset: moving to HEAD~3
e5f6g7h HEAD@{1}: commit: feat: add login button
i9j0k1l HEAD@{2}: commit: feat: add api controller
```
*Note that `HEAD@{1}` and `HEAD@{2}` are your lost commits!*

```bash
# 2. Create a new recovery branch starting from your lost commit (e.g. HEAD@{1})
git checkout -b recovered-work e5f6g7h
```
Your lost files and commits are back in your working directory on the `recovered-work` branch!

---

## 🚒 Scenario 4: "I need to do an emergency bugfix on `main`, but my work here is half-done!"
*You are halfway through writing a new feature. Suddenly, production breaks and you need to switch to main to fix it. You don't want to make a messy "wip" commit.*

### 🛠️ The Fix (Stashing your workspace)
```bash
# 1. Save all your dirty changes (including untracked files with -u)
git stash -u

# 2. Your workspace is now clean. Switch to main and do the hotfix
git checkout main
# ... fix bug, commit, push ...

# 3. Go back to your feature branch
git checkout feature-branch

# 4. Pop your stashed changes back into your working directory
git stash pop
```

---

## 🚒 Scenario 5: "I want to apply only one specific fix from `development` branch into `production` branch."
*You solved a bug in the `development` branch. You want that specific bug fix in `production`, but you don't want to merge the other 50 unreleased features from `development`.*

### 🛠️ The Fix (Cherry-Picking)
```bash
# 1. Go to development branch and find the specific commit hash of the bugfix
git checkout development
git log --oneline  # Let's say the hash is a8c2fd5

# 2. Switch to your production branch
git checkout production

# 3. Pull only that commit
git cherry-pick a8c2fd5
```
That single commit is now applied directly to your production branch!

---

## 🚒 Scenario 6: "I initialized a repository and ran `git push`, but got `error: src refspec master does not match any`!"
*This is the most common error when starting a repository. It happens for two reasons:*
1. **You haven't committed anything yet:** Git cannot push a branch that has zero commits. The branch pointer doesn't exist yet!
2. **Case Sensitivity / Name Mismatch:** You renamed your branch to `Master` (Capital M) or `main` using `git branch -M`, but you ran `git push -u origin master` (lowercase m).

### 🛠️ The Fix
```bash
# 1. Stage and commit your files (This creates the branch pointer!)
git add .
git commit -m "initial commit"

# 2. Check the exact name and case of your local branch
git branch
# Output will display your active branch, for example:
# * Master    <-- Note the capital M!
# * main      <-- Note the lowercase main!

# 3. Push using the EXACT same spelling and case:
# If the branch name is 'Master' (capital M):
git push -u origin Master

# If the branch name is 'main':
git push -u origin main
```

---

## 🔗 Next Step
Test your recovery powers in [EXERCISE.md](file:///f:/Practice/Git_Advanced/EXERCISE.md)!

