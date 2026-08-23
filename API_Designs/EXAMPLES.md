# API Implementations in Action: Express, GraphQL & WebSockets 🛠

Below are concrete backend implementations of REST, GraphQL, and WebSockets in **TypeScript**.

---

## 1. REST API: Clean Express Controller
This example shows an Express controller that handles pagination, searching, filters, and standard JSON response schemas.

```typescript
import { Request, Response, NextFunction } from "express";

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
}

// Simulated Database
const dbProducts: Product[] = [
  { id: 1, name: "Running Shoes", price: 80, category: "sports" },
  { id: 2, name: "Keyboard", price: 120, category: "electronics" },
  { id: 3, name: "Coffee Mug", price: 15, category: "kitchen" },
  // ... more items
];

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Extract query params and set default pagination
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const category = req.query.category as string;
    const search = req.query.search as string;

    // 2. Apply filtering
    let filteredProducts = dbProducts;
    if (category) {
      filteredProducts = filteredProducts.filter(p => p.category === category);
    }
    if (search) {
      filteredProducts = filteredProducts.filter(p => 
        p.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    // 3. Apply pagination offset
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const totalCount = filteredProducts.length;
    const totalPages = Math.ceil(totalCount / limit);
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    // 4. Return standard envelope JSON response
    res.status(200).json({
      success: true,
      metadata: {
        totalCount,
        totalPages,
        currentPage: page,
        limit,
      },
      data: paginatedProducts,
    });
  } catch (error) {
    next(error); // Passes to error middleware
  }
};
```

---

## 2. GraphQL: Schema Definitions & Resolvers
A clean schema showing how fields are resolved.

### Schema (`schema.graphql`)
```graphql
type Author {
  id: ID!
  name: String!
  books: [Book!]!
}

type Book {
  id: ID!
  title: String!
  price: Float!
  author: Author!
}

type Query {
  books(limit: Int): [Book!]!
  author(id: ID!): Author
}
```

### Resolvers (`resolvers.ts`)
```typescript
const authorsDb = [{ id: "1", name: "J.K. Rowling" }];
const booksDb = [{ id: "101", title: "Harry Potter", price: 19.99, authorId: "1" }];

export const resolvers = {
  Query: {
    books: (_parent: any, args: { limit?: number }) => {
      return args.limit ? booksDb.slice(0, args.limit) : booksDb;
    },
    author: (_parent: any, args: { id: string }) => {
      return authorsDb.find(a => a.id === args.id);
    }
  },
  
  // Field Resolvers: Resolving relationships
  Book: {
    author: (parentBook: { authorId: string }) => {
      // Fetches author associated with the book
      return authorsDb.find(a => a.id === parentBook.authorId);
    }
  },
  
  Author: {
    books: (parentAuthor: { id: string }) => {
      return booksDb.filter(b => b.authorId === parentAuthor.id);
    }
  }
};
```

---

## 3. Real-Time: Node.js WebSocket Server
A basic server implementation using the standard `ws` package, broadcasting events.

```typescript
import { WebSocketServer, WebSocket } from "ws";

const wss = new WebSocketServer({ port: 8080 });

// Set to track connected clients
const clients = new Set<WebSocket>();

wss.on("connection", (ws: WebSocket) => {
  clients.add(ws);
  console.log(`New client connected. Total clients: ${clients.size}`);

  // Handle incoming messages from clients
  ws.on("message", (message: string) => {
    console.log(`Received: ${message}`);
    
    // Broadcast incoming messages back to all OTHER connected clients
    for (const client of clients) {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(`Broadcast: ${message}`);
      }
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
    console.log(`Client disconnected. Total clients: ${clients.size}`);
  });
});

// Server-side function to broadcast a system alert (e.g. user notifications)
export function broadcastSystemAlert(alertMessage: string) {
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: "SYSTEM_ALERT", message: alertMessage }));
    }
  }
}
```
