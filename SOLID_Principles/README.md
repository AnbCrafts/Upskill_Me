# SOLID Principles Cheat Sheet 🚀

SOLID is a set of five design principles that help you write clean, maintainable, and scalable code. Since you are moving from JavaScript to **TypeScript**, TS is the perfect language to learn these because its type system and `interface` structures make SOLID principles incredibly clear and visual.

---

## ⚡ The SOLID TL;DR (Quick-Reference)

| Principle | Meaning in Plain English | Non-Technical Metaphor | Junior Code Smell | Senior Code Fix |
| :--- | :--- | :--- | :--- | :--- |
| **S**RP | One class should do **only one** job. | A dedicated chef's knife (not a Swiss Army knife). | A single file handling auth, database queries, and sending emails. | Split into distinct service, repository, and notification classes. |
| **O**CP | Add new features by **extending** code, not modifying existing code. | Adding a new lens to a camera instead of breaking open the camera body. | Giant `switch` or `if-else` blocks that grow every time a new option is added. | Use Polymorphism or Interfaces to inject custom behaviors. |
| **L**SP | Subclasses must be **fully compatible** with their parent classes. | Replacing a remote control's AAA battery with another brand without breaking the remote. | A subclass throwing an error for a method inherited from the parent. | Design cleaner inheritance trees; prefer composition over inheritance. |
| **I**SP | Keep interfaces **small and focused**. Don't force code to depend on things it doesn't use. | A single-button light switch instead of a dashboard with 50 unused buttons. | An interface requiring 15 methods, forcing small classes to implement empty stubs. | Split into small, specialized interfaces (e.g., `Printer`, `Scanner`). |
| **D**CP | Code to **interfaces**, not concrete implementations. | Plugs and outlets. The wall outlet doesn't care what brand of charger you plug in, as long as it fits. | Instantiating dependencies directly inside a class using the `new` keyword. | Pass dependencies into the constructor via interfaces (**Dependency Injection**). |

---

## 💡 Quick Rules of Thumb (Mental Shortcuts)

* **SRP:** "Does this class have more than one reason to change? If yes, split it."
* **OCP:** "If I need to add a new option (e.g., a new payment method), do I have to edit existing files? If yes, use interfaces."
* **LSP:** "If I substitute a parent class instance with a subclass instance, will it throw unexpected errors? If yes, the inheritance is broken."
* **ISP:** "Am I implementing a method only to leave it empty or throw a 'Not Implemented' error? If yes, split the interface."
* **DIP:** "Is my class directly instantiating another class with `new`? If yes, inject it via an interface instead."

---

## 📂 Next Steps in this Folder
* Read [DETAILED_NOTES.md](file:///f:/Practice/SOLID_Principles/DETAILED_NOTES.md) for the deep concepts and real-world analogies.
* Check [EXAMPLES.md](file:///f:/Practice/SOLID_Principles/EXAMPLES.md) for side-by-side Before-and-After code templates.
* Try [EXERCISE.md](file:///f:/Practice/SOLID_Principles/EXERCISE.md) to practice refactoring an actual codebase!
