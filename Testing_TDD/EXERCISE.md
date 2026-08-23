# Testing & TDD: Practice Challenge 🏋️‍♂️

In this exercise, you will practice the **TDD (Test-Driven Development)** cycle by building a **Password Validator** module.

---

## 🎯 The Requirement (Requirements Document)
You need to create a class `PasswordValidator` with a method `validate(password: string): boolean`. 

The validation rules are:
1. **Rule 1:** Must be at least **8 characters** long.
2. **Rule 2:** Must contain at least **one number** (`0-9`).
3. **Rule 3:** Must contain at least **one special character** (e.g., `!`, `@`, `#`, `$`, `%`, etc.).

---

## 🏃‍♂️ The TDD Challenge Steps

### 🔴 Step 1: Write the tests first
Create a test file `passwordValidator.test.ts`. Before writing *any* logic for the validator, write test cases that assert:
* A valid password passes.
* A password under 8 characters fails.
* A password with no numbers fails.
* A password with no special characters fails.

If you run your test runner now, the tests should **fail (RED)** because `PasswordValidator` does not exist yet.

### 🟢 Step 2: Write the simplest code to pass
Create `passwordValidator.ts` and write just enough code to make the tests **pass (GREEN)**.

### 🔵 Step 3: Refactor
Clean up your implementation, optimize regex matching, or adjust variables. Make sure your tests stay **green (GREEN)** during refactoring.

---

## 💡 Reveal the TDD Solution

<details>
<summary><b>👉 Click here to reveal the Test code and Validator implementation</b></summary>

### 1. The Test Code (`passwordValidator.test.ts`)
```typescript
import { PasswordValidator } from "./passwordValidator";

describe("PasswordValidator.validate", () => {
  let validator: PasswordValidator;

  beforeEach(() => {
    validator = new PasswordValidator();
  });

  test("should return true for a valid password", () => {
    expect(validator.validate("Abc12345!")).toBe(true);
  });

  test("should return false for passwords shorter than 8 characters", () => {
    expect(validator.validate("Ab1!")).toBe(false);
  });

  test("should return false for passwords missing numbers", () => {
    expect(validator.validate("Abcdefgh!")).toBe(false);
  });

  test("should return false for passwords missing special characters", () => {
    expect(validator.validate("Abc123456")).toBe(false);
  });
});
```

### 2. The Implementation Code (`passwordValidator.ts`)
```typescript
export class PasswordValidator {
  validate(password: string): boolean {
    // Rule 1: Min length 8
    if (password.length < 8) {
      return false;
    }

    // Rule 2: Contains at least one number
    const hasNumber = /\d/.test(password);
    if (!hasNumber) {
      return false;
    }

    // Rule 3: Contains at least one special character
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    if (!hasSpecialChar) {
      return false;
    }

    return true;
  }
}
```
</details>
