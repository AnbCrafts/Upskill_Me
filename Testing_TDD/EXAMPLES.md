# Testing Recipes: Unit, Mocking, & API Testing 🍳

Below are complete, annotated test examples in **TypeScript** using **Jest/Vitest** syntax.

---

## 1. Unit Testing a Pure Function
Testing a simple utility function that calculates sales tax and discounts. No mocks required because it has no dependencies.

### Code under test (`calculator.ts`)
```typescript
export interface CartItem {
  price: number;
  quantity: number;
}

export function calculateCartTotal(items: CartItem[], taxRate: number, discount: number = 0): number {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalWithTax = subtotal * (1 + taxRate);
  return Number((totalWithTax - discount).toFixed(2));
}
```

### Test Code (`calculator.test.ts`)
```typescript
import { calculateCartTotal, CartItem } from "./calculator";

describe("calculateCartTotal", () => {
  test("should calculate subtotal and tax correctly with no discount", () => {
    const items: CartItem[] = [
      { price: 10, quantity: 2 }, // 20
      { price: 50, quantity: 1 }, // 50
    ]; // Subtotal = 70
    
    const result = calculateCartTotal(items, 0.1); // 10% tax -> 70 * 1.1 = 77
    expect(result).toBe(77);
  });

  test("should apply discount correctly", () => {
    const items: CartItem[] = [{ price: 100, quantity: 1 }];
    const result = calculateCartTotal(items, 0.1, 15); // (100 * 1.1) - 15 = 95
    expect(result).toBe(95);
  });

  test("should handle empty cart items", () => {
    const result = calculateCartTotal([], 0.1);
    expect(result).toBe(0);
  });
});
```

---

## 2. Unit Testing with Mocking (Decoupled APIs)
Testing a `UserService` that calls an external `NotificationService` and database. We mock the dependencies to keep the test local.

### Code under test (`userService.ts`)
```typescript
export interface Mailer {
  sendMail(to: string, message: string): Promise<boolean>;
}

export class UserService {
  constructor(private mailer: Mailer) {}

  async signup(email: string): Promise<string> {
    // In real app, save to database...
    console.log(`User ${email} created.`);

    // Send email
    const emailSent = await this.mailer.sendMail(email, "Welcome to our app!");
    if (!emailSent) {
      throw new Error("Failed to send welcome notification.");
    }

    return "Success";
  }
}
```

### Test Code (`userService.test.ts`)
```typescript
import { UserService, Mailer } from "./userService";

describe("UserService.signup", () => {
  let mockMailer: Mailer;
  let userService: UserService;

  beforeEach(() => {
    // 1. Create a mocked Mailer object
    mockMailer = {
      sendMail: jest.fn().mockResolvedValue(true) // Returns Promise<true> automatically
    };

    // 2. Inject the mock mailer into UserService
    userService = new UserService(mockMailer);
  });

  test("should sign up user and call sendMail with correct parameters", async () => {
    const result = await userService.signup("test@example.com");

    expect(result).toBe("Success");
    
    // Assert that the mailer method was actually called with the correct data
    expect(mockMailer.sendMail).toHaveBeenCalledTimes(1);
    expect(mockMailer.sendMail).toHaveBeenCalledWith("test@example.com", "Welcome to our app!");
  });

  test("should throw error if mailer fails", async () => {
    // Force the mock to return false (simulate failure)
    (mockMailer.sendMail as jest.Mock).mockResolvedValue(false);

    await expect(userService.signup("bad@example.com")).rejects.toThrow(
      "Failed to send welcome notification."
    );
  });
});
```

---

## 3. Integration Testing Express APIs (`supertest`)
Testing your actual Express server routes. This hits endpoints, runs middlewares, and tests routing.

### Code under test (`server.ts`)
```typescript
import express from "express";

export const app = express();
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "OK", database: "connected" });
});
```

### Test Code (`server.test.ts`)
```typescript
import request from "supertest";
import { app } from "./server";

describe("GET /api/health", () => {
  test("should return status 200 and connected status json", async () => {
    const response = await request(app)
      .get("/api/health")
      .expect("Content-Type", /json/)
      .expect(200);

    expect(response.body).toEqual({
      status: "OK",
      database: "connected",
    });
  });
});
```

---

## 🔗 Next Step
Try writing tests for a complex system using TDD guidelines in [EXERCISE.md](file:///f:/Practice/Testing_TDD/EXERCISE.md)!
