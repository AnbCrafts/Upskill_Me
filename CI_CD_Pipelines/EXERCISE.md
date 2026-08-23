# CI/CD: Pipeline Syntax Practice Challenge 🏋️‍♂️

In this exercise, you will practice writing a **GitHub Actions Workflow YAML** file. YAML syntax is indentation-sensitive, so spacing must be exact.

---

## 🎯 The Requirement
Create a pipeline configuration `.github/workflows/practice.yml` that matches these specs:

1. **Trigger:** Fires on any `push` event to **any** branch in the repository.
2. **Environment:** Runs on the latest **Ubuntu** runner.
3. **Execution Steps:**
   * Step 1: Checkout the code.
   * Step 2: Set up **Node.js version 18**.
   * Step 3: Run the terminal command `npm install`.
   * Step 4: Run the terminal command `npm run build`.

---

## 🏗️ Starting Code Template (Fill in the blanks)

```yaml
name: Practice Build Pipeline

on:
  # 1. Fill in trigger syntax for push on any branch
  push:

jobs:
  build-job:
    # 2. Fill in the operating system runner target
    runs-on: 

    steps:
      # 3. Fill in the step name and checkout action (v3)
      - name: 
        uses: 

      # 4. Fill in the Setup Node action (v3) with node-version 18
      - name: Setup Node
        uses: 
        with:
          node-version: 

      - name: Install Packages
        run: 

      - name: Build Project
        run: 
```

---

## 💡 Reveal the Pipeline Solution

<details>
<summary><b>👉 Click here to reveal the completed YAML pipeline</b></summary>

### 🛠️ The Completed YAML Solution

```yaml
name: Practice Build Pipeline

# 1. Triggers on pushes to any branch in the repo
on: push

jobs:
  build-job:
    # 2. Specifying the Linux runner
    runs-on: ubuntu-latest

    steps:
      # 3. Checking out repository files
      - name: Checkout Repository
        uses: actions/checkout@v3

      # 4. Setting up the Node environment
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      # 5. Installing npm packages
      - name: Install Packages
        run: npm install

      # 6. Building the application
      - name: Build Project
        run: npm run build
```
</details>
