# SOLID Principles: Refactoring Challenge 🏋️‍♂️

Below is a typical "Junior Developer" implementation of an **E-Commerce Order Processor**. It is hard to test, hard to extend, and violates multiple SOLID principles. 

Your goal is to refactor it into clean, modular, and maintainable **TypeScript** code.

---

## ❌ The Bad Code (Violates SRP, OCP, and DIP)

Copy this code or examine it. Identify all the SOLID violations:

```typescript
class OrderProcessor {
  process(order: any) {
    // 1. Validation Logic
    if (order.items.length === 0) {
      throw new Error("Order must contain at least one item.");
    }

    // 2. Price Calculation (with hardcoded discount tiers)
    let total = 0;
    for (const item of order.items) {
      total += item.price * item.quantity;
    }
    if (order.customerType === "VIP") {
      total = total * 0.8; // 20% discount for VIPs
    } else if (order.customerType === "Regular") {
      total = total * 0.95; // 5% discount for Regulars
    }

    // 3. Payment Processing (Hardcoded Stripe API call)
    console.log(`Charging $${total} using Stripe API...`);
    const isPaymentSuccessful = true; // Simulated Stripe response

    if (!isPaymentSuccessful) {
      throw new Error("Payment failed.");
    }

    // 4. Database Persistence (Hardcoded MySQL connection)
    console.log(`Connecting to MySQL database...`);
    console.log(`Saving order ${order.id} with total $${total} to MySQL...`);

    // 5. Send Confirmation Email (Hardcoded SMTP transport)
    console.log(`Connecting to SMTP server...`);
    console.log(`Sending email to ${order.customerEmail}: "Your order is confirmed!"`);
  }
}
```

---

## 🎯 Your Task
Refactor `OrderProcessor` to follow:
1. **Single Responsibility Principle (SRP):** Split validation, pricing, payment, database saving, and notifications into separate classes.
2. **Open-Closed Principle (OCP):** Make it easy to add new customer discount tiers (e.g., "SuperVIP") without editing the existing pricing logic.
3. **Dependency Inversion Principle (DIP):** Invert dependencies so that `OrderProcessor` depends on interfaces for payment, saving orders, and notifications, allowing you to easily swap Stripe with PayPal or MySQL with MongoDB.

---

## 💡 Stuck? Reveal the Solution!

<details>
<summary><b>👉 Click here to reveal the Senior Developer Solution and Explanation</b></summary>

### 🛠️ Refactored SOLID Solution (TypeScript)

```typescript
// ==========================================
// 1. DOMAIN MODELS & INTERFACES
// ==========================================

export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  customerEmail: string;
  customerType: string;
  items: OrderItem[];
}

// ==========================================
// 2. ABSTRACTIONS (Interfaces/Contracts)
// ==========================================

export interface DiscountStrategy {
  applyDiscount(amount: number): number;
}

export interface PaymentGateway {
  charge(amount: number): boolean;
}

export interface OrderRepository {
  save(order: Order, total: number): void;
}

export interface NotificationService {
  sendConfirmation(email: string): void;
}

// ==========================================
// 3. IMPLEMENTATIONS (Concrete Classes)
// ==========================================

// --- OCP Compliant Discount Strategies ---
export class VipDiscount implements DiscountStrategy {
  applyDiscount(amount: number): number { return amount * 0.8; }
}

export class RegularDiscount implements DiscountStrategy {
  applyDiscount(amount: number): number { return amount * 0.95; }
}

export class NoDiscount implements DiscountStrategy {
  applyDiscount(amount: number): number { return amount; }
}

// --- Discount Factory to resolve discount types ---
export class DiscountFactory {
  static getStrategy(customerType: string): DiscountStrategy {
    switch (customerType) {
      case "VIP": return new VipDiscount();
      case "Regular": return new RegularDiscount();
      default: return new NoDiscount();
    }
  }
}

// --- Payment Implementations ---
export class StripePaymentGateway implements PaymentGateway {
  charge(amount: number): boolean {
    console.log(`Charging $${amount} using Stripe API...`);
    return true; // Success
  }
}

// --- Database Implementations ---
export class MySqlOrderRepository implements OrderRepository {
  save(order: Order, total: number): void {
    console.log(`Saving order ${order.id} with total $${total} to MySQL...`);
  }
}

// --- Notification Implementations ---
export class EmailNotificationService implements NotificationService {
  sendConfirmation(email: string): void {
    console.log(`Sending email to ${email}: "Your order is confirmed!"`);
  }
}

// ==========================================
// 4. THE REFACTORED ORDER PROCESSOR
// ==========================================

export class OrderProcessor {
  // DIP: Injecting abstractions instead of instantiating details inside
  constructor(
    private paymentGateway: PaymentGateway,
    private orderRepository: OrderRepository,
    private notificationService: NotificationService
  ) {}

  process(order: Order) {
    // SRP: Validation logic can be isolated
    this.validate(order);

    // SRP & OCP: Calculate price using discount strategies
    const subtotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountStrategy = DiscountFactory.getStrategy(order.customerType);
    const total = discountStrategy.applyDiscount(subtotal);

    // DIP & SRP: Process payment
    const paymentSuccess = this.paymentGateway.charge(total);
    if (!paymentSuccess) {
      throw new Error("Payment failed.");
    }

    // DIP & SRP: Save to database
    this.orderRepository.save(order, total);

    // DIP & SRP: Notify user
    this.notificationService.sendConfirmation(order.customerEmail);
  }

  private validate(order: Order) {
    if (order.items.length === 0) {
      throw new Error("Order must contain at least one item.");
    }
  }
}
```

### 🧠 Why this is a "Master Stroke" Solution:
1. **SRP:** If MySQL database details change, only `MySqlOrderRepository` changes. If SMTP servers change, only `EmailNotificationService` changes. The core business rules of `OrderProcessor` remain untouched.
2. **OCP:** If you want to add a `"SuperVIP"` tier (e.g., 30% discount), you just write a `SuperVipDiscount` class and add it to `DiscountFactory`. You do not have to touch or risk breaking `OrderProcessor`.
3. **DIP:** You can test this entire `process` method without internet access or database access by passing "mock" implementations of `PaymentGateway`, `OrderRepository`, and `NotificationService` in your unit tests.
</details>
