# Object-Oriented Programming (OOP) Quick Reference 🚀

Object-Oriented Programming is a programming paradigm that uses **Classes** (blueprints) and **Objects** (instances of those blueprints) to organize code. 

In JavaScript (ES6+) and TypeScript, classes are clean wrapper structures over JS's traditional prototype-based inheritance.

---

## ⚡ OOP Syntax Essentials (JS & TS)

### 1. Declaring a Class, Constructor, & Creating an Object
A class defines properties (state) and methods (behavior). A constructor is a special method that runs automatically when you create a new instance using `new`.

```typescript
// 1. Defining the blueprint
class User {
  // Class properties (fields) - in TS, we define their types
  username: string;
  email: string;
  isActive: boolean;

  // The Constructor (initializes object properties)
  constructor(username: string, email: string) {
    this.username = username;
    this.email = email;
    this.isActive = true; // default value
  }

  // A class method (behavior)
  greet(): string {
    return `Hello, my name is ${this.username}!`;
  }
}

// 2. Creating an Object (Instantiation)
const user1 = new User("john_doe", "john@example.com");
const user2 = new User("jane_smith", "jane@example.com");

// 3. Using methods
console.log(user1.greet()); // Output: "Hello, my name is john_doe!"
```

### 2. Modifying Property Values
Properties can be read or modified directly (unless marked as `private` or `readonly`).

```typescript
// Read properties
console.log(user1.email); // "john@example.com"

// Modify/Mutate properties
user1.email = "john.new@example.com";
user1.isActive = false;
console.log(user1.email); // "john.new@example.com"
```

### 3. Static Methods & Properties (Utility / Helper Functions)
Static methods are bound to the **class itself**, not to the object instances. You don't need to write `new ClassName()` to use them. They are great for utility or helper functions.

```typescript
class DateFormatter {
  // Static property
  static defaultFormat = "YYYY-MM-DD";

  // Static method
  static formatToDbDate(date: Date): string {
    return date.toISOString().split("T")[0];
  }
}

// Using static methods/properties (No 'new' required!)
console.log(DateFormatter.defaultFormat); // "YYYY-MM-DD"
console.log(DateFormatter.formatToDbDate(new Date())); // "2026-08-23"
```

---

## 📂 Next Steps in this Folder
* Learn where OOP is used in development: [OOP_USE_CASES.md](file:///f:/Practice/OOPs/OOP_USE_CASES.md)
* Read the deep-dive notes on OOP pillars (Inheritance, Polymorphism, etc.): [DETAILED_NOTES.md](file:///f:/Practice/OOPs/DETAILED_NOTES.md)
* See real-world code snippets (like custom Error handlers and HTTP wrappers): [EXAMPLES.md](file:///f:/Practice/OOPs/EXAMPLES.md)
