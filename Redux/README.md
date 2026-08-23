# Redux & Redux Toolkit (RTK) Cheat Sheet 🚀

Redux is a pattern and library for managing and updating global application state. Today, the industry standard is **Redux Toolkit (RTK)**, which removes 90% of legacy Redux boilerplate.

---

## ⚡ Redux vs. Context API: How do they compare?

| Feature | Context API | Redux Toolkit (RTK) |
| :--- | :--- | :--- |
| **Setup** | Simple (built into React). | Requires installing library & configuring store. |
| **API Calls** | Call API inside custom methods, then update local state variables. | Call API inside **`createAsyncThunk`**, which automatically handles loading/success/error. |
| **Performance** | Triggers re-renders for all consumer components when state changes (unless heavily optimized). | Highly optimized. Components only re-render if the specific field they select changes. |
| **DevTools** | Standard React DevTools. | Powerful Redux DevTools (Time-travel debugging, inspect actions/state changes). |
| **Best For** | Theme, auth status, simple low-frequency state. | Complex apps, shopping carts, dash boards, high-frequency state updates. |

---

## ⚡ The Redux Toolkit Vocabulary (Mental Models)

1. **Store:** The single global object that holds your entire application state.
2. **Slice:** A module containing the initial state, actions, and reducers for a specific feature (e.g. `cartSlice`, `userSlice`).
3. **Actions:** Dispatched events containing a name (`type`) and data payload (`payload`). They describe "what happened."
4. **Reducers:** Functions that listen to Actions and calculate the new state. (RTK uses **Immer** under the hood, allowing you to safely write mutating logic like `state.items.push(item)`).
5. **Dispatch:** The trigger hook (`useDispatch()`) used to send an action to the store to update state.
6. **Selectors:** The hook (`useSelector()`) components use to extract specific data fields from the global store.

---

## 🛠️ Installation Setup
To use modern Redux in a React + TypeScript project, install these packages:

```bash
npm install @reduxjs/toolkit react-redux
```

---

## 📂 Next Steps in this Folder
* Learn about actions, reducers, and async thunks: [DETAILED_NOTES.md](file:///f:/Practice/Redux/DETAILED_NOTES.md)
* Inspect a complete TypeScript React integration example (Store, Slice, Components): [EXAMPLES.md](file:///f:/Practice/Redux/EXAMPLES.md)
* Build a Shopping Cart state manager: [EXERCISE.md](file:///f:/Practice/Redux/EXERCISE.md)
