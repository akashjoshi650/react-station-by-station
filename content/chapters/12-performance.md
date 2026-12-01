# Performance: Making Apps Fast

:::learn
- When and why components re-render
- How to spot slow components with the React DevTools Profiler
- `memo`, `useMemo` and `useCallback`, explained simply
- Code splitting with `lazy` and `Suspense`
- Build a mini project from scratch: Fast Song Search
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

## Mini project: Fast Song Search
A searchable list of 10,000 fake songs that stays smooth while you type, plus a heavy "Stats" panel that only downloads when you open it. It starts from an empty Vite project.

:::tip What you'll practise
- Finding slow renders with the React DevTools Profiler
- `memo` to skip re-rendering a component whose props didn't change
- `useMemo` for expensive calculations and `useCallback` for stable functions
- `useDeferredValue` to keep typing smooth
- `lazy` + `Suspense` to split code
:::

### Project setup
```bash
npm create vite@latest fast-search -- --template react
cd fast-search && npm install && npm run dev
```
Install the **React Developer Tools** browser extension so you can use the Profiler tab.

### Project code
**src/App.jsx**
```jsx
import { lazy, memo, Suspense, useCallback, useDeferredValue, useMemo, useState } from "react";

const Stats = lazy(() => import("./Stats"));

const songs = Array.from({ length: 10000 }, (_, i) => ({
  id: i,
  name: `Song ${i} ${["Monsoon", "Midnight", "Sunrise", "Highway", "Echo"][i % 5]}`,
  seconds: 120 + ((i * 37) % 240),
}));

export default function App() {
  const [query, setQuery] = useState("");
  const [favs, setFavs] = useState([]);
  const [showStats, setShowStats] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const results = useMemo(
    () => songs.filter((p) => p.name.toLowerCase().includes(deferredQuery.toLowerCase())),
    [deferredQuery]
  );

  const toggleFav = useCallback((id) => {
    setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  }, []);

  return (
    <div style={{ maxWidth: 640, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Fast Song Search</h1>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try: monsoon" />
      <p>{results.length} results · ⭐ {favs.length} favourites</p>
      <button onClick={() => setShowStats((s) => !s)}>{showStats ? "Hide" : "Show"} stats</button>

      {showStats && (
        <Suspense fallback={<p>Loading stats…</p>}>
          <Stats songs={results} />
        </Suspense>
      )}

      <SongList items={results.slice(0, 300)} favs={favs} onToggle={toggleFav} />
    </div>
  );
}

const SongList = memo(function SongList({ items, favs, onToggle }) {
  return (
    <ul>
      {items.map((p) => (
        <li key={p.id}>
          {p.name} ({Math.floor(p.seconds / 60)}:{String(p.seconds % 60).padStart(2, "0")}){" "}
          <button onClick={() => onToggle(p.id)}>{favs.includes(p.id) ? "★" : "☆"}</button>
        </li>
      ))}
    </ul>
  );
});
```

**src/Stats.jsx**
```jsx
export default function Stats({ songs }) {
  const lengths = songs.map((s) => s.seconds);
  const avg = lengths.reduce((a, b) => a + b, 0) / (lengths.length || 1);
  const total = lengths.reduce((a, b) => a + b, 0);
  return (
    <p style={{ background: "#f1f3f5", padding: 12, borderRadius: 8 }}>
      Shortest {Math.min(...lengths)}s · Longest {Math.max(...lengths)}s · Average {avg.toFixed(0)}s · Total {Math.round(total / 3600)} hours
    </p>
  );
}
```

### How the project works
- `useDeferredValue` lets the input update **first**; the big filter runs with a slightly older value when React has time.
- `useMemo` re-runs the filter only when `deferredQuery` changes, not when you add a favourite.
- `SongList` is wrapped in `memo`. Because `toggleFav` comes from `useCallback`, its props stay the same when only `showStats` changes, so the list doesn't re-render.
- `Stats.jsx` becomes its own small file in the build. Open the Network tab: it only downloads the first time you click "Show stats".

:::try Stretch goals
- Record a Profiler session before and after removing `memo`, and compare the render times.
- Remove `useCallback` from `toggleFav` and see in the Profiler that the list re-renders again.
- Run `npm run build` and find the separate `Stats-*.js` file in `dist/assets`.
:::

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
