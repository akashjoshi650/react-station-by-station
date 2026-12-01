# The Context API: Sharing Data Without Prop Drilling

:::learn
- What Context is and when to use it
- The 3 steps: create, provide, consume
- The professional pattern: a Provider component + a custom hook
- Combining Context with useReducer to make a small "global store"
- Build a mini project from scratch: Toast Notifications
:::

## The problem

The logged-in user's name is needed in the header, the sidebar avatar, and the settings page, which are three different branches of the tree. Passing it as a prop through every layer is **prop drilling** (chapter 5).

:::analogy Think of a radio station
Prop drilling is like passing a message person to person down a long line. Context is a **radio broadcast**: the station (Provider) broadcasts once, and anyone below who tunes in (`useContext`) hears it directly, no matter how far down they are.
:::

[[fig:context|Left: the user prop is passed through every layer. Right: the Provider broadcasts, and Avatar tunes in directly.]]

## The 3 steps

```jsx
import { createContext, useContext, useState } from "react";

// 1. CREATE a context (outside components)
const ThemeContext = createContext();

// 2. PROVIDE a value to everything inside
function App() {
  const [theme, setTheme] = useState("light");
  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <Header />
      <Main />
    </ThemeContext.Provider>
  );
}

// 3. CONSUME it anywhere below — no props needed
function ThemeButton() {
  const { theme, setTheme } = useContext(ThemeContext);
  return (
    <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
      Switch to {theme === "light" ? "dark" : "light"} mode
    </button>
  );
}
```

When the Provider's `value` changes, **every component that reads this context re-renders** with the new value.

:::tip React 19 shortcut
In React 19 you can write `<ThemeContext value={...}>` instead of `<ThemeContext.Provider value={...}>`. Both work.
:::

## The professional pattern: Provider component + custom hook

Put everything about one context in its own file. Export only a **Provider component** and a **custom hook**.

Our example for this station is **notifications**: little messages ("Profile saved", "New comment") that many parts of the app need to add, show, search or clear.

```jsx
// contexts/NotificationsContext.jsx
import { createContext, useContext, useState } from "react";

const NotificationsContext = createContext();

function NotificationsProvider({ children }) {
  const [notifications, setNotifications] = useState([
    { id: 1, text: "Welcome! Your account is ready." },
    { id: 2, text: "Asha commented on your photo." },
  ]);
  const [searchQuery, setSearchQuery] = useState("");

  const searchedNotifications = searchQuery.length > 0
    ? notifications.filter((n) => n.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : notifications;

  function handleAddNotification(text) {
    setNotifications((list) => [{ id: Date.now(), text }, ...list]);
  }
  function handleClearNotifications() {
    setNotifications([]);
  }

  return (
    <NotificationsContext.Provider
      value={{
        notifications: searchedNotifications,
        onAddNotification: handleAddNotification,
        onClearNotifications: handleClearNotifications,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

function useNotifications() {
  const context = useContext(NotificationsContext);
  if (context === undefined) throw new Error("useNotifications was used outside of NotificationsProvider");
  return context;
}

export { NotificationsProvider, useNotifications };
```

```jsx
// App.jsx
<NotificationsProvider>
  <Header />
  <Main />
  <NotificationsPanel />
</NotificationsProvider>

// any component inside, at any depth
function SearchNotifications() {
  const { searchQuery, setSearchQuery } = useNotifications();
  return <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search notifications..." />;
}
```

Why the error check? If someone uses `useNotifications()` in a component that's **not** inside `NotificationsProvider`, they'd silently get `undefined`. The error tells them immediately what's wrong.

## Context + useReducer = a mini global store

It combines a reducer (from the useReducer station) with Context. This time the notifications are saved on a server (an "inbox"), so the provider also loads, creates and deletes them.

```jsx
// contexts/InboxContext.jsx
const BASE_URL = "http://localhost:9000";
const InboxContext = createContext();

const initialState = { notifications: [], isLoading: false, current: {}, error: "" };

function reducer(state, action) {
  switch (action.type) {
    case "loading":
      return { ...state, isLoading: true };
    case "notifications/loaded":
      return { ...state, isLoading: false, notifications: action.payload };
    case "notification/opened":
      return { ...state, isLoading: false, current: action.payload };
    case "notification/created":
      return { ...state, isLoading: false, notifications: [action.payload, ...state.notifications], current: action.payload };
    case "notification/deleted":
      return { ...state, isLoading: false, notifications: state.notifications.filter((n) => n.id !== action.payload), current: {} };
    case "rejected":
      return { ...state, isLoading: false, error: action.payload };
    default:
      throw new Error("Unknown action type");
  }
}

function InboxProvider({ children }) {
  const [{ notifications, isLoading, current, error }, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    async function fetchNotifications() {
      dispatch({ type: "loading" });
      try {
        const res = await fetch(`${BASE_URL}/notifications`);
        const data = await res.json();
        dispatch({ type: "notifications/loaded", payload: data });
      } catch {
        dispatch({ type: "rejected", payload: "There was an error loading notifications..." });
      }
    }
    fetchNotifications();
  }, []);

  async function createNotification(newNotification) {
    dispatch({ type: "loading" });
    try {
      const res = await fetch(`${BASE_URL}/notifications`, {
        method: "POST",
        body: JSON.stringify(newNotification),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      dispatch({ type: "notification/created", payload: data });
    } catch {
      dispatch({ type: "rejected", payload: "There was an error creating the notification." });
    }
  }

  async function deleteNotification(id) {
    dispatch({ type: "loading" });
    try {
      await fetch(`${BASE_URL}/notifications/${id}`, { method: "DELETE" });
      dispatch({ type: "notification/deleted", payload: id });
    } catch {
      dispatch({ type: "rejected", payload: "There was an error deleting the notification." });
    }
  }

  return (
    <InboxContext.Provider value={{ notifications, isLoading, current, error, createNotification, deleteNotification }}>
      {children}
    </InboxContext.Provider>
  );
}

function useInbox() {
  const context = useContext(InboxContext);
  if (context === undefined) throw new Error("InboxContext was used outside the InboxProvider");
  return context;
}

export { InboxProvider, useInbox };
```

Notice the pattern:

- **Async work** (fetch) happens in the Provider's functions.
- When it finishes, they **dispatch** an action with the result.
- The **reducer stays pure**: it just updates state.
- Components call `createNotification(...)` or `deleteNotification(id)` and never see `dispatch`.

:::key This is basically Redux
State in one place, changed only by dispatching actions to a reducer, read from anywhere. Redux does the same thing, with more tools. Keep this example in mind for the Redux stations.
:::

## A fake auth context

```jsx
const AuthContext = createContext();
const initialState = { user: null, isAuthenticated: false };

function reducer(state, action) {
  switch (action.type) {
    case "login":
      return { ...state, user: action.payload, isAuthenticated: true };
    case "logout":
      return { ...state, user: null, isAuthenticated: false };
    default:
      throw new Error("Unknown action");
  }
}

function AuthProvider({ children }) {
  const [{ user, isAuthenticated }, dispatch] = useReducer(reducer, initialState);

  function login(email, password) {
    if (email === FAKE_USER.email && password === FAKE_USER.password)
      dispatch({ type: "login", payload: FAKE_USER });
  }
  function logout() {
    dispatch({ type: "logout" });
  }

  return <AuthContext.Provider value={{ user, isAuthenticated, login, logout }}>{children}</AuthContext.Provider>;
}

// Protect pages: send logged-out users away
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) navigate("/");
  }, [isAuthenticated, navigate]);

  return isAuthenticated ? children : null;
}
```

## When to use Context (and when not)

| Good for Context | Better somewhere else |
|---|---|
| Theme, language, logged-in user | Data from an API → **React Query** |
| A feature's shared state (a quiz, a map) | Huge, frequently changing global state → **Redux / Zustand** |
| Values that don't change very often | State only 1–2 components need → **props / local state** |

:::warn Context and performance
Every component that reads a context re-renders when its value changes, even if it only uses one small part. For fast-changing data, split it into several contexts, or use a store library. Chapter 12 shows how to memoise the value.
:::

:::try Try it yourself
Build a `SettingsProvider` with `useReducer` (actions: `languageChanged`, `fontSizeChanged`, `reset`) and a `useSettings()` hook. Create three separate components (LanguagePicker, FontSizeSlider, Preview) that each read from `useSettings()`, with zero props.
:::

## Mini project: Toast Notifications
A notification system any component can use with one line, `toast.success("Saved!")`, built with Context and a reducer. It starts from an empty Vite project.

:::tip What you'll practise
- Creating a context, a Provider component and a custom hook
- Context + `useReducer` as a mini global store
- Using the context from deeply nested components without prop drilling
- Throwing a helpful error when the hook is used outside the provider
:::

### Project setup
```bash
npm create vite@latest toasts -- --template react
cd toasts && npm install && npm run dev
```

### Project code
**src/ToastContext.jsx**
```jsx
import { createContext, useCallback, useContext, useMemo, useReducer } from "react";

const ToastContext = createContext(null);

function reducer(toasts, action) {
  switch (action.type) {
    case "add":
      return [...toasts, action.payload];
    case "remove":
      return toasts.filter((t) => t.id !== action.payload);
    default:
      throw new Error("Unknown action");
  }
}

export function ToastProvider({ children }) {
  const [toasts, dispatch] = useReducer(reducer, []);

  const show = useCallback((message, type = "info") => {
    const id = crypto.randomUUID();
    dispatch({ type: "add", payload: { id, message, type } });
    setTimeout(() => dispatch({ type: "remove", payload: id }), 3000);
  }, []);

  const toast = useMemo(
    () => ({
      info: (m) => show(m, "info"),
      success: (m) => show(m, "success"),
      error: (m) => show(m, "error"),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div style={{ position: "fixed", bottom: 16, right: 16, display: "grid", gap: 8 }}>
        {toasts.map((t) => (
          <div key={t.id} onClick={() => dispatch({ type: "remove", payload: t.id })}
            style={{ padding: "10px 16px", borderRadius: 8, color: "white", cursor: "pointer",
              background: { info: "#0a5cff", success: "#00a05a", error: "#e6261f" }[t.type] }}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
```

**src/App.jsx**
```jsx
import { ToastProvider, useToast } from "./ToastContext";

export default function App() {
  return (
    <ToastProvider>
      <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "system-ui" }}>
        <h1>Toasts</h1>
        <Page />
      </div>
    </ToastProvider>
  );
}

// Three levels deep, and no props passed down
function Page() {
  return <Section />;
}
function Section() {
  return <SaveButtons />;
}
function SaveButtons() {
  const toast = useToast();
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <button onClick={() => toast.success("Profile saved!")}>Save</button>
      <button onClick={() => toast.error("Could not delete")}>Delete</button>
      <button onClick={() => toast.info("Did you know? Click a toast to close it.")}>Info</button>
    </div>
  );
}
```

### How the project works
- `ToastProvider` owns the list of toasts (with a reducer) and draws them in the corner.
- Anything inside it can call `useToast()` and get the `toast` object. `Page` and `Section` don't know toasts exist: that's the end of prop drilling.
- `useCallback` and `useMemo` keep the `toast` object the same between renders, so components using it don't re-render for nothing.
- The custom hook throws a clear error if someone forgets the provider.

:::try Stretch goals
- Let `toast.success(message, { duration: 5000 })` accept a custom duration.
- Add a `ThemeProvider` with a dark-mode toggle next to the toast provider, using the same pattern.
- Limit the screen to 3 toasts at once (drop the oldest in the reducer).
:::

:::quiz
Q: What are the 3 steps to use Context?
- import, export, render
- *createContext, wrap with a Provider, read with useContext
- useState, useEffect, useContext
> Create it, provide a value high up, consume it below.

Q: Why throw an error in the custom hook when the context is undefined?
- To make the app faster
- *To warn you immediately if the hook is used outside its Provider
- React requires it
> Otherwise you'd get confusing "cannot read property of undefined" errors later.

Q: In the Context + useReducer pattern, where does fetching happen?
- Inside the reducer
- *In the Provider's functions/effects, which then dispatch the result
- In every component
> The reducer stays pure; async code lives in the provider.
:::

:::remember
- Context = broadcast a value to every component below a Provider.
- Pattern: one file with `XProvider` + `useX()` hook (with an error check).
- Context + useReducer = a simple global store. Async in the provider, pure reducer.
- Use it for low-frequency shared state; server data goes to React Query.
:::
