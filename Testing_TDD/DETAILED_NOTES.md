# Testing & TDD: Conceptual Study Notes 🧠

Writing tests separates junior developers who hope their code works, from senior developers who *prove* their code works.

---

## 1. Deep Dive: The Testing Levels

### 🧪 Unit Testing (The Foundation)
* **Goal:** Test a single logical block (a function, method, or class) in total isolation.
* **Key Characteristic:** **No network calls, no database hits, no file system reading.** If the module depends on a database, that database must be stubbed or mocked.
* **Why it's great:** Runs in milliseconds. Helps pinpoint exactly which function failed.

### 🔌 Integration Testing (The Glue)
* **Goal:** Verify that different components work together correctly.
* **Common Examples:**
  * Testing if your Express router successfully triggers the Controller, which saves to a real Test Database.
  * Testing if calling an API endpoint saves a record in the database and returns a 201 status code.
* **Why it's great:** Catches bugs that unit tests miss (e.g., database schema mismatches, incorrect API paths).

### 🖥️ End-to-End (E2E) Testing (The User's View)
* **Goal:** Test the entire system from the user interface down to the database.
* **Key Characteristic:** Runs in a automated headless browser (like Chromium). It fills inputs, clicks "Submit", and checks if the screen updates.
* **Why it's great:** Highest level of confidence. Catches critical flow breakages (e.g., checkout page crashing).

---

## 2. Test Structure: The AAA Pattern
Every standard test should follow the **Arrange, Act, Assert** pattern:

```typescript
test("should calculate correct total price with tax", () => {
  // 1. ARRANGE: Set up the inputs, parameters, and objects
  const price = 100;
  const taxRate = 0.15;

  // 2. ACT: Execute the function under test
  const total = calculateTotal(price, taxRate);

  // 3. ASSERT: Verify the output matches expectations
  expect(total).toBe(115);
});
```

---

## 3. Test Setup & Teardown
When testing databases or stateful classes, you need to clean up between runs to prevent tests from bleeding into each other.

* `beforeAll()`: Runs once before all tests in the file. (e.g., open a database connection pool).
* `beforeEach()`: Runs before *every single test* in the file. (e.g., populate mock database tables).
* `afterEach()`: Runs after *every single test* in the file. (e.g., clean the mock database table).
* `afterAll()`: Runs once after all tests in the file. (e.g., disconnect database).

---

## 4. The Senior Secret: Testable Code Design
How do you write code that is easy to test? **Dependency Inversion (DIP).**

### ❌ Hard to Test (Anti-pattern)
If your class directly instantiates its dependencies, you cannot mock them.
```typescript
class ProductService {
  private db = new PostgresDatabase(); // Hardcoded!

  getProduct(id: string) {
    return this.db.query(`SELECT * FROM products WHERE id = ${id}`);
  }
}
// To test this, you MUST have Postgres running and containing data.
```

###  Easy to Test (SOLID/DIP compliant)
Inject the dependency via an interface.
```typescript
class ProductService {
  constructor(private db: Database) {} // Injected!

  getProduct(id: string) {
    return this.db.query(`SELECT * FROM products WHERE id = ${id}`);
  }
}
// In your test, you can pass a simple fake object:
// const mockDb = { query: () => ({ id: "123", name: "Laptop" }) };
// const service = new ProductService(mockDb);
```

---

## 🔗 Next Steps
* See actual testing recipes (Unit tests, mocking fetches, Express router test): [EXAMPLES.md](file:///f:/Practice/Testing_TDD/EXAMPLES.md)
* Practice TDD yourself: [EXERCISE.md](file:///f:/Practice/Testing_TDD/EXERCISE.md)
