# CI/CD Pipelines Cheat Sheet & Overview 🚀

CI/CD automates the lifecycle of software delivery. It ensures code is tested, validated, and deployed automatically, removing manual "works on my machine" deployment bugs.

---

## ⚡ CI vs. CD: What's the Difference?

```
 [ Developer ] ──► git push 
                      │
                      ▼
 ┌────────────────────────────────────────────────────────┐
 │ 1. CONTINUOUS INTEGRATION (CI)                         │
 │    - Lint Code (ESLint)                                │
 │    - Compile TS/C++                                    │
 │    - Run Unit & Integration Tests (Jest)               │
 └────────────────────────┬───────────────────────────────┘
                          │ (If CI passes & code merged)
                          ▼
 ┌────────────────────────────────────────────────────────┐
 │ 2. CONTINUOUS DELIVERY/DEPLOYMENT (CD)                 │
 │    - Build Production Docker Image / Artifact          │
 │    - Deploy to Server (AWS, VPS, Render)               │
 │    - Run DB Migrations (Prisma / SQL)                  │
 │    - Restart Application Processes (PM2 / Kubernetes)  │
 └────────────────────────────────────────────────────────┘
```

### 1. Continuous Integration (CI)
Focuses on **code quality and correctness**. Every time you open a Pull Request, the CI pipeline automatically grabs your code, installs dependencies, compiles it, and runs your test suites. If anything fails, merging is blocked.

### 2. Continuous Deployment (CD)
Focuses on **automated releases**. Once code is merged to `main` (and CI has passed), the CD pipeline builds the production artifacts, safely updates your servers, runs database schema migrations, and restarts your app with **zero downtime**.

---

## ⚡ Top CI/CD Tools in the Industry
1. **GitHub Actions (Most Popular for Web Dev):** Configuration stored directly in your repo at `.github/workflows/`.
2. **GitLab CI/CD:** Native integration with GitLab, configured via `.gitlab-ci.yml`.
3. **Jenkins:** Open-source self-hosted build automation server (common in enterprise).

---

## 📂 Next Steps in this Folder
* Learn about deployment strategies, zero-downtime, and secret variables: [DETAILED_NOTES.md](file:///f:/Practice/CI_CD_Pipelines/DETAILED_NOTES.md)
* Inspect complete GitHub Actions workflow codes for testing and PM2 SSH server deploys: [EXAMPLES.md](file:///f:/Practice/CI_CD_Pipelines/EXAMPLES.md)
* Write your first automated pipeline: [EXERCISE.md](file:///f:/Practice/CI_CD_Pipelines/EXERCISE.md)
