# Modern React: React 19, Suspense and the Compiler

:::learn
- Everything new in React 19, in plain words
- Actions and the hooks around them: `useActionState`, `useFormStatus`, `useOptimistic`
- The `use` hook, `ref` as a normal prop, and other quality-of-life changes
- Suspense explained properly: lazy loading, data loading and streaming
- Concurrent rendering with `useTransition` and `useDeferredValue`
- The React Compiler: automatic memoisation
- Build a mini project from scratch: Comment Box with React 19 Features
:::

React keeps evolving. Knowing what's new shows interviewers you're current, and many of these features make your code shorter.

## The big picture

| Version | Headline features |
|---|---|
| React 16.8 (2019) | Hooks |
| React 18 (2022) | Concurrent rendering, automatic batching, `useTransition`, streaming SSR |
| React 19 (Dec 2024) | Actions, `useActionState`, `useOptimistic`, `use`, `ref` as a prop, Server Components stable, metadata in components |
| React 19.2 (late 2025) | `<Activity>`, `useEffectEvent`, better Server Components streaming |
| React Compiler 1.0 (2025) | Automatic memoisation at build time |

## Actions: async functions in transitions

In React 19, an **Action** is any async function you run inside a transition, or pass to a form's `action`. React tracks it for you: the pending state, errors, and optimistic updates.

Before React 19:

```jsx
function UpdateName() {
  const [name, setName] = useState("");
  const [error, setError] = useState(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit() {
    setIsPending(true);
    const error = await updateName(name);
    setIsPending(false);
    if (error) { setError(error); return; }
    redirect("/path");
  }
  // ...
}
```

With React 19:

```jsx
function UpdateName() {
  const [name, setName] = useState("");
  const [error, setError] = useState(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    startTransition(async () => {                // async functions are allowed in transitions now
      const error = await updateName(name);
      if (error) { setError(error); return; }
      redirect("/path");
    });
  }

  return (
    <div>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      <button onClick={handleSubmit} disabled={isPending}>Update</button>
      {error && <p>{error}</p>}
    </div>
  );
}
```

### Form actions

`<form action={fn}>` now accepts a **function**. React calls it with the `FormData` when the form submits, and **resets the form** automatically after success.

```jsx
function AddToCart({ productId }) {
  async function addToCart(formData) {
    const qty = Number(formData.get("qty"));
    await api.addToCart(productId, qty);
  }

  return (
    <form action={addToCart}>
      <input name="qty" type="number" defaultValue={1} />
      <button>Add to cart</button>
    </form>
  );
}
```

This works in any React 19 app, not only Next.js. (In Next.js, the function can be a Server Action.)

### useActionState

Combines "run an action" + "keep its latest result" + "is it pending?":

```jsx
import { useActionState } from "react";

async function changeName(previousState, formData) {
  const name = formData.get("name");
  if (name.length < 2) return { error: "Name is too short", name: previousState.name };
  await saveName(name);
  return { error: null, name };
}

function ChangeName() {
  const [state, submitAction, isPending] = useActionState(changeName, { error: null, name: "Asha" });

  return (
    <form action={submitAction}>
      <p>Current name: {state.name}</p>
      <input name="name" defaultValue={state.name} />
      <button disabled={isPending}>{isPending ? "Saving..." : "Save"}</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

### useFormStatus

Lets a child component know if the **parent form** is submitting. Perfect for a reusable submit button:

```jsx
import { useFormStatus } from "react-dom";

function SubmitButton({ children }) {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Working..." : children}</button>;
}
```

### useOptimistic

Show the result **immediately**, while the real request is still running. React automatically switches back to the real data when it finishes (or fails).

```jsx
import { useOptimistic } from "react";

function Thread({ messages, sendMessage }) {
  const [optimisticMessages, addOptimistic] = useOptimistic(
    messages,
    (current, newText) => [...current, { text: newText, sending: true }]
  );

  async function formAction(formData) {
    const text = formData.get("message");
    addOptimistic(text);              // shows instantly, with "sending" style
    await sendMessage(text);          // real request
  }

  return (
    <>
      {optimisticMessages.map((m, i) => (
        <p key={i} style={{ opacity: m.sending ? 0.5 : 1 }}>{m.text}{m.sending && " (sending…)"}</p>
      ))}
      <form action={formAction}>
        <input name="message" />
        <button>Send</button>
      </form>
    </>
  );
}
```

## The use hook

`use` reads the value of a **Promise** or a **Context**. Unlike every other hook, it **can** be called inside `if` statements and loops.

```jsx
import { use, Suspense } from "react";

function Comments({ commentsPromise }) {
  const comments = use(commentsPromise);     // suspends until the promise resolves
  return comments.map((c) => <p key={c.id}>{c.text}</p>);
}

function Page({ commentsPromise }) {
  return (
    <Suspense fallback={<p>Loading comments...</p>}>
      <Comments commentsPromise={commentsPromise} />
    </Suspense>
  );
}

// reading context conditionally
function Heading({ children }) {
  if (!children) return null;
  const theme = use(ThemeContext);           // allowed after an early return
  return <h1 style={{ color: theme.color }}>{children}</h1>;
}
```

:::warn Don't create the promise inside the same component
`use(fetch(url))` inside a component creates a **new** promise on every render, which loops forever. The promise must come from outside: a Server Component, a parent, a cache, or a library like React Query.
:::

## Smaller changes you'll enjoy

### ref is a normal prop

```jsx
// React 18: needed forwardRef
const Input = forwardRef(function Input(props, ref) {
  return <input ref={ref} {...props} />;
});

// React 19: just a prop
function Input({ ref, ...props }) {
  return <input ref={ref} {...props} />;
}
```

### Context as a provider

```jsx
<ThemeContext value="dark">{children}</ThemeContext>        // instead of <ThemeContext.Provider value="dark">
```

### Ref cleanup functions

```jsx
<div ref={(node) => {
  const observer = new ResizeObserver(() => { /* ... */ });
  observer.observe(node);
  return () => observer.disconnect();        // runs when the element is removed
}} />
```

### Document metadata from any component

```jsx
function BlogPost({ post }) {
  return (
    <article>
      <title>{post.title}</title>                       {/* React moves these into <head> */}
      <meta name="description" content={post.summary} />
      <h1>{post.title}</h1>
    </article>
  );
}
```

### Better error messages

Hydration mismatches now show a clear diff of what was different between server and client, and errors aren't logged twice.

## Suspense, properly explained

**Suspense** lets a component say "I'm not ready yet", and lets a parent show a **fallback** until it is.

:::analogy Think of a restaurant that serves dishes as they're ready
Without Suspense, the waiter waits until every dish is cooked, then brings everything at once, and you stare at an empty table. With Suspense, the waiter brings the bread straight away and places a "coming soon" card where the main course will go. Each dish arrives when ready.
:::

Things that can "suspend":

1. **Lazy-loaded components**: `lazy(() => import("./Page"))` (chapter 12).
2. **Data** read with `use(promise)`, or Suspense-enabled libraries: React Query's `useSuspenseQuery`, Next.js Server Components.
3. **Server streaming**: in Next.js, each `<Suspense>` boundary streams its HTML when ready.

```jsx
// React Query with Suspense: no isPending checks in the component
function CommentList() {
  const { data: comments } = useSuspenseQuery({ queryKey: ["comments"], queryFn: getComments });
  return comments.map((c) => <CommentCard key={c.id} comment={c} />);
}

function CommentsPage() {
  return (
    <ErrorBoundary FallbackComponent={ErrorMessage}>
      <Suspense fallback={<Spinner />}>
        <CommentList />
      </Suspense>
    </ErrorBoundary>
  );
}
```

Where you put `<Suspense>` decides what the user sees while waiting:

```jsx
// one boundary: everything appears together
<Suspense fallback={<PageSpinner />}>
  <Profile />
  <Posts />
</Suspense>

// two boundaries: each appears as soon as it's ready
<Suspense fallback={<ProfileSkeleton />}><Profile /></Suspense>
<Suspense fallback={<PostsSkeleton />}><Posts /></Suspense>
```

## Concurrent rendering: keeping the app responsive

Since React 18, React can **pause** a big render to handle something urgent (like typing), then continue. You tell React what's urgent and what isn't.

:::analogy Think of a doctor's clinic
Routine check-ups (filtering a list of 10,000 items) can wait a few seconds. An emergency (the user typing) jumps the queue. `useTransition` marks work as "routine".
:::

### useTransition: mark an update as non-urgent

```jsx
function SearchPage({ allProducts }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleChange(e) {
    setInput(e.target.value);                         // urgent: the input stays snappy
    startTransition(() => setQuery(e.target.value));  // can wait: filtering the big list
  }

  const filtered = allProducts.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <input value={input} onChange={handleChange} />
      <div style={{ opacity: isPending ? 0.6 : 1 }}>
        <ProductList products={filtered} />
      </div>
    </>
  );
}
```

### useDeferredValue: a "lagging copy" of a value

When you don't control the setter (the value comes from props), defer the value instead:

```jsx
function Results({ query }) {
  const deferredQuery = useDeferredValue(query);     // updates a moment later, without blocking typing
  const isStale = query !== deferredQuery;
  return (
    <div style={{ opacity: isStale ? 0.6 : 1 }}>
      <SlowList query={deferredQuery} />
    </div>
  );
}
```

## React 19.2: Activity and useEffectEvent

### Activity

`<Activity mode="hidden">` hides part of the UI **without unmounting it**, so its state survives and it can even pre-render in the background:

```jsx
<Activity mode={tab === "comments" ? "visible" : "hidden"}>
  <Comments />          {/* keeps scroll position and typed text when you switch tabs */}
</Activity>
```

### useEffectEvent

Sometimes an effect needs to **read** the latest value of something without **re-running** when it changes:

```jsx
function ChatRoom({ roomId, theme }) {
  const onConnected = useEffectEvent(() => {
    showNotification("Connected!", theme);       // always sees the latest theme
  });

  useEffect(() => {
    const connection = createConnection(roomId);
    connection.on("connected", () => onConnected());
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);                                   // changing the theme doesn't reconnect
}
```

## The React Compiler

Remember chapter 12: `memo`, `useMemo` and `useCallback` to avoid wasted renders. The **React Compiler** is a build-time tool that **adds that memoisation for you**, automatically and more precisely than most people would by hand.

```bash
npm install -D babel-plugin-react-compiler
```

```js
// vite.config.js
export default defineConfig({
  plugins: [react({ babel: { plugins: ["babel-plugin-react-compiler"] } })],
});

// next.config.js
const nextConfig = { reactCompiler: true };
```

What changes for you:

- You write plain components, without `useMemo`/`useCallback` everywhere.
- Your code must follow the **Rules of React** (pure render, no mutating props/state, hooks at the top level). The compiler skips components that break them. The ESLint plugin `eslint-plugin-react-hooks` warns about these.
- You should still **understand** memoisation: interviews ask, and many existing codebases are full of it.

## Server Components, a recap

Server Components (chapters 21 and [22](#rsc)) are part of React itself, not only Next.js. They run on the server, can be `async`, ship **zero** JavaScript, and pair with Client Components (`"use client"`) for interactivity. Today you use them through a framework: **Next.js** is the most popular; **React Router** (framework mode) and others are adding support.

## What this means for how you write React today

| Old habit | Modern approach |
|---|---|
| `useEffect` + `useState` for fetching | React Query, Server Components, or framework loaders |
| Manual loading/error state for forms | Form actions + `useActionState` / `useFormStatus` |
| `useMemo`/`useCallback` everywhere | React Compiler (but understand the concepts) |
| `forwardRef` | `ref` as a prop |
| Spinners for every component | Suspense boundaries + skeletons |
| Create React App | Vite, or a framework like Next.js |

:::try Try it yourself
1. Build a "rename" form with `useActionState` that returns a validation error for names under 2 characters, plus a `SubmitButton` with `useFormStatus`.
2. Build a chat with `useOptimistic` where messages appear instantly with a "sending…" style. Make the fake API fail randomly to see the rollback.
3. Make a search over 10,000 generated items, first without `useTransition` (notice the lag while typing), then with it.
4. Turn on the React Compiler in a Vite project, delete your `useMemo`/`useCallback` calls, and compare renders in the Profiler.
:::

## Mini project: Comment Box with React 19 Features
A post with a like button that reacts instantly, a comment form with built-in pending and error states, and comments loaded with `use()` and Suspense. It starts from an empty Vite project (React 19 is the default).

:::tip What you'll practise
- `useActionState` for a form's result, errors and pending state
- `useOptimistic` for instant feedback before the server answers
- `useFormStatus` inside a submit button
- `use()` + `<Suspense>` to read a Promise
- `ref` as a normal prop (no `forwardRef`)
:::

### Project setup
```bash
npm create vite@latest comment-box -- --template react
cd comment-box && npm install && npm run dev
```
Check `package.json` says `"react": "^19..."`.

### Project code
**src/fakeApi.js**
```js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchComments() {
  await wait(1000);
  return [{ id: 1, text: "Great post!" }, { id: 2, text: "Thanks for sharing." }];
}

export async function saveLike() {
  await wait(800);
  if (Math.random() < 0.2) throw new Error("Network hiccup");
}

export async function saveComment(text) {
  await wait(800);
  if (text.toLowerCase().includes("spam")) throw new Error("That looks like spam");
  return { id: Date.now(), text };
}
```

**src/App.jsx**
```jsx
import { Suspense, use, useActionState, useOptimistic, useRef, useState, startTransition } from "react";
import { useFormStatus } from "react-dom";
import { fetchComments, saveComment, saveLike } from "./fakeApi";

const commentsPromise = fetchComments(); // created once, outside render

export default function App() {
  return (
    <div style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Why React 19 is nice</h1>
      <p>Forms, pending states and optimistic updates are now built in.</p>
      <LikeButton />
      <Suspense fallback={<p>Loading comments…</p>}>
        <Comments />
      </Suspense>
    </div>
  );
}

function LikeButton() {
  const [likes, setLikes] = useState(10);
  const [optimisticLikes, addOptimistic] = useOptimistic(likes, (current, n) => current + n);
  const [error, setError] = useState("");

  function handleLike() {
    startTransition(async () => {
      addOptimistic(1);
      try {
        await saveLike();
        setLikes((l) => l + 1);
        setError("");
      } catch (err) {
        setError(err.message + ", like undone");
      }
    });
  }

  return (
    <p>
      <button onClick={handleLike}>❤️ {optimisticLikes}</button> {error && <small>{error}</small>}
    </p>
  );
}

function Comments() {
  const initial = use(commentsPromise);
  const inputRef = useRef(null);

  const [comments, submitAction] = useActionState(async (prev, formData) => {
    const text = formData.get("text");
    try {
      const saved = await saveComment(text);
      return { list: [...prev.list, saved], error: "" };
    } catch (err) {
      return { ...prev, error: err.message };
    }
  }, { list: initial, error: "" });

  return (
    <>
      <ul>{comments.list.map((c) => <li key={c.id}>{c.text}</li>)}</ul>
      <form action={submitAction}>
        <TextInput ref={inputRef} name="text" placeholder="Add a comment" />
        <SubmitButton />
      </form>
      {comments.error && <p style={{ color: "crimson" }}>{comments.error}</p>}
      <button onClick={() => inputRef.current.focus()}>Focus the box</button>
    </>
  );
}

// React 19: ref is just a prop
function TextInput({ ref, ...props }) {
  return <input ref={ref} required {...props} />;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Posting…" : "Post"}</button>;
}
```

### How the project works
- **`useOptimistic`** shows the new like count right away. If `saveLike` fails (it does 1 time in 5), the optimistic value disappears by itself when the transition ends.
- **`useActionState`** turns an async function into the form's `action` and gives you its latest result. No `useState` for errors, no `e.preventDefault()`, and the form resets itself after a successful submit.
- **`useFormStatus`** lets the button know the form is submitting, without passing props.
- **`use(promise)`** reads the comments; `<Suspense>` shows the fallback while the Promise is pending.
- **`ref` as a prop**: `TextInput` receives `ref` like any other prop.

:::try Stretch goals
- Show new comments optimistically too, with a grey "sending…" style.
- Try typing "spam" to see the error path, then show the error next to the input with `aria-describedby`.
- Turn on the React Compiler (`babel-plugin-react-compiler`) and check in the DevTools which components got the ✨ Memo badge.
:::

:::quiz
Q: What does `useOptimistic` do?
- Caches server data
- *Shows a temporary result immediately while an async action runs, then switches to the real data
- Makes renders faster
> If the action fails, React reverts to the real state automatically.

Q: Which hook can be called inside an `if` statement?
- useState
- useEffect
- *use
> `use` is the exception to the "top level only" rule.

Q: What does `startTransition(() => setQuery(v))` tell React?
- Run this immediately
- *This update isn't urgent; keep the UI responsive and interrupt it if needed
- Cancel this update
> Urgent updates (typing) are handled first.

Q: What does the React Compiler do?
- Converts JavaScript to TypeScript
- *Automatically adds memoisation at build time
- Replaces Server Components
> It removes most of the need to write useMemo, useCallback and memo by hand.
:::

:::remember
- React 19 **Actions**: async functions in transitions or `<form action={fn}>`, with automatic pending state.
- `useActionState` (result + pending), `useFormStatus` (is my form submitting?), `useOptimistic` (instant UI).
- `use` reads promises and context, even conditionally; `ref` is a normal prop; `<Context value>` is the provider.
- Suspense shows fallbacks for lazy code and loading data; place boundaries where you want things to appear.
- `useTransition` / `useDeferredValue` keep typing smooth during heavy updates.
- The React Compiler memoises for you, if your code follows the Rules of React.
:::
