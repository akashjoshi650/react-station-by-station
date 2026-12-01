# React Query: Managing Server Data

:::learn
- Why data from a server needs different tools than UI state
- The core ideas: queries, mutations, query keys, the cache, fresh vs stale
- Reading data with `useQuery` and changing it with `useMutation`, wrapped in custom hooks
- Filters, sorting, pagination and prefetching driven by the URL
- Optimistic updates: making the UI feel instant
- Build a mini project from scratch: Reading List
:::

**TanStack Query** (everyone still calls it **React Query**) is one of the most useful libraries in the React world. Once you use it, you'll never go back to fetching in `useEffect`.

## Why server data is different

UI state (is the menu open?) lives in your app and only changes when **you** change it. **Server state** (the list of cabins) lives on a server:

- it's **asynchronous**: loading takes time and can fail,
- it's **shared**: other users can change it while you're looking at it,
- your copy can become **out of date** without you knowing.

Doing this properly with `useEffect` + `useState` means writing, for **every** request: loading state, error state, cancelling old requests, avoiding duplicate requests, caching, refetching when data changes… That's a lot of code, and it's easy to get wrong.

:::analogy Think of a fridge and the market
The **server** is the market: that's where the real, fresh food is. React Query keeps a copy in your **fridge** (the cache) so you can use it instantly without going to the market each time.
- It knows when food gets **old** (stale) and quietly buys fresh groceries in the background.
- If two people in the house want milk at the same time, it makes **one** trip, not two (deduplication).
- When you buy something new or throw something out (a **mutation**), it marks the old stock as **expired** (invalidation) and restocks.
:::

[[fig:react-query|React Query sits between your components and the server. Components read from the cache; React Query decides when to fetch.]]

## What React Query does for you

- **Caching**: revisit a page and the data shows instantly.
- **Deduplication**: ten components asking for `["cabins"]` → one request.
- **Background refetching** when data is stale: on window focus, reconnect, or a timer.
- **Loading and error states** out of the box.
- **Retries** failed requests automatically (3 times by default).
- **Mutations** with easy cache updates.
- **Pagination, infinite scroll, prefetching, optimistic updates.**
- **DevTools** to see everything in the cache.

## Setup

```bash
npm install @tanstack/react-query @tanstack/react-query-devtools
```

```jsx
// App.jsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,   // data stays "fresh" for 60 seconds
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ReactQueryDevtools initialIsOpen={false} />
      <GlobalStyles />
      <BrowserRouter>{/* routes */}</BrowserRouter>
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
```

The **QueryClient** holds the cache. The **Provider** makes it available to every component, like a Context.

## Reading data: useQuery

```jsx
import { useQuery } from "@tanstack/react-query";
import { getCabins } from "../../services/apiCabins";

function CabinTable() {
  const { isPending, data: cabins, error } = useQuery({
    queryKey: ["cabins"],     // the name of this data in the cache
    queryFn: getCabins,       // a function that returns a Promise
  });

  if (isPending) return <Spinner />;
  if (error) return <ErrorMessage message={error.message} />;

  return cabins.map((cabin) => <CabinRow cabin={cabin} key={cabin.id} />);
}
```

That's it. No `useEffect`, no `useState`, no AbortController.

### The query key

The **query key** is the label on the box in the fridge. It identifies the data in the cache.

- It's always an **array**: `["cabins"]`, `["booking", 42]`, `["bookings", filter, sortBy, page]`.
- **Every variable the query depends on goes in the key.** When any part changes, React Query treats it as different data, fetches it, and caches it separately.

```jsx
// ✅ the id is in the key — booking 42 and booking 43 are cached separately
useQuery({ queryKey: ["booking", bookingId], queryFn: () => getBooking(bookingId) });

// ❌ bug: every booking shares one cache entry, so you'll see the wrong booking
useQuery({ queryKey: ["booking"], queryFn: () => getBooking(bookingId) });
```

### isPending vs isFetching

| Flag | True when | Use it for |
|---|---|---|
| `isPending` | there's **no data yet** (first load) | full-page spinner |
| `isFetching` | **any** request is running, including background refetches | a small "updating…" indicator |
| `isError` / `error` | the request failed (after retries) | error message |

:::tip Version note
In React Query v5 (current), the first-load flag is `isPending`. Older code and the course videos use `isLoading`, which in v5 means "pending **and** fetching". For the first-load spinner, either works.
:::

### Fresh, stale, and garbage collection

Try it. Press the buttons and watch what React Query does with the cache:

[[demo:rq]]

- **Fresh**: data younger than `staleTime`. React Query serves it from the cache and **doesn't refetch**.
- **Stale**: older than `staleTime`. React Query still **shows it instantly**, but refetches in the background on triggers: a component mounting, the window regaining focus, or the network reconnecting.
- **Inactive**: no component uses it anymore. After `gcTime` (default 5 minutes) it's deleted.

The default `staleTime` is **0**: data is stale immediately. That's why you often see a refetch when you come back to the browser tab.

## The custom-hook pattern

Don't scatter `useQuery` calls everywhere. Wrap each in a small custom hook inside its feature folder:

```jsx
// features/cabins/useCabins.js
export function useCabins() {
  const { isPending, data: cabins, error } = useQuery({
    queryKey: ["cabins"],
    queryFn: getCabins,
  });
  return { isPending, cabins, error };
}

// features/bookings/useBooking.js — reading the id from the URL
export function useBooking() {
  const { bookingId } = useParams();
  const { isPending, data: booking, error } = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => getBooking(bookingId),
    retry: false,                  // a missing booking won't appear on retry
  });
  return { isPending, booking, error };
}
```

Components become one line: `const { isPending, cabins } = useCabins();`.

## Changing data: useMutation

A **mutation** is any create, update or delete. After it succeeds, you **invalidate** the related queries so they refetch.

```jsx
// features/cabins/useDeleteCabin.js
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { deleteCabin as deleteCabinApi } from "../../services/apiCabins";

export function useDeleteCabin() {
  const queryClient = useQueryClient();

  const { isPending: isDeleting, mutate: deleteCabin } = useMutation({
    mutationFn: deleteCabinApi,          // receives whatever you pass to mutate()
    onSuccess: () => {
      toast.success("Cabin successfully deleted");
      queryClient.invalidateQueries({ queryKey: ["cabins"] });   // mark stale → refetch
    },
    onError: (err) => toast.error(err.message),
  });

  return { isDeleting, deleteCabin };
}

// in CabinRow
const { isDeleting, deleteCabin } = useDeleteCabin();
<button onClick={() => deleteCabin(cabin.id)} disabled={isDeleting}>Delete</button>
```

:::key You never update lists by hand
After creating, editing or deleting, you don't write `setCabins(...)`. You just say "the cabins are out of date", and React Query refetches, and **every** component showing cabins updates by itself.
:::

### Create and edit

```jsx
export function useCreateCabin() {
  const queryClient = useQueryClient();
  const { mutate: createCabin, isPending: isCreating } = useMutation({
    mutationFn: createEditCabin,
    onSuccess: () => {
      toast.success("New cabin successfully created");
      queryClient.invalidateQueries({ queryKey: ["cabins"] });
    },
    onError: (err) => toast.error(err.message),
  });
  return { isCreating, createCabin };
}

export function useEditCabin() {
  const queryClient = useQueryClient();
  const { mutate: editCabin, isPending: isEditing } = useMutation({
    // mutationFn takes ONE argument, so pass an object
    mutationFn: ({ newCabinData, id }) => createEditCabin(newCabinData, id),
    onSuccess: () => {
      toast.success("Cabin successfully edited");
      queryClient.invalidateQueries({ queryKey: ["cabins"] });
    },
    onError: (err) => toast.error(err.message),
  });
  return { isEditing, editCabin };
}

// in the form: per-call callbacks run in addition to the hook's own
editCabin({ newCabinData: { ...data, image }, id: editId }, { onSuccess: () => { reset(); onCloseModal?.(); } });
```

### Updating the cache directly

Sometimes you already **have** the new data, so there's no need to refetch:

```jsx
onSuccess: (user) => {
  queryClient.setQueryData(["user"], user);     // put it straight into the cache
}
```

## Filters, sorting and pagination from the URL

Putting these in the URL (`?status=checked-in&sortBy=startDate-desc&page=2`) makes views shareable. The hook reads the URL and builds the query key from it:

```jsx
export function useBookings() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  // FILTER
  const filterValue = searchParams.get("status");
  const filter = !filterValue || filterValue === "all" ? null : { field: "status", value: filterValue };

  // SORT
  const sortByRaw = searchParams.get("sortBy") || "startDate-desc";
  const [field, direction] = sortByRaw.split("-");
  const sortBy = { field, direction };

  // PAGINATION
  const page = !searchParams.get("page") ? 1 : Number(searchParams.get("page"));

  const { isPending, data: { data: bookings, count } = {}, error } = useQuery({
    queryKey: ["bookings", filter, sortBy, page],
    queryFn: () => getBookings({ filter, sortBy, page }),
  });

  // PRE-FETCH the next and previous pages so clicking feels instant
  const pageCount = Math.ceil(count / PAGE_SIZE);
  if (page < pageCount)
    queryClient.prefetchQuery({
      queryKey: ["bookings", filter, sortBy, page + 1],
      queryFn: () => getBookings({ filter, sortBy, page: page + 1 }),
    });
  if (page > 1)
    queryClient.prefetchQuery({
      queryKey: ["bookings", filter, sortBy, page - 1],
      queryFn: () => getBookings({ filter, sortBy, page: page - 1 }),
    });

  return { isPending, error, bookings, count };
}
```

The UI controls just change the URL:

```jsx
function Filter({ filterField, options }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = searchParams.get(filterField) || options[0].value;

  function handleClick(value) {
    searchParams.set(filterField, value);
    if (searchParams.get("page")) searchParams.set("page", 1);   // reset to page 1 on a new filter
    setSearchParams(searchParams);
  }

  return (
    <StyledFilter>
      {options.map((o) => (
        <FilterButton key={o.value} onClick={() => handleClick(o.value)} $active={o.value === current} disabled={o.value === current}>
          {o.label}
        </FilterButton>
      ))}
    </StyledFilter>
  );
}

<Filter filterField="status" options={[
  { value: "all", label: "All" },
  { value: "checked-out", label: "Checked out" },
  { value: "checked-in", label: "Checked in" },
  { value: "unconfirmed", label: "Unconfirmed" },
]} />
```

## Dependent queries: wait for something first

```jsx
const { user } = useUser();
const { data: settings } = useQuery({
  queryKey: ["settings", user?.id],
  queryFn: () => getSettings(user.id),
  enabled: !!user,       // don't run until we have a user
});
```

## Optimistic updates: instant UI

For small actions (like, toggle, check a box) you can update the screen **before** the server answers, and roll back if it fails.

:::analogy Think of a confident waiter
You ask for more water, and the waiter writes "water ✓" on your table's list before even walking to the kitchen, because it almost always works. If the kitchen says "we're out", the waiter crosses it off and apologises.
:::

Click the heart. It turns red **instantly**. Tick "make the server fail" to see the rollback:

[[demo:optimistic]]

```jsx
export function useToggleFavourite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isFav }) => updateCabin(id, { isFav }),

    onMutate: async ({ id, isFav }) => {
      await queryClient.cancelQueries({ queryKey: ["cabins"] });        // stop refetches overwriting us
      const previous = queryClient.getQueryData(["cabins"]);             // remember the old data
      queryClient.setQueryData(["cabins"], (old) =>
        old.map((c) => (c.id === id ? { ...c, isFav } : c))              // change the cache now
      );
      return { previous };                                              // passed to onError
    },

    onError: (err, vars, context) => {
      queryClient.setQueryData(["cabins"], context.previous);            // roll back
      toast.error("Couldn't update");
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: ["cabins"] }),   // sync with the server
  });
}
```

## Useful options

| Option | What it does | Default |
|---|---|---|
| `staleTime` | How long data counts as fresh | 0 |
| `gcTime` | How long unused data stays in the cache | 5 minutes |
| `retry` | How many times to retry a failed query | 3 |
| `enabled` | `false` = don't run yet | true |
| `refetchOnWindowFocus` | Refetch when you come back to the tab (if stale) | true |
| `refetchInterval` | Poll every N ms (e.g. live dashboards) | off |
| `placeholderData: keepPreviousData` | Keep showing the old page while the next one loads | — |
| `select` | Transform/pick part of the data for this component | — |

## React Query DevTools

The floating flower icon opens the DevTools. You'll see every query key, its status (fresh, fetching, stale, inactive), the data inside, and buttons to refetch, invalidate or reset. Use it whenever something doesn't refresh as expected.

## React Query vs Redux vs Context

| | Holds | Example |
|---|---|---|
| React Query | **Server state**: anything from an API | cabins, bookings, user |
| Redux / Zustand | Complex **global UI state** | a big editor, a cart before checkout |
| Context | Small, rarely-changing **UI state** | dark mode, current language |
| useState | **Local** UI state | is this dropdown open |

Most modern apps use **React Query + a little Context/useState**, and need Redux only for heavy client-side logic.

## Common mistakes

1. Forgetting a variable in the **query key**, so different data shares one cache entry.
2. Calling `useQuery` conditionally (it's a hook!). Use `enabled` instead.
3. Copying query data into `useState`. Just use `data` directly; it stays in sync.
4. Forgetting to **invalidate** after a mutation, so the list looks stale.
5. Passing two arguments to `mutate(a, b)`. The second argument is for options; pass one object instead.
6. Setting a huge `staleTime` everywhere, so users see old data. Choose per query.

:::try Try it yourself
Use the free API `https://dummyjson.com/products`:
1. A `useProducts()` hook with `useQuery` and a loading/error UI.
2. Search: put the search text in the URL and in the query key (`/products/search?q=`).
3. Pagination with `?page=` and `limit/skip`, prefetching the next page.
4. A delete button with `useMutation` + invalidation, then convert it to an optimistic update.
:::

## Mini project: Reading List
A list of books you want to read, stored in a tiny local REST API. You load, add, mark as read and delete books, and React Query keeps everything in sync. It starts from an empty Vite project.

:::tip What you'll practise
- `QueryClientProvider`, `useQuery` and query keys
- `useMutation` with `invalidateQueries`
- `isPending`, `isError` and background refetching
- An optimistic "mark as read" update
- The React Query DevTools
:::

### Project setup
```bash
npm create vite@latest reading-list -- --template react
cd reading-list
npm install @tanstack/react-query @tanstack/react-query-devtools
```
Create **db.json** in the project root, then run the fake API in a second terminal with `npx json-server db.json --port 4000`:
```json
{
  "books": [
    { "id": "1", "title": "Atomic Habits", "read": false },
    { "id": "2", "title": "The Pragmatic Programmer", "read": true }
  ]
}
```

### Project code
**src/api.js**
```js
const URL = "http://localhost:4000/books";

export async function getBooks() {
  const res = await fetch(URL);
  if (!res.ok) throw new Error("Could not load books");
  return res.json();
}
export async function addBook(title) {
  await fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, read: false }) });
}
export async function updateBook({ id, read }) {
  await fetch(`${URL}/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read }) });
}
export async function deleteBook(id) {
  await fetch(`${URL}/${id}`, { method: "DELETE" });
}
```

**src/main.jsx**
```jsx
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import App from "./App";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={queryClient}>
    <App />
    <ReactQueryDevtools />
  </QueryClientProvider>
);
```

**src/App.jsx**
```jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addBook, deleteBook, getBooks, updateBook } from "./api";

export default function App() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");

  const { data: books = [], isPending, isError, error, isFetching } = useQuery({
    queryKey: ["books"],
    queryFn: getBooks,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["books"] });

  const add = useMutation({ mutationFn: addBook, onSuccess: () => { setTitle(""); refresh(); } });
  const remove = useMutation({ mutationFn: deleteBook, onSuccess: refresh });

  const toggle = useMutation({
    mutationFn: updateBook,
    onMutate: async ({ id, read }) => {
      await queryClient.cancelQueries({ queryKey: ["books"] });
      const previous = queryClient.getQueryData(["books"]);
      queryClient.setQueryData(["books"], (old) => old.map((b) => (b.id === id ? { ...b, read } : b)));
      return { previous };
    },
    onError: (_err, _vars, context) => queryClient.setQueryData(["books"], context.previous),
    onSettled: refresh,
  });

  if (isPending) return <p>Loading…</p>;
  if (isError) return <p>⛔ {error.message}. Is json-server running?</p>;

  return (
    <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>📚 Reading List {isFetching && <small>(refreshing…)</small>}</h1>
      <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) add.mutate(title.trim()); }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book title…" />
        <button disabled={add.isPending}>{add.isPending ? "Adding…" : "Add"}</button>
      </form>
      <ul>
        {books.map((b) => (
          <li key={b.id}>
            <label style={{ textDecoration: b.read ? "line-through" : "none" }}>
              <input type="checkbox" checked={b.read} onChange={() => toggle.mutate({ id: b.id, read: !b.read })} />
              {b.title}
            </label>{" "}
            <button onClick={() => remove.mutate(b.id)} disabled={remove.isPending}>✕</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### How the project works
- `useQuery` fetches once, caches the result under the key `["books"]`, and refetches in the background when you come back to the tab.
- After adding or deleting, `invalidateQueries` marks the cache as old, so React Query fetches the fresh list by itself.
- The "mark as read" mutation is **optimistic**: it changes the cache first so the tick feels instant, and rolls back in `onError` if the server fails. Stop json-server and click a checkbox to see it.
- Open the DevTools panel (flower icon) to watch the cache.

:::try Stretch goals
- Add a book detail query with the key `["books", id]`.
- Add pagination with `?_page=1&_per_page=5` and include the page in the query key.
- Prefetch the next page with `queryClient.prefetchQuery`.
:::

:::quiz
Q: What is the queryKey for?
- Authentication
- *Identifying the data in the cache; different keys are cached separately
- Choosing the HTTP method
> Put every variable the query depends on into the key.

Q: After deleting a cabin, how should the list update?
- Reload the page
- *`queryClient.invalidateQueries({ queryKey: ["cabins"] })` in onSuccess
- Remove it with useState
> Invalidation marks the cached cabins stale, and every component showing them refetches.

Q: Data is stale. What does React Query show?
- A spinner until the new data arrives
- *The cached (stale) data immediately, while refetching in the background
- Nothing
> Stale data is still shown; it's just refreshed when a trigger happens.

Q: How do you stop a query from running until you have a userId?
- Wrap useQuery in an if statement
- *Pass `enabled: !!userId`
- Use useEffect
> Hooks can't be conditional; `enabled` pauses the query.
:::

:::remember
- Server state is async, shared and can go stale; React Query manages it for you.
- `useQuery({ queryKey, queryFn })` reads; put every dependency in the key.
- `useMutation({ mutationFn, onSuccess })` writes; invalidate related queries after.
- Fresh = served from cache; stale = shown and refreshed in the background.
- Wrap queries and mutations in feature custom hooks.
- Prefetch for instant pagination; use optimistic updates for instant small actions.
:::
