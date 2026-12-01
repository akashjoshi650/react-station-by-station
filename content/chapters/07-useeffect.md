# useEffect and Fetching Data

:::learn
- What a "side effect" is, and why it can't go in the component body
- How `useEffect` and its dependency array work
- How to fetch data properly: loading, errors, and cancelling old requests
- Cleanup functions, and when you *don't* need an effect
- Build a mini project from scratch: GitHub Profile Finder
:::

## The life of a component

Every component instance goes through three stages:

1. **Mount**: it appears on screen for the first time.
2. **Update** (re-render): its state, props or parent changed.
3. **Unmount**: it disappears, and its state is thrown away.

## Why you can't fetch in the component body

```jsx
// ❌ NEVER do this
function App() {
  const [users, setUsers] = useState([]);
  fetch(url).then((r) => r.json()).then((data) => setUsers(data.items));
  return <UserList users={users} />;
}
```

What happens: render → fetch → `setUsers` → re-render → fetch again → `setUsers` → re-render… **forever**. Fetching is a **side effect**: something that reaches outside of React (the network, a timer, the page title, localStorage). Side effects can't happen during render.

## useEffect: "run this after you've shown the screen"

```jsx
useEffect(() => {
  // your side effect here — runs AFTER the screen updates

  return () => {
    // optional cleanup — runs before the next effect, and when the component unmounts
  };
}, [dependencies]);
```

:::analogy Think of a shopkeeper's evening routine
The shop opens and serves customers (rendering). **After** the shop is set up, the shopkeeper does side jobs: turns on the sign board (effect). Before changing the sign to a new offer, they switch off the old one (cleanup). When the shop closes for good, the sign is switched off one last time (cleanup on unmount).
:::

### The dependency array decides WHEN it runs

| You write | It runs… |
|---|---|
| `useEffect(fn, [])` | once, after the first render (mount) |
| `useEffect(fn, [query])` | after the first render, and again whenever `query` changes |
| `useEffect(fn)` | after **every** render (rarely what you want) |

Click the buttons to watch the order things happen in:

[[demo:effect]]

[[fig:effect-lifecycle|When effects and their cleanups run.]]

:::key The rule for dependencies
Every **state, prop or function from the component** that you use inside the effect must be listed in the dependency array. Install the ESLint plugin `eslint-plugin-react-hooks`; it warns you when you forget one.
:::

## Fetching data the right way: searching GitHub users

Our example for this station is a **GitHub user search**: type a name, see matching GitHub accounts. A real fetch needs three pieces of state: the **data**, an **isLoading** flag, and an **error** message.

```jsx
export default function App() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();     // lets us cancel the request

    async function fetchUsers() {
      try {
        setIsLoading(true);
        setError("");
        const res = await fetch(`https://api.github.com/search/users?q=${query}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Something went wrong with fetching users");

        const data = await res.json();
        if (data.total_count === 0) throw new Error("No users found");
        setUsers(data.items);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }

    if (query.length < 3) {        // don't search for 1–2 letters
      setUsers([]);
      setError("");
      return;
    }

    fetchUsers();
    return () => controller.abort();   // cleanup: cancel the previous request
  }, [query]);                          // re-run when the search text changes

  return (
    <Box>
      {isLoading && <Loader />}
      {!isLoading && !error && <UserList users={users} />}
      {error && <ErrorMessage message={error} />}
    </Box>
  );
}
```

:::warn The effect function can't be async
`useEffect(async () => ...)` is not allowed, because an async function returns a Promise, and React expects either nothing or a cleanup function. Create an async function **inside** the effect and call it.
:::

### Why cancel old requests?

You type "torvalds" quickly. That's 8 requests: "t", "to", "tor"… They can come back **in any order**. If the slow "tor" request arrives last, it overwrites the correct "torvalds" results. This bug is called a **race condition**.

:::analogy Think of calling three shops to ask for a price
You call shop A, then change your mind and call B, then C. If shop A calls back last, you might act on its old answer. Hanging up on A when you dial B (abort) fixes it.
:::

## More cleanup examples

```jsx
// Change the browser tab title while a profile is open
useEffect(() => {
  if (!username) return;
  document.title = `GitHub | ${username}`;
  return () => (document.title = "GitHub Search");   // put it back when closed
}, [username]);

// Listen for the Escape key
useEffect(() => {
  function callback(e) {
    if (e.code === "Escape") onCloseProfile();
  }
  document.addEventListener("keydown", callback);
  return () => document.removeEventListener("keydown", callback);   // or listeners pile up!
}, [onCloseProfile]);

// A timer
useEffect(() => {
  const id = setInterval(() => console.log("tick"), 1000);
  return () => clearInterval(id);
}, []);
```

If you add a listener or timer, **always clean it up**. Otherwise every re-render adds another one, and they keep running even after the component is gone.

## Effects vs event handlers

- Something happens **because the user did something** (clicked submit)? → put it in the **event handler**.
- Something must happen **because the component is on screen with certain data** (load users for this query)? → **effect**.

:::warn You might not need an effect
Don't use an effect to calculate values from state. `useEffect(() => setFullName(first + " " + last), [first, last])` causes an extra render for nothing. Just write `const fullName = first + " " + last;`.
:::

## Stale closures

An effect "remembers" the values from the render it was created in. If you use `count` inside the effect but forget to list it in the dependencies, the effect keeps seeing the **old** `count`. That's called a **stale closure**. The fix is almost always: add the missing dependency.

:::try Try it yourself: a live clock
Build a `Clock` component that shows the current time and updates every second. Use `useState` for the time, `useEffect` with `setInterval`, and clean it up with `clearInterval`. Then add a button that hides the clock, and check in the console that the interval really stops.
:::

## Mini project: GitHub Profile Finder
Type a GitHub username and see the person's avatar, bio and stats, fetched live from the GitHub API. It starts from an empty Vite project and needs no API key.

:::tip What you'll practise
- Fetching data in `useEffect`, with `async`/`await`
- Loading and error states
- Cancelling old requests with `AbortController` in the cleanup function
- The dependency array, and syncing `document.title`
:::

### Project setup
```bash
npm create vite@latest github-finder -- --template react
cd github-finder && npm install && npm run dev
```

### Project code
**src/App.jsx**
```jsx
import { useEffect, useState } from "react";

export default function App() {
  const [query, setQuery] = useState("gaearon");
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (query.length < 3) {
      setUser(null);
      setError("");
      return;
    }

    const controller = new AbortController();

    async function fetchUser() {
      try {
        setIsLoading(true);
        setError("");
        const res = await fetch(`https://api.github.com/users/${query}`, { signal: controller.signal });
        if (res.status === 404) throw new Error("No user with that name");
        if (!res.ok) throw new Error("Something went wrong (maybe the hourly limit)");
        const data = await res.json();
        setUser(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    }

    const timer = setTimeout(fetchUser, 500); // wait until the user stops typing

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    document.title = user ? `${user.login} · GitHub Finder` : "GitHub Finder";
  }, [user]);

  return (
    <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>GitHub Profile Finder</h1>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Username…" autoFocus />

      {isLoading && <p>Loading…</p>}
      {error && <p style={{ color: "crimson" }}>⛔ {error}</p>}
      {!isLoading && !error && user && <Profile user={user} />}
    </div>
  );
}

function Profile({ user }) {
  return (
    <div style={{ marginTop: 20, display: "flex", gap: 16 }}>
      <img src={user.avatar_url} alt="" width={96} height={96} style={{ borderRadius: "50%" }} />
      <div>
        <h2 style={{ margin: 0 }}>{user.name ?? user.login}</h2>
        <p>{user.bio ?? "No bio"}</p>
        <p>👥 {user.followers} followers · 📦 {user.public_repos} repos</p>
        <a href={user.html_url} target="_blank" rel="noreferrer">Open on GitHub</a>
      </div>
    </div>
  );
}
```

### How the project works
- The effect runs after render **whenever `query` changes** (that's the dependency array).
- Each run starts a 500 ms timer. If you type again, the cleanup clears the timer and **aborts** the old request, so a slow old answer can never overwrite a newer one.
- `try`/`catch`/`finally` gives you three clean states: loading, error, or data.
- The second effect only syncs the tab title with `user`, which is a separate job, so it gets a separate effect.

:::try Stretch goals
- Show the user's 5 latest repos with a second fetch to `user.repos_url`.
- Move the fetching logic into a custom hook `useGithubUser(query)` that returns `{ user, isLoading, error }`.
- Press <kbd>Escape</kbd> to clear the search, using an effect that adds and removes a `keydown` listener.
:::

:::quiz
Q: When does `useEffect(fn, [])` run?
- Before the first render
- *Once, after the first render
- After every render
> An empty array means "no dependencies can change", so it runs only on mount.

Q: When does the cleanup function run?
- Only when the app closes
- *Before the effect runs again, and when the component unmounts
- Right after the effect runs
> It cleans up the previous effect before the next one starts, and once more on unmount.

Q: You need to show `fullName` from `firstName` and `lastName` state. What's best?
- A useEffect that sets fullName state
- *Calculate it during render: `const fullName = firstName + " " + lastName`
- Store it in a ref
> Derived values don't need effects or state.
:::

:::remember
- Side effects (fetching, timers, listeners, document title) go in `useEffect` or event handlers, never the render body.
- Dependency array: `[]` = on mount, `[x]` = when x changes, none = every render.
- Fetch with loading + error state, and abort old requests in the cleanup.
- Always clean up timers and listeners.
- Don't use effects for values you can calculate.
:::
