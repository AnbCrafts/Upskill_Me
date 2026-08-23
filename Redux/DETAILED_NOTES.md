# Redux Toolkit: Detailed Study Notes 📚

To build a solid practical understanding of Redux Toolkit (RTK), we must break down how synchronous state updates work and how asynchronous database/API calls are managed.

---

## 1. The Redux Data Flow Loop

```
  ┌──────────────────────────────────────────────────────────┐
  │                                                          │
  ▼                                                          │
┌──────────────┐     dispatch(action)     ┌──────────────┐   │
│ UI Component │ ───────────────────────► │    Store     │   │
└──────────────┘                          │  (Reducers)  │   │
  ▲                                       └──────┬───────┘   │
  │                                              │           │
  │               re-render (selector)           │           │
  └──────────────────────────────────────────────┘           │
                                                             │
                  Asynchronous API Call                      │
                  (createAsyncThunk) ────────────────────────┘
```

---

## 2. Anatomy of a Slice (`createSlice`)
A Slice represents a single feature or file in your state (e.g., `themeSlice.ts`). It groups the initial data and the reducer functions that modify it.

* **Synchronous Reducers:** Handlers that don't need API calls. They mutate the state instantly.
* **Mutating State Safely:** Under the hood, RTK uses a library called **Immer**. This means you don't have to write complex destructuring like `return { ...state, items: [...state.items, newItem] }`. You can simply write: `state.items.push(newItem)`. Immer intercepts this and returns a safe, immutable update!

```typescript
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const themeSlice = createSlice({
  name: "theme",
  initialState: { mode: "light" },
  reducers: {
    // Action name: toggleTheme
    toggleTheme(state) {
      state.mode = state.mode === "light" ? "dark" : "light";
    },
    // Action name: setCustomTheme (receives payload data)
    setCustomTheme(state, action: PayloadAction<string>) {
      state.mode = action.payload;
    }
  }
});

export const { toggleTheme, setCustomTheme } = themeSlice.actions;
export default themeSlice.reducer;
```

---

## 3. Asynchronous API Logic (`createAsyncThunk`)
In Context API, you handle loading, success, and error states manually inside try/catch blocks. In Redux, async actions are decoupled using **`createAsyncThunk`**.

### ⚙️ How it works:
1. You declare the thunk by passing a key name (`"feature/actionName"`) and an async fetch function.
2. The thunk automatically generates 3 actions matching the promise status:
   * **`pending`**: Fired when the API call starts (ideal for setting `loading = true`).
   * **`fulfilled`**: Fired when the API call succeeds (ideal for setting `data = payload` and `loading = false`).
   * **`rejected`**: Fired when the API call fails (ideal for setting `error = message` and `loading = false`).
3. You listen to these thunk actions inside the **`extraReducers`** block of your slice.

---

## 4. Connecting Redux to React Components

### 🎣 useSelector (Reading State)
Extracts specific fields from the global store.
```typescript
const count = useSelector((state: RootState) => state.counter.value);
```
* **Performance Note:** If another slice (e.g., `themeState`) updates, this component **will not** re-render because it is only watching `state.counter.value`. This solves the Context API re-render problem.

### 🎣 useDispatch (Updating State)
Obtains the dispatcher and triggers actions.
```typescript
const dispatch = useDispatch();

// Sync Action:
dispatch(toggleTheme());

// Async Action (API Fetch):
dispatch(fetchUsers());
```

---

## 🔗 Next Steps
* See a complete React + TypeScript template implementing a User API fetch store: [EXAMPLES.md](file:///f:/Practice/Redux/EXAMPLES.md)
* Implement a shopping cart reducer state: [EXERCISE.md](file:///f:/Practice/Redux/EXERCISE.md)
