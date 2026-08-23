# Docker in Action: Production Dockerfiles & Compose Setups 🛠️

Below are complete, production-grade templates for different tech stacks.

---

## 1. Node.js (TypeScript) Backend `Dockerfile`
A multi-stage build that compiles TypeScript to JavaScript and strips out development dependencies to minimize the final image size.

```dockerfile
# ==========================================
# STAGE 1: BUILD STAGE
# ==========================================
FROM node:18-alpine AS builder

WORKDIR /usr/src/app

# Copy dependency configs first to leverage layer caching
COPY package*.json ./

# Install ALL dependencies (including devDependencies like TypeScript)
RUN npm ci

# Copy source code files
COPY . .

# Compile TS to JS (compiles into the 'dist/' folder)
RUN npm run build

# Remove development dependencies to keep final node_modules clean
RUN npm prune --production

# ==========================================
# STAGE 2: RUNNER STAGE
# ==========================================
FROM node:18-alpine AS runner

WORKDIR /usr/src/app

# Set production environment variable
ENV NODE_ENV=production

# Copy compiled JS files and production node_modules from build stage
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package*.json ./

# Expose port (metadata)
EXPOSE 3000

# Start node application
CMD ["node", "dist/index.js"]
```

---

## 2. Python Backend `Dockerfile` (FastAPI / Flask)
Uses a lightweight python base image, installs pip requirements, and starts the WSGI/ASGI server.

```dockerfile
# Use official lightweight Python image
FROM python:3.10-slim

# Set environment variables to optimize Python runtime in container
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install system dependencies if any are needed
RUN apt-get update && apt-get install -y --no-install-recommends gcc && rm -rf /var/lib/apt/lists/*

# Copy requirements file first for layer caching
COPY requirements.txt .

# Install Python packages
RUN pip install --no-cache-dir -r requirements.txt

# Copy project files
COPY . .

# Expose port (e.g. FastAPI default is 8000)
EXPOSE 8000

# Start server using Uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 3. Frontend React `Dockerfile` (Multi-Stage + NGINX)
Compiles React JSX into static HTML/CSS files, then mounts them inside an **NGINX** web server.

```dockerfile
# ==========================================
# STAGE 1: BUILD STAGE
# ==========================================
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build # Compiles files into '/app/dist' or '/app/build'

# ==========================================
# STAGE 2: NGINX RUNNER STAGE
# ==========================================
FROM nginx:1.23-alpine

# Copy built static files from builder stage into NGINX public HTML directory
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose standard HTTP port
EXPOSE 80

# Start NGINX
CMD ["nginx", "-g", "daemon off;"]
```

---

## 4. Multi-Container Orchestration (`docker-compose.yml`)
Spins up a Node.js web application, a PostgreSQL database, and a Redis cache connected to a shared network.

```yaml
version: '3.8'

services:
  # 1. Web Application Service
  web-app:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "8080:3000" # Map host port 8080 to container port 3000
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgres://db_user:secret_pass@db-service:5432/mydb # Connects using service name 'db-service'
      - REDIS_URL=redis://redis-service:6379 # Connects using service name 'redis-service'
    depends_on:
      - db-service
      - redis-service
    networks:
      - app-network

  # 2. PostgreSQL Database Service
  db-service:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=db_user
      - POSTGRES_PASSWORD=secret_pass
      - POSTGRES_DB=mydb
    ports:
      - "5432:5432"
    volumes:
      - pg-data:/var/lib/postgresql/data # Named volume to persist database records on host disk
    networks:
      - app-network

  # 3. Redis Cache Service
  redis-service:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - app-network

# Define volumes and networks
volumes:
  pg-data: # Creates a persistent docker volume named 'pg-data'

networks:
  app-network:
    driver: bridge # Connects all containers to a virtual private network
```
