# Redux, Part 3: Async Redux (Thunks and RTK Query)

:::learn
- Why reducers can't fetch data, and the three places async code can go
- What a thunk is, explained with a waiter
- Writing thunks by hand, and with `createAsyncThunk` (pending / fulfilled / rejected)
- RTK Query: fetching and caching data with almost no code
- Build a mini project from scratch: User Directory
:::

## The problem: reducers must be pure

A reducer must give back the new state **immediately**, with no side effects. But loading data from an API takes time. So where does the `fetch` go?

You have three options:

1. **In the component** (e.g. in a `useEffect` or click handler), then dispatch the result. Simple, but the logic is stuck inside a component.
2. **In a thunk**: Redux's official place for async logic. Keeps components clean.
3. **RTK Query** (or React Query): a data-fetching tool that handles loading, caching and refetching for you.

## What is a thunk?

A **thunk** is a function you dispatch **instead of** a plain action object. Redux sees it's a function, runs it, and gives it `dispatch` and `getState`. Inside, you can wait for anything, and then dispatch real actions.

:::analogy Think of a waiter
A normal action is like saying "bring me water": the waiter can do it instantly. A thunk is like ordering a dish that needs cooking: the waiter says "noted" (*pending*), goes to the kitchen (the API), waits, then comes back with your food (*fulfilled*), or with "sorry, we're out" (*rejected*). You don't stand in the kitchen yourself; the waiter handles the waiting.
:::

[[fig:thunk-flow|A thunk sits between dispatch and the store. It runs async work, then dispatches normal actions with the results.]]

## A thunk by hand: deposit in another currency

The bank lets you deposit in EUR or GBP; we must convert to USD with an API first.

```js
// accountSlice.js (classic Redux style — works with RTK too)
export function deposit(amount, currency) {
  // USD: no conversion needed, return a normal action
  if (currency === "USD") return { type: "account/deposit", payload: amount };

  // other currencies: return a FUNCTION — that's the thunk
  return async function (dispatch, getState) {
    dispatch({ type: "account/convertingCurrency" });      // show a loading state

    const res = await fetch(
      `https://api.frankfurter.app/latest?amount=${amount}&from=${currency}&to=USD`
    );
    const data = await res.json();
    const converted = data.rates.USD;

    dispatch({ type: "account/deposit", payload: converted });   // the real action
  };
}
```

```jsx
// AccountOperations.jsx — the component doesn't know or care that it's async
dispatch(deposit(depositAmount, currency));

const isLoading = useSelector((state) => state.account.isLoading);
<button onClick={handleDeposit} disabled={isLoading}>
  {isLoading ? "Converting..." : `Deposit ${depositAmount}`}
</button>
```

In classic Redux you must install and add the thunk middleware:

```js
import { applyMiddleware, createStore } from "redux";
import { thunk } from "redux-thunk";
import { composeWithDevTools } from "@redux-devtools/extension";

const store = createStore(rootReducer, composeWithDevTools(applyMiddleware(thunk)));
```

With **RTK's `configureStore`, thunks are already on**: no setup.

## createAsyncThunk: thunks the RTK way

Most async work has the same three moments: **started, succeeded, failed**. `createAsyncThunk` creates a thunk that dispatches these three actions for you automatically:

| Moment | Action type created | Use it to… |
|---|---|---|
| started | `"user/fetchAddress/pending"` | set `status = "loading"` |
| success | `"user/fetchAddress/fulfilled"` | save the data from `action.payload` |
| error | `"user/fetchAddress/rejected"` | save `action.error.message` |

Try it: click the button and watch the three actions appear in the log over time.

[[demo:thunk]]

### Fast React Pizza: getting the user's address

```js
// features/user/userSlice.js
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getAddress } from "../../services/apiGeocoding";

function getPosition() {
  return new Promise(function (resolve, reject) {
    navigator.geolocation.getCurrentPosition(resolve, reject);
  });
}

// 1. Create the thunk: a name, and an async function
export const fetchAddress = createAsyncThunk("user/fetchAddress", async function () {
  const positionObj = await getPosition();
  const position = { latitude: positionObj.coords.latitude, longitude: positionObj.coords.longitude };

  const addressObj = await getAddress(position);
  const address = `${addressObj?.locality}, ${addressObj?.city} ${addressObj?.postcode}, ${addressObj?.countryName}`;

  return { position, address };          // ← becomes action.payload of "fulfilled"
});

const initialState = {
  username: "",
  status: "idle",       // "idle" | "loading" | "error"
  position: {},
  address: "",
  error: "",
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    updateName(state, action) {
      state.username = action.payload;
    },
  },
  // 2. Handle the three generated actions
  extraReducers: (builder) =>
    builder
      .addCase(fetchAddress.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchAddress.fulfilled, (state, action) => {
        state.position = action.payload.position;
        state.address = action.payload.address;
        state.status = "idle";
      })
      .addCase(fetchAddress.rejected, (state) => {
        state.status = "error";
        state.error = "There was a problem getting your address. Make sure to fill this field!";
      }),
});

export const { updateName } = userSlice.actions;
export default userSlice.reducer;
```

:::key reducers vs extraReducers
`reducers` = actions this slice **creates** itself. `extraReducers` = actions created **somewhere else** (like the thunk's pending/fulfilled/rejected, or another slice's actions) that this slice wants to respond to.
:::

### Using it in a component

```jsx
function CreateOrder() {
  const dispatch = useDispatch();
  const { username, status: addressStatus, position, address, error: errorAddress } =
    useSelector((state) => state.user);
  const isLoadingAddress = addressStatus === "loading";

  return (
    <Form method="POST">
      <input name="address" defaultValue={address} disabled={isLoadingAddress} required />
      {addressStatus === "error" && <p className="text-red-700">{errorAddress}</p>}

      {!position.latitude && !position.longitude && (
        <Button
          type="small"
          disabled={isLoadingAddress}
          onClick={(e) => {
            e.preventDefault();
            dispatch(fetchAddress());          // dispatch it like any action
          }}
        >
          Get position
        </Button>
      )}
    </Form>
  );
}
```

### Waiting for a thunk to finish

`dispatch(thunk())` returns a Promise. Call `.unwrap()` to get the result directly, or catch the error:

```jsx
async function handleClick() {
  try {
    const { address } = await dispatch(fetchAddress()).unwrap();
    toast.success(`Found: ${address}`);
  } catch (err) {
    toast.error(err.message);
  }
}
```

### Passing arguments and reading state

```js
export const fetchOrders = createAsyncThunk(
  "orders/fetch",
  async function (page, { getState, rejectWithValue }) {   // 1st arg: what you pass in
    const token = getState().user.token;                       // read the store
    const res = await fetch(`/api/orders?page=${page}`, { headers: { Authorization: token } });
    if (!res.ok) return rejectWithValue("Could not load orders");   // custom error payload
    return res.json();
  }
);

dispatch(fetchOrders(2));
```

## RTK Query: let Redux handle server data for you

Writing `status`, `error`, pending/fulfilled/rejected for **every** API call gets repetitive. **RTK Query** (included in Redux Toolkit) does it for you, with caching. The course uses React Query for this job, but RTK Query appears in many job codebases that already use Redux, so it's worth knowing.

```js
// services/pizzaApi.js
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const pizzaApi = createApi({
  reducerPath: "pizzaApi",
  baseQuery: fetchBaseQuery({ baseUrl: "https://react-fast-pizza-api.jonas.io/api" }),
  tagTypes: ["Order"],
  endpoints: (builder) => ({
    getMenu: builder.query({
      query: () => "menu",
      transformResponse: (res) => res.data,
    }),
    getOrder: builder.query({
      query: (id) => `order/${id}`,
      providesTags: (result, error, id) => [{ type: "Order", id }],
    }),
    updateOrder: builder.mutation({
      query: ({ id, ...patch }) => ({ url: `order/${id}`, method: "PATCH", body: patch }),
      invalidatesTags: (result, error, { id }) => [{ type: "Order", id }],   // refetch that order
    }),
  }),
});

// RTK Query GENERATES these hooks from the endpoint names
export const { useGetMenuQuery, useGetOrderQuery, useUpdateOrderMutation } = pizzaApi;
```

```js
// store.js — add the API's reducer and middleware
const store = configureStore({
  reducer: {
    user: userReducer,
    cart: cartReducer,
    [pizzaApi.reducerPath]: pizzaApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(pizzaApi.middleware),
});
```

```jsx
function Menu() {
  const { data: menu, isLoading, error } = useGetMenuQuery();
  if (isLoading) return <Loader />;
  if (error) return <Error />;
  return <ul>{menu.map((pizza) => <MenuItem pizza={pizza} key={pizza.id} />)}</ul>;
}

function MakePriority({ orderId }) {
  const [updateOrder, { isLoading }] = useUpdateOrderMutation();
  return (
    <button disabled={isLoading} onClick={() => updateOrder({ id: orderId, priority: true })}>
      Make priority
    </button>
  );
}
```

No slice, no thunk, no status field: loading, errors, caching and refetching are handled for you.

:::key Which one should I use?
- A few async actions tied to **app logic** (like "get my location") → **createAsyncThunk**.
- Lots of **server data** (lists, details, create/update/delete) in an app that already uses Redux → **RTK Query**.
- Server data in an app **without** Redux → **React Query** (chapter 19).
:::

:::try Try it yourself
1. Add a `fetchQuote` thunk with `createAsyncThunk` that loads a random quote from `https://dummyjson.com/quotes/random`. Show "Loading…", the quote, or an error, based on `status`.
2. Rewrite it with RTK Query (`useGetRandomQuoteQuery`). Add a "New quote" button using `refetch()`. Compare how much code each version needed.
:::

## Mini project: User Directory
A list of users and their posts loaded from a free test API, first with `createAsyncThunk` and then with RTK Query, so you can compare the two. It starts from an empty Vite project and uses <code>jsonplaceholder.typicode.com</code> (no key needed).

:::tip What you'll practise
- `createAsyncThunk` with `pending` / `fulfilled` / `rejected` in `extraReducers`
- Showing loading and error states from Redux
- RTK Query: `createApi`, `fetchBaseQuery` and an auto-generated hook
:::

### Project setup
```bash
npm create vite@latest user-directory -- --template react
cd user-directory && npm install @reduxjs/toolkit react-redux && npm run dev
```

### Project code
**src/usersSlice.js** (the thunk way)
```js
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export const fetchUsers = createAsyncThunk("users/fetch", async () => {
  const res = await fetch("https://jsonplaceholder.typicode.com/users");
  if (!res.ok) throw new Error("Could not load users");
  return res.json();
});

const usersSlice = createSlice({
  name: "users",
  initialState: { list: [], status: "idle", error: "" },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => { state.status = "loading"; })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.status = "idle";
        state.list = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message;
      });
  },
});

export default usersSlice.reducer;
```

**src/postsApi.js** (the RTK Query way)
```js
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const postsApi = createApi({
  reducerPath: "postsApi",
  baseQuery: fetchBaseQuery({ baseUrl: "https://jsonplaceholder.typicode.com/" }),
  endpoints: (build) => ({
    getPostsByUser: build.query({ query: (userId) => `posts?userId=${userId}` }),
  }),
});

export const { useGetPostsByUserQuery } = postsApi;
```

**src/store.js**
```js
import { configureStore } from "@reduxjs/toolkit";
import usersReducer from "./usersSlice";
import { postsApi } from "./postsApi";

export const store = configureStore({
  reducer: { users: usersReducer, [postsApi.reducerPath]: postsApi.reducer },
  middleware: (getDefault) => getDefault().concat(postsApi.middleware),
});
```

**src/main.jsx**: wrap `<App />` in `<Provider store={store}>`.

**src/App.jsx**
```jsx
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchUsers } from "./usersSlice";
import { useGetPostsByUserQuery } from "./postsApi";

export default function App() {
  const dispatch = useDispatch();
  const { list, status, error } = useSelector((s) => s.users);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  if (status === "loading") return <p>Loading users…</p>;
  if (status === "error") return <p>⛔ {error}</p>;

  return (
    <div style={{ maxWidth: 720, margin: "40px auto", fontFamily: "system-ui", display: "grid", gridTemplateColumns: "1fr 2fr", gap: 24 }}>
      <ul>
        {list.map((u) => (
          <li key={u.id}>
            <button onClick={() => setSelected(u.id)} style={{ fontWeight: u.id === selected ? 700 : 400 }}>{u.name}</button>
          </li>
        ))}
      </ul>
      {selected ? <Posts userId={selected} /> : <p>Pick a user to see their posts.</p>}
    </div>
  );
}

function Posts({ userId }) {
  const { data = [], isLoading, isError } = useGetPostsByUserQuery(userId);
  if (isLoading) return <p>Loading posts…</p>;
  if (isError) return <p>⛔ Could not load posts</p>;
  return (
    <ol>{data.map((p) => <li key={p.id}><strong>{p.title}</strong><p>{p.body}</p></li>)}</ol>
  );
}
```

### How the project works
- `createAsyncThunk` dispatches `users/fetch/pending` first, then `fulfilled` or `rejected`. Your slice turns those into a `status`.
- With RTK Query you write **no** reducer and no `useEffect`. The generated hook fetches, caches, and gives you `isLoading` and `isError`.
- Click user 1, then user 2, then user 1 again: the second time is instant, because RTK Query cached it.

:::try Stretch goals
- Add a "Retry" button that dispatches `fetchUsers()` again after an error (turn off Wi-Fi to test).
- Add a `addPost` mutation with `build.mutation` and invalidate the posts list with tags.
- Show the Redux DevTools timeline of the thunk's three actions.
:::

:::quiz
Q: What is a thunk in Redux?
- A special kind of reducer
- *A function you dispatch that can run async code and then dispatch real actions
- A selector
> Thunks are middleware-powered functions that receive `dispatch` and `getState`.

Q: Which three actions does createAsyncThunk generate?
- start, middle, end
- *pending, fulfilled, rejected
- loading, success, failure
> Handle them in `extraReducers` with `builder.addCase(...)`.

Q: Where do you handle a thunk's actions in a slice?
- In `reducers`
- *In `extraReducers`
- In `initialState`
> `extraReducers` responds to actions created outside the slice's own `reducers`.

Q: What does RTK Query generate from an endpoint named `getMenu`?
- A slice called getMenu
- *A hook called `useGetMenuQuery`
- A thunk called fetchMenu
> Queries become `use<Name>Query`, mutations become `use<Name>Mutation`.
:::

:::remember
- Reducers stay pure. Async work goes in components, thunks, or RTK Query.
- A thunk is a function you dispatch; it gets `dispatch` and `getState`.
- `createAsyncThunk` = automatic `pending` / `fulfilled` / `rejected` actions; handle them in `extraReducers`.
- `.unwrap()` gives you the result (or throws) after dispatching a thunk.
- RTK Query generates data-fetching hooks with caching built in.
:::
