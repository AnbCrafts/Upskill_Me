# Design Patterns: Detailed Study Notes 📚

Here is a deep-dive look at the mechanics, advantages, and implementation rules of the top five design patterns.

---

## 1. The Singleton Pattern (Creational)
> *"Ensure a class has only one instance, and provide a global point of access to it."*

### ⚙️ How it works:
1. Make the constructor `private` so external code cannot run `new ClassName()`.
2. Add a `static` property (e.g. `instance`) to hold the single object.
3. Create a `static` method (e.g. `getInstance()`) that initializes the instance if it doesn't exist, and returns it.

### ⚠️ Warning (The Singleton Controversy):
Seniors are cautious with Singletons. They create **global state**, which makes unit testing difficult because state bleeds across tests. Only use them for read-only configs, central logs, or physical client pools.

---

## 2. The Factory Pattern (Creational)
> *"Provide an interface for creating objects, but let the factory handle the concrete class instantiation."*

### ⚙️ How it works:
Instead of calling `const obj = new PayPalPayment()` directly in your application routing code, you call `PaymentFactory.create("paypal")`. 

### 💡 Why use it:
* It keeps instantiation logic out of your business services.
* If class constructor parameters change, you only have to edit the Factory class, not the 50 files that instantiate it.

---

## 3. The Observer Pattern (Behavioral)
> *"Define a one-to-many dependency between objects so that when one object changes state, all its dependents are notified automatically."*

### ⚙️ How it works:
It consists of two actors:
1. **The Subject (Publisher):** Holds a list of observers. Exposes methods to `.subscribe()`, `.unsubscribe()`, and `.notify()`.
2. **The Observers (Subscribers):** Objects that implement an interface with an `.update(data)` method.

### 💡 Why use it:
It allows classes to stay **decoupled**. The Subject doesn't need to know what the Observers do with the data; it just alerts them that something happened.

---

## 4. The Strategy Pattern (Behavioral)
> *"Define a family of algorithms, encapsulate each one, and make them interchangeable."*

### ⚙️ How it works:
1. Create a `Strategy` interface.
2. Create concrete classes implementing the interface for each custom algorithm.
3. Pass the active strategy class into the host context object at runtime.

### 💡 Why use it:
It is the ultimate way to implement the **Open-Closed Principle (OCP)**. It eliminates large switch-case blocks and isolates complex algorithm calculations into self-contained classes.

---

## 5. The Decorator Pattern (Structural)
> *"Attach additional responsibilities to an object dynamically. Decorators provide a flexible alternative to subclassing for extending functionality."*

### ⚙️ How it works:
A decorator class implements the same interface as the component it wraps. It holds a reference to the wrapped object, delegates calls to it, and adds its own custom logic before or after.

### 💡 Why use it:
Instead of creating a giant, rigid hierarchy of subclasses (e.g., `HeavyShieldSwordUser`, `FireAttackSwordUser`), you create a simple `SwordUser` and wrap it with `ShieldDecorator` and `FireDecorator` dynamically.

---

## 🔗 Next Steps
* See how to write these patterns in clean TypeScript code: [EXAMPLES.md](file:///f:/Practice/Design_Patterns/EXAMPLES.md)
* Test your architectural skills: [EXERCISE.md](file:///f:/Practice/Design_Patterns/EXERCISE.md)
