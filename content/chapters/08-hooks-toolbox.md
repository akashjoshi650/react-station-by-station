# The Hooks Toolbox: Every Hook Explained

:::learn
- What hooks are, and the two rules you must never break
- Every built-in hook you'll meet, each with an analogy, code, and when to use it
- How to make your own custom hooks
- Build a mini project from scratch: Focus Timer (Pomodoro)
:::

## What is a hook?

A **hook** is a special function whose name starts with `use`. Hooks let your component **plug into React's powers**: memory (state), side effects, references to page elements, shared data and more.

:::analogy Think of hooks as plug sockets
Your component is a room. React is the building's power supply. Each hook is a socket: one gives you memory, one gives you effects, one connects to shared data. You plug in only what you need.
:::

## The two rules of hooks

1. **Only call hooks at the top level** of your component. Never inside `if`, loops, nested functions, or after an early `return`.
2. **Only call hooks inside React components or custom hooks.**

**Why?** React doesn't know your hooks by name. It remembers them **by their order**: "the 1st hook is the `step` state, the 2nd is the `isOpen` state…". If an `if` skips a hook on one render, everything after it shifts, and React gives the wrong data to the wrong hook.

:::analogy Think of a row of school lockers
React gives your component a row of numbered lockers: hook #1 uses locker 1, hook #2 uses locker 2. If one day you skip hook #1, hook #2 opens locker 1 and finds someone else's stuff.
:::

```jsx
// ❌ breaks the order
if (rating > 8) {
  const [isTop, setIsTop] = useState(true);
}

// ✅ always call it, or just calculate the value
const isTop = rating > 8;
```

## The hooks map

| Hook | One-line job | Chapter |
|---|---|---|
| `useState` | Remember a value; re-render when it changes | 3 |
| `useEffect` | Run side effects after rendering | 7 |
| `useRef` | Remember a value *without* re-rendering; grab DOM elements | here |
| `useReducer` | Manage complex state with actions | 9 |
| `useContext` | Read shared data from a Provider | 11 |
| `useMemo` | Remember the result of a slow calculation | 12 |
| `useCallback` | Remember a function between renders | 12 |
| `useTransition` | Mark an update as "not urgent" | 12 |
| `useDeferredValue` | Get a slightly delayed copy of a value | 12 |
| `useLayoutEffect` | Effect that runs *before* the browser paints | here |
| `useId` | Create unique IDs for form labels | here |
| `useOptimistic` | Show a change before the server confirms (React 19) | 22 |
| `useActionState` | Form state from a server action (React 19) | 22 |
| `useFormStatus` | Is the parent form submitting? (React 19) | 22 |
| `use` | Read a Promise or context (React 19) | here |

## useState, extra tricks

You know `useState` from chapter 3. Two more things:

**Lazy initial state.** If the starting value is expensive (like reading localStorage), pass a **function**. React calls it only on the first render.

```jsx
// ❌ reads localStorage on EVERY render (result is ignored after the first)
const [watched, setWatched] = useState(JSON.parse(localStorage.getItem("watched")));

// ✅ reads it once
const [watched, setWatched] = useState(() => {
  const stored = localStorage.getItem("watched");
  return stored ? JSON.parse(stored) : [];
});
```

**The initial value is used only once.** If a prop changes later, state built from it won't update by itself. Either calculate the value (derived state) or reset the component with a `key`.

## useRef: a box React doesn't watch

`useRef` gives you a box with a `.current` property. You can put anything in it. It **survives re-renders** like state, but **changing it doesn't re-render** the component.

:::analogy Think of a sticky note in your pocket
State is the whiteboard at the front of class: when it changes, everyone looks. A ref is a sticky note in your pocket: you can read and change it whenever you like, but nobody else notices, so nothing gets redrawn.
:::

| | State | Ref |
|---|---|---|
| Remembers between renders | ✅ | ✅ |
| Changing it re-renders | ✅ | ❌ |
| How you change it | `setX(new)` | `ref.current = new` |
| Read it while rendering JSX? | ✅ | ❌ (only in effects/handlers) |

### Use 1: grabbing a DOM element

```jsx
function Search({ query, setQuery }) {
  const inputEl = useRef(null);

  useEffect(() => {
    inputEl.current.focus();     // focus the input when the app loads
  }, []);

  return <input ref={inputEl} value={query} onChange={(e) => setQuery(e.target.value)} />;
}
```

### Use 2: remembering something quietly

```jsx
const countRef = useRef(0);

useEffect(() => {
  if (userRating) countRef.current++;   // how many times did they change their rating?
}, [userRating]);
```

Other good uses: a timer ID, the previous value of some state, "is this the first render?".

## useContext (preview)

```jsx
const ThemeContext = createContext("light");

function Button() {
  const theme = useContext(ThemeContext);    // read the nearest Provider's value
  return <button className={theme}>Click</button>;
}
```

Full chapter: 11.

## useMemo and useCallback (preview)

```jsx
const sortedList = useMemo(() => slowSort(items), [items]);   // remember a RESULT
const handleAdd = useCallback((item) => setItems((i) => [...i, item]), []);   // remember a FUNCTION
```

They're performance tools. Full chapter: 12.

## useLayoutEffect

Same as `useEffect`, but it runs **after React updates the page and before the browser paints**. Use it only when you need to **measure** something (like an element's height) and adjust before the user sees a flicker. 99% of the time, use `useEffect`.

## useId

```jsx
function EmailField() {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>Email</label>
      <input id={id} type="email" />
    </>
  );
}
```

Each instance gets a unique ID, so using `<EmailField />` twice won't clash.

## use (React 19)

`use` can read a context or a Promise. Unlike other hooks, it **can** be called inside `if` statements.

```jsx
function Comments({ commentsPromise }) {
  const comments = use(commentsPromise);   // waits (suspends) until the promise is done
  return comments.map((c) => <p key={c.id}>{c.text}</p>);
}
```

## Custom hooks: make your own

When two components need the **same stateful logic**, pull it into your own hook. A custom hook is just **a function whose name starts with `use` and that uses other hooks inside**.

:::analogy Think of a recipe card
Components share *UI* by reusing components. Custom hooks share *logic* the same way you share a recipe card. Two cooks using the same recipe still cook their own separate dishes: **each component gets its own separate state**.
:::

### useLocalStorageState

```jsx
export function useLocalStorageState(initialState, key) {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : initialState;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [value, key]);

  return [value, setValue];
}

// Use it exactly like useState — but it survives a page refresh
const [watched, setWatched] = useLocalStorageState([], "watched");
```

### useKey

```jsx
export function useKey(key, action) {
  useEffect(() => {
    function callback(e) {
      if (e.code.toLowerCase() === key.toLowerCase()) action();
    }
    document.addEventListener("keydown", callback);
    return () => document.removeEventListener("keydown", callback);
  }, [action, key]);
}

useKey("Escape", onCloseTask);
useKey("Enter", () => inputEl.current.focus());
```

### useTasks (moving a whole fetch out of App)

Say your focus app shows a list of tasks to pick from, with a search box. All the fetching code can move into one hook:

```jsx
export function useTasks(query) {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTasks() {
      try {
        setIsLoading(true);
        setError("");
        const res = await fetch("https://dummyjson.com/todos?limit=50", { signal: controller.signal });
        if (!res.ok) throw new Error("Could not load tasks");
        const data = await res.json();
        setTasks(data.todos.filter((t) => t.todo.toLowerCase().includes(query.toLowerCase())));
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTasks();
    return () => controller.abort();
  }, [query]);

  return { tasks, isLoading, error };
}

// App becomes much shorter
const { tasks, isLoading, error } = useTasks(query);
```

:::try Try it yourself: useToggle and useWindowWidth
1. Write `useToggle(initial)` that returns `[value, toggle]`.
2. Write `useWindowWidth()` that returns `window.innerWidth` and updates on resize (don't forget cleanup!). Use both in one component.
:::

## Mini project: Focus Timer (Pomodoro)
A 25/5-minute focus timer with start, pause, reset, a keyboard shortcut and settings that survive a page refresh. It starts from an empty Vite project.

:::tip What you'll practise
- `useRef` to keep an interval ID and to focus an input
- `useEffect` with cleanup for timers and key listeners
- Writing your own custom hooks: `useLocalStorageState` and `useKey`
- `useId` for label/input pairs
:::

### Project setup
```bash
npm create vite@latest focus-timer -- --template react
cd focus-timer && npm install && npm run dev
```

### Project code
**src/hooks.js**
```jsx
import { useEffect, useState } from "react";

// State that is also saved in localStorage
export function useLocalStorageState(key, initialValue) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : initialValue;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

// Run a function when a key is pressed
export function useKey(code, action) {
  useEffect(() => {
    function handler(e) {
      if (e.code === code && e.target.tagName !== "INPUT") {
        e.preventDefault();
        action();
      }
    }
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [code, action]);
}
```

**src/App.jsx**
```jsx
import { useEffect, useId, useRef, useState } from "react";
import { useKey, useLocalStorageState } from "./hooks";

export default function App() {
  const [minutes, setMinutes] = useLocalStorageState("focus-minutes", 25);
  const [secondsLeft, setSecondsLeft] = useState(minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);
  const inputRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!isRunning) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setIsRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  useEffect(() => {
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
    const ss = String(secondsLeft % 60).padStart(2, "0");
    document.title = `${mm}:${ss} · Focus`;
  }, [secondsLeft]);

  const toggle = () => setIsRunning((r) => !r);
  useKey("Space", toggle);

  function reset() {
    setIsRunning(false);
    setSecondsLeft(minutes * 60);
  }

  const mm = Math.floor(secondsLeft / 60);
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div style={{ maxWidth: 360, margin: "60px auto", textAlign: "center", fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 72, margin: 0 }}>{mm}:{ss}</h1>
      {secondsLeft === 0 && <p>🎉 Time for a break!</p>}
      <button onClick={toggle}>{isRunning ? "Pause" : "Start"}</button>{" "}
      <button onClick={reset}>Reset</button>
      <p style={{ color: "#666" }}>Tip: press Space to start or pause</p>

      <label htmlFor={id}>Focus length (minutes) </label>
      <input
        id={id}
        ref={inputRef}
        type="number"
        min={1}
        value={minutes}
        onChange={(e) => setMinutes(Number(e.target.value))}
        style={{ width: 60 }}
      />{" "}
      <button onClick={() => inputRef.current.focus()}>Edit</button>
    </div>
  );
}
```

### How the project works
- `intervalRef` holds the interval ID. Changing a ref doesn't re-render, which is exactly what you want for "behind the scenes" values.
- The interval effect only runs while `isRunning` is true, and its cleanup always clears the old interval.
- `useLocalStorageState` is just `useState` + `useEffect` packaged with a nice name. Reload the page and your minutes setting is still there.
- `useKey` wraps the add/remove listener dance so `App` stays readable.

:::try Stretch goals
- Add a "Break" mode (5 minutes) that starts automatically when focus ends.
- Count finished sessions today with `useLocalStorageState`.
- Play a short sound at 0 using `new Audio(...)` stored in a ref.
:::

:::quiz
Q: Why can't you call a hook inside an `if`?
- It's slower
- *React tracks hooks by their call order; skipping one shifts all the others
- Hooks only work in class components
> The order must be identical on every render.

Q: You want to remember a timer ID without re-rendering. Which hook?
- useState
- *useRef
- useMemo
> A ref keeps the value between renders and doesn't trigger a re-render when changed.

Q: Two components use the same custom hook `useCounter()`. Do they share one count?
- Yes, custom hooks share state
- *No, each component gets its own independent state
> Custom hooks share logic, not data. To share data, use Context or a store.
:::

:::remember
- Hooks start with `use` and plug components into React's powers.
- Call hooks at the top level only, in components or custom hooks.
- `useRef` = remember without re-rendering, or grab a DOM element.
- Lazy init: `useState(() => expensive())`.
- Custom hooks reuse logic; each user gets its own state.
:::
