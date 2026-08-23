# API Designs: REST Design Challenge 🏋️‍♂️

In this exercise, you will practice designing a clean, resource-oriented **REST API Specification** for a collaborative task management application (like Trello or Jira).

---

## 🎯 The Scenario & Entities
Your system has the following resources:
* **`users`** (system accounts)
* **`boards`** (project workspaces)
* **`lists`** (columns inside a board, e.g., "To Do", "In Progress", "Done")
* **`tasks`** (cards or tickets inside lists)

---

## 🏃‍♂️ The Challenge
Write out a REST API document (Endpoints, HTTP Methods, and status codes) that supports the following operations:

1. **Task 1:** Create a new Board.
2. **Task 2:** Retrieve all Boards, allowing users to filter boards by `name` (e.g. `?name=Project`) and sort them by creation date descending.
3. **Task 3:** Retrieve all Tasks belonging to a specific list on a specific board.
4. **Task 4:** Move a Task from one List to another (i.e. updating its list location).
5. **Task 5:** Assign a User to a Task.
6. **Task 6:** Completely delete a Task.

---

## 💡 Reveal the API Design Solution

<details>
<summary><b>👉 Click here to reveal the REST API Spec Solution</b></summary>

### 🛠️ Refactored REST API Specification

### 1. Create a Board
* **Method:** `POST`
* **URL:** `/api/v1/boards`
* **Request Body:**
  ```json
  { "title": "Development Sprint 1", "description": "Tracking tasks" }
  ```
* **Success Code:** `201 Created`

---

### 2. Retrieve All Boards (with search & sorting)
* **Method:** `GET`
* **URL:** `/api/v1/boards?search=Project&sort=-createdAt`
* **Success Code:** `200 OK`
* **Response Body:**
  ```json
  {
    "success": true,
    "data": [
      { "id": "b-1", "title": "Project Alpha", "createdAt": "2026-08-23T12:00:00Z" }
    ]
  }
  ```

---

### 3. Retrieve Tasks in a specific list of a board
* **Method:** `GET`
* **URL:** `/api/v1/boards/:boardId/lists/:listId/tasks`
* **Success Code:** `200 OK`
* **Note:** Nesting resources showing relational hierarchy.

---

### 4. Move a Task to another list (Partial Update)
* **Method:** `PATCH`
* **URL:** `/api/v1/tasks/:taskId`
* **Request Body:** (Partially updating the `listId` field)
  ```json
  { "listId": "list-done-123" }
  ```
* **Success Code:** `200 OK`
* **Alternative:** `PUT /api/v1/tasks/:taskId/move` (though PATCH is preferred for field modifications).

---

### 5. Assign a User to a Task (Relational Link)
* **Method:** `PUT` (or `POST`)
* **URL:** `/api/v1/tasks/:taskId/assignee`
* **Request Body:**
  ```json
  { "userId": "user-456" }
  ```
* **Success Code:** `200 OK` (or `204 No Content`)

---

### 6. Delete a Task
* **Method:** `DELETE`
* **URL:** `/api/v1/tasks/:taskId`
* **Success Code:** `204 No Content` (No body is returned because the resource has been deleted).
</details>
