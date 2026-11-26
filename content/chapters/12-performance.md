# Performance: Making Apps Fast

:::learn
- When and why components re-render
- How to spot slow components with the React DevTools Profiler
- `memo`, `useMemo` and `useCallback`, explained simply
- Code splitting with `lazy` and `Suspense`
:::

:::key First rule of performance
**Don't optimise until something is actually slow.** React is fast by default. Most re-renders are cheap and harmless. Measure first, then fix.
:::

## When does a component re-render?

Only three reasons:

1. Its own **state** changed.
2. A **context** it reads changed.
3. Its **parent** re-rendered (this one causes most unnecessary renders).

Click the buttons below. Each box flashes when it renders. Notice how a change at the top makes **everything below** render, unless it's wrapped in `memo`:

[[demo:rerender]]

A render that produces no change on screen is a **wasted render**. It only matters when the component is slow or renders very often.

## Measuring: the Profiler

Install **React Developer Tools** in your browser. In the **Profiler** tab, press record, click around your app, and stop. You'll see which components rendered, **why**, and how long each took. In its settings, turn on "Highlight updates when components render" to see flashes like in the demo.

## Trick 1: pass slow components as children

```jsx
function Counter({ children }) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <button onClick={() => setCount((c) => c + 1)}>{count}</button>
      {children}
    </div>
  );
}

// SlowComponent was created by App, not by Counter,
// so it does NOT re-render when count changes
<Counter>
  <SlowComponent />
</Counter>
```

## memo: "skip me if my props didn't change"

```jsx
import { memo } from "react";

const Archive = memo(function Archive({ show }) {
  // ...expensive list of 10,000 posts
});
```

Now when the parent re-renders, React first checks: **are Archive's props the same as last time?** If yes, it skips rendering Archive (and its children).

:::analogy Think of a teacher checking homework
Without memo, the teacher re-checks every page of your notebook each day. With memo, the teacher first asks "did anything change since yesterday?". If not, they skip it.
:::

### The catch: objects and functions

```jsx
function App() {
  const options = { show: false };                // a NEW object every render
  const handleAdd = (post) => { ... };           // a NEW function every render
  return <Archive options={options} onAddPost={handleAdd} />;   // memo is useless!
}
```

In JavaScript, `{} === {}` is **false**: two objects that look the same are still different objects. So every render creates "new" props, and memo always thinks they changed. That's what `useMemo` and `useCallback` fix.

## useMemo: remember a value

```jsx
const options = useMemo(() => {
  return { show: false, title: `Post archive in addition to ${posts.length} main posts` };
}, [posts.length]);   // only create a new object when posts.length changes
```

Also great for **slow calculations**:

```jsx
const sortedProducts = useMemo(() => slowSort(products), [products]);
```

## useCallback: remember a function

```jsx
const handleAddPost = useCallback(function handleAddPost(post) {
  setPosts((posts) => [post, ...posts]);
}, []);
```

`useCallback(fn, deps)` is exactly the same as `useMemo(() => fn, deps)`. It's just shorter for functions.

:::tip When should I use them? Only these three cases
1. To keep props stable for a component wrapped in `memo`.
2. To avoid re-running a genuinely slow calculation.
3. To keep a value stable when it's a dependency of `useEffect` (to avoid infinite loops).

State setters and `dispatch` are already stable, so never wrap them.
:::

:::tip The React Compiler
Newer React projects can use the **React Compiler**, which adds memoisation automatically. You'll write less `useMemo`/`useCallback` by hand in the future, but interviewers still ask how they work.
:::

## Memoising a context value

```jsx
const value = useMemo(() => {
  return { posts: searchedPosts, onAddPost: handleAddPost, searchQuery, setSearchQuery };
}, [searchedPosts, searchQuery]);

return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
```

Without this, every render of the Provider creates a new `value` object, and **every consumer re-renders**.

## Code splitting: load pages only when needed

By default, Vite puts your whole app in **one big JavaScript file**. Users download every page, even ones they never visit. **Code splitting** breaks it into pieces that load on demand.

```jsx
import { lazy, Suspense } from "react";

const Homepage = lazy(() => import("./pages/Homepage"));
const Product = lazy(() => import("./pages/Product"));
const Pricing = lazy(() => import("./pages/Pricing"));
const AppLayout = lazy(() => import("./pages/AppLayout"));

<BrowserRouter>
  <Suspense fallback={<SpinnerFullPage />}>
    <Routes>
      <Route index element={<Homepage />} />
      <Route path="product" element={<Product />} />
      <Route path="pricing" element={<Pricing />} />
      <Route path="app" element={<AppLayout />} />
    </Routes>
  </Suspense>
</BrowserRouter>
```

`Suspense` shows the `fallback` while a page's code is downloading. Run `npm run build` to see the separate chunks and their sizes.

## Keeping typing smooth: useTransition

```jsx
const [isPending, startTransition] = useTransition();

function handleSearch(e) {
  setInput(e.target.value);                            // urgent: the input updates instantly
  startTransition(() => setQuery(e.target.value));     // not urgent: the big list can wait
}
```

## useEffect rules, summarised

- List **every** value from the component used inside the effect in its dependencies.
- Don't use **objects or arrays** as dependencies (they're new every render). Use primitives, or create them inside the effect.
- If you need a function in an effect, move it **inside** the effect, or wrap it in `useCallback`.
- If an effect updates several pieces of state, consider `useReducer` and depend only on `dispatch`.

:::quiz
Q: A parent re-renders. Its child is wrapped in `memo` and receives `onClick={() => ...}`. Does the child re-render?
- No, memo stops it
- *Yes, because the arrow function is a new function every render
> Wrap the function in `useCallback` so the prop stays the same.

Q: What's the difference between useMemo and useCallback?
- useMemo is for state, useCallback is for effects
- *useMemo remembers a calculated value; useCallback remembers a function
- They're unrelated
> `useCallback(fn, deps)` equals `useMemo(() => fn, deps)`.

Q: What does `lazy(() => import("./Pricing"))` do?
- Makes Pricing render faster
- *Downloads Pricing's code only when it's first needed
- Delays rendering by a second
> That's code splitting. Wrap lazy components in Suspense.
:::

:::remember
- Measure first with the Profiler. Most re-renders are fine.
- Re-render triggers: own state, context, parent.
- `memo` skips re-renders when props are equal; keep props stable with `useMemo`/`useCallback`.
- Memoise Context values.
- Split code per page with `lazy` + `Suspense`.
:::
