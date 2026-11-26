# Redux, Part 4: Choosing Tools and Best Practices

:::learn
- useState vs useReducer vs Context vs Redux vs React Query: when to use each
- A quick look at Zustand, a popular lighter alternative
- Best practices for Redux in real projects
- The Redux questions interviewers ask most
:::

## The big picture: where should state live?

[[fig:state-tools|Pick the tool by the kind of state and how widely it's shared.]]

| Tool | Best for | Example |
|---|---|---|
| `useState` | Simple local state | Is the dropdown open? |
| `useReducer` | Complex local state with many actions | A quiz, a multi-step form |
| Context | Sharing low-frequency values with a subtree | Theme, language, logged-in user |
| Context + useReducer | A feature's shared state in a small/medium app | WorldWise cities |
| Redux Toolkit | Lots of global UI state, changing often, in a big app | Cart, filters, editor state |
| React Query / RTK Query | **Server data**: loading, caching, refetching | Products, orders, users |
| URL (params) | State that should be shareable/bookmarkable | Selected city, page number, filters |

:::analogy Think of storage in a house
- **useState** is your pocket: quick, personal.
- **useReducer** is a well-organised drawer with labelled sections.
- **Context** is the family notice board in the hallway.
- **Redux** is a proper warehouse with a manager, a logbook of every item in and out, and security cameras (DevTools).
- **React Query** is a delivery service that brings fresh groceries from the market (server) and keeps your fridge (cache) stocked.

You don't need a warehouse to store your keys.
:::

## Context API vs Redux, in detail

| | Context + useReducer | Redux Toolkit |
|---|---|---|
| Setup | Built into React, no packages | Two small packages |
| Adding a new piece of state | A new context (+ provider, hook) | A new slice, add to the store |
| Async logic | Write it yourself in the provider | Thunks / RTK Query built in |
| Performance | Every consumer re-renders when the value changes | Components re-render only when *their selected* data changes |
| DevTools | React DevTools only | Redux DevTools: action log, diffs, time travel |
| Best for | Small to medium apps, rarely-changing global state | Large apps, lots of frequently-updated global UI state |

:::key The honest summary
Both work. Many modern apps never need Redux, because server data lives in React Query and the remaining global state is small. But **if you join a team that uses Redux, you'll use Redux**, so you need to be comfortable with it.
:::

## A quick look at Zustand

Zustand is a tiny global store library that many teams now choose instead of Redux. Same idea (a store outside React), much less code:

```js
import { create } from "zustand";

const useCartStore = create((set) => ({
  cart: [],
  addItem: (item) => set((state) => ({ cart: [...state.cart, item] })),
  clearCart: () => set({ cart: [] }),
}));

// any component — no Provider needed
function CartCount() {
  const count = useCartStore((state) => state.cart.length);
  return <span>{count}</span>;
}
```

Knowing Redux makes learning Zustand a 30-minute job.

## Redux best practices

1. **Organise by feature.** `features/cart/cartSlice.js` sits next to the cart components.
2. **One slice per feature.** Don't build one giant slice.
3. **Keep state minimal.** Store the source data; calculate totals with selectors.
4. **Keep state serialisable.** Plain objects, arrays, strings, numbers, booleans. No functions, Promises or class instances. Dates as ISO strings.
5. **Name actions as events.** `cart/itemAdded`, not `setCart`. (RTK names them after your reducer functions, so name those well.)
6. **Put selectors in the slice file**, and select the smallest piece you need.
7. **Normalise lists** if you look things up by ID a lot: `{ ids: [1, 2], entities: { 1: {...}, 2: {...} } }`. RTK's `createEntityAdapter` does this for you.
8. **Don't put everything in Redux.** Form inputs, hover state, "is this modal open" usually stay local.
9. **Server data → RTK Query or React Query**, not hand-written thunks for every request.
10. **With TypeScript, create typed hooks** once and use them everywhere:

```ts
// hooks.ts
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "./store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

// store.ts
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

## Memoised selectors with createSelector

A selector that returns a **new array or object** (like `filter`) makes the component re-render on every store change. `createSelector` remembers the result until its inputs change:

```js
import { createSelector } from "@reduxjs/toolkit";

const selectCart = (state) => state.cart.cart;

export const selectExpensiveItems = createSelector([selectCart], (cart) =>
  cart.filter((item) => item.unitPrice > 15)     // only recalculated when cart changes
);
```

## Debugging checklist

When something "doesn't update":

1. Open **Redux DevTools**. Was the action dispatched at all? (If not, check that you called `dispatch(action())` and not `action()`.)
2. Is the **type** what the reducer expects? (Check the slice name.)
3. Did the **state change** in the diff tab? (If not, check the reducer logic.)
4. Is the component **selecting the right path**? `state.cart.cart`, not `state.cart`?
5. Did you **add the reducer to the store**?

## Redux interview questions

**What is Redux and why use it?** A predictable global state container: one store, changed only by dispatching actions to pure reducers. It makes state changes traceable and lets any component read exactly the data it needs.

**What are the three principles?** Single source of truth, state is read-only, changes are made with pure functions.

**What's the difference between an action and an action creator?** An action is a plain object `{ type, payload }`. An action creator is a function that returns one.

**Why must reducers be pure?** So the same state and action always produce the same result, which makes behaviour predictable, testable, and enables time-travel debugging.

**What is middleware?** Code that runs between dispatching an action and the reducer receiving it, used for async logic (thunks), logging, analytics…

**What is a thunk?** A function dispatched instead of an object; it receives `dispatch` and `getState` and can run async code.

**How does Redux Toolkit let you mutate state?** It uses Immer: you change a draft and Immer produces a new immutable state.

**What does `useSelector` do, and when does it re-render?** It reads data from the store and subscribes the component. It re-renders when the selected value changes (compared with `===`).

**Context API vs Redux?** Context passes values down the tree; every consumer re-renders when the value changes. Redux is a full state manager with middleware, DevTools and fine-grained subscriptions. Context for simple, low-frequency state; Redux for large, frequently changing global state.

**What is RTK Query?** A data-fetching and caching tool built into Redux Toolkit that generates hooks for API endpoints and handles loading, caching and invalidation.

:::try Final Redux project
Build a "Movie watchlist" app with RTK: a `watchlist` slice (add, remove, mark watched, rate), a `filters` slice (genre, watched/unwatched), memoised selectors for the filtered list and stats, and RTK Query to search movies from an API. Use React Router for two pages. Deploy it, and add it to your portfolio!
:::

:::quiz
Q: The list of products from your API: where does it belong in a modern app?
- In a Redux slice with hand-written thunks
- *In React Query or RTK Query
- In localStorage
> It's server state: let a data-fetching library cache and refresh it.

Q: Why use createSelector?
- To create actions
- *To avoid recalculating (and returning new arrays) unless the inputs changed
- To combine reducers
> Memoised selectors keep `useSelector` from causing extra re-renders.

Q: An action is dispatched but the UI doesn't change. What's the first thing to check?
- Reinstall node_modules
- *Redux DevTools: was the action dispatched and did the state change?
- Add more useEffects
> DevTools shows the action, its type, and the state diff.
:::

:::remember
- Choose by kind of state: local → useState/useReducer; shared UI → Context or Redux; server → React Query/RTK Query; shareable → URL.
- Redux shines in large apps with lots of global UI state; know it for jobs.
- Organise by feature, keep state minimal and serialisable, select small pieces.
- Debug with Redux DevTools first.
:::
