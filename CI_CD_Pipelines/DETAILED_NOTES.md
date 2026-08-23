# CI/CD & Production Deployment: Detailed Study Notes 📚

Deploying software is more than copying files. Automated pipelines verify code health and update production environments safely without interrupting users.

---

## 1. The Continuous Integration (CI) Stages
CI runs on clean, short-lived virtual machines (runners) spawned by GitHub/GitLab.

### 🧹 Step 1: Linting & Formatting
* Compares code style against rules (e.g., `eslint` and `prettier`). If a developer leaves unused variables or broken styles, the build fails.

### 🧪 Step 2: Automated Testing
* Runs unit and integration test suites. The pipeline sets up temporary test databases (often in Docker service containers inside the runner) to verify database integrations.

### 🏗️ Step 3: Compiling & Bundling
* Compiles TypeScript into clean JavaScript (`tsc`) and bundles frontend assets (Vite/Webpack) into production-ready files (index.html, JS chunks).

### ⚡ Performance Optimization: Caching
* Running `npm install` on every single commit takes minutes. Pipelines use **caching actions** to store and reuse `~/.npm` or `node_modules` folders, checking out caches unless `package-lock.json` changes. This cuts pipeline times by 80%.

---

## 2. The Continuous Deployment (CD) Methodologies

To deploy code to a production server, pipelines use one of two models:

### 🚀 A. The Push Model (SSH Deployment)
1. The CD pipeline runner compiles the code.
2. It uses an **SSH Private Key** to connect to your remote Linux Server (VPS/EC2).
3. It runs a script on the server to pull the code, install dependencies, run migrations, and reload the app manager (like **PM2**).
* *Best For:* Small-to-medium apps, VPS hosting, simple setups.

### 🚀 B. The Containerized Model (Docker + Registry)
1. The CD runner builds a Docker image of your app.
2. It pushes the image to a private container registry (AWS ECR, Docker Hub).
3. It alerts the hosting environment (AWS ECS, Kubernetes, Render) to pull the new image and roll out the update.
* *Best For:* Microservices, scalable enterprise systems.

---

## 3. Production Deployment Essentials

### 🗄️ A. Running Database Migrations
* When code changes require new database columns (e.g., adding `status` to `User`), you cannot deploy the new code *before* updating the database schema, otherwise the new code will query columns that don't exist and crash.
* **The Rule:** The CD pipeline runs database migration scripts (e.g., `npx prisma migrate deploy` or `sequelize db:migrate`) **after** code is copied, but **before** the application process restarts.

### 🔄 B. Process Managers (PM2)
In development, you run your app using `node index.js`. In production, you use **PM2** (Process Manager 2):
* **Auto-Restart:** If your app encounters an unhandled exception and crashes, PM2 immediately restarts the process.
* **Clustering:** PM2 can run multiple instances of your Node app (one per CPU core) to load-balance traffic, maximizing performance.
* **Zero-Downtime Reloads:** Instead of stopping the app and starting it again (which causes 5 seconds of downtime), `pm2 reload` restarts instances sequentially. Users never experience a crash.

---

## 4. Pipeline Secrets Management
* **The Rule:** Never commit your `.env` file containing database passwords, API keys, or JWT secrets to your git repository.
* **The Solution:** Save your secrets inside **GitHub Secrets** (under Repository Settings -> Secrets and Variables). The pipeline runner can inject these secrets into the build scripts securely without exposing them in logs or code files.

---

## 🔗 Next Steps
* See complete GitHub Actions workflows for CI test validation and SSH PM2 deployment: [EXAMPLES.md](file:///f:/Practice/CI_CD_Pipelines/EXAMPLES.md)
* Try writing a YAML pipeline script: [EXERCISE.md](file:///f:/Practice/CI_CD_Pipelines/EXERCISE.md)
