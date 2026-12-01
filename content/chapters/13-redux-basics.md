# Redux, Part 1: The Big Idea

:::learn
- What Redux is and what problem it solves, explained with a bank
- Every Redux word (store, action, reducer, dispatch, selector…) in one table
- Redux in plain JavaScript, step by step, with no React at all
- How to build your own tiny Redux in 15 lines (so it's never "magic" again)
- Connecting Redux to React with `Provider`, `useSelector` and `useDispatch`
- Build a mini project from scratch: Live Poll
:::

If you understood `useReducer` (chapter 9), you already know 80% of Redux. Really. Let's see why.

## What is Redux?

**Redux is a library for managing global state.** All the important data of your app lives in **one central object called the store**, outside your components. Any component can **read** from the store, and any component can ask to **change** it, but only in one strict way: by dispatching actions.

:::analogy Think of a bank
- The **store** is the bank's vault, where all the money (state) is kept. There's only one vault.
- You can't walk into the vault and grab money. Instead, you fill in a **slip**: "Deposit ₹500". That slip is an **action**.
- You hand the slip to the teller. Handing it over is **dispatch**.
- The teller follows the **bank's rule book** to update the vault: "for a deposit, add the amount to the balance". The rule book is the **reducer**.
- Your **passbook** shows your balance. Reading from the store is a **selector**. When your balance changes, your passbook updates.

Nobody can change the vault except through the teller and the rule book. That's why Redux apps are predictable: every change is written on a slip.
:::

## Why would you need it?

With `useState` or `useReducer`, state lives **inside** a component. To share it widely, you lift it up and drill it down, or use Context. Redux puts global state **outside the component tree** entirely:

- Any component, anywhere, can read exactly the piece it needs.
- Components only re-render when **their** piece changes.
- Every change is a recorded action, so you can see **what happened, when, and why** in the Redux DevTools, and even "time travel" back through changes.

:::key Do you always need Redux? No.
In modern apps, **server data** (lists from an API) is usually better in React Query, and **small shared UI state** is fine in Context. Redux shines when you have **a lot of global UI state that changes often**, in a big app with a team. But many companies have Redux in their codebase, so you **must** know it for jobs.
:::

## The 3 principles of Redux

1. **Single source of truth.** All global state lives in one store.
2. **State is read-only.** The only way to change it is to dispatch an action.
3. **Changes are made by pure reducers.** Reducers take the old state and an action, and return the new state.

## The Redux dictionary

| Word | Meaning | Example |
|---|---|---|
| **Store** | The one object that holds all global state | `const store = createStore(reducer)` |
| **State** | The data inside the store | `{ account: { balance: 500 } }` |
| **Action** | An object describing something that happened | `{ type: "account/deposit", payload: 500 }` |
| **Action type** | A string naming the event; style: `"domain/eventName"` | `"account/deposit"` |
| **Payload** | Extra data the action carries | `500` |
| **Action creator** | A function that builds an action for you | `deposit(500)` |
| **Reducer** | Pure function `(state, action) => newState` | the rule book |
| **Dispatch** | The function that sends an action to the store | `store.dispatch(deposit(500))` |
| **Selector** | A function that reads a piece of state | `state => state.account.balance` |
| **Subscribe** | Listen for changes to the store | `store.subscribe(() => ...)` |
| **Middleware** | Code that runs between dispatch and the reducer (e.g. for async) | Redux Thunk |
| **Slice** | One feature's piece of state + its reducer + actions | the `account` slice |

## The Redux cycle

[[fig:redux-flow|The Redux cycle: a component dispatches an action (optionally through a thunk for async work); the store runs the reducers; components that select changed data re-render.]]

1. Something happens: the user clicks "Deposit".
2. The component **dispatches** an action: `{ type: "account/deposit", payload: 500 }`.
3. The store passes the current state and the action to the **reducer**.
4. The reducer returns the **new state**. The store saves it.
5. Every component that **selected** a piece of state that changed **re-renders**.

Try it. This is a working mini Redux store running in your browser. Dispatch actions and watch the log, the state, and which "components" re-render:

[[demo:redux]]

## Compare with useReducer

| | useReducer | Redux |
|---|---|---|
| Where state lives | Inside one component | In a global store, outside React |
| Who can read it | That component (or via props/Context) | Any component, with `useSelector` |
| Reducer | `(state, action) => newState` | **exactly the same** |
| Sending actions | `dispatch(action)` | **exactly the same** |
| Async helpers | None (use effects) | Thunks / middleware |
| DevTools | Basic | Excellent (action log, time travel) |

## Step 1: Redux in plain JavaScript

Let's write a bank in pure JavaScript, no React yet. Install: `npm install redux`.

**The initial state and the reducer:**

```js
const initialStateAccount = {
  balance: 0,
  loan: 0,
  loanPurpose: "",
};

function accountReducer(state = initialStateAccount, action) {
  switch (action.type) {
    case "account/deposit":
      return { ...state, balance: state.balance + action.payload };
    case "account/withdraw":
      return { ...state, balance: state.balance - action.payload };
    case "account/requestLoan":
      if (state.loan > 0) return state;   // only one loan at a time
      return {
        ...state,
        loan: action.payload.amount,
        loanPurpose: action.payload.purpose,
        balance: state.balance + action.payload.amount,
      };
    case "account/payLoan":
      return { ...state, loan: 0, loanPurpose: "", balance: state.balance - state.loan };
    default:
      return state;     // ← different from useReducer!
  }
}
```

Two differences from `useReducer`:

1. The initial state is given as a **default parameter** (`state = initialStateAccount`).
2. In `default`, Redux reducers **return the state unchanged** instead of throwing an error. Redux sends some internal actions to every reducer, and they must be ignored.

**Create the store and use it:**

```js
import { createStore } from "redux";

const store = createStore(accountReducer);

store.dispatch({ type: "account/deposit", payload: 500 });
console.log(store.getState());   // { balance: 500, loan: 0, loanPurpose: "" }

store.dispatch({ type: "account/withdraw", payload: 200 });
console.log(store.getState());   // { balance: 300, ... }

store.dispatch({ type: "account/requestLoan", payload: { amount: 1000, purpose: "Buy a car" } });
console.log(store.getState());   // { balance: 1300, loan: 1000, loanPurpose: "Buy a car" }
```

:::tip You'll see "createStore is deprecated"
That warning is Redux nudging you towards Redux Toolkit (next chapter). Classic Redux is still worth learning once, so the Toolkit isn't magic.
:::

## Step 2: action creators

Typing `{ type: "account/deposit", payload: 500 }` everywhere is error-prone. A typo in the type string would fail silently. So we write small functions that **create** actions:

```js
function deposit(amount) {
  return { type: "account/deposit", payload: amount };
}
function withdraw(amount) {
  return { type: "account/withdraw", payload: amount };
}
function requestLoan(amount, purpose) {
  return { type: "account/requestLoan", payload: { amount, purpose } };
}
function payLoan() {
  return { type: "account/payLoan" };
}

store.dispatch(deposit(500));
store.dispatch(requestLoan(1000, "Buy a cheap car"));
```

## Step 3: more than one reducer

Real apps have several features. Each gets its **own reducer**, and `combineReducers` joins them into one root reducer.

```js
const initialStateCustomer = { fullName: "", nationalID: "", createdAt: "" };

function customerReducer(state = initialStateCustomer, action) {
  switch (action.type) {
    case "customer/createCustomer":
      return {
        ...state,
        fullName: action.payload.fullName,
        nationalID: action.payload.nationalID,
        createdAt: action.payload.createdAt,
      };
    case "customer/updateName":
      return { ...state, fullName: action.payload };
    default:
      return state;
  }
}

function createCustomer(fullName, nationalID) {
  return {
    type: "customer/createCustomer",
    payload: { fullName, nationalID, createdAt: new Date().toISOString() },
  };
}

import { combineReducers, createStore } from "redux";

const rootReducer = combineReducers({
  account: accountReducer,     // state.account
  customer: customerReducer,   // state.customer
});

const store = createStore(rootReducer);
store.dispatch(createCustomer("Jonas Schmedtmann", "24343434"));
console.log(store.getState());
// { account: { balance: 0, ... }, customer: { fullName: "Jonas Schmedtmann", ... } }
```

:::key Every reducer sees every action
When you dispatch, the store passes the action to **all** reducers. Each one checks if the type is something it cares about; if not, it returns its state unchanged. That's why the `"account/..."` and `"customer/..."` prefixes are useful.
:::

## Step 4: build your own Redux (yes, really)

Redux's core is surprisingly small. Here's a working version:

```js
function createStore(reducer) {
  let state = reducer(undefined, { type: "@@INIT" });   // get the initial state
  let listeners = [];

  function getState() {
    return state;
  }

  function dispatch(action) {
    state = reducer(state, action);                   // run the rule book
    listeners.forEach((listener) => listener());       // tell everyone it changed
  }

  function subscribe(listener) {
    listeners.push(listener);
    return () => (listeners = listeners.filter((l) => l !== listener));   // unsubscribe
  }

  return { getState, dispatch, subscribe };
}
```

That's it: **a variable, a reducer, and a list of listeners**. Everything else in the Redux ecosystem is built on top of this. (The live demo above runs almost exactly this code.)

## Step 5: organise by feature

```text
src/
├── features/
│   ├── accounts/
│   │   ├── accountSlice.js        ← reducer + action creators for accounts
│   │   ├── AccountOperations.jsx
│   │   └── BalanceDisplay.jsx
│   └── customers/
│       ├── customerSlice.js
│       ├── CreateCustomer.jsx
│       └── Customer.jsx
├── store.js                       ← combines the reducers, creates the store
├── App.jsx
└── main.jsx
```

```js
// features/accounts/accountSlice.js
const initialState = { balance: 0, loan: 0, loanPurpose: "" };

export default function accountReducer(state = initialState, action) { /* ... */ }

export function deposit(amount) { return { type: "account/deposit", payload: amount }; }
export function withdraw(amount) { return { type: "account/withdraw", payload: amount }; }
// ...
```

```js
// store.js
import { combineReducers, createStore } from "redux";
import accountReducer from "./features/accounts/accountSlice";
import customerReducer from "./features/customers/customerSlice";

const rootReducer = combineReducers({ account: accountReducer, customer: customerReducer });
const store = createStore(rootReducer);
export default store;
```

## Step 6: connect Redux to React

Install the bridge: `npm install react-redux`. You need just **three things**.

### 1. `Provider`: give the store to your app

```jsx
// main.jsx
import { Provider } from "react-redux";
import store from "./store";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>
);
```

It looks like a Context Provider because it uses Context under the hood, but only to pass the *store*. The state itself lives in the store.

### 2. `useSelector`: read state

```jsx
import { useSelector } from "react-redux";

function Customer() {
  const customer = useSelector((store) => store.customer.fullName);
  return <h2>👋 Welcome, {customer}</h2>;
}

function BalanceDisplay() {
  const balance = useSelector((store) => store.account.balance);
  return <div className="balance">{formatCurrency(balance)}</div>;
}
```

`useSelector` takes a **selector function**: you get the whole store state, and you return the piece you need. The component **subscribes** to that piece and re-renders **only when it changes**.

### 3. `useDispatch`: change state

```jsx
import { useDispatch, useSelector } from "react-redux";
import { deposit, withdraw, requestLoan, payLoan } from "./accountSlice";

function AccountOperations() {
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [loanPurpose, setLoanPurpose] = useState("");

  const dispatch = useDispatch();
  const { loan: currentLoan, loanPurpose: currentLoanPurpose } = useSelector((store) => store.account);

  function handleDeposit() {
    if (!depositAmount) return;
    dispatch(deposit(Number(depositAmount)));
    setDepositAmount("");
  }

  function handleWithdrawal() {
    if (!withdrawalAmount) return;
    dispatch(withdraw(Number(withdrawalAmount)));
    setWithdrawalAmount("");
  }

  function handleRequestLoan() {
    if (!loanAmount || !loanPurpose) return;
    dispatch(requestLoan(Number(loanAmount), loanPurpose));
    setLoanAmount("");
    setLoanPurpose("");
  }

  function handlePayLoan() {
    dispatch(payLoan());
  }

  return (
    <div className="inputs">
      <input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} />
      <button onClick={handleDeposit}>Deposit {depositAmount}</button>
      {/* ...withdraw and loan inputs... */}
      {currentLoan > 0 && (
        <div>
          <span>Pay back ${currentLoan} ({currentLoanPurpose})</span>
          <button onClick={handlePayLoan}>Pay loan</button>
        </div>
      )}
    </div>
  );
}
```

:::key Local state still exists with Redux
The text typed into the input boxes is **local UI state**, so it stays in `useState`. Only data the rest of the app cares about (balance, loan, customer) goes into Redux. Not everything belongs in the store.
:::

### Showing different screens based on the store

```jsx
function App() {
  const fullName = useSelector((state) => state.customer.fullName);

  return (
    <div>
      <h1>🏦 The React-Redux Bank ⚛️</h1>
      {fullName === "" ? (
        <CreateCustomer />
      ) : (
        <>
          <Customer />
          <AccountOperations />
          <BalanceDisplay />
        </>
      )}
    </div>
  );
}
```

## useSelector tips

```jsx
// ✅ Select the smallest piece you need — re-renders only when balance changes
const balance = useSelector((state) => state.account.balance);

// ⚠️ Selecting a whole slice re-renders on ANY change in that slice
const account = useSelector((state) => state.account);

// ❌ Returning a NEW object/array every time re-renders on EVERY store change
const data = useSelector((state) => ({ balance: state.account.balance, name: state.customer.fullName }));

// ✅ Instead, call useSelector twice
const balance = useSelector((state) => state.account.balance);
const name = useSelector((state) => state.customer.fullName);
```

## The old way: connect()

Before hooks, components connected to Redux with `connect`. You'll still meet it in older codebases:

```jsx
function BalanceDisplay({ balance }) {
  return <div className="balance">{formatCurrency(balance)}</div>;
}

function mapStateToProps(state) {
  return { balance: state.account.balance };
}

export default connect(mapStateToProps)(BalanceDisplay);
```

## Redux DevTools

Install the **Redux DevTools** browser extension. You'll see:

- every action that was dispatched, in order,
- the state **before and after** each one, and a diff of what changed,
- a slider to **"time travel"**: jump back to any earlier state,
- a "dispatch" panel to send actions by hand.

It's the best debugging tool in the React world. (With classic Redux you need a little setup; with Redux Toolkit it works automatically.)

:::try Try it yourself
1. Write the bank in plain JS (Steps 1–3) and run it with `node`. Log `getState()` after each dispatch.
2. Copy the mini `createStore` from Step 4 and use **it** instead of Redux's. Add a `subscribe` that logs the balance on every change. Same result, right?
3. Connect it to React with `Provider`, `useSelector` and `useDispatch`.
:::

## Mini project: Live Poll
A quick poll ("What should we learn next?") where people vote and the results bar updates. All the state lives in a classic Redux store, connected to React with `react-redux`. It starts from an empty Vite project.

:::tip What you'll practise
- Writing a reducer, action types and action creators by hand
- Creating a store and reading it with `getState`/`subscribe` (no React)
- `Provider`, `useSelector` and `useDispatch` in React
:::

### Project setup
```bash
npm create vite@latest live-poll -- --template react
cd live-poll && npm install redux react-redux && npm run dev
```

### Project code
**src/store.js**
```js
import { legacy_createStore as createStore } from "redux";

const initialState = {
  question: "What should we learn next?",
  options: { TypeScript: 0, Testing: 0, "Next.js": 0 },
  voted: false,
};

// Action creators
export const vote = (option) => ({ type: "poll/vote", payload: option });
export const reset = () => ({ type: "poll/reset" });

function pollReducer(state = initialState, action) {
  switch (action.type) {
    case "poll/vote":
      if (state.voted) return state; // one vote per person
      return {
        ...state,
        voted: true,
        options: { ...state.options, [action.payload]: state.options[action.payload] + 1 },
      };
    case "poll/reset":
      return initialState;
    default:
      return state;
  }
}

export const store = createStore(pollReducer);

// Watch the store outside React (open the browser console)
store.subscribe(() => console.log("New state:", store.getState()));
```

**src/main.jsx**
```jsx
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { store } from "./store";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <App />
  </Provider>
);
```

**src/App.jsx**
```jsx
import { useDispatch, useSelector } from "react-redux";
import { reset, vote } from "./store";

export default function App() {
  const { question, options, voted } = useSelector((state) => state);
  const dispatch = useDispatch();
  const total = Object.values(options).reduce((a, b) => a + b, 0);

  return (
    <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>{question}</h1>
      {Object.entries(options).map(([name, votes]) => {
        const pct = total ? Math.round((votes / total) * 100) : 0;
        return (
          <div key={name} style={{ marginBottom: 12 }}>
            <button disabled={voted} onClick={() => dispatch(vote(name))}>{name}</button>{" "}
            {votes} votes ({pct}%)
            <div style={{ height: 8, background: "#eee", borderRadius: 4 }}>
              <div style={{ width: `${pct}%`, height: 8, background: "#ffb400", borderRadius: 4 }} />
            </div>
          </div>
        );
      })}
      {voted && <button onClick={() => dispatch(reset())}>Vote again</button>}
    </div>
  );
}
```

### How the project works
- The **store** is the single place where poll data lives; the **reducer** is the rule book for changing it.
- Components never change state directly. They `dispatch` an action like `{ type: "poll/vote", payload: "Testing" }`.
- `useSelector` reads from the store, and the component re-renders when that data changes.
- `store.subscribe` proves Redux works without React: open the console and vote.

:::try Stretch goals
- Add an "Add option" form with a `poll/optionAdded` action.
- Split the state into two reducers (`poll` and `user`) with `combineReducers`.
- Select only what each component needs, for example `useSelector((s) => s.options)`.
:::

:::quiz
Q: In the bank analogy, what is "dispatch"?
- The vault where money is kept
- *Handing your deposit slip to the teller
- The bank's rule book
> The store is the vault, the action is the slip, the reducer is the rule book, and dispatch is handing it over.

Q: What should a Redux reducer do with an action type it doesn't recognise?
- Throw an error
- *Return the current state unchanged
- Return undefined
> Every reducer receives every action, so unknown ones must be ignored by returning the state as it is.

Q: What does `useSelector((s) => s.account.balance)` do?
- Changes the balance
- *Reads the balance and re-renders the component when it changes
- Creates a new store
> Selectors read state and subscribe the component to that piece.

Q: Should the text typed in a deposit input box go in Redux?
- Yes, all state goes in Redux
- *No, it's local UI state; keep it in useState
> Only shared, important data goes in the store.
:::

:::remember
- Redux = one global **store**, changed only by **dispatching actions** to **pure reducers**.
- Bank analogy: vault = store, slip = action, teller = dispatch, rule book = reducer, passbook = selector.
- Redux reducers use `state = initialState` and **return state** in `default`.
- `combineReducers` joins feature reducers: `state.account`, `state.customer`.
- React: `<Provider store>`, `useSelector` to read, `useDispatch` to send actions.
- Keep local UI state local. Redux is for shared global state.
:::
