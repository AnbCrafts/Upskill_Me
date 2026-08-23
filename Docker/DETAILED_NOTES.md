# Docker & Multi-Container Environments: Detailed Study Notes 📚

Docker containerization standardizes your execution environment. Here is a deep dive into layers, caching, multi-stage compilation, and compose networking.

---

## 1. How Docker Image Layer Caching Works
A Docker image is built from a series of read-only layers. Each line in a `Dockerfile` creates a new layer:

```
  Line 1: FROM node:18-alpine   ──► Layer 1 (Base OS + Node.js)
  Line 2: WORKDIR /app          ──► Layer 2 (Create /app folder)
  Line 3: COPY package*.json ./ ──► Layer 3 (Copy dependency lists)
  Line 4: RUN npm install       ──► Layer 4 (Install packages)
  Line 5: COPY . .              ──► Layer 5 (Copy source code)
```

* **The Cache Rule:** If a layer hasn't changed, Docker reuse the cached version. However, if a layer is modified (e.g., you edit a file in your source code), **all subsequent layers are invalidated** and rebuilt from scratch.
* **The Optimization:** Always copy `package.json` and run `npm install` **before** copying the rest of your source code. Because you modify source code frequently but install new packages rarely, Docker will reuse the cached `npm install` layer on 99% of your builds, saving huge build time.

---

## 2. Multi-Stage Builds (The Image Size Optimizer)
If you build a TypeScript or React application, you need compilers (`tsc`, webpack, devDependencies) to bundle your code. However, you do **not** need these tools to *run* the app in production.

* **Multi-stage builds** allow you to use different base images in a single Dockerfile:
  1. **Stage 1 (Build Stage):** Uses a heavy node image containing TS compilers, copies everything, and runs `npm run build` to compile the app into the `dist/` directory.
  2. **Stage 2 (Runner Stage):** Uses a clean, tiny alpine image. It copies **only** the compiled `/dist` folder and production `node_modules` from Stage 1.
* **Result:** Image size drops from ~1.2GB down to ~150MB, speeding up downloads and deployments.

---

## 3. Docker Compose: Volumes & Networking
A `docker-compose.yml` file orchestrates multiple containers to run together.

### 🌐 A. Automatic DNS Networking (Service Discovery)
When Docker Compose spins up containers, it connects them to a shared **Bridge Network**. 
* Inside this network, containers can talk to each other using their service names as domain hostnames!
* E.g., a Node app can connect to a database service named `postgres-db` using:
  `postgres://postgres-db:5432/mydb` instead of using IP addresses.

### 💽 B. Volumes (Data Persistence)
By default, files inside a container are ephemeral. If you stop the container, database writes are deleted.
* **Seniors use Named Volumes:** Mounts a folder on your host machine to a directory inside the container (e.g. mapping host directory to `/var/lib/postgresql/data`). If the container crashes or is deleted, the data remains safe on the host.

---

## 4. The `.dockerignore` file
Always create a `.dockerignore` file in the root directory. It tells Docker which files *not* to copy into the image.
* **Crucial Excludes:**
  * `node_modules/` (running npm install inside the container compiles packages for the container OS; copying local node_modules breaks this).
  * `.env` (prevents baking secret API keys directly into public Docker images).
  * `.git` (reduces image size by ignoring history logs).

---

## 🔗 Next Steps
* See Dockerfile blueprints for Node, Python, React, and Compose configurations: [EXAMPLES.md](file:///f:/Practice/Docker/EXAMPLES.md)
* Build and package a Node app yourself: [EXERCISE.md](file:///f:/Practice/Docker/EXERCISE.md)
