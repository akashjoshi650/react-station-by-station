# Caching in Next.js: What to Remember, and for How Long

:::learn
- Where things get cached in a Next.js app, from the browser to the server
- React's `cache()`: don't ask twice in the same request
- `"use cache"`: remember a result across requests
- `cacheLife`: how long to remember, and what `stale`, `revalidate` and `expire` mean
- `cacheTag`, `updateTag` and `revalidateTag`: forgetting at the right moment
- What the older caching code in existing projects means
- Build a mini project from scratch: Stationery Shop
:::

This station uses the **current** caching model, called **Cache Components** (Next.js 16 and later). The older model is explained near the end, because you'll meet it at work.

## The two questions of caching

Caching means **keeping a result so you don't have to do the work again**. Every caching decision is really two questions:

1. **How long** may I keep this?
2. **What** makes it wrong, so I must throw it away?

:::analogy Think of a flask of chai
Making chai takes ten minutes. If you make a fresh cup for every guest, everyone waits. So you make a big batch and keep it in a flask: the next guests are served at once. **How long** is it still good? An hour or two. **What** makes you empty it early? Someone tells you the milk was off. `cacheLife` is the first question, `cacheTag` is the second.
:::

## The caches, from nearest to farthest

| Where | Shared between | Lives for | You control it with |
|---|---|---|---|
| **One render on the server** | Components in the same request | That request only | `cache()` from React |
| **The server's cache** | All users | Minutes to months | `"use cache"`, `cacheLife`, `cacheTag` |
| **The static shell** (ready-made HTML, often on a CDN) | All users | Until it's rebuilt | Follows from what you cache |
| **The browser's router cache** | One user, one tab | The `stale` time | `cacheLife`, `<Link>`, `router.refresh()` |
| **React Query** (if you use it) | One user, one tab | `staleTime` / `gcTime` | The React Query station |

## React's cache(): once per request

Your page needs the product. So does `generateMetadata`, for the title. That's two calls to the database for the same thing.

```js
// app/lib/products.js
import { cache } from "react";

export const getProduct = cache(async (id) => {
  return db.products.find(id);      // runs once per request for each id
});
```

```jsx
export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getProduct(id);   // asks the database
  return { title: product.name };
}

export default async function Page({ params }) {
  const { id } = await params;
  const product = await getProduct(id);   // same request, same id: reuses the answer
  return <h1>{product.name}</h1>;
}
```

- It works for **one request**. The next visitor starts with an empty memory, so there's nothing to clear.
- `fetch` with the same URL and options is already de-duplicated like this during a render. You need `cache()` for database calls and other functions.
- It's for Server Components only.

## "use cache": remember across requests

To keep a result for **all** visitors, put `"use cache"` at the top of an async function:

```js
// app/lib/products.js
import { cacheLife, cacheTag } from "next/cache";

export async function getProducts() {
  "use cache";
  cacheLife("hours");           // how long?
  cacheTag("products");         // what's its label, so I can clear it later?
  return db.products.findMany();
}
```

The first visitor waits for the database. Everyone after that gets the saved answer.

### Turn it on

New apps from `create-next-app` have it on already. In an older project, add this:

```js
// next.config.mjs
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,     // Next.js 16.3+: set it explicitly next to cacheComponents
};
export default nextConfig;
```

### Three places to put it

```jsx
// 1. On a data function: the most common, and the easiest to reason about
export async function getProducts() {
  "use cache";
  // …
}

// 2. On a component: saves the finished UI
async function ProductList() {
  "use cache";
  const products = await db.products.findMany();
  return <ul>{products.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
}

// 3. At the top of a file: every exported function in it is cached
"use cache";
export default async function Page() { /* … */ }
```

The function must be `async`, and what goes in and comes out must be **serialisable** (plain data or JSX, no class instances).

### The cache key: different inputs, different entries

Next.js builds the key **for you**, from the function's arguments and any outside variables it uses.

```js
export async function getProductsByCategory(category) {
  "use cache";
  cacheLife("hours");
  return db.products.where({ category });
}

getProductsByCategory("pens");       // entry 1
getProductsByCategory("notebooks");  // entry 2
getProductsByCategory("pens");       // reuses entry 1
```

## cacheLife: how long to remember

Every entry has three clocks:

| Clock | Where | Meaning |
|---|---|---|
| `stale` | Browser | For this long, the browser reuses it **without asking the server** |
| `revalidate` | Server | After this, the next visitor still gets the **old** copy at once, and a new one is made in the background |
| `expire` | Server | After this long with no refresh, it's too old to show. The next visitor **waits** for a fresh one |

Next.js has ready-made profiles, so you rarely write the numbers yourself:

| Profile | `stale` | `revalidate` | `expire` | Good for |
|---|---|---|---|---|
| `"seconds"` | 30 s | 1 s | 1 min | Live scores |
| `"minutes"` | 5 min | 1 min | 1 hour | News, feeds |
| `"hours"` | 5 min | 1 hour | 1 day | Product lists |
| `"days"` | 5 min | 1 day | 1 week | Blog posts |
| `"weeks"` | 5 min | 1 week | 30 days | Podcasts, newsletters |
| `"max"` | 5 min | 30 days | 1 year | Pages that rarely change |

Without `cacheLife` you get the `default` profile: 5 minutes, 15 minutes, never. Always write one, so the next reader doesn't have to guess. For special cases, pass your own numbers in seconds:

```js
cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
```

## Clearing the cache when data changes

Time isn't always enough. If the shop owner changes a price, she wants to see it **now**. First label the data with `cacheTag("products")`, then clear that label in a Server Action:

```js
"use server";
import { updateTag, revalidateTag, revalidatePath } from "next/cache";

export async function changePrice(id, price) {
  await db.products.update(id, { price });
  updateTag("products");              // the next read waits for fresh data
}
```

There are three ways to clear, and interviewers like to ask which one you'd pick:

| | What happens | Use it when |
|---|---|---|
| `updateTag("products")` | Thrown away at once. The next read **waits** for fresh data | The person who made the change must see it. Server Actions only |
| `revalidateTag("products", "max")` | Marked old. The next visitor still gets the **old** copy while a new one is made in the background | A small delay is fine: blogs, catalogues, webhooks from a CMS |
| `revalidatePath("/shop")` | Clears whatever that **page** uses | You don't know which tags the page uses |

`revalidateTag` needs its second argument. `"max"` is the usual choice.

Try it. Move the clock, change the price, and see who gets which copy:

[[demo:cachelab]]

:::tip Use small labels as well as big ones
`cacheTag` accepts several labels: `cacheTag("products", `product-${id}`)`. Then you can clear one product, or all of them.
:::

## Static, cached and live on one page

With Cache Components, **nothing is cached unless you say so**, and one page can mix three kinds of content:

[[fig:cache-page|One shop page, three kinds of content. The heading and the cached list are ready before anyone visits. The live part arrives a moment later.]]

```jsx
import { Suspense } from "react";

export default function ShopPage() {
  return (
    <>
      <h1>Stationery Shop</h1>                      {/* 1. static: plain JSX */}
      <ProductList />                               {/* 2. cached: "use cache" inside */}
      <Suspense fallback={<p>Checking stock…</p>}>
        <LiveStock />                               {/* 3. live: fresh for every visit */}
      </Suspense>
    </>
  );
}
```

The static and cached parts, plus the fallback, form the **static shell**, which is sent at once. The live part streams in. This mix is called **Partial Prerendering (PPR)**.

:::key The rule Next.js checks for you
Every slow thing in a Server Component needs one of two answers: **cache it** (`"use cache"`) or **stream it** (`<Suspense>`). If you give neither, Next.js shows an error or a warning that names the route and suggests both fixes.
:::

## Cookies, users and private data

A cached function can't read `cookies()`, `headers()` or `searchParams`: they're different for every visitor, and the cache is shared. Read them **outside**, and pass in the value you need:

```jsx
async function Greeting() {
  const theme = (await cookies()).get("theme")?.value ?? "light";   // outside
  return <Banner theme={theme} />;
}

async function Banner({ theme }) {
  "use cache";                       // theme is part of the key: one entry per theme
  cacheLife("days");
  return <img src={`/banner-${theme}.png`} alt="Winter sale" />;
}
```

:::warn The most dangerous caching bug
The server's cache is **shared by everyone**. If a cached function returns one user's orders but the user's id isn't an argument, somebody else could be shown them. For personal data, the safe default is **not to cache** on the server: fetch it live inside `<Suspense>`. If you do cache it, the user's id must be an argument.
:::

:::warn Memory on serverless hosting
By default, entries made while the app is running live in the server's memory. On serverless hosting each request may hit a different instance, so those entries often don't last. Results cached at **build time** are fine. For a shared, lasting cache, look at `"use cache: remote"` in the docs.
:::

## The older model, and how to read it

Many projects at work still use the model from Next.js 13 to 15, or run Next.js 16 with Cache Components switched off. You need to recognise this code:

| Older code | What it does | Now |
|---|---|---|
| `fetch(url, { next: { revalidate: 3600 } })` | Cache this fetch for an hour | `"use cache"` + `cacheLife("hours")` |
| `fetch(url, { cache: "force-cache" })` | Cache this fetch | `"use cache"` |
| `fetch(url, { next: { tags: ["products"] } })` | Label this fetch | `cacheTag("products")` |
| `export const revalidate = 3600` | Refresh the whole page every hour | `"use cache"` + `cacheLife("hours")` |
| `export const dynamic = "force-dynamic"` | Never cache this page | Delete it: live is the default |
| `unstable_cache(fn, keys, options)` | Cache any function | `"use cache"` (the key is automatic) |

In the older model a page was **either** static **or** dynamic: reading one cookie made the whole page dynamic. Now the choice is made piece by piece.

:::warn You can't mix the page settings
With `cacheComponents: true`, leaving `export const revalidate` or `export const dynamic` in a page is an **error**. Remove them as you move a project over. The `fetch` options and `unstable_cache` keep working.
:::

## Common mistakes

1. Caching without a way to clear it: no `cacheTag`, so a price change shows up an hour later.
2. Caching personal data without the user's id as an argument.
3. Reading `cookies()` inside a cached function. Read outside, pass the value in.
4. Using `revalidateTag(…, "max")` after a form save, then wondering why the user still sees the old value. Use `updateTag`.
5. Expecting React's `cache()` to work across requests. It forgets after each one.
6. Caching everything. If the query is fast and the data must be fresh, leave it alone.
7. Judging the cache in `npm run dev`. Check with `npm run build && npm start`, which is how your users see it.

## Mini project: Stationery Shop
A shop page with a cached price list, a live visitor count and two buttons that raise prices. One button clears the cache at once, the other refreshes it in the background, so you can **see** the difference. It starts from an empty Next.js project.

:::tip What you'll practise
- `"use cache"` with `cacheLife` and `cacheTag`
- Cached and live content on the same page, with `<Suspense>`
- `updateTag` vs `revalidateTag` in Server Actions
- Proving that a cache works by watching the server's terminal
:::

### Project setup
```bash
npx create-next-app@latest stationery-shop
# answer: TypeScript No, ESLint Yes, Tailwind No, src/ No, App Router Yes
cd stationery-shop && npm run dev
```
Check that **next.config.mjs** contains `cacheComponents: true`. Add it if it's missing.

### Project code
**app/lib/shop.js**
```js
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

// A pretend database, kept in the server's memory
const db = (globalThis.shopDb ??= {
  products: [
    { id: 1, name: "Gel pen", price: 20 },
    { id: 2, name: "Ruled notebook", price: 80 },
    { id: 3, name: "Sticky notes", price: 45 },
  ],
});
const slowDatabase = () => new Promise((r) => setTimeout(r, 1500));

export async function getProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  console.log("Reading products from the database");
  await slowDatabase();
  return {
    products: db.products.map((p) => ({ ...p })),
    readAt: new Date().toLocaleTimeString("en-IN"),
  };
}

export async function getVisitorCount() {
  await slowDatabase(); // not cached: runs on every visit
  return Math.floor(Math.random() * 50) + 1;
}

export async function raisePrices() {
  db.products.forEach((p) => (p.price += 5));
}
```

**app/actions.js**
```js
"use server";
import { revalidateTag, updateTag } from "next/cache";
import { raisePrices } from "./lib/shop";

export async function raiseAndShowNow() {
  await raisePrices();
  updateTag("products"); // the next read waits for fresh data
}

export async function raiseInBackground() {
  await raisePrices();
  revalidateTag("products", "max"); // the next visitor gets the old copy, then it refreshes
}
```

**app/ProductList.js**
```jsx
import { getProducts } from "./lib/shop";

export default async function ProductList() {
  const { products, readAt } = await getProducts();
  return (
    <section>
      <ul>
        {products.map((p) => (
          <li key={p.id}>{p.name}: ₹{p.price}</li>
        ))}
      </ul>
      <small>Prices read from the database at {readAt}</small>
    </section>
  );
}
```

**app/Visitors.js**
```jsx
import { getVisitorCount } from "./lib/shop";

export default async function Visitors() {
  const count = await getVisitorCount();
  return <p>{count} people are looking at this page</p>;
}
```

**app/page.js**
```jsx
import { Suspense } from "react";
import ProductList from "./ProductList";
import Visitors from "./Visitors";
import { raiseAndShowNow, raiseInBackground } from "./actions";

export default function ShopPage() {
  return (
    <main style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>✏️ Stationery Shop</h1>
      <ProductList />
      <Suspense fallback={<p>Counting visitors…</p>}>
        <Visitors />
      </Suspense>
      <div style={{ display: "flex", gap: 8 }}>
        <form action={raiseAndShowNow}><button>Raise prices, show now</button></form>
        <form action={raiseInBackground}><button>Raise prices, refresh in background</button></form>
      </div>
    </main>
  );
}
```

### How the project works
Stop the dev server and run it the way your users would: `npm run build && npm start`.

- Reload a few times. The visitor count changes on every visit, after a short wait. The prices and their "read at" time stay the same: that's the cache.
- Click **Raise prices, show now**. You wait about 1.5 seconds, and the new prices and a new time appear. `updateTag` threw the old copy away. Reload once: the new prices stay.
- Now click **Raise prices, refresh in background**. The prices don't change. Reload: still the old copy, because that visit is what **starts** the refresh. Wait two seconds and reload again: there are the new prices.
- Don't skip the reload between the two buttons. Next.js also saves the finished **page**, and rebuilds it on the next visit. Click both buttons in a row and the next reload can show an even older page for a moment.
- Watch the terminal. "Reading products from the database" appears only when the cache was really empty or old.

:::try Stretch goals
- Change `cacheLife("hours")` to `cacheLife({ stale: 30, revalidate: 10, expire: 600 })` and find the moment the copy refreshes by itself.
- Add a category argument to `getProducts` and check that each category gets its own entry.
- Delete the `<Suspense>` around `Visitors` and read what Next.js tells you.
- Add `export const revalidate = 60` to `page.js` and read that error too.
:::

:::quiz
Q: Two components in the **same request** need the same product from the database. What's the smallest fix?
- `"use cache"` with `cacheLife("max")`
- *Wrap the function in React's `cache()`
- React Query
> `cache()` de-duplicates within one request and forgets afterwards, so there's nothing to clear.

Q: An admin saves a new price and must see it straight away. What do you call in the Server Action?
- `revalidateTag("products", "max")`
- *`updateTag("products")`
- `cacheLife("seconds")`
> `updateTag` throws the entry away, so the next read waits for fresh data.

Q: The `revalidate` time has passed, but not `expire`. What does the next visitor get?
- A loading state until the new data is ready
- *The old copy at once, while a new one is made in the background
- An error
> Only after `expire` does somebody have to wait.

Q: You need a cookie's value in a cached component. What do you do?
- Call `cookies()` inside the cached component
- *Read the cookie outside, and pass the value in as a prop
- It's impossible
> The value becomes part of the cache key, so each value gets its own entry.

Q: With Cache Components on, what happens to a slow database call that has no `"use cache"`?
- It's cached for 15 minutes
- *It runs on every request, and should sit inside `<Suspense>`
- It never runs
> Nothing is cached unless you ask for it.
:::

:::remember
- Two questions: **how long** (`cacheLife`) and **what makes it wrong** (`cacheTag`).
- React's `cache()` = one request. `"use cache"` = all visitors.
- After `revalidate`: old copy now, fresh in the background. After `expire`: wait for fresh.
- `updateTag` = show my change now. `revalidateTag(tag, "max")` = refresh quietly.
- Slow work is either **cached** or **streamed** in `<Suspense>`.
- The server's cache is shared: never cache personal data without the user's id in the arguments.
:::
