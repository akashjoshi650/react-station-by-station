# React Server Components (RSC): Server and Client Together

:::learn
- What RSC means, and how it's different from SSR (a favourite interview question)
- What the server really sends to the browser: the RSC payload
- How to use Client Components inside Server Components
- Importing vs rendering: why the same component can be "server" in one place and "client" in another
- How a Client Component can still show a Server Component
- Build a mini project from scratch: Café Menu
:::

This station works on its own. You only need to know what a component, props and `useState` are. The examples use Next.js, because that's the most common place to meet Server Components.

## What RSC means

**RSC** stands for **React Server Components**. A Server Component is a normal-looking component that runs **only on the server**. Its code is never sent to the browser; only its **result** is.

```jsx
// A Server Component: no directive needed in the App Router
export default async function Menu() {
  const dishes = await db.dishes.findMany();     // talks to the database directly
  return <ul>{dishes.map((d) => <li key={d.id}>{d.name}</li>)}</ul>;
}
```

A **Client Component** is the kind you already know: state, effects, clicks. You mark it with `"use client"` at the very top of the file.

:::analogy Think of a printed photo and a camera
A **Server Component** sends you the printed photo. You can look at it, but you don't get the camera. A **Client Component** sends you the camera itself, so you can press its buttons. Cameras are heavier to carry, so send one only when somebody needs to press something.
:::

:::warn The name "Client Component" is a little misleading
Client Components **also run on the server** once, to make the first HTML. "Client" means "this code is **also** sent to the browser", not "this runs only in the browser". That's why `window` inside the body of a Client Component can crash: during that first run there is no window.
:::

## RSC vs SSR: they are not the same thing

People mix these up all the time. They solve different problems, and Next.js uses **both together**.

| | SSR (server-side rendering) | RSC (Server Components) |
|---|---|---|
| Question it answers | How does the user see something **quickly on the first load**? | Which components **need to reach the browser at all**? |
| Which components | All of them, Client Components too | Only Server Components |
| Output | HTML | The RSC payload (a description of the UI) |
| Is the component's code sent to the browser? | **Yes**, it's needed to hydrate | **No, never** |
| When it runs | The first page load | The first load **and** later navigations and refreshes |
| Existed before React 19 / Next.js 13? | Yes, for years | No, this is the new part |

:::key One sentence for the interview
**SSR** turns components into HTML for a fast first load, and the browser still downloads their code. **RSC** keeps a component's code on the server for good, and sends only its result.
:::

## What the server sends: the RSC payload

When you open a page, three things reach the browser:

1. **HTML**, so something shows straight away.
2. **The RSC payload**, a compact description of the component tree.
3. **JavaScript**, only for the Client Components, so they can be hydrated.

The payload holds the finished result of the Server Components, and a **placeholder** wherever a Client Component goes, with that component's props. Very simplified, it looks like this:

```text
<main>
  <h1>Café Menu</h1>                              ← finished result of a Server Component
  <li>Masala chai ₹40
    [Client Component: AddButton.js, props: { id: 1, name: "Masala chai" }]   ← placeholder
  </li>
</main>
```

### Why not just send HTML?

Because of what happens **after** the first load. When you click a `<Link>` or refresh data, Next.js asks the server for a new payload, not a new HTML page. React compares it with what's on screen and changes only what's different. Client Components that are still on the page **keep their state**: a half-typed search box stays half-typed.

:::try See it yourself
Open any App Router site, open DevTools → Network, click a link in the page and look for requests with `_rsc` in the URL. The response is the payload.
:::

## Client Components inside Server Components

This is the pattern you'll use every day: **the page is a Server Component, and small interactive pieces inside it are Client Components.**

```jsx
// app/page.js: Server Component
import { getDish } from "./lib/menu";
import AddButton from "./AddButton";

export default async function Page() {
  const dish = await getDish(1);                 // 1. fetch on the server
  return (
    <article>
      <h1>{dish.name}</h1>
      <AddButton id={dish.id} name={dish.name} /> {/* 2. hand over to the client, with props */}
    </article>
  );
}
```

```jsx
// app/AddButton.js: Client Component
"use client";
import { useState } from "react";

export default function AddButton({ id, name }) {
  const [qty, setQty] = useState(0);
  return <button onClick={() => setQty((q) => q + 1)}>Add {name} ({qty})</button>;
}
```

You import it and render it like any other component. Three things to know:

**1. Data goes down through props.** The server fetches, the client receives. No `useEffect`, no loading state.

**2. Props must be serialisable**, because they travel over the network inside the payload.

| Can cross from server to client | Can't cross |
|---|---|
| Strings, numbers, booleans, `null`, `undefined` | Normal functions, such as `onClick={() => …}` |
| Plain objects and arrays | Class instances |
| `Date`, `Map`, `Set` | Symbols made with `Symbol()` |
| JSX (including Server Components) | |
| Promises (read them with `use()`) | |
| Server Actions (`"use server"` functions) | |

**3. Everything you pass is visible to the user.** Props are inside the page. Pass only the fields the component needs, never the whole database row:

```jsx
<AddButton dish={dish} />                       // ❌ also sends costPrice, supplierPhone…
<AddButton id={dish.id} name={dish.name} />     // ✅ only what the button needs
```

### Keep the client part small

You don't turn a page into a Client Component because **one** button needs a click. Move the button into its own file and mark only that file.

```jsx
// ❌ the whole page, and everything it imports, goes to the browser
"use client";
export default function Page() { /* heading, text, 50 dishes, one button */ }

// ✅ the page stays on the server; only AddButton.js is sent
export default async function Page() { /* … <AddButton /> … */ }
```

## Importing vs rendering

This is where most people get confused, so go slowly. There are **two different trees** in your app:

- The **import tree**: which **file** imports which file. `"use client"` works here.
- The **render tree**: which **component** appears inside which on the screen.

They often look alike, but they're not the same.

[[fig:import-vs-render|The same small shop page as two trees. Left: which file imports which. Right: which component is shown inside which. Reviews moves, and Price appears twice.]]

### Rule 1: "use client" is a door between files

`"use client"` doesn't label one component. It marks a **door**: that file, and **every file it imports**, now belongs to the browser side. You put it on the file where you cross from server to client, not on every file behind the door.

### Rule 2: a file without a directive joins whoever imports it

Take `Price.js`, which has no directive and no state:

```jsx
// Price.js: no "use client", nothing server-only either
export default function Price({ amount }) {
  return <strong>₹{amount}</strong>;
}
```

- `Product.js` (server) imports it → **here** `Price` runs as a Server Component.
- `AddToCart.js` (client) imports it → **here** `Price` runs as a Client Component.

So "is `Price` a server or a client component?" has no single answer. It depends on **who imports it**. Components like this are called **shared components**.

### Rule 3: you can't go back through the door by importing

If a Client Component imports a file, that file becomes client code. If the file reads a database, it breaks (or `server-only` stops the build). There's no `"use server"` trick to undo it: `"use server"` marks **Server Actions**, not Server Components.

### Rule 4: but you can render through the door

A Client Component may **show** a Server Component, if somebody on the server side passes it in as `children` or another prop:

```jsx
// page.js (server) imports BOTH, and puts one inside the other
import Tabs from "./Tabs";           // "use client"
import Reviews from "./Reviews";     // server: async, reads the database

export default function Page() {
  return (
    <Tabs>
      <Reviews />
    </Tabs>
  );
}
```

`Tabs` never imports `Reviews`. It only receives `children` and decides **where** to show them. By the time `Tabs` runs, `Reviews` has already finished on the server; `Tabs` gets the result.

| | Can **import** | Can **render** |
|---|---|---|
| **Server Component** | Server and Client Components | Server and Client Components |
| **Client Component** | Only client code (whatever it imports becomes client) | Client Components, **and Server Components passed in as props** |

Now play with it. Switch the directives on and off, and move `Reviews`:

[[demo:rsctree]]

:::tip How to work out "server or client?" in any codebase
1. Does the file have `"use client"` at the top? → **Client.**
2. If not, find the file whose JSX creates it (`<Price />`). Is **that** file on the client side? → **Client.** On the server side? → **Server.**
3. Received as `children`? Ignore the component around it. Look at the file where the tag is **written**.
:::

## Patterns you'll use at work

### A context provider around server content

Context needs state, so the provider is a Client Component. It takes `children`, so the pages inside can still be Server Components:

```jsx
// app/OrderProvider.js
"use client";
import { createContext, useContext, useState } from "react";

const OrderContext = createContext(null);
export const useOrder = () => useContext(OrderContext);

export default function OrderProvider({ children }) {
  const [items, setItems] = useState([]);
  return <OrderContext value={{ items, setItems }}>{children}</OrderContext>;
}
```

Wrapping your whole layout in a provider does **not** turn your app into client code. That's Rule 4 at work. Only Client Components can **read** the context, though.

### A library that forgot "use client"

If a package uses `useState` but has no directive, importing it in a Server Component gives an error. Make a tiny wrapper:

```jsx
// app/Carousel.js
"use client";
export { Carousel as default } from "some-carousel-package";
```

### Keep secrets on the server

Put `import "server-only";` at the top of files with database code or keys. If a Client Component ever imports one, even through three other files, the **build fails** instead of leaking code.

### Start on the server, finish on the client

Start a slow request in a Server Component without `await`, pass the promise down, and read it with `use()`:

```jsx
// page.js (server)
<Suspense fallback={<p>Loading reviews…</p>}>
  <ReviewList reviewsPromise={getReviews()} />
</Suspense>

// ReviewList.js
"use client";
import { use } from "react";
export default function ReviewList({ reviewsPromise }) {
  const reviews = use(reviewsPromise);      // waits, Suspense shows the fallback
  // …sorting and filtering with useState
}
```

## Common mistakes

1. Adding `"use client"` to **every** file. You only need it at the door.
2. Putting `"use client"` on a page because one button needs it.
3. Thinking `"use server"` makes a Server Component. It makes Server **Actions**.
4. Importing a Server Component into a Client Component and wondering why `async` or the database fails. Pass it as `children`.
5. Passing `onClick` from a Server Component. Functions can't cross; move the handler into the Client Component.
6. Passing a whole database row as a prop, so private fields end up in the page.
7. Making a Client Component `async`. Only Server Components can be.
8. Saying "Client Components don't run on the server". They do, for the first HTML.

## Mini project: Café Menu
A café menu where the list comes from the server, with small client parts for adding items, hiding the list and showing the total. One component, `Price`, runs on **both** sides, and you'll watch it happen in the console. It starts from an empty Next.js project.

:::tip What you'll practise
- A Client Component (`AddButton`) inside a Server Component (`MenuList`)
- A Server Component shown inside a Client Component through `children`
- One shared component used on both sides
- Keeping a private field (`cost`) out of the browser
:::

### Project setup
```bash
npx create-next-app@latest cafe-menu
# answer: TypeScript No, ESLint Yes, Tailwind No, src/ No, App Router Yes
cd cafe-menu && npm run dev
```

### Project code
**app/lib/menu.js**
```js
import "server-only"; // the build fails if client code ever imports this file

const MENU = [
  { id: 1, name: "Masala chai", price: 40, cost: 11 },
  { id: 2, name: "Filter coffee", price: 60, cost: 18 },
  { id: 3, name: "Samosa", price: 30, cost: 9 },
  { id: 4, name: "Veg sandwich", price: 90, cost: 34 },
];

export async function getMenu() {
  await new Promise((r) => setTimeout(r, 1000)); // pretend the database is slow
  return MENU;
}
```

**app/Price.js**
```jsx
// No directive: this file joins whichever side imports it
export default function Price({ amount }) {
  console.log(`Price ₹${amount} ran in the ${typeof window === "undefined" ? "server" : "browser"}`);
  return <strong>₹{amount}</strong>;
}
```

**app/OrderProvider.js**
```jsx
"use client";
import { createContext, useContext, useState } from "react";

const OrderContext = createContext(null);
export const useOrder = () => useContext(OrderContext);

export default function OrderProvider({ children }) {
  const [items, setItems] = useState([]);
  const add = (item) => setItems((list) => [...list, item]);
  return <OrderContext value={{ items, add }}>{children}</OrderContext>;
}
```

**app/AddButton.js**
```jsx
"use client";
import { useOrder } from "./OrderProvider";

export default function AddButton({ name, price }) {
  const { add } = useOrder();
  return <button onClick={() => add({ name, price })}>Add {name}</button>;
}
```

**app/MenuList.js**
```jsx
import { getMenu } from "./lib/menu";
import Price from "./Price"; // imported by a Server Component → server
import AddButton from "./AddButton"; // has "use client" → client

export default async function MenuList() {
  const menu = await getMenu();
  return (
    <ul style={{ display: "grid", gap: 8, padding: 0, listStyle: "none" }}>
      {menu.map((dish) => (
        <li key={dish.id} style={{ display: "flex", gap: 12 }}>
          <span style={{ flex: 1 }}>{dish.name}</span>
          <Price amount={dish.price} />
          {/* only name and price cross the door; cost stays on the server */}
          <AddButton name={dish.name} price={dish.price} />
        </li>
      ))}
    </ul>
  );
}
```

**app/Collapsible.js**
```jsx
"use client";
import { useState } from "react";

export default function Collapsible({ title, children }) {
  const [open, setOpen] = useState(true);
  return (
    <section>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Hide" : "Show"} {title}
      </button>
      {open && children}
    </section>
  );
}
```

**app/OrderTotal.js**
```jsx
"use client";
import { useOrder } from "./OrderProvider";
import Price from "./Price"; // the same file, imported by a Client Component → client

export default function OrderTotal() {
  const { items } = useOrder();
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return <p>{items.length} items, total <Price amount={total} /></p>;
}
```

**app/page.js**
```jsx
import { Suspense } from "react";
import OrderProvider from "./OrderProvider";
import Collapsible from "./Collapsible";
import MenuList from "./MenuList";
import OrderTotal from "./OrderTotal";

export default function Home() {
  return (
    <main style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>☕ Café Menu</h1>
      <OrderProvider>
        <Collapsible title="menu">
          <Suspense fallback={<p>Loading the menu…</p>}>
            <MenuList />
          </Suspense>
        </Collapsible>
        <OrderTotal />
      </OrderProvider>
    </main>
  );
}
```

### How the project works
- `page.js` is a Server Component that **writes** the tags for everything. `MenuList` sits inside two Client Components on screen, but it was created on the server side, so it stays a Server Component.
- `Price` is one file with two lives. `MenuList` uses it on the server, `OrderTotal` uses it on the client.
- Open the browser console. While `npm run dev` is running, Next.js copies the server's logs there too and marks them **Server**. The prices in the list say "ran in the server"; the total says "ran in the browser".
- Now click **Add** a few times. Only the **total** logs again. The prices in the list never do: their code isn't in the browser.
- Hide and show the menu. It comes back instantly with no new request, because the browser already has the finished result.
- `cost` never leaves the server. Search the page source (Ctrl+U) for `cost` to check.

:::try Break it on purpose
- In `Collapsible.js`, write `import MenuList from "./MenuList"` and render it there. Read the error: `server-only` caught it.
- Pass `onAdd={() => {}}` from `MenuList` to `AddButton`. Read the error about functions.
- Remove `"use client"` from `AddButton.js`. The error says you tried to call `useOrder()` from the server. Why? `AddButton` is now created by `MenuList`, so it runs on the server, and `useOrder` lives behind the door in `OrderProvider.js`.
:::

:::quiz
Q: What's the main difference between SSR and RSC?
- They're two names for the same thing
- *SSR makes HTML but still sends the component's code; RSC never sends the code
- RSC runs in the browser, SSR runs on the server
> They answer different questions, and Next.js uses both together.

Q: `Price.js` has no directive. A Client Component imports it and renders it. What is it there?
- A Server Component, because there's no `"use client"`
- *A Client Component, because it joins the side that imports it
- An error
> `"use client"` marks a door between files. Everything imported behind that door is client code.

Q: How can a Client Component show a Server Component?
- By importing it
- By adding `"use server"` to it
- *By receiving it as `children` or another prop
> A Server Component higher up creates it, and the Client Component only decides where it goes.

Q: Which prop can a Server Component **not** pass to a Client Component?
- A plain object
- *A normal function such as `() => alert("hi")`
- JSX
> Props are serialised. Functions can't cross, except Server Actions.

Q: You wrap your layout in a client `ThemeProvider`. What happens to the pages inside?
- They all become Client Components
- *Nothing: they're passed as `children`, so they stay as they were
- They stop working
> Rendering inside a Client Component isn't the same as being imported by one.
:::

:::remember
- **RSC** = components whose code stays on the server. The browser gets the result in the **RSC payload**.
- **SSR ≠ RSC**: SSR is about fast first HTML; RSC is about which code is sent.
- Page on the server, small `"use client"` pieces inside it, data passed down as **serialisable props**.
- `"use client"` is a **door between files**. No directive = the file joins whoever **imports** it.
- Client Components can't import Server Components, but they can **render** ones passed as `children`.
:::
