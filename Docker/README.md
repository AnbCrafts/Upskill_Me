# Docker Cheat Sheet & CLI Reference 🐳

Docker is a platform that package applications into self-contained units called **Containers**, ensuring they run identically on your local machine, a staging server, or a production cluster.

---

## ⚡ Core Docker Concepts

* **Dockerfile:** A text file containing a list of instructions on how to build a Docker Image. (The source code).
* **Image:** A read-only template (snapshot) containing the OS, dependencies, config, and code needed to run your app. (The compiled binary).
* **Container:** A running, isolated instance of a Docker Image. (The active process).
* **Volume:** A persistent storage directory mounted from the host machine into the container. (Prevents data from deleting when the container stops).
* **Docker Compose:** A tool for defining and running multi-container applications (e.g. app + database + cache) using a single YAML file.

---

## ⚡ The Docker CLI Command Checklist

### 1. Building and Managing Images
```bash
# Build an image from a Dockerfile in the current directory
docker build -t my-app-name .

# List all local images
docker images

# Delete a local image
docker rmi my-app-name
```

### 2. Running and Controlling Containers
```bash
# Run a container in the background (detached mode) with port forwarding
# Syntax: -p <host_port>:<container_port>
docker run -d -p 8080:3000 --name my-running-container my-app-name

# List running containers
docker ps

# List ALL containers (including stopped/crashed ones)
docker ps -a

# View container logs in real-time
docker logs -f my-running-container

# Stop a running container
docker stop my-running-container

# Start a stopped container
docker start my-running-container

# Delete a container (must stop it first)
docker rm my-running-container
```

### 3. Debugging and Inspection
```bash
# Enter inside a running container's shell (SSH-like access)
docker exec -it my-running-container sh

# Check resource usage (CPU/RAM) of active containers
docker stats
```

---

## 📂 Next Steps in this Folder
* Learn about layer caching, multi-stage builds, and Docker Compose networks: [DETAILED_NOTES.md](file:///f:/Practice/Docker/DETAILED_NOTES.md)
* Look at Dockerfiles for Node, Python, React-NGINX, and Compose files: [EXAMPLES.md](file:///f:/Practice/Docker/EXAMPLES.md)
* Write and build your first Dockerfile: [EXERCISE.md](file:///f:/Practice/Docker/EXERCISE.md)
