# OOP Pillars & Advanced TypeScript Features 📚

To write clean OOP, you must understand the **Four Pillars of OOP** and how TypeScript makes implementing them clean and secure.

---

## 🏛️ The Four Pillars of OOP

### 1. Encapsulation (Information Hiding)
* **What it is:** Grouping variables (properties) and functions (methods) into a single unit (class), and restricting direct access to the state. This prevents external code from modifying your data in unexpected ways.
* **How to do it in TS:** Use Access Modifiers (`private`, `protected`, `public`) or getters/setters.

#### 🔒 Access Modifiers:
* `public` (Default): Can be accessed from anywhere.
* `private`: Can *only* be accessed within the class itself. External code or subclasses cannot touch it.
* `protected`: Can be accessed within the class *and* its subclasses, but not from the outside.

```typescript
class BankAccount {
  private balance: number; // Hidden from the outside

  constructor(initialBalance: number) {
    this.balance = initialBalance;
  }

  // Controlled modification via a method
  deposit(amount: number) {
    if (amount > 0) {
      this.balance += amount;
    }
  }

  // Read-only access via a getter method
  getBalance(): number {
    return this.balance;
  }
}

const account = new BankAccount(100);
account.deposit(50);
// console.log(account.balance); // ❌ Error: balance is private!
console.log(account.getBalance()); // Ok: 150
```

#### ⚙️ Getters and Setters:
JS and TS support `get` and `set` keywords which allow properties to be read and written like normal variables, but run validation code behind the scenes.

```typescript
class UserProfile {
  private _age = 0;

  get age(): number {
    return this._age;
  }

  set age(value: number) {
    if (value < 0) throw new Error("Age cannot be negative");
    this._age = value;
  }
}

const profile = new UserProfile();
profile.age = 25; // Triggers setter!
console.log(profile.age); // Triggers getter! (Outputs 25)
// profile.age = -5; // ❌ Throws Error!
```

---

### 2. Abstraction (Hiding Complexity)
* **What it is:** Hiding the internal complex workings of a system and showing only a simple interface.
* **How to do it in TS:** Use Interfaces or **Abstract Classes**.

#### 🧱 Abstract Classes:
An abstract class is a class that **cannot be instantiated** directly with `new`. It acts purely as a blueprint for other classes. It can define "abstract methods" that subclasses *must* implement.

```typescript
abstract class DatabaseConnector {
  abstract connect(): void; // Subclasses MUST implement this

  logStatus() {
    console.log("Database connector status: Ready"); // Shared method
  }
}

class MongoDbConnector extends DatabaseConnector {
  connect() {
    console.log("Connecting to MongoDB via URI...");
  }
}

// const db = new DatabaseConnector(); // ❌ Error: Cannot create an instance of an abstract class.
const mongo = new MongoDbConnector(); // Works!
mongo.connect();
mongo.logStatus();
```

---

### 3. Inheritance (Code Reuse)
* **What it is:** Creating a parent class (superclass) and sharing its properties and methods with a child class (subclass).
* **How to do it in TS:** Use `extends`. You must call `super()` inside the child's constructor to initialize the parent.

```typescript
class Animal {
  constructor(public name: string) {}

  makeSound() {
    console.log("Some generic animal sound");
  }
}

class Dog extends Animal {
  constructor(name: string, public breed: string) {
    super(name); // Passes name to Animal constructor
  }

  // Overriding parent method
  makeSound() {
    console.log("Woof! Woof!");
  }
}
```

---

### 4. Polymorphism (Many Forms)
* **What it is:** The ability of different classes to respond to the same method call in their own custom way. It allows you to write generic code that works on different types.

```typescript
interface Shape {
  getArea(): number;
}

class Circle implements Shape {
  constructor(private radius: number) {}
  getArea() { return Math.PI * this.radius * this.radius; }
}

class Rectangle implements Shape {
  constructor(private width: number, private height: number) {}
  getArea() { return this.width * this.height; }
}

// Polymorphic function: accepts any object that satisfies the Shape interface
function printArea(shape: Shape) {
  console.log(`Area is: ${shape.getArea()}`);
}

printArea(new Circle(5)); // Works!
printArea(new Rectangle(4, 5)); // Works!
```

---

## ⚡ TypeScript Constructor Shorthand
TypeScript has a "Master Stroke" syntax shortcut that saves huge lines of boilerplate code. Instead of declaring properties and setting `this.prop = prop` inside the constructor, you can just declare the access modifier directly inside the constructor parameters!

### ❌ The Boilerplate Way
```typescript
class Product {
  public name: string;
  private price: number;

  constructor(name: string, price: number) {
    this.name = name;
    this.price = price;
  }
}
```

###  The Shorthand Way (TS Parameter Properties)
```typescript
class Product {
  // TS automatically declares, binds, and assigns 'name' and 'price'!
  constructor(public name: string, private price: number) {}
}
```

---

## 🔗 Next Steps
Ready to see how to write these in actual projects? Head over to [EXAMPLES.md](file:///f:/Practice/OOPs/EXAMPLES.md) to inspect the API Error class, Form Validator, and HTTP Client codes.
