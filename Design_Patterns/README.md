# Design Patterns Cheat Sheet 📐

Design patterns are reusable, standard solutions to common software design problems. They act as blueprints that help you write code that is flexible, readable, and easy to maintain.

---

## ⚡ The Three Pattern Categories

1. **Creational Patterns:** Focus on object creation mechanisms (hiding the instantiation process).
2. **Structural Patterns:** Focus on how classes and objects compose to form larger structures (relationships between objects).
3. **Behavioral Patterns:** Focus on communication, responsibilities, and algorithms between objects.

---

## ⚡ Top 5 Patterns for JavaScript/TypeScript Developers

| Pattern | Category | Definition in Plain English | Non-Technical Metaphor | Real-World Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Singleton** | Creational | Restricts a class to a **single instance** and provides a global access point to it. | The Office Coffee Machine (everyone shares the same physical machine). | Database connection pools, application config, global logs. |
| **Factory** | Creational | Defines an interface for creating objects, but lets subclasses decide **which class to instantiate**. | A vending machine. You press a button, and it spawns the drink you asked for. | Creating different payment methods, notification dispatchers. |
| **Observer** | Behavioral | A **Publish-Subscribe** system where one object notifies multiple "listeners" when its state changes. | Subscribing to a YouTube channel. When a video is uploaded, you get an alert. | Event emitters, chat apps, UI rendering triggers (like Redux/Zustand state updates). |
| **Strategy** | Behavioral | Defines a family of algorithms, encapsulates each one, and makes them **interchangeable at runtime**. | Choosing how to travel: driving, walking, or biking. The destination is same, speed changes. | E-commerce discount rules, tax calculators, sorting sorting algorithms. |
| **Decorator** | Structural | Dynamically **adds behaviors** to an object without altering its original class code. | Putting a phone case and screen protector on your phone. It's still a phone, but with extra armor. | Adding logging middleware, authentication checks, or adding features to UI elements. |

---

## 📂 Next Steps in this Folder
* Read in-depth mechanics and structures of the top patterns: [DETAILED_NOTES.md](file:///f:/Practice/Design_Patterns/DETAILED_NOTES.md)
* Inspect clean before/after code recipes: [EXAMPLES.md](file:///f:/Practice/Design_Patterns/EXAMPLES.md)
* Try the refactoring challenge: [EXERCISE.md](file:///f:/Practice/Design_Patterns/EXERCISE.md)
