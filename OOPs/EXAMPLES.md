# OOP in Action: Backend & Frontend Examples 🛠️

Below are complete, production-ready implementations of the top backend and frontend OOP use cases using **TypeScript**.

---

## 🖥️ Backend Example: Custom API Error Class (`ApiError`)

In Node/Express, managing errors procedurally (passing custom status codes and strings around) gets messy. This class extends JavaScript's native `Error` to enforce structured responses.

```typescript
export class ApiError extends Error {
  public statusCode: number;
  public errors: any[];
  public success: boolean;

  constructor(
    statusCode: number,
    message: string = "Something went wrong",
    errors: any[] = [],
    stack: string = ""
  ) {
    super(message); // Call the native Error constructor
    this.statusCode = statusCode;
    this.errors = errors;
    this.success = false;

    if (stack) {
      this.stack = stack;
    } else {
      // Capture the exact file line where the error occurred
      Error.captureStackTrace(this, this.constructor);
    }
  }

  // Static helper methods for common errors
  static badRequest(msg: string, errors: any[] = []) {
    return new ApiError(400, msg, errors);
  }

  static unauthorized(msg: string = "Unauthorized Access") {
    return new ApiError(401, msg);
  }

  static notFound(msg: string = "Resource Not Found") {
    return new ApiError(404, msg);
  }

  static internal(msg: string = "Internal Server Error") {
    return new ApiError(500, msg);
  }
}

// ==========================================
// How to use it in Express:
// ==========================================

// 1. Inside a Route Controller:
const getUserProfile = async (req: any, res: any, next: any) => {
  try {
    const user = await db.findUser(req.params.id);
    if (!user) {
      // Throwing our custom class error!
      throw ApiError.notFound("User profile not found in our records.");
    }
    res.json(user);
  } catch (error) {
    next(error); // Express passes it to our error handler middleware
  }
};

// 2. Global Error Handling Middleware (Express):
const errorHandler = (err: any, req: any, res: any, next: any) => {
  if (err instanceof ApiError) {
    // If it's our custom API Error, send our clean schema
    return res.status(err.statusCode).json({
      success: err.success,
      message: err.message,
      errors: err.errors,
      stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  }

  // Generic fallback error (e.g., unexpected code crashes)
  return res.status(500).json({
    success: false,
    message: "An unexpected error occurred.",
  });
};
```

---

## 🎨 Frontend Example 1: Axios/Fetch Client Wrapper (`HttpClient`)

A reusable network client that handles authorization tokens, bases URLs, and standard headers.

```typescript
export class HttpClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  // Encapsulation: Storing and updating auth tokens inside the class
  setToken(token: string): void {
    this.token = token;
  }

  clearToken(): void {
    this.token = null;
  }

  // Abstraction: Common headers preparation is hidden inside this helper method
  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }
    return headers;
  }

  // Private utility for response parsing and error handling
  private async request<T>(endpoint: string, options: RequestInit): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP Error ${response.status}: ${errorText}`);
    }

    return response.json() as Promise<T>;
  }

  // Public methods exposed to components
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "GET" });
  }

  async post<T>(endpoint: string, body: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }
}

// ==========================================
// How to use it in Frontend App:
// ==========================================
const api = new HttpClient("https://api.myapp.com");

// When user logs in, store their token:
api.setToken("my-jwt-secret-token");

// Make simple, clean calls:
interface User { id: number; name: string }
const users = await api.get<User[]>("/users");
```

---

## 🎨 Frontend Example 2: Reusable Form Validator (`FormValidator`)

A class designed to track form states, apply rules, and handle error logging cleanly.

```typescript
type ValidationRules = {
  required?: boolean;
  email?: boolean;
  minLength?: number;
};

export class FormValidator {
  // Encapsulation: Form data & errors are managed inside the validator instance
  private data: Record<string, any>;
  private errors: Record<string, string> = {};

  constructor(data: Record<string, any>) {
    this.data = data;
  }

  validateField(fieldName: string, rules: ValidationRules): boolean {
    const value = this.data[fieldName];

    // Reset old error for this field
    delete this.errors[fieldName];

    // 1. Required Rule
    if (rules.required && (!value || String(value).trim() === "")) {
      this.errors[fieldName] = `${fieldName} is required.`;
      return false;
    }

    // 2. Email Rule
    if (rules.email && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        this.errors[fieldName] = `Please enter a valid email address.`;
        return false;
      }
    }

    // 3. MinLength Rule
    if (rules.minLength && value) {
      if (String(value).length < rules.minLength) {
        this.errors[fieldName] = `${fieldName} must be at least ${rules.minLength} characters.`;
        return false;
      }
    }

    return true;
  }

  // Getters to easily fetch errors
  getErrors(): Record<string, string> {
    return this.errors;
  }

  getError(fieldName: string): string | undefined {
    return this.errors[fieldName];
  }

  isValid(): boolean {
    return Object.keys(this.errors).length === 0;
  }
}

// ==========================================
// How to use it in React/HTML Form Submit:
// ==========================================
const handleFormSubmit = (event: Event, formData: any) => {
  event.preventDefault();

  const validator = new FormValidator(formData);

  // Run validation rules
  validator.validateField("username", { required: true, minLength: 3 });
  validator.validateField("email", { required: true, email: true });

  if (!validator.isValid()) {
    console.log("Validation Failed:", validator.getErrors());
    // Update component state with validator.getErrors() to render in UI
    return;
  }

  console.log("Submit Successful!", formData);
};
```
