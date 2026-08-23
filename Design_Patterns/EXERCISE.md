# Design Patterns: Practice Challenge 🏋️‍♂️

In this exercise, you will implement the **Strategy Pattern** to build a clean, modular **Tax Calculator** that handles different tax rules for different countries.

---

## ❌ The Bad Code (The Non-Pattern Anti-Pattern)
Without design patterns, developers usually end up writing nested `if-else` blocks inside their calculation controllers. This violates the **Open-Closed Principle (OCP)** because you must modify this file every time a new country is supported.

```typescript
class Invoice {
  calculateTax(country: string, subtotal: number): number {
    if (country === "US") {
      return subtotal * 0.08; // 8% sales tax
    } else if (country === "EU") {
      return subtotal * 0.20; // 20% VAT
    } else if (country === "UK") {
      return subtotal * 0.175; // 17.5% UK tax
    } else {
      return 0; // Tax-free
    }
  }
}
```

---

## 🎯 Your Task
Refactor this system using the **Strategy Pattern** in TypeScript:
1. Define a `TaxStrategy` interface that has a `calculate(amount: number): number` method.
2. Create concrete strategy classes: `UsTaxStrategy`, `EuTaxStrategy`, and `UkTaxStrategy`.
3. Create an `Invoice` (or `TaxCalculator`) context class that stores the strategy and executes the calculation.
4. Verify that you can switch strategies on your invoice at runtime.

---

## 💡 Reveal the Design Pattern Solution

<details>
<summary><b>👉 Click here to reveal the Strategy Pattern Solution</b></summary>

### 🛠️ Refactored Strategy Pattern Solution (TypeScript)

```typescript
// 1. Define the Strategy interface
export interface TaxStrategy {
  calculate(amount: number): number;
}

// 2. Concrete Strategy implementations
export class UsTaxStrategy implements TaxStrategy {
  calculate(amount: number): number {
    return amount * 0.08; // 8% tax
  }
}

export class EuTaxStrategy implements TaxStrategy {
  calculate(amount: number): number {
    return amount * 0.20; // 20% VAT
  }
}

export class UkTaxStrategy implements TaxStrategy {
  calculate(amount: number): number {
    return amount * 0.175; // 17.5% UK tax
  }
}

export class ZeroTaxStrategy implements TaxStrategy {
  calculate(amount: number): number {
    return 0; // Tax-free
  }
}

// 3. Context class (The Invoice)
export class Invoice {
  private taxStrategy: TaxStrategy;

  // We set a default strategy, or require one in constructor
  constructor(taxStrategy: TaxStrategy = new ZeroTaxStrategy()) {
    this.taxStrategy = taxStrategy;
  }

  // Allow switching strategy dynamically at runtime
  setTaxStrategy(strategy: TaxStrategy): void {
    this.taxStrategy = strategy;
  }

  calculateTotal(subtotal: number): number {
    const tax = this.taxStrategy.calculate(subtotal);
    return subtotal + tax;
  }
}

// ==========================================
// How to run this:
// ==========================================
const myInvoice = new Invoice();

// US Checkout
myInvoice.setTaxStrategy(new UsTaxStrategy());
console.log(`US Total: $${myInvoice.calculateTotal(100)}`); // $108

// EU Checkout
myInvoice.setTaxStrategy(new EuTaxStrategy());
console.log(`EU Total: €${myInvoice.calculateTotal(100)}`); // €120
```
</details>
