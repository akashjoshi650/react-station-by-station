# Next.js with the App Router

:::learn
- What Next.js is, and what it adds on top of React
- Client-side rendering vs server-side rendering, and what "hydration" means
- Server Components vs Client Components, the biggest idea in modern React
- Routing with folders: pages, layouts, dynamic routes, loading and error pages
- Fetching data, images, fonts, metadata, and sharing state between server and client
- Build a mini project from scratch: Mini Blog with the App Router
:::

This station teaches **Next.js** on its own: you don't need any earlier project. All the examples build one small blog, and the mini project at the end puts the pieces together from scratch.

## What is Next.js?

React is a **library**: it renders UI, and you choose everything else. **Next.js is a full-stack framework built on React.** It makes the decisions for you and adds things React alone can't do:

- **File-based routing**: folders become pages. No router setup.
- **Rendering on the server**: users get ready-made HTML, fast, and search engines can read it.
- **React Server Components**: components that run only on the server and can talk to the database directly.
- **Server Actions**: call server code straight from a form. No API to build.
- Built-in **image, font and SEO optimisation**, caching, and API routes.

:::analogy Think of a furnished flat vs an empty one
A plain React app (Vite) is an empty flat: lovely, but you buy every piece of furniture yourself (router, data fetching, server). Next.js is a furnished flat: the essentials are already there, arranged sensibly, and you move in faster. The trade-off is that you follow its layout.
:::

## How rendering works: CSR vs SSR

### Client-side rendering (what you've built so far)

1. The server sends an **almost empty** HTML page plus a big JavaScript file.
2. The browser downloads and runs the JavaScript.
3. React builds the page **in the browser**, then fetches data, then shows it.

Good for apps behind a login (dashboards and admin panels). Downsides: a blank screen while JavaScript loads, and search engines see little content.

### Server-side rendering (Next.js)

1. The server runs your React components, **fetches the data**, and builds the full HTML.
2. The browser shows that HTML **immediately**: the user sees content right away.
3. React's JavaScript loads and **hydrates** the page: it attaches the event handlers so buttons work.

:::analogy Think of hydration as instant noodles
The server sends dried noodles: they look like the real thing (the HTML is all there), but they're not ready to "eat" (interactive) yet. Hydration is adding hot water: React's JavaScript arrives and brings the page to life.
:::

| | Client-side (Vite SPA) | Server-side (Next.js) |
|---|---|---|
| First thing the user sees | Blank page / spinner | Real content |
| Search engines (SEO) | Weak | Excellent |
| Where data is fetched | Browser | Server, close to the database |
| JavaScript sent | Everything | Less (Server Components send none) |
| Best for | Dashboards, tools behind login | Public sites: shops, blogs, news sites |

## Creating a Next.js app

```bash
npx create-next-app@latest my-blog
cd my-blog
npm run dev
```

The setup asks a few questions (TypeScript, ESLint, Tailwind, `src/` folder, App Router: choose **App Router**). Open `http://localhost:3000`.

## Routing with folders

In the **App Router**, the folder structure inside `app/` **is** your URL structure. A route becomes a page when its folder has a **`page.js`** file.

:::analogy Think of folders as street addresses
`app/posts/page.js` lives at "/posts street". `app/posts/[postId]/page.js` is "house number anything on posts street". No routes file needed: the address is the folder path.
:::

```text
app/
├── layout.js                  ← root layout (required): wraps every page
├── page.js                    ← "/"
├── loading.js                 ← loading UI while a page loads
├── error.js                   ← error UI ("use client")
├── not-found.js               ← 404 page
├── about/
│   └── page.js                ← "/about"
├── posts/
│   ├── page.js                ← "/posts"
│   ├── loading.js             ← loading UI just for posts
│   └── [postId]/
│       ├── page.js            ← "/posts/1", "/posts/89" …
│       └── not-found.js
├── account/
│   ├── layout.js              ← nested layout: sidebar for all account pages
│   ├── page.js                ← "/account"
│   ├── profile/page.js        ← "/account/profile"
│   └── bookmarks/page.js      ← "/account/bookmarks"
├── login/page.js
├── api/
│   └── auth/[...nextauth]/route.js   ← an API endpoint
├── _components/               ← "_" = private folder, never a route
├── _lib/                      ← data functions, auth, actions
└── _styles/globals.css
```

### Special files

| File | What it does |
|---|---|
| `page.js` | The UI for a route; makes the route public |
| `layout.js` | Shared UI that wraps the page and stays mounted between navigations |
| `loading.js` | Shown instantly while the page is loading (uses Suspense) |
| `error.js` | Shown when something throws; must be a Client Component |
| `not-found.js` | Shown when `notFound()` is called or a route doesn't exist |
| `route.js` | An API endpoint (GET, POST…) instead of a page |

### Pages and layouts

```jsx
// app/page.js — the home page
import Link from "next/link";

export default function Page() {
  return (
    <main>
      <h1>Notes from a small dev team.</h1>
      <Link href="/posts" className="bg-accent-500 px-8 py-6 text-lg font-semibold">
        Read the latest posts
      </Link>
    </main>
  );
}
```

```jsx
// app/layout.js — the root layout: <html> and <body> live here
import { Josefin_Sans } from "next/font/google";
import Header from "@/app/_components/Header";
import "@/app/_styles/globals.css";

const josefin = Josefin_Sans({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: { template: "%s | The Mini Blog", default: "Welcome | The Mini Blog" },
  description: "Short, practical posts about building things with React",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${josefin.className} flex min-h-screen flex-col bg-primary-950 text-primary-100 antialiased`}>
        <Header />
        <div className="grid flex-1 px-8 py-12">
          <main className="mx-auto w-full max-w-7xl">{children}</main>
        </div>
      </body>
    </html>
  );
}
```

```jsx
// app/account/layout.js — a nested layout shared by every /account page
import SideNavigation from "@/app/_components/SideNavigation";

export default function Layout({ children }) {
  return (
    <div className="grid h-full grid-cols-[16rem_1fr] gap-12">
      <SideNavigation />
      <div className="py-1">{children}</div>
    </div>
  );
}
```

Layouts **nest**: `/account/profile` is wrapped by the root layout, then the account layout, then the page. Layouts don't re-render when you move between their child pages, so a sidebar keeps its state.

### Navigating

```jsx
import Link from "next/link";

<Link href="/posts" className="hover:text-accent-400 transition-colors">Posts</Link>
```

`Link` navigates without a page reload and **prefetches** linked pages in the background, so they open almost instantly.

## Server Components vs Client Components

This is the biggest new idea in modern React. Take your time here. This section is the short version; the [RSC station](#rsc) goes deeper, with a live demo.

[[fig:rsc|Server Components (dark) render on the server and send no JavaScript. Client Components (cyan) are the interactive pieces.]]

:::analogy Think of a restaurant
**Server Components are the kitchen.** They prepare the food (fetch data, read the database, use secret keys) and send out finished plates. Customers never see the kitchen's tools, and none of the kitchen is carried to the table.
**Client Components are the salt, pepper and cutlery on your table.** Small things you interact with yourself: buttons, forms, toggles, date pickers.
:::

**In the App Router, every component is a Server Component by default.** To make a Client Component, put `"use client"` at the very top of the file.

| | Server Component (default) | Client Component (`"use client"`) |
|---|---|---|
| Runs | Only on the server | On the server (first HTML) **and** in the browser |
| State and effects (`useState`, `useEffect`) | ❌ | ✅ |
| Event handlers (`onClick`, `onChange`) | ❌ | ✅ |
| Browser APIs (`window`, `localStorage`) | ❌ | ✅ (in effects/handlers) |
| `async` component, `await` data directly | ✅ | ❌ |
| Database and secret keys | ✅ | ❌ never |
| JavaScript sent to the browser | **None** | Yes, adds to the bundle |
| Re-renders when | The URL changes (navigation) | Its state changes |

### Fetching data in a Server Component

```jsx
// app/posts/page.js
import PostList from "@/app/_components/PostList";

export const metadata = { title: "Posts" };

export default function Page() {
  return (
    <div>
      <h1 className="mb-5 text-4xl font-medium text-accent-400">All posts</h1>
      <p className="mb-10 text-lg text-primary-200">Short, practical posts. New ones every week.</p>
      <PostList />
    </div>
  );
}

// app/_components/PostList.js — an async Server Component
import { getPosts } from "@/app/_lib/data-service";

export default async function PostList() {
  const posts = await getPosts();         // runs on the server, straight from Supabase
  if (!posts.length) return null;

  return (
    <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:gap-12 xl:gap-14">
      {posts.map((post) => <PostCard post={post} key={post.id} />)}
    </div>
  );
}
```

No `useEffect`, no `useState`, no loading flag: the component simply **awaits** the data. The browser receives finished HTML.

```js
// app/_lib/data-service.js — server-only data functions
import "server-only";               // build error if a Client Component ever imports this file
import { supabase } from "./supabase";

export async function getPosts() {
  const { data, error } = await supabase
    .from("posts")
    .select("id, title, excerpt, readMins, coverImage, publishedAt")
    .order("publishedAt", { ascending: false });
  if (error) throw new Error("Posts could not be loaded");
  return data;
}
```

### A Client Component

```jsx
// app/_components/Counter.js
"use client";
import { useState } from "react";

export default function Counter({ users }) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>There are {users.length} users</p>
      <button onClick={() => setCount((c) => c + 1)}>{count}</button>
    </div>
  );
}
```

### The boundary rules

:::key How Server and Client Components fit together
1. A **Server Component can import and render a Client Component**, and pass it props. Props must be **serialisable** (strings, numbers, arrays, plain objects, dates). Functions can't cross, except Server Actions.
2. A file with `"use client"` makes **everything it imports** client code too. That's the "client boundary".
3. A **Client Component cannot import a Server Component**. But it **can receive one as `children`** (or any prop), because the server renders it first.
4. Keep `"use client"` as **low in the tree as possible**: make the small interactive leaf a client component, not the whole page.
:::

```jsx
// ✅ Server page renders a client component, which receives server content as children
// app/posts/[postId]/page.js (server)
<TextExpander>{excerpt}</TextExpander>          // TextExpander is "use client"

// ✅ Passing a Server Component through a Client Component
<ClientTabs>
  <ServerComments postId={id} />                 // rendered on the server, slotted in as children
</ClientTabs>
```

## Dynamic routes

A folder in **square brackets** is a dynamic segment. Its value arrives in `params`:

```jsx
// app/posts/[postId]/page.js
import { getPost, getPosts } from "@/app/_lib/data-service";

// dynamic metadata for the browser tab and SEO
export async function generateMetadata({ params }) {
  const { postId } = await params;          // params is a Promise in Next.js 15+
  const { title } = await getPost(postId);
  return { title };
}

// pre-build every post page at build time (static generation)
export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((post) => ({ postId: String(post.id) }));
}

export default async function Page({ params }) {
  const { postId } = await params;
  const post = await getPost(postId);

  return (
    <div className="mx-auto mt-8 max-w-6xl">
      <Post post={post} />
      <h2 className="mb-10 text-center text-3xl font-semibold text-accent-400">
        Comments
      </h2>
      <Suspense fallback={<Spinner />}>
        <Comments postId={post.id} />
      </Suspense>
    </div>
  );
}
```

:::warn Next.js 15+ change: await params
In Next.js 14 and older you wrote `params.postId` directly. From Next.js 15, `params` and `searchParams` are **Promises**: write `const { postId } = await params;`.
:::

Other folder tricks:

- `(marketing)/about/page.js`: **route group**. Parentheses group files without adding to the URL (`/about`).
- `[...slug]/page.js`: **catch-all**. Matches `/a`, `/a/b`, `/a/b/c`.

## Loading states and streaming

### loading.js

Put a `loading.js` next to a `page.js` and Next.js shows it **instantly** while the page's data loads:

```jsx
// app/posts/loading.js
import Spinner from "@/app/_components/Spinner";

export default function Loading() {
  return (
    <div className="grid items-center justify-center">
      <Spinner />
      <p className="text-xl text-primary-200">Loading posts...</p>
    </div>
  );
}
```

### Suspense for parts of a page

Instead of waiting for the whole page, wrap a slow part in `<Suspense>`. The rest shows immediately, and the slow part **streams in** when ready:

```jsx
<div>
  <h1>All posts</h1>                         {/* shown immediately */}
  <Suspense fallback={<Spinner />} key={filter}>
    <PostList filter={filter} />            {/* streamed in when the data arrives */}
  </Suspense>
</div>
```

The `key={filter}` makes Suspense show the spinner again whenever the filter changes.

## Errors and not-found pages

```jsx
// app/error.js — MUST be a Client Component
"use client";

export default function Error({ error, reset }) {
  return (
    <main className="flex flex-col items-center justify-center gap-6">
      <h1 className="text-3xl font-semibold">Something went wrong!</h1>
      <p className="text-lg">{error.message}</p>
      <button className="bg-accent-500 px-6 py-3 text-lg text-primary-800" onClick={reset}>Try again</button>
    </main>
  );
}

// app/not-found.js
export default function NotFound() {
  return (
    <main className="mt-4 space-y-6 text-center">
      <h1 className="text-3xl font-semibold">This page could not be found :(</h1>
      <Link href="/" className="inline-block bg-accent-500 px-6 py-3 text-lg text-primary-800">Go back home</Link>
    </main>
  );
}

// trigger it from any page or data function
import { notFound } from "next/navigation";
if (!post) notFound();
```

## Images and fonts

```jsx
import Image from "next/image";
import bg from "@/public/bg.png";

// local image: width/height known automatically, blur placeholder for free
<Image src={bg} fill placeholder="blur" quality={80} className="object-cover object-top" alt="A desk with a laptop and a cup of tea" />

// remote image: give sizes (or use fill inside a positioned parent)
<div className="relative aspect-square">
  <Image src={post.coverImage} fill className="object-cover" alt={post.title} />
</div>
```

`next/image` automatically resizes images, serves modern formats (like WebP), lazy-loads them, and prevents layout shift. Remote domains must be allowed in `next.config.js`:

```js
// next.config.mjs
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "your-project.supabase.co", pathname: "/storage/v1/object/public/post-covers/**" },
    ],
  },
};
export default nextConfig;
```

`next/font` downloads Google Fonts at build time and serves them from your own domain: no flash of the wrong font and no extra requests to Google.

## Metadata and SEO

```jsx
// static
export const metadata = { title: "About", description: "Who writes this blog" };

// dynamic: export generateMetadata (see dynamic routes above)

// favicon: just put icon.png in app/ — Next.js picks it up
```

## Navigation hooks in Client Components

```jsx
"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

function SideNavigation() {
  const pathname = usePathname();          // "/account/profile" → highlight the active link
  return navLinks.map((link) => (
    <Link key={link.name} href={link.href} className={pathname === link.href ? "bg-primary-900" : ""}>
      {link.icon} <span>{link.name}</span>
    </Link>
  ));
}
```

## Sharing state through the URL: the post filter

Server Components can't use `useState`, but they **can** read the URL. So filters live in the URL:

```jsx
// app/posts/page.js (server) — read the filter from searchParams
export default async function Page({ searchParams }) {
  const { length } = await searchParams;
  const filter = length ?? "all";

  return (
    <div>
      <div className="mb-8 flex justify-end"><Filter /></div>
      <Suspense fallback={<Spinner />} key={filter}>
        <PostList filter={filter} />
      </Suspense>
    </div>
  );
}

// app/_components/Filter.js (client) — change the URL on click
"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function Filter() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const active = searchParams.get("length") ?? "all";

  function handleFilter(filter) {
    const params = new URLSearchParams(searchParams);
    params.set("length", filter);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex border border-primary-800">
      {["all", "short", "medium", "long"].map((f) => (
        <button key={f} onClick={() => handleFilter(f)} className={`px-5 py-2 hover:bg-primary-700 ${f === active ? "bg-primary-700" : ""}`}>
          {f}
        </button>
      ))}
    </div>
  );
}

// PostList (server) filters the data
let displayed;
if (filter === "all") displayed = posts;
if (filter === "short") displayed = posts.filter((p) => p.readMins <= 3);
if (filter === "medium") displayed = posts.filter((p) => p.readMins >= 4 && p.readMins <= 7);
if (filter === "long") displayed = posts.filter((p) => p.readMins >= 8);
```

## Sharing state between Client Components: Context

The "Save for later" button on each post card and the saved-posts counter in the header are both client components, far apart in the tree, and both need the list of saved posts. Use Context, with the provider as a **Client Component** placed in a layout:

```jsx
// app/_components/BookmarksContext.js
"use client";
import { createContext, useContext, useState } from "react";

const BookmarksContext = createContext();

function BookmarksProvider({ children }) {
  const [saved, setSaved] = useState([]);
  const toggleSaved = (id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return <BookmarksContext.Provider value={{ saved, toggleSaved }}>{children}</BookmarksContext.Provider>;
}

function useBookmarks() {
  const context = useContext(BookmarksContext);
  if (context === undefined) throw new Error("Context was used outside provider");
  return context;
}
export { BookmarksProvider, useBookmarks };

// app/layout.js (server) can render the client provider around {children}
<BookmarksProvider>{children}</BookmarksProvider>
```

The children are still Server Components; only the provider is client code.

## Environment variables

```bash
# .env.local
SUPABASE_URL=...
SUPABASE_KEY=...                # only readable on the server
NEXT_PUBLIC_SITE_NAME=...       # NEXT_PUBLIC_ = also sent to the browser
```

Anything **without** `NEXT_PUBLIC_` stays on the server. Never prefix a secret with `NEXT_PUBLIC_`.

:::try Try it yourself
Build a small "Countries" site with Next.js:
1. `/` home page, `/countries` list (Server Component fetching from `https://restcountries.com/v3.1/all?fields=name,cca3,region,flags`), `/countries/[code]` detail page with `generateMetadata` and `generateStaticParams`.
2. Add `loading.js`, `error.js` and `not-found.js`.
3. Add a client `Filter` for region using the URL, and a client "Save to favourites" button.
4. Use `next/image` for the flags (allow the domain in `next.config`).
:::

## Mini project: Mini Blog with the App Router
A small blog with a home page, a posts list, a page per post, a loading state, a 404 page and SEO titles. Posts come from a free test API, fetched in Server Components. It starts from an empty Next.js project.

:::tip What you'll practise
- File-based routing in the `app` folder, layouts and `Link`
- Server Components that fetch data with `async`/`await`
- Dynamic routes (`[id]`), `generateMetadata` and `notFound()`
- `loading.js` and a Client Component for interactivity
:::

### Project setup
```bash
npx create-next-app@latest mini-blog
# answer: TypeScript No, ESLint Yes, Tailwind No, src/ No, App Router Yes
cd mini-blog && npm run dev
```

### Project code
**app/layout.js**
```jsx
import Link from "next/link";

export const metadata = { title: { template: "%s · Mini Blog", default: "Mini Blog" } };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ maxWidth: 680, margin: "0 auto", padding: 24, fontFamily: "system-ui" }}>
        <nav style={{ display: "flex", gap: 16, marginBottom: 24 }}>
          <Link href="/">Home</Link>
          <Link href="/posts">Posts</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
```

**app/page.js**
```jsx
export default function Home() {
  return (
    <>
      <h1>Welcome to the Mini Blog</h1>
      <p>This page is a Server Component: it ships zero JavaScript for its own content.</p>
    </>
  );
}
```

**app/posts/page.js**
```jsx
import Link from "next/link";

export const metadata = { title: "Posts" };

export default async function PostsPage() {
  const res = await fetch("https://jsonplaceholder.typicode.com/posts?_limit=10", { next: { revalidate: 3600 } });
  const posts = await res.json();

  return (
    <>
      <h1>Posts</h1>
      <ul>
        {posts.map((p) => (
          <li key={p.id}><Link href={`/posts/${p.id}`}>{p.title}</Link></li>
        ))}
      </ul>
    </>
  );
}
```

**app/posts/loading.js**
```jsx
export default function Loading() {
  return <p>Loading posts…</p>;
}
```

**app/posts/[id]/page.js**
```jsx
import { notFound } from "next/navigation";
import LikeButton from "./LikeButton";

async function getPost(id) {
  const res = await fetch(`https://jsonplaceholder.typicode.com/posts/${id}`);
  if (!res.ok) return null;
  return res.json();
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const post = await getPost(id);
  return { title: post?.title ?? "Not found" };
}

export default async function PostPage({ params }) {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.body}</p>
      <LikeButton />
    </article>
  );
}
```

**app/posts/[id]/LikeButton.js**
```jsx
"use client";
import { useState } from "react";

export default function LikeButton() {
  const [likes, setLikes] = useState(0);
  return <button onClick={() => setLikes((l) => l + 1)}>❤️ {likes}</button>;
}
```

**app/not-found.js**
```jsx
import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <Link href="/">Go home</Link>
    </>
  );
}
```

### How the project works
- Every folder in `app` with a `page.js` is a URL: `app/posts/[id]/page.js` handles `/posts/1`, `/posts/2` and so on.
- Pages are **Server Components** by default, so they can `await fetch(...)` directly. `revalidate: 3600` caches the list for an hour.
- `params` is a Promise in current Next.js, so you `await` it.
- `LikeButton` needs state and clicks, so it's a **Client Component** (`"use client"`). Only that small piece ships JavaScript.
- Visit `/posts/999` to see `notFound()` and the custom 404 page.

:::try Stretch goals
- Add `generateStaticParams` so the first 10 posts are built as static pages at build time.
- Add an `error.js` next to the post page and throw an error to test it.
- Add a `/posts/[id]/comments` page that fetches `/posts/{id}/comments`.
:::

:::quiz
Q: In the App Router, what is a component by default?
- A Client Component
- *A Server Component
- Neither until you choose
> Add `"use client"` at the top of a file to make it a Client Component.

Q: Can a Server Component use useState or onClick?
- Yes
- *No; state, effects and event handlers need a Client Component
> Server Components run only on the server and ship no JavaScript.

Q: Which file creates the page at `/posts/42`?
- `app/posts/42.js`
- *`app/posts/[postId]/page.js`
- `pages/posts.js`
> Square brackets make a dynamic segment; `postId` will be "42".

Q: What is hydration?
- Fetching data on the server
- *React attaching event handlers to server-rendered HTML so it becomes interactive
- Compressing images
> The HTML arrives first; JavaScript "brings it to life".

Q: Can a Client Component import a Server Component?
- Yes, like any component
- *No, but it can receive one as children or as a prop
> The server renders it first and passes the result through.
:::

:::remember
- Next.js = React + file routing + server rendering + Server Components + Server Actions.
- `app/` folders are routes; `page.js` makes them public; `layout.js` wraps and nests.
- Components are **Server Components by default**; `"use client"` for interactivity, as low in the tree as possible.
- Server Components can be `async` and `await` data directly.
- `loading.js` and `<Suspense>` stream content; `error.js` (client) and `not-found.js` handle failures.
- `next/image` and `next/font` for performance; URL `searchParams` for shareable filters; Context in a client provider for shared client state.
:::
