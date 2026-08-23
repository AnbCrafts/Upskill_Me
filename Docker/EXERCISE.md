# Docker: Build and Run Challenge 🏋️‍♂️

In this exercise, you will practice writing a basic **Dockerfile** and `.dockerignore` file for a Node.js Express application, and learn the CLI commands to compile and run it.

---

## 🎯 The Requirements

Your project directory has this structure:
```text
my-node-app/
├── index.js
├── package.json
└── package-lock.json
```

### 1. Write the `Dockerfile`
Create a file named `Dockerfile` in the directory matching these specs:
* Use the lightweight **`node:18-alpine`** base image.
* Set the working directory to `/usr/src/app`.
* Optimize layer caching by copying package config files and running `npm install` before copying the rest of your files.
* Expose port `3000`.
* Define the startup command: `node index.js`.

### 2. Write the `.dockerignore`
Write a `.dockerignore` file to block copying folders that shouldn't go inside the image.

---

## 💡 Reveal the Solution & CLI Commands

<details>
<summary><b>👉 Click here to reveal the Docker files and running commands</b></summary>

### 1. The `Dockerfile`
```dockerfile
# Use the official Node alpine image
FROM node:18-alpine

# Set working directory inside container
WORKDIR /usr/src/app

# Copy dependency configs first for caching
COPY package*.json ./

# Install packages
RUN npm install

# Copy source code
COPY . .

# Metadata port mapping
EXPOSE 3000

# Start command
CMD ["node", "index.js"]
```

### 2. The `.dockerignore` file
```text
node_modules
npm-debug.log
.env
.git
```

### 3. The Terminal CLI Commands
Open your terminal inside the `my-node-app/` directory and run:

```bash
# 1. Build the Docker Image (named 'my-node-app')
docker build -t my-node-app .

# 2. Run the image inside a detached container, mapping host port 80 to container port 3000
docker run -d -p 80:3000 --name running-app my-node-app

# 3. Check logs to see if Express server successfully started
docker logs -f running-app

# 4. Open browser and visit http://localhost. Your app is running inside Docker!
```
</details>
