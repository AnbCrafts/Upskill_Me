# SOLID Principles: Before & After Code Recipes 🍳

Here are side-by-side code comparisons showing "Junior/Smelly" code vs. "Mid-Senior/SOLID" refactored code in **TypeScript**.

---

## 1. Single Responsibility Principle (SRP)

### ❌ Before (Smelly)
A single class manages user validation, saving to a database, and sending emails. If the database schema changes, OR the email provider changes, this class must be modified.

```typescript
class UserService {
  async registerUser(userData: any) {
    // 1. Validation Logic
    if (!userData.email || !userData.password) {
      throw new Error("Invalid user data");
    }

    // 2. Database Logic
    console.log(`Saving ${userData.email} to MySQL database...`);
    const dbUser = { ...userData, id: Date.now() };

    // 3. Email Notification Logic
    console.log(`Sending welcome email to ${userData.email}...`);
    const emailBody = `Welcome to our platform, ${userData.email}!`;
    // Simulated SMTP transport
    return dbUser;
  }
}
```

###  After (SRP Compliant)
We split the tasks into three distinct classes. Each class has only **one** reason to change.

```typescript
// 1. Validation Logic (or can be done inside User entity)
class UserValidator {
  static validate(userData: any): boolean {
    return !!(userData.email && userData.password);
  }
}

// 2. Database Logic (Repository)
class UserRepository {
  async save(userData: any) {
    console.log(`Saving ${userData.email} to MySQL database...`);
    return { ...userData, id: Date.now() };
  }
}

// 3. Email Notification Logic (Email Service)
class EmailService {
  async sendWelcomeEmail(email: string) {
    console.log(`Sending welcome email to ${email}...`);
  }
}

// 4. Coordinator Service (High-level business logic flow)
class UserService {
  private repository = new UserRepository();
  private emailService = new EmailService();

  async registerUser(userData: any) {
    if (!UserValidator.validate(userData)) {
      throw new Error("Invalid user data");
    }

    const savedUser = await this.repository.save(userData);
    await this.emailService.sendWelcomeEmail(savedUser.email);
    return savedUser;
  }
}
```

---

## 2. Open-Closed Principle (OCP)

### ❌ Before (Smelly)
Every time you add a new payment method, you must modify the `processPayment` method. This violates OCP because the class is open to modification.

```typescript
class PaymentProcessor {
  processPayment(method: string, amount: number) {
    if (method === "stripe") {
      console.log(`Processing Stripe payment of $${amount}`);
    } else if (method === "paypal") {
      console.log(`Processing PayPal payment of $${amount}`);
    } else if (method === "applepay") {
      console.log(`Processing Apple Pay payment of $${amount}`);
    } else {
      throw new Error("Unsupported payment method");
    }
  }
}
```

###  After (OCP Compliant)
We create a `PaymentMethod` interface. Adding a new payment method (like Bitcoin) only requires creating a **new class**, without modifying the existing `PaymentProcessor`.

```typescript
interface PaymentMethod {
  pay(amount: number): void;
}

// 1. Concrete methods (Extensions)
class StripePayment implements PaymentMethod {
  pay(amount: number) {
    console.log(`Processing Stripe payment of $${amount}`);
  }
}

class PaypalPayment implements PaymentMethod {
  pay(amount: number) {
    console.log(`Processing PayPal payment of $${amount}`);
  }
}

class ApplePayPayment implements PaymentMethod {
  pay(amount: number) {
    console.log(`Processing Apple Pay payment of $${amount}`);
  }
}

// 2. Closed-for-modification processor
class PaymentProcessor {
  processPayment(paymentMethod: PaymentMethod, amount: number) {
    // The processor doesn't care WHAT payment method it is,
    // as long as it has a .pay() method.
    paymentMethod.pay(amount);
  }
}
```

---

## 3. Liskov Substitution Principle (LSP)

### ❌ Before (Smelly)
An `Admin` and a `Guest` both inherit from `User`. However, a Guest does not have an access token and cannot change settings. Throwing an error inside `Guest` breaks substitution, because the application expects all `User` instances to work.

```typescript
class User {
  getAccessToken(): string {
    return "some-token-123";
  }

  changeSettings() {
    console.log("Settings updated!");
  }
}

class Admin extends User {}

class Guest extends User {
  getAccessToken(): string {
    // Guest doesn't have a token!
    throw new Error("Guests have no access tokens!");
  }

  changeSettings() {
    // Guests can't do this either!
    throw new Error("Access Denied!");
  }
}
```

###  After (LSP Compliant)
Instead of forcing inheritance, we restructure our interfaces so that only users who *actually* have accounts inherit the base account capabilities.

```typescript
interface User {
  id: string;
}

// Interface for registered users who can log in and change settings
interface AuthenticatedUser extends User {
  getAccessToken(): string;
  changeSettings(): void;
}

class Admin implements AuthenticatedUser {
  id = "admin-1";
  getAccessToken() { return "admin-token-123"; }
  changeSettings() { console.log("Admin changed settings!"); }
}

class Guest implements User {
  id = "guest-1";
  // Guest does not implement AuthenticatedUser, so it isn't forced to 
  // implement getAccessToken or changeSettings. No unexpected errors!
}
```

---

## 4. Interface Segregation Principle (ISP)

### ❌ Before (Smelly)
A single fat interface forces a simple `BasicTextEditor` class to implement standard print and export-to-PDF methods it doesn't support, forcing the developer to write placeholder functions.

```typescript
interface DocumentHandler {
  read(): string;
  write(content: string): void;
  print(): void;
  exportToPdf(): void;
}

class BasicTextEditor implements DocumentHandler {
  private content = "";

  read() { return this.content; }
  write(content: string) { this.content = content; }

  // Forced to implement, but does nothing
  print() {
    throw new Error("Printing not supported!");
  }

  exportToPdf() {
    throw new Error("PDF Export not supported!");
  }
}
```

###  After (ISP Compliant)
We split the interface into smaller, single-purpose roles. Classes only implement what they actually use.

```typescript
interface Readable {
  read(): string;
}

interface Writable {
  write(content: string): void;
}

interface Printable {
  print(): void;
}

interface PdfExportable {
  exportToPdf(): void;
}

// Basic editor only reads and writes
class BasicTextEditor implements Readable, Writable {
  private content = "";
  read() { return this.content; }
  write(content: string) { this.content = content; }
}

// Pro editor supports all operations
class ProTextEditor implements Readable, Writable, Printable, PdfExportable {
  private content = "";
  read() { return this.content; }
  write(content: string) { this.content = content; }
  print() { console.log("Printing document..."); }
  exportToPdf() { console.log("Exporting to PDF..."); }
}
```

---

## 5. Dependency Inversion Principle (DIP)

### ❌ Before (Smelly)
The high-level `NotificationManager` is hardcoded to depend directly on the concrete `SmtpEmailSender` class. You cannot easily switch to SendGrid, SMS, or mock the email sender during automated tests.

```typescript
class SmtpEmailSender {
  sendEmail(to: string, subject: string, body: string) {
    console.log(`Sending email using raw SMTP to ${to}...`);
  }
}

class NotificationManager {
  // Hardcoded dependency (using 'new' inside constructor)
  private emailSender = new SmtpEmailSender();

  sendNotification(recipient: string, message: string) {
    this.emailSender.sendEmail(recipient, "System Alert", message);
  }
}
```

###  After (DIP Compliant)
We invert the relationship by introducing a `MessageSender` interface. `NotificationManager` now depends on the **interface** (abstraction), and the implementation is injected.

```typescript
interface MessageSender {
  sendMessage(to: string, body: string): void;
}

// Concrete Implementations
class SmtpEmailSender implements MessageSender {
  sendMessage(to: string, body: string) {
    console.log(`Sending email using SMTP to ${to}: ${body}`);
  }
}

class TwilioSmsSender implements MessageSender {
  sendMessage(to: string, body: string) {
    console.log(`Sending SMS using Twilio to ${to}: ${body}`);
  }
}

// High-level Module (DIP Compliant)
class NotificationManager {
  // Depends on abstraction (MessageSender)
  constructor(private sender: MessageSender) {}

  sendNotification(recipient: string, message: string) {
    // No 'new' keyword inside. Fully decoupled!
    this.sender.sendMessage(recipient, message);
  }
}

// How to use it:
const emailManager = new NotificationManager(new SmtpEmailSender());
const smsManager = new NotificationManager(new TwilioSmsSender());
```

---

## 🔗 Next Step
Ready to test your skills? Move on to [EXERCISE.md](file:///f:/Practice/SOLID_Principles/EXERCISE.md)!
