# Server or useEffect? Where Should Data Fetching Live?

:::community Suggested by Akash Paul on LinkedIn
"Why is my data fetching in useEffect when it could be on the server?" Akash pointed out that a lot of interview confusion comes from learning useEffect, React Query and Server Components as separate topics. This station puts them side by side.
:::

:::learn
- The 5 places data fetching can live in a React app, and how they compare
- Why fetching in `useEffect` is slower, and what a "waterfall" is
- A simple decision flow you can use in any project (and say in an interview)
- When fetching in the browser is still the right choice
- Build a mini project from scratch: Same Data, Two Ways
:::

## One feature, five ways

Let's take one simple feature: **show the list of cabins**. Here it is built five different ways, from oldest to newest.

### 1. useEffect + useState (classic client fetching)

```jsx
function CabinList() {
  const [cabins, setCabins] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cabins", { signal: controller.signal })
      .then((res) => res.json())
      .then(setCabins)
      .catch((err) => err.name !== "AbortError" && setError(err.message))
      .finally(() => setIsLoading(false));
    return () => controller.abort();
  }, []);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage message={error} />;
  return cabins.map((c) => <CabinCard key={c.id} cabin={c} />);
}
```

Works anywhere, but **you** write the loading, error, cancelling and caching logic, and the fetch only **starts after** the page's JavaScript has loaded and the component has rendered.

### 2. React Query (client fetching, with a cache)

```jsx
function CabinList() {
  const { isPending, data: cabins, error } = useQuery({ queryKey: ["cabins"], queryFn: getCabins });
  if (isPending) return <Spinner />;
  if (error) return <ErrorMessage message={error.message} />;
  return cabins.map((c) => <CabinCard key={c.id} cabin={c} />);
}
```

Still fetched in the browser, but with caching, deduplication, background refresh and retries for free. Coming back to the page is **instant**.

### 3. Router loader (fetch as the route starts)

```jsx
export async function loader() {
  return getCabins();               // starts as soon as the user navigates
}

function CabinList() {
  const cabins = useLoaderData();   // already there when the component renders
  return cabins.map((c) => <CabinCard key={c.id} cabin={c} />);
}
```

The fetch starts **at the same time** as the page's code loads, not after the component renders. No loading state inside the component.

### 4. Server Component (fetch on the server)

```jsx
// app/cabins/page.js (Next.js)
export default async function Page() {
  const cabins = await getCabins();      // runs on the server, next to the database
  return cabins.map((c) => <CabinCard key={c.id} cabin={c} />);
}
```

The data is fetched **before** the HTML is sent. The user receives a finished page. No loading state, no `useEffect`, no JavaScript sent for this component, and the database key never reaches the browser.

### 5. Server Action (for changing data, not reading it)

```jsx
"use server";
export async function deleteCabin(id) {
  const session = await auth();
  if (!session) throw new Error("Not allowed");
  await db.cabins.delete(id);
  revalidatePath("/cabins");             // the Server Component above re-renders with fresh data
}
```

Reading is done by Server Components; **writing** is done by Server Actions. Together they replace most "fetch in useEffect, then refetch" code.

## Why useEffect fetching is slower: the waterfall

With client fetching, things happen **one after another**:

1. The browser downloads the HTML (almost empty).
2. It downloads the JavaScript.
3. React renders the component (showing a spinner).
4. **Only now** does `useEffect` start the fetch.
5. The data arrives, React renders again.

Each step waits for the one before, like water falling down steps: a **waterfall**. With a Server Component, step 4 happens on the server **before** step 1, so the first thing the user sees already contains the data.

Press the buttons to compare (the times are illustrative, not measured):

[[demo:fetchtimeline]]

:::warn Nested waterfalls are even worse
If `CabinList` fetches cabins in an effect, and each `CabinCard` then fetches its own reviews in another effect, the reviews can't even *start* until the cabins arrive. On the server you can start both at once with `Promise.all`, or let each part stream in with `<Suspense>`.
:::

## The decision flow

Ask these questions in order:

1. **Is this changing data** (create, update, delete)? → An **event handler**, or a **Server Action** in Next.js. Never an effect.
2. **Can this data be known when the page is requested** (doesn't depend on something the user does on the page)? → Fetch it **on the server**: a Server Component, or a route loader in a single-page app.
3. **Does it depend on interaction** (search-as-you-type, filters changed after load, infinite scroll, polling every few seconds)? → Fetch it **in the browser**, with **React Query** (or SWR).
4. **None of the above / a tiny app / learning?** → `useEffect` is fine. Clean up, handle loading and errors, and know its limits.

| Where | Best for | Avoid when |
|---|---|---|
| `useEffect` | Learning, tiny apps, syncing with non-React things | Anything bigger: no cache, waterfalls, race conditions |
| React Query | Client apps, interactive/live data, mutations with cache updates | The data could simply be rendered on the server |
| Router loader | Single-page apps: start fetching with the navigation | Data that depends on user interaction on the page |
| Server Component | Data known at request time, SEO, secrets, big data → small HTML | Data that changes every second or per keystroke |
| Server Action | Changing data from forms and buttons | Reading data |

## When browser fetching is still right

Server-first doesn't mean server-only. Fetch in the browser when:

- the data depends on **what the user is doing right now**: search-as-you-type, dragging a map, scrolling an infinite feed;
- you need **live updates** (polling, a stock ticker, notifications);
- it's **user-specific data on a fully static site** (the page is cached for everyone; the user's cart is loaded after);
- your app is a **pure single-page app** with no server (a dashboard behind a login, built with Vite): then React Query + router loaders are your best tools.

Many real Next.js apps **mix** them: a Server Component loads the initial data, and a Client Component uses React Query for the interactive parts.

## How to answer it in an interview

> **"Why not just fetch in useEffect?"**
> "It works, but the fetch only starts after the JavaScript has loaded and the component has rendered, so you get a waterfall and a spinner. You also have to handle caching, race conditions and errors yourself. If the data is known when the page is requested, I'd fetch it on the server, in a Server Component or a route loader, so the user gets the data with the first HTML. If it depends on interaction, I'd use React Query in the browser. I'd use plain useEffect mainly for syncing with things outside React."

:::try Try it yourself
Build the same "list of products" page from `https://dummyjson.com/products` four ways: `useEffect`, React Query, a React Router loader, and a Next.js Server Component. Open the Network tab and the Performance tab for each, and note when the data first appears on screen.
:::

## Mini project: Same Data, Two Ways
One small Next.js app that shows the same list of users twice: once fetched on the server, once fetched in the browser with `useEffect`. Reload both pages with a slow network and you'll *see* the difference this station talks about. It starts from an empty Next.js project.

:::tip What you'll practise
- Fetching in a Server Component with `async`/`await`
- Fetching in a Client Component with `useEffect`, and the loading state it needs
- Comparing what arrives in the HTML, and how long each page takes to show data
- Mixing both: server data first, browser interactivity on top
:::

### Project setup
```bash
npx create-next-app@latest fetch-two-ways
# answer: TypeScript No, ESLint Yes, Tailwind No, src/ No, App Router Yes
cd fetch-two-ways && npm run dev
```

### Project code
**app/lib.js**
```js
export async function getUsers() {
  await new Promise((r) => setTimeout(r, 1000)); // pretend the database is slow
  const res = await fetch("https://jsonplaceholder.typicode.com/users");
  return res.json();
}
```

**app/page.js**
```jsx
import Link from "next/link";

export default function Home() {
  return (
    <main style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Same data, two ways</h1>
      <ul>
        <li><Link href="/server">Fetched on the server</Link></li>
        <li><Link href="/client">Fetched in the browser (useEffect)</Link></li>
      </ul>
    </main>
  );
}
```

**app/server/page.js**
```jsx
import { getUsers } from "../lib";
import UserFilter from "./UserFilter";

export default async function ServerPage() {
  const users = await getUsers(); // runs on the server, before any HTML is sent
  return (
    <main style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Server Component</h1>
      <UserFilter users={users} />
    </main>
  );
}
```

**app/server/loading.js**
```jsx
export default function Loading() {
  return <p style={{ fontFamily: "system-ui", padding: 40 }}>Loading on the server…</p>;
}
```

**app/server/UserFilter.js**
```jsx
"use client";
import { useState } from "react";

export default function UserFilter({ users }) {
  const [q, setQ] = useState("");
  const visible = users.filter((u) => u.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" />
      <ul>{visible.map((u) => <li key={u.id}>{u.name}</li>)}</ul>
    </>
  );
}
```

**app/client/page.js**
```jsx
"use client";
import { useEffect, useState } from "react";

export default function ClientPage() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // runs only after the page has loaded in the browser
    new Promise((r) => setTimeout(r, 1000))
      .then(() => fetch("https://jsonplaceholder.typicode.com/users"))
      .then((res) => res.json())
      .then((data) => {
        setUsers(data);
        setIsLoading(false);
      });
  }, []);

  return (
    <main style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>useEffect in the browser</h1>
      {isLoading ? <p>Loading in the browser…</p> : <ul>{users.map((u) => <li key={u.id}>{u.name}</li>)}</ul>}
    </main>
  );
}
```

### What to try in the project
- Open each page and press **Ctrl+U** (view source). The server page's HTML already contains the names; the client page's HTML only has "Loading in the browser…".
- In DevTools → Network, set throttling to **Slow 4G** and reload both. The client page has to download the JavaScript **first**, then start the fetch: that's the waterfall.
- `UserFilter` shows the best of both: data comes from the server, and only the small interactive part is a Client Component.

:::try Stretch goals
- Add a third page that uses React Query in a Client Component, and compare it with the other two.
- Make the server page fetch two things at once with `Promise.all`, and time it against fetching them one after the other.
- Add a "Refresh" button to the server page that calls a Server Action with `revalidatePath`.
:::

:::quiz
Q: Why does fetching in useEffect create a waterfall?
- useEffect is slow
- *The fetch can only start after the JavaScript has loaded and the component has rendered
- Browsers limit fetch requests
> Each step waits for the previous one; the server can fetch before sending any HTML.

Q: A search box that filters products as the user types. Where should the fetching happen?
- In a Server Component
- *In the browser, ideally with React Query (debounced)
- In a Server Action
> It depends on interaction after the page loaded, so the browser is right.

Q: Where should "delete this cabin" go in a Next.js app?
- A useEffect
- A Server Component
- *A Server Action (or an event handler calling an API)
> Mutations belong in actions and handlers, never in effects.
:::

:::remember
- Reading data: Server Components / loaders when it's known at request time; React Query when it depends on interaction.
- Writing data: event handlers or Server Actions, never effects.
- `useEffect` fetching = waterfall + manual loading, errors, caching and race conditions.
- Real apps mix: server for the first load, React Query for the interactive parts.
:::
