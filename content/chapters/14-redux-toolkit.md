# Redux, Part 2: Redux Toolkit, Step by Step

:::learn
- Why Redux Toolkit (RTK) is the official way to write Redux today
- How Immer lets you write "mutating" code safely
- `createSlice` and `configureStore`, piece by piece
- Rebuilding the bank with RTK, then building the Fast React Pizza cart from scratch
- Using the store outside components, and the most common RTK mistakes
- Build a mini project from scratch: Movie Watchlist
:::

## Why Redux Toolkit?

Classic Redux works, but you write a lot of repetitive code: action type strings, action creators, `switch` statements, spreading `...state` everywhere. **Redux Toolkit** is the official, modern way to write Redux, and it removes most of that:

| Classic Redux | Redux Toolkit |
|---|---|
| Write action types and creators by hand | `createSlice` generates them |
| `switch` statements | an object of small functions |
| Spread `...state` everywhere | write "mutating" code; Immer makes it immutable |
| Set up thunks and DevTools yourself | `configureStore` does it automatically |

```bash
npm install @reduxjs/toolkit react-redux
```

## The magic ingredient: Immer

RTK uses a library called **Immer**. Inside an RTK reducer, you get a **draft** copy of the state. You can change the draft as if mutating it, and Immer watches what you did and produces a brand-new, correctly copied state for you.

[[fig:immer|Immer: you change a draft; Immer records the changes and produces a new immutable state. The original is never touched.]]

```js
// Classic: careful copying
return { ...state, user: { ...state.user, address: { ...state.user.address, city: "Pune" } } };

// RTK with Immer: just write it
state.user.address.city = "Pune";
```

:::analogy Think of tracing paper
Immer puts tracing paper over your state. You draw your changes on the tracing paper (the draft), as messily as you like. Immer then prints a clean new page combining the original with your changes. The original page underneath is never touched.
:::

:::warn Immer only works inside RTK reducers
`state.balance += 100` is fine **inside `createSlice` reducers**. Anywhere else (components, `useState`, `useReducer`), mutating is still a bug.
:::

## Anatomy of createSlice

[[fig:slice-anatomy|What goes into createSlice, and what comes out.]]

```js
import { createSlice } from "@reduxjs/toolkit";

const counterSlice = createSlice({
  name: "counter",                 // used as the prefix of action types
  initialState: { value: 0 },
  reducers: {
    increment(state) {
      state.value += 1;
    },
    incrementBy(state, action) {
      state.value += action.payload;
    },
    reset() {
      return { value: 0 };         // you may also RETURN a whole new state
    },
  },
});

// createSlice made these for you:
export const { increment, incrementBy, reset } = counterSlice.actions;   // action creators
export default counterSlice.reducer;                                     // the reducer

increment();        // → { type: "counter/increment" }
incrementBy(5);     // → { type: "counter/incrementBy", payload: 5 }
```

Each function in `reducers` becomes:

1. a **case** in the reducer, and
2. an **action creator** with the type `"sliceName/functionName"`.

The first argument you pass to the action creator becomes `action.payload`.

## configureStore

```js
// store.js
import { configureStore } from "@reduxjs/toolkit";
import counterReducer from "./features/counter/counterSlice";

const store = configureStore({
  reducer: {
    counter: counterReducer,     // state.counter
  },
});

export default store;
```

`configureStore` combines your reducers, adds the thunk middleware (for async, next chapter), turns on Redux DevTools, and adds development checks that warn you about mistakes like accidental mutation.

## A first complete RTK app: a counter

```jsx
// main.jsx
<Provider store={store}><App /></Provider>

// Counter.jsx
import { useDispatch, useSelector } from "react-redux";
import { increment, incrementBy, reset } from "./counterSlice";

export default function Counter() {
  const value = useSelector((state) => state.counter.value);
  const dispatch = useDispatch();

  return (
    <div>
      <h2>{value}</h2>
      <button onClick={() => dispatch(increment())}>+1</button>
      <button onClick={() => dispatch(incrementBy(5))}>+5</button>
      <button onClick={() => dispatch(reset())}>Reset</button>
    </div>
  );
}
```

That's every piece of RTK you need for most apps: **slice → store → Provider → useSelector/useDispatch**.

## Rebuilding the bank with RTK

```js
// features/accounts/accountSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = { balance: 0, loan: 0, loanPurpose: "", isLoading: false };

const accountSlice = createSlice({
  name: "account",
  initialState,
  reducers: {
    deposit(state, action) {
      state.balance += action.payload;
      state.isLoading = false;
    },
    withdraw(state, action) {
      state.balance -= action.payload;
    },
    requestLoan: {
      // "prepare" lets an action creator take MORE than one argument
      prepare(amount, purpose) {
        return { payload: { amount, purpose } };
      },
      reducer(state, action) {
        if (state.loan > 0) return;          // return nothing = no change
        state.loan = action.payload.amount;
        state.loanPurpose = action.payload.purpose;
        state.balance += action.payload.amount;
      },
    },
    payLoan(state) {
      state.balance -= state.loan;           // order matters: use loan before resetting it
      state.loan = 0;
      state.loanPurpose = "";
    },
    convertingCurrency(state) {
      state.isLoading = true;
    },
  },
});

export const { deposit, withdraw, requestLoan, payLoan } = accountSlice.actions;
export default accountSlice.reducer;
```

```js
// features/customers/customerSlice.js
const customerSlice = createSlice({
  name: "customer",
  initialState: { fullName: "", nationalID: "", createdAt: "" },
  reducers: {
    createCustomer: {
      prepare(fullName, nationalID) {
        // side-effect-ish values (like dates) belong in prepare, not in the reducer
        return { payload: { fullName, nationalID, createdAt: new Date().toISOString() } };
      },
      reducer(state, action) {
        state.fullName = action.payload.fullName;
        state.nationalID = action.payload.nationalID;
        state.createdAt = action.payload.createdAt;
      },
    },
    updateName(state, action) {
      state.fullName = action.payload;
    },
  },
});

export const { createCustomer, updateName } = customerSlice.actions;
export default customerSlice.reducer;
```

```js
// store.js
const store = configureStore({
  reducer: { account: accountReducer, customer: customerReducer },
});
```

**The React components don't change at all.** `dispatch(deposit(500))` and `useSelector(...)` work exactly as before. RTK only changes how you *write* the Redux side.

:::key Two ways to change state in RTK, pick ONE per case
Either **mutate the draft** (`state.x = 1`, return nothing) **or return a new state** (`return { ...state, x: 1 }`). Never both in the same case.
:::

## Building the Fast React Pizza cart from scratch

Let's build a real feature step by step: a pizza cart.

### Step 1: decide the shape of the state

```js
// One cart item:
{ pizzaId: 12, name: "Mediterranean", quantity: 2, unitPrice: 16, totalPrice: 32 }

// The cart slice:
{ cart: [ /* items */ ] }
```

### Step 2: write the slice

```js
// features/cart/cartSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = { cart: [] };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addItem(state, action) {
      // payload = new item object
      state.cart.push(action.payload);          // push is fine — Immer!
    },
    deleteItem(state, action) {
      // payload = pizzaId
      state.cart = state.cart.filter((item) => item.pizzaId !== action.payload);
    },
    increaseItemQuantity(state, action) {
      const item = state.cart.find((item) => item.pizzaId === action.payload);
      item.quantity++;
      item.totalPrice = item.quantity * item.unitPrice;
    },
    decreaseItemQuantity(state, action) {
      const item = state.cart.find((item) => item.pizzaId === action.payload);
      item.quantity--;
      item.totalPrice = item.quantity * item.unitPrice;
      // reuse another reducer: remove the item when it reaches 0
      if (item.quantity === 0) cartSlice.caseReducers.deleteItem(state, action);
    },
    clearCart(state) {
      state.cart = [];
    },
  },
});

export const { addItem, deleteItem, increaseItemQuantity, decreaseItemQuantity, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
```

### Step 3: write selectors next to the slice

Keep "how to read the cart" in the cart file, so components stay simple and you can change the state shape later in one place.

```js
// still in cartSlice.js
export const getCart = (state) => state.cart.cart;

export const getTotalCartQuantity = (state) =>
  state.cart.cart.reduce((sum, item) => sum + item.quantity, 0);

export const getTotalCartPrice = (state) =>
  state.cart.cart.reduce((sum, item) => sum + item.totalPrice, 0);

// a selector "factory": takes an id, returns a selector
export const getCurrentQuantityById = (id) => (state) =>
  state.cart.cart.find((item) => item.pizzaId === id)?.quantity ?? 0;
```

### Step 4: register it in the store

```js
import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./features/user/userSlice";
import cartReducer from "./features/cart/cartSlice";

const store = configureStore({
  reducer: { user: userReducer, cart: cartReducer },
});
export default store;
```

### Step 5: "Add to cart" on each menu item

```jsx
function MenuItem({ pizza }) {
  const { id, name, unitPrice, ingredients, soldOut, imageUrl } = pizza;
  const dispatch = useDispatch();
  const currentQuantity = useSelector(getCurrentQuantityById(id));
  const isInCart = currentQuantity > 0;

  function handleAddToCart() {
    const newItem = { pizzaId: id, name, quantity: 1, unitPrice, totalPrice: unitPrice * 1 };
    dispatch(addItem(newItem));
  }

  return (
    <li className="flex gap-4 py-2">
      <img src={imageUrl} alt={name} className={`h-24 ${soldOut ? "opacity-70 grayscale" : ""}`} />
      <div className="flex grow flex-col pt-0.5">
        <p className="font-medium">{name}</p>
        <p className="text-sm capitalize italic text-stone-500">{ingredients.join(", ")}</p>
        <div className="mt-auto flex items-center justify-between">
          {!soldOut ? <p className="text-sm">{formatCurrency(unitPrice)}</p> : <p className="text-sm uppercase">Sold out</p>}

          {isInCart && (
            <div className="flex items-center gap-3 sm:gap-8">
              <UpdateItemQuantity pizzaId={id} currentQuantity={currentQuantity} />
              <DeleteItem pizzaId={id} />
            </div>
          )}

          {!soldOut && !isInCart && <Button type="small" onClick={handleAddToCart}>Add to cart</Button>}
        </div>
      </div>
    </li>
  );
}
```

### Step 6: small reusable cart controls

```jsx
function UpdateItemQuantity({ pizzaId, currentQuantity }) {
  const dispatch = useDispatch();
  return (
    <div className="flex items-center gap-2 md:gap-3">
      <Button type="round" onClick={() => dispatch(decreaseItemQuantity(pizzaId))}>-</Button>
      <span className="text-sm font-medium">{currentQuantity}</span>
      <Button type="round" onClick={() => dispatch(increaseItemQuantity(pizzaId))}>+</Button>
    </div>
  );
}

function DeleteItem({ pizzaId }) {
  const dispatch = useDispatch();
  return <Button type="small" onClick={() => dispatch(deleteItem(pizzaId))}>Delete</Button>;
}
```

### Step 7: the cart overview bar and the cart page

```jsx
function CartOverview() {
  const totalCartQuantity = useSelector(getTotalCartQuantity);
  const totalCartPrice = useSelector(getTotalCartPrice);

  if (!totalCartQuantity) return null;

  return (
    <div className="flex items-center justify-between bg-stone-800 px-4 py-4 uppercase text-stone-200">
      <p className="space-x-4 font-semibold text-stone-300">
        <span>{totalCartQuantity} pizzas</span>
        <span>{formatCurrency(totalCartPrice)}</span>
      </p>
      <Link to="/cart">Open cart &rarr;</Link>
    </div>
  );
}

function Cart() {
  const username = useSelector((state) => state.user.username);
  const cart = useSelector(getCart);
  const dispatch = useDispatch();

  if (!cart.length) return <EmptyCart />;

  return (
    <div className="px-4 py-3">
      <h2 className="mt-7 text-xl font-semibold">Your cart, {username}</h2>
      <ul className="mt-3 divide-y divide-stone-200 border-b">
        {cart.map((item) => <CartItem item={item} key={item.pizzaId} />)}
      </ul>
      <div className="mt-6 space-x-2">
        <Button to="/order/new" type="primary">Order pizzas</Button>
        <Button type="secondary" onClick={() => dispatch(clearCart())}>Clear cart</Button>
      </div>
    </div>
  );
}
```

Look at how each component reads **only** what it needs, and the cart rules live in **one** file. This is what makes Redux code easy to maintain in a team.

## A user slice

```js
const userSlice = createSlice({
  name: "user",
  initialState: { username: "" },
  reducers: {
    updateName(state, action) {
      state.username = action.payload;
    },
  },
});

// CreateUser.jsx
function CreateUser() {
  const [username, setUsername] = useState("");   // local until submitted
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function handleSubmit(e) {
    e.preventDefault();
    if (!username) return;
    dispatch(updateName(username));
    navigate("/menu");
  }
  // ...
}
```

## Using the store outside components

Hooks only work in components. In a React Router **action** or any plain JS file, import the store directly:

```js
import store from "../../store";
import { clearCart } from "../cart/cartSlice";

export async function createOrderAction({ request }) {
  // ...create the order...
  const newOrder = await createOrder(order);

  store.dispatch(clearCart());        // ← dispatch directly on the store
  return redirect(`/order/${newOrder.id}`);
}
```

Use this sparingly. It skips some optimisations, but it's fine for cases like this.

## Common RTK mistakes

1. **Mutating and returning** in the same reducer: `state.x = 1; return state;` → pick one.
2. Forgetting to **export the actions** or **add the reducer to the store** → "Cannot read properties of undefined".
3. Writing `state = []` to clear an array. Reassigning the draft doesn't work! Write `state.cart = []`, or `return initialState`.
4. Putting **non-serialisable** values in state (functions, Promises, class instances, `Date` objects). Store dates as ISO strings.
5. Doing **side effects** in reducers (fetch, `Math.random()`, `Date.now()`). Use `prepare` or a thunk.
6. Selecting too much: `useSelector(state => state)` re-renders on every change.

:::try Try it yourself: an expense tracker with RTK
Create an `expenses` slice with state `{ items: [], budget: 0 }` and reducers `addExpense` (with a `prepare` that adds `id` and `date`), `removeExpense`, `editExpense`, `setBudget`. Write selectors `getTotalSpent` and `getRemaining`. Build three components (Form, List, Summary) that use only `useSelector`/`useDispatch`, with no props between them. Open Redux DevTools and time-travel through your actions.
:::

## Mini project: Movie Watchlist
Keep a list of movies to watch, tick them off, rate them and filter them, with all the state in a Redux Toolkit slice. It starts from an empty Vite project.

:::tip What you'll practise
- `configureStore` and `createSlice`
- "Mutating" reducer code that Immer makes safe
- A `prepare` callback to build the payload
- Selector functions, and the Redux DevTools
:::

### Project setup
```bash
npm create vite@latest watchlist -- --template react
cd watchlist && npm install @reduxjs/toolkit react-redux && npm run dev
```

### Project code
**src/watchlistSlice.js**
```js
import { createSlice } from "@reduxjs/toolkit";

const watchlistSlice = createSlice({
  name: "watchlist",
  initialState: { movies: [], filter: "all" },
  reducers: {
    movieAdded: {
      prepare(title) {
        return { payload: { id: crypto.randomUUID(), title, watched: false, rating: 0 } };
      },
      reducer(state, action) {
        state.movies.push(action.payload); // safe: Immer makes a copy for us
      },
    },
    movieToggled(state, action) {
      const movie = state.movies.find((m) => m.id === action.payload);
      if (movie) movie.watched = !movie.watched;
    },
    movieRated(state, action) {
      const { id, rating } = action.payload;
      const movie = state.movies.find((m) => m.id === id);
      if (movie) movie.rating = rating;
    },
    movieRemoved(state, action) {
      state.movies = state.movies.filter((m) => m.id !== action.payload);
    },
    filterChanged(state, action) {
      state.filter = action.payload;
    },
  },
});

export const { movieAdded, movieToggled, movieRated, movieRemoved, filterChanged } = watchlistSlice.actions;
export default watchlistSlice.reducer;

// Selectors
export const selectVisibleMovies = (state) => {
  const { movies, filter } = state.watchlist;
  if (filter === "watched") return movies.filter((m) => m.watched);
  if (filter === "toWatch") return movies.filter((m) => !m.watched);
  return movies;
};
export const selectCounts = (state) => ({
  total: state.watchlist.movies.length,
  watched: state.watchlist.movies.filter((m) => m.watched).length,
});
```

**src/store.js**
```js
import { configureStore } from "@reduxjs/toolkit";
import watchlistReducer from "./watchlistSlice";

export const store = configureStore({ reducer: { watchlist: watchlistReducer } });
```

**src/main.jsx**: wrap `<App />` in `<Provider store={store}>` from `react-redux`, as in any Redux app.

**src/App.jsx**
```jsx
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { filterChanged, movieAdded, movieRated, movieRemoved, movieToggled,
  selectCounts, selectVisibleMovies } from "./watchlistSlice";

export default function App() {
  const [title, setTitle] = useState("");
  const movies = useSelector(selectVisibleMovies);
  const { total, watched } = useSelector(selectCounts);
  const filter = useSelector((s) => s.watchlist.filter);
  const dispatch = useDispatch();

  function handleSubmit(e) {
    e.preventDefault();
    if (title.trim()) dispatch(movieAdded(title.trim()));
    setTitle("");
  }

  return (
    <div style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>🎬 Watchlist</h1>
      <form onSubmit={handleSubmit}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Movie title…" />
        <button>Add</button>
      </form>
      <p>{watched} of {total} watched</p>
      <select value={filter} onChange={(e) => dispatch(filterChanged(e.target.value))}>
        <option value="all">All</option>
        <option value="toWatch">To watch</option>
        <option value="watched">Watched</option>
      </select>
      <ul>
        {movies.map((m) => (
          <li key={m.id}>
            <input type="checkbox" checked={m.watched} onChange={() => dispatch(movieToggled(m.id))} />
            {m.title}{" "}
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => dispatch(movieRated({ id: m.id, rating: n }))}>
                {n <= m.rating ? "★" : "☆"}
              </button>
            ))}
            <button onClick={() => dispatch(movieRemoved(m.id))}>✕</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### How the project works
- `createSlice` writes the action types and action creators for you: `movieToggled(id)` returns `{ type: "watchlist/movieToggled", payload: id }`.
- Inside slice reducers you can write `movie.watched = !movie.watched`. Immer turns it into a safe copy.
- The `prepare` callback builds the full movie object, so the component only passes a title.
- Selectors keep "how to read the state" in one file. Open the Redux DevTools extension to see every action and the state after it.

:::try Stretch goals
- Save the watchlist in `localStorage` with `store.subscribe` and load it as `preloadedState`.
- Add a "sort by rating" option to `selectVisibleMovies`.
- Add a second slice, `settings`, with a dark-mode toggle.
:::

:::quiz
Q: Why can you write `state.balance += 100` inside a createSlice reducer?
- RTK reducers are allowed to mutate state
- *Immer turns your changes on a draft into a new immutable state
- Because balance is a number
> The original state is never mutated; Immer produces a new object.

Q: `createSlice({ name: "cart", reducers: { addItem(...) {} } })` — what is the type of the action `addItem(x)` creates?
- "addItem"
- *"cart/addItem"
- "ADD_ITEM"
> Action types are generated as `"sliceName/reducerName"`.

Q: How do you make an action creator accept two arguments, like `requestLoan(amount, purpose)`?
- You can't
- *Use a `prepare` function that returns `{ payload: {...} }`
- Pass an array
> prepare(amount, purpose) { return { payload: { amount, purpose } }; }

Q: How do you clear the cart array correctly inside a reducer?
- `state = []`
- *`state.cart = []`
- `state.cart.length = 0; return state;`
> Reassigning the `state` variable itself does nothing. Change a property on the draft, or return a new object.
:::

:::remember
- RTK = the official way to write Redux. Less code, same ideas.
- `createSlice` → reducer + action creators (`"name/reducer"` types).
- Immer lets you "mutate" drafts safely, **only** inside slice reducers.
- `configureStore` → combines reducers + thunks + DevTools.
- Keep selectors in the slice file; select the smallest piece of state.
- Mutate **or** return, never both. Use `prepare` for multiple args or generated values.
:::
