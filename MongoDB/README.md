# MongoDB & Mongoose: Master Reference Guide 🗄️

MongoDB is a document-based NoSQL database, and **Mongoose** is the object data modeling (ODM) library for Node.js. Mid/Senior developers use advanced schemas, hooks, dynamic references, and aggregations to query data efficiently.

---

## ☁️ Connecting to MongoDB Atlas & Compass

### 1. The MongoDB Connection URI Format
Connecting to your hosted database on Atlas or locally uses a standard URI format:
```
mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/<database_name>?retryWrites=true&w=majority
```
* `mongodb+srv://`: Standard secure connection protocol.
* `<username>` & `<password>`: Database user credentials created in Atlas (not your Atlas login credentials).
* `cluster0.abcde.mongodb.net`: The host domain provided by Atlas.
* `<database_name>`: The name of the database. If it doesn't exist, Mongo will create it when you write the first document.

---

## 🛠️ Accessing and Visualizing Your Database

### 1. MongoDB Compass (Desktop GUI - Recommended)
The visual desktop app for inspecting database schemas and documents.
1. Download and open **MongoDB Compass**.
2. Paste your connection URI string.
3. Click **Connect**.
4. You can visually inspect collections, run query filters, analyze performance with **Explain Plan**, and build aggregations visually.

### 2. MongoDB Atlas Web Interface
Inspect your database directly from the browser:
1. Log in to **MongoDB Atlas**.
2. Click on your Cluster, then click **Browse Collections**.
3. Under the **Schema** tab, Atlas analyzes a sample of documents and displays the types of fields present (e.g. strings, arrays, objects).

### 3. Mongo Shell (`mongosh` - CLI tool)
Accessing MongoDB directly from your terminal:
```bash
# Connect using the connection string
mongosh "mongodb+srv://cluster.mongodb.net/dbname" --username <username>

# Useful CLI commands inside shell:
show dbs              # List all databases
use myDatabase        # Switch to database
show collections      # List tables/collections
db.users.find().limit(5) # Query users
```

---

## 📂 Next Steps in this Folder
* Learn about database design, hooks, and dynamic models: [DETAILED_NOTES.md](file:///f:/Practice/MongoDB/DETAILED_NOTES.md)
* Read Mongoose SQL-like queries and lookups: [QUERIES.md](file:///f:/Practice/MongoDB/QUERIES.md)
* Deep dive into complex pipeline aggregations: [AGGREGATION.md](file:///f:/Practice/MongoDB/AGGREGATION.md)
* View concrete schema code, hooks, and dynamic refs: [EXAMPLES.md](file:///f:/Practice/MongoDB/EXAMPLES.md)
* Try the schema design and aggregation challenge: [EXERCISE.md](file:///f:/Practice/MongoDB/EXERCISE.md)
