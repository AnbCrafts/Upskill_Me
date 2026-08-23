# Redux Toolkit: Shopping Cart Challenge 🏋️‍♂️

In this exercise, you will practice writing synchronous state modification logic by building a **Shopping Cart State Slice** using Redux Toolkit and TypeScript.

---

## 🎯 The Requirement
Create a slice named `cartSlice.ts` that manages an e-commerce shopping cart.

### 1. State Structure
```typescript
interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  totalPrice: number;
}
```

### 2. Reducer Operations to Implement
1. **`addItem`:** Accepts a `CartItem` (without quantity, or default quantity = 1) in the action payload.
   * If the item is **already in the cart**, increment its `quantity` by 1.
   * If the item is **new**, add it to the `items` array with `quantity: 1`.
   * Update the global `totalPrice` variable.
2. **`removeItem`:** Accepts an item `id` (string) in the action payload.
   * Remove the matching item from the `items` array completely.
   * Re-calculate the global `totalPrice`.
3. **`clearCart`:** Resets the cart back to its initial empty state.

---

## 💡 Reveal the Redux Cart Slice Solution

<details>
<summary><b>👉 Click here to reveal the Cart Slice implementation</b></summary>

### 🛠️ Cart Slice Solution (`cartSlice.ts`)

Notice how easy it is to write modifying operations (pushing to arrays, incrementing properties) because RTK runs **Immer** under the hood!

```typescript
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  totalPrice: number;
}

const initialState: CartState = {
  items: [],
  totalPrice: 0,
};

// Helper utility to calculate total cart price
const calculateTotalPrice = (items: CartItem[]): number => {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    // 1. ADD ITEM
    addItem(state, action: PayloadAction<Omit<CartItem, "quantity">>) {
      const existingItem = state.items.find((item) => item.id === action.payload.id);

      if (existingItem) {
        // Direct Mutation is safe here thanks to Immer!
        existingItem.quantity += 1;
      } else {
        // Push new item with default quantity
        state.items.push({ ...action.payload, quantity: 1 });
      }

      state.totalPrice = calculateTotalPrice(state.items);
    },

    // 2. REMOVE ITEM
    removeItem(state, action: PayloadAction<string>) {
      const itemId = action.payload;
      state.items = state.items.filter((item) => item.id !== itemId);
      state.totalPrice = calculateTotalPrice(state.items);
    },

    // 3. CLEAR CART
    clearCart(state) {
      state.items = [];
      state.totalPrice = 0;
    },
  },
});

export const { addItem, removeItem, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
```
</details>
