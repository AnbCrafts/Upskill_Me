# Testing & Test-Driven Development (TDD) Cheat Sheet 🧪

Automated testing ensures your code behaves exactly as expected, doesn't break when refactored, and acts as living documentation.

---

## ⚡ The Testing Pyramid & Terminology

| Test Type | Scope | Execution Speed | Cost/Complexity | Tools |
| :--- | :--- | :--- | :--- | :--- |
| **Unit Test** | Isolated functions, classes, or hooks. | 🏎️ Extremely Fast | 💰 Low | Jest, Vitest, Mocha |
| **Integration Test** | How multiple modules interact (e.g. API router + database service). | 🚗 Moderate | 💰 Medium | Supertest, Jest |
| **End-to-End (E2E)** | Full browser flows (user login, checkout, clicking buttons). | 🐌 Slow | 💰 High | Cypress, Playwright |

---

## 🔄 The TDD Workflow: Red-Green-Refactor
Test-Driven Development is a practice where you write tests **before** writing the actual code.

```
       ┌────────────────────────┐
       │   1. WRITE A TEST      │ (RED) - The test fails because
       │  (Fails initially)    │         no implementation exists.
       └───────────┬────────────┘
                   │
                   ▼
       ┌────────────────────────┐
       │ 2. WRITE MINIMAL CODE  │ (GREEN) - Write just enough code
       │   (Make the test pass) │           to make the test succeed.
       └───────────┬────────────┘
                   │
                   ▼
       ┌────────────────────────┐
       │  3. REFACTOR CODE      │ (BLUE) - Clean up style, duplicates,
       │ (Improve code quality) │          and speed. Tests stay green!
       └────────────────────────┘
```

---

## 💡 Mocking Terminology (Double Agents)
* **Stub:** Returns fake data immediately (e.g., always returns `{ status: 200 }`).
* **Spy:** Records details about how a function was called (e.g., was it called with `"admin@example.com"`? How many times?).
* **Mock:** A fake object configured with pre-programmed expectations (e.g., mock a database connection to simulate queries without hits).

---

## 📂 Next Steps in this Folder
* Learn testing design patterns, mocks, stubs, and assertions: [DETAILED_NOTES.md](file:///f:/Practice/Testing_TDD/DETAILED_NOTES.md)
* Look at code examples of Unit testing, Mocking APIs, and Endpoint testing: [EXAMPLES.md](file:///f:/Practice/Testing_TDD/EXAMPLES.md)
* Try the TDD coding challenge: [EXERCISE.md](file:///f:/Practice/Testing_TDD/EXERCISE.md)
