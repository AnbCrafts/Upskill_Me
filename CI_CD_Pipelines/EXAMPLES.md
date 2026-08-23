# GitHub Actions Workflows in Action: CI & SSH CD Pipelines 🛠️

Below are complete, production-grade **GitHub Actions YAML configurations**. In GitHub projects, these workflows are stored in the repository at `.github/workflows/`.

---

## 1. Continuous Integration (CI) Workflow (`.github/workflows/ci.yml`)
Runs on every Pull Request to `main`. It sets up Node.js, loads cached dependencies, runs lint checks, compiles TypeScript, and runs the Jest test runner.

```yaml
name: Continuous Integration

# 1. Trigger the workflow on Pull Requests targeting the main branch
on:
  pull_request:
    branches: [ main ]

jobs:
  build-and-test:
    runs-on: ubuntu-latest # Spawn a clean Ubuntu runner

    steps:
      # Step 1: Clone/Checkout the code from GitHub to the runner
      - name: Checkout Code
        uses: actions/checkout@v3

      # Step 2: Install Node.js on the runner
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      # Step 3: Load or Save npm dependencies cache (Speeds up pipeline by 80%)
      - name: Cache npm dependencies
        uses: actions/cache@v3
        with:
          path: ~/.npm
          key: ${{ runner.os }}-node-${{ hashFiles('**/package-lock.json') }}
          restore-keys: |
            ${{ runner.os }}-node-

      # Step 4: Install packages cleanly
      - name: Install Dependencies
        run: npm ci

      # Step 5: Check code format & quality
      - name: Run Linter
        run: npm run lint

      # Step 6: Compile TypeScript to JavaScript
      - name: Compile Code
        run: npm run build

      # Step 7: Execute Jest Test Suites
      - name: Run Tests
        run: npm test
```

---

## 2. Continuous Deployment (CD) Workflow (`.github/workflows/cd.yml`)
Runs when code is successfully merged to `main` (and CI has passed). It connects to your remote Linux Server (VPS/EC2) via SSH, pulls the updates, runs migrations, and reloads the application using **PM2** with zero downtime.

```yaml
name: Continuous Deployment

# 1. Trigger only on pushes (merges) to the main branch
on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Code
        uses: actions/checkout@v3

      # Step 2: Connect to remote VPS server via SSH and execute deploy scripts
      - name: Deploy to VPS Server
        uses: appleboy/ssh-action@v0.1.10
        with:
          host: ${{ secrets.SERVER_HOST }}         # Remote server IP Address
          username: ${{ secrets.SERVER_USERNAME }} # Linux username (e.g. ubuntu, root)
          key: ${{ secrets.SSH_PRIVATE_KEY }}      # SSH Private Key for login
          port: 22
          script: |
            # 1. Navigate to the application project folder on the server
            cd /var/www/my-app

            # 2. Securely pull the latest code from GitHub
            git pull origin main

            # 3. Install production dependencies only (ignores devDependencies)
            npm ci --only=production

            # 4. Compile TypeScript files on the server
            npm run build

            # 5. Run Database migrations (e.g., using Prisma ORM)
            npx prisma migrate deploy

            # 6. Reload PM2 process manager with zero-downtime
            # (If the process doesn't exist, it runs 'pm2 start dist/index.js --name "my-app"')
            pm2 reload my-app --update-env

            echo "Deployment Successful!"
```

### 🔒 Setting up GitHub Secrets for CD:
For the deployment pipeline to run, you must go to **GitHub -> Repository Settings -> Secrets -> Actions** and add three variables:
1. `SERVER_HOST`: The IP address of your server (e.g., `192.168.1.50`).
2. `SERVER_USERNAME`: The user name (e.g., `ubuntu`).
3. `SSH_PRIVATE_KEY`: Your SSH Private Key (`id_rsa`). You must copy the matching Public Key (`id_rsa.pub`) into the server's `~/.ssh/authorized_keys` file to authorize connection.
