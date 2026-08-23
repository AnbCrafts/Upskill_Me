# Redux Toolkit in Action: TypeScript React Setup 🛠️

Below is a complete, production-grade template implementing an **Asynchronous User API Fetcher** using Redux Toolkit (RTK) and React.

---

## 1. The Slice & Async Thunk (`userSlice.ts`)

Defines the API call, state interface, sync actions, and extraReducers.

```typescript
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";

// User type definition
export interface User {
  id: number;
  name: string;
  email: string;
}

// 1. Define State Interface
interface UserState {
  users: User[];
  loading: boolean;
  error: string | null;
}

// Initial State
const initialState: UserState = {
  users: [],
  loading: false,
  error: null,
};

// 2. Create the Async Thunk (handles async API fetching)
export const fetchUsers = createAsyncThunk(
  "users/fetchUsers", // Action type string prefix
  async (_, thunkAPI) => {
    try {
      const response = await axios.get<User[]>("https://jsonplaceholder.typicode.com/users");
      return response.data; // Fulfills the promise, becomes the action.payload
    } catch (error: any) {
      // Passes error message to rejected lifecycle action
      return thunkAPI.rejectWithValue(error.message || "Failed to fetch users");
    }
  }
);

// 3. Create the Slice
const userSlice = createSlice({
  name: "users",
  initialState,
  reducers: {
    // Synchronous action (no API needed)
    clearError(state) {
      state.error = null;
    },
  },
  // Handles Asynchronous lifecycle states
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action: PayloadAction<User[]>) => {
        state.loading = false;
        state.users = action.payload; // Set data in store
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || "Something went wrong";
      });
  },
});

// Export sync actions
export const { clearError } = userSlice.actions;

// Export reducer for store configuration
export default userSlice.reducer;
```

---

## 2. Store Configuration (`store.ts`)

Creates the central global database and exports types.

```typescript
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./userSlice";

export const store = configureStore({
  reducer: {
    users: userReducer, // Map our user slice reducer
  },
});

// Export TypeScript helper types for component hooks
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

---

## 3. React App Entry Wrapping (`index.tsx`)

Hooks up the global Redux store to the React DOM tree.

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { store } from "./store";
import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);
root.render(
  <React.StrictMode>
    {/* Inject store using the Provider */}
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);
```

---

## 4. The UI Component (`UserList.tsx`)

Dispatches async actions on mount, reads state, and updates the view.

```tsx
import React, { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "./store";
import { fetchUsers, clearError } from "./userSlice";

export default function UserList() {
  // 1. Get dispatch and type it correctly
  const dispatch = useDispatch<AppDispatch>();

  // 2. Select specific fields from global store
  const { users, loading, error } = useSelector((state: RootState) => state.users);

  // 3. Dispatch the API thunk on mount
  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  return (
    <div style={{ padding: "20px" }}>
      <h2>User Directory</h2>

      {/* Loading state */}
      {loading && <p>Loading users...</p>}

      {/* Error state with clear helper */}
      {error && (
        <div style={{ color: "red" }}>
          <p>Error: {error}</p>
          <button onClick={() => dispatch(clearError())}>Dismiss Error</button>
        </div>
      )}

      {/* Render Users List */}
      {!loading && !error && (
        <ul>
          {users.map((user) => (
            <li key={user.id}>
              <strong>{user.name}</strong> - {user.email}
            </li>
          ))}
        </ul>
      )}

      {/* Manual refresh button */}
      <button onClick={() => dispatch(fetchUsers())} disabled={loading}>
        Refresh Users List
      </button>
    </div>
  );
}

---

## 5. Senior Pattern: Context-like Abstraction (Custom Hooks Wrapper)

In the Context API, you call wrapper methods that update state internally. You can replicate this exact clean, logic-free component style in Redux by building **Custom Action Hooks**.

This pattern hides the `useDispatch` and action creator imports inside the hook, making your UI component 100% independent of Redux boilerplate.

### 🎣 The Custom Action Hook (`useUsers.ts`)
```typescript
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "./store";
import { fetchUsers, clearError } from "./userSlice";

export function useUsers() {
  const dispatch = useDispatch<AppDispatch>();

  // Extract states
  const users = useSelector((state: RootState) => state.users.users);
  const loading = useSelector((state: RootState) => state.users.loading);
  const error = useSelector((state: RootState) => state.users.error);

  // Wrap actions in clean methods (Just like Context API functions!)
  const fetchAllUsers = () => {
    dispatch(fetchUsers());
  };

  const dismissError = () => {
    dispatch(clearError());
  };

  // Return both state and action methods
  return {
    users,
    loading,
    error,
    fetchAllUsers,
    dismissError,
  };
}
```

### 🎨 The Clean UI Component (`UserListClean.tsx`)
Now your UI component doesn't import `useDispatch`, doesn't import the Slice actions, and doesn't know it is talking to Redux! It looks exactly like a Context API consumer:

```tsx
import React, { useEffect } from "react";
import { useUsers } from "./useUsers"; // Import our custom action hook

export default function UserListClean() {
  // Consumes state and methods directly from the custom hook (no useDispatch!)
  const { users, loading, error, fetchAllUsers, dismissError } = useUsers();

  useEffect(() => {
    fetchAllUsers();
  }, []);

  return (
    <div>
      <h2>User Directory (Clean Component)</h2>

      {loading && <p>Loading...</p>}
      
      {error && (
        <div style={{ color: "red" }}>
          <p>{error}</p>
          <button onClick={dismissError}>Dismiss</button>
        </div>
      )}

      <ul>
        {users.map((user) => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>

      <button onClick={fetchAllUsers} disabled={loading}>
        Refresh
      </button>
    </div>
  );
}
```

```
