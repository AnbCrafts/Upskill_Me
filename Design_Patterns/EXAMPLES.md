# Design Patterns in Action: TypeScript Examples 🛠️

Below are clean, commented implementations of the top design patterns using **TypeScript**.

---

## 1. Singleton: Database Connection Logger

Ensures that there is only one central logging instance in our application to coordinate log files.

```typescript
class Logger {
  private static instance: Logger | null = null;
  private logHistory: string[] = [];

  // Private constructor prevents external 'new Logger()'
  private constructor() {}

  // Central access point
  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  public log(message: string): void {
    const timestamp = new Date().toISOString();
    const formattedLog = `[${timestamp}] ${message}`;
    this.logHistory.push(formattedLog);
    console.log(formattedLog);
  }

  public getLogs(): string[] {
    return this.logHistory;
  }
}

// ==========================================
// How to use it:
// ==========================================
const logger1 = Logger.getInstance();
const logger2 = Logger.getInstance();

logger1.log("Server started running on port 3000.");
logger2.log("Database connection successful.");

console.log(logger1 === logger2); // true (Both point to the exact same instance!)
```

---

## 2. Factory: Notification Dispatcher

Abstracts the instantiation of different communication protocols.

```typescript
interface NotificationChannel {
  send(recipient: string, message: string): void;
}

// Concrete Products
class EmailChannel implements NotificationChannel {
  send(recipient: string, message: string) {
    console.log(`Email sent to ${recipient}: "${message}"`);
  }
}

class SmsChannel implements NotificationChannel {
  send(recipient: string, message: string) {
    console.log(`SMS sent to ${recipient}: "${message}"`);
  }
}

// The Factory Class
class NotificationFactory {
  static createChannel(type: "email" | "sms"): NotificationChannel {
    if (type === "email") {
      return new EmailChannel();
    } else if (type === "sms") {
      return new SmsChannel();
    }
    throw new Error("Unsupported notification type.");
  }
}

// ==========================================
// How to use it:
// ==========================================
const notifier = NotificationFactory.createChannel("email");
notifier.send("user@example.com", "Welcome to our system!"); // Decoupled!
```

---

## 3. Observer: Simple State Store

Allows components to listen to changes in a centralized state (the backbone of modern frameworks).

```typescript
interface Observer {
  update(state: any): void;
}

class Store {
  private state: any = {};
  private observers: Observer[] = [];

  // Subscribe a listener
  subscribe(observer: Observer): void {
    this.observers.push(observer);
  }

  // Unsubscribe a listener
  unsubscribe(observer: Observer): void {
    this.observers = this.observers.filter((obs) => obs !== observer);
  }

  // Mutate state and notify everyone
  setState(newState: any): void {
    this.state = { ...this.state, ...newState };
    this.notifyAll();
  }

  getState(): any {
    return this.state;
  }

  private notifyAll(): void {
    for (const observer of this.observers) {
      observer.update(this.state);
    }
  }
}

// Concrete Observer (UI Component)
class UiComponent implements Observer {
  constructor(private name: string) {}

  update(state: any) {
    console.log(`[Component ${this.name}] rendered with new state:`, state);
  }
}

// ==========================================
// How to use it:
// ==========================================
const store = new Store();
const navbar = new UiComponent("Navbar");
const dashboard = new UiComponent("Dashboard");

store.subscribe(navbar);
store.subscribe(dashboard);

store.setState({ theme: "dark" }); // Triggers render update logs for both components!
```

---

## 4. Strategy: Dynamic Shipping Calculator

Changes the shipping cost calculation algorithm at runtime based on user preference.

```typescript
interface ShippingStrategy {
  calculate(weight: number): number;
}

// Concrete Strategies
class GroundShipping implements ShippingStrategy {
  calculate(weight: number): number { return weight * 1.5; } // $1.5 per kg
}

class AirShipping implements ShippingStrategy {
  calculate(weight: number): number { return weight * 5.0; } // $5.0 per kg
}

class SeaShipping implements ShippingStrategy {
  calculate(weight: number): number { return weight * 0.8; } // $0.8 per kg
}

// Context Class
class ShippingCalculator {
  // Store reference to the strategy interface
  constructor(private strategy: ShippingStrategy) {}

  // Swap strategy dynamically
  setStrategy(newStrategy: ShippingStrategy): void {
    this.strategy = newStrategy;
  }

  calculateCost(weight: number): number {
    return this.strategy.calculate(weight);
  }
}

// ==========================================
// How to use it:
// ==========================================
const calculator = new ShippingCalculator(new GroundShipping());
console.log(`Ground Cost: $${calculator.calculateCost(10)}`); // $15

// User switches option in dropdown to Air:
calculator.setStrategy(new AirShipping());
console.log(`Air Cost: $${calculator.calculateCost(10)}`); // $50
```
