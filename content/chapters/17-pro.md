# Professional React: Planning and Tailwind CSS

:::learn
- How professionals plan an app before writing a single line of code
- A feature-based folder structure that stays tidy as the app grows
- Tailwind CSS from zero: how utility classes work, colours, spacing, layout, responsive design
- How to make reusable styled components with Tailwind, and keep class lists readable
- Updating data without leaving the page using `useFetcher`
- Build a mini project from scratch: Responsive Product Page
:::

This chapter uses a small online shop, **Handmade Co.**, as its running example (the same theme as the mini project at the end). Every step is explained right here, so you don't need anything from earlier chapters. It shows how a real team builds an app: plan first, then structure, then style.

## Step 1: plan before you code

Beginners open the editor and start typing. Professionals spend the first hour planning. It saves days later.

:::analogy Think of building a house
Nobody pours concrete before the architect draws the plan. You decide the rooms (pages), what goes in each room (features), and where the water and electricity run (data flow) first. Changing a drawing is cheap; moving a wall is expensive.
:::

Professional teams often use five planning steps:

1. **Gather requirements.** Write the business needs as plain sentences.
2. **Divide into pages.** Which screens does the user see?
3. **Divide into features.** Group the requirements into feature areas.
4. **Decide the data flow.** For every piece of state: is it UI state or server state? Local or global?
5. **Choose the tech stack.**

### The Handmade Co. requirements

- Users buy handmade products from a shop page. **No accounts**: they just type their name.
- The product list is loaded from an API and can change.
- Users can add several products to a cart and change quantities before ordering.
- Ordering needs a name, phone number and address. GPS position is optional.
- An order can get **gift wrapping** for an extra 10% of the cart price.
- Orders are sent as a POST request; payment is on delivery.
- Each order gets a unique ID the user can search for, to see its status.
- Users can add gift wrapping even after placing the order.

### Pages

| URL | Page |
|---|---|
| `/` | Home: enter your name |
| `/shop` | All products |
| `/cart` | Your cart |
| `/order/new` | Place a new order |
| `/order/:orderId` | Look up an order |

### State: where does each piece live?

| State | Kind | Tool |
|---|---|---|
| User name | Global UI state (no accounts, so it's only in the browser) | Redux |
| Products | Global server state | React Router loader |
| Cart | Global UI state | Redux |
| Order | Global server state | Router loader + action |

:::key Server state ≠ UI state
The product list lives on a server and can change without you; it's **server state**. The cart only exists in this browser until you order; it's **UI state**. Mixing them up is the most common planning mistake.
:::

### The stack

| Concern | Choice | Why |
|---|---|---|
| Routing | React Router (data router) | Loaders and actions handle server data simply |
| Styling | Tailwind CSS | Fast to build, consistent design |
| Global UI state | Redux Toolkit | Cart logic is complex and used everywhere |
| Server state | Router loaders/actions | Enough for a small app (React Query for bigger ones) |

## Step 2: a feature-based folder structure

:::analogy Think of a supermarket
Products are grouped by aisle (dairy, snacks, vegetables), not by packaging ("all the boxes here, all the bags there"). Group your files by **feature** and you always know where to look.
:::

```text
src/
├── features/            ← one folder per feature (the "aisles")
│   ├── cart/            Cart.jsx, CartItem.jsx, CartOverview.jsx, cartSlice.js
│   ├── shop/            Shop.jsx, ProductItem.jsx
│   ├── order/           CreateOrder.jsx, Order.jsx, OrderItem.jsx, SearchOrder.jsx, UpdateOrder.jsx
│   └── user/            CreateUser.jsx, Username.jsx, userSlice.js
├── ui/                  ← reusable, feature-free pieces: Button, Header, Loader, LinkButton, AppLayout, Error
├── services/            ← talking to APIs: apiShop.js, apiGeocoding.js
├── utils/               ← small helpers: helpers.js (formatCurrency, formatDate, calcMinutesLeft)
├── App.jsx
├── main.jsx
├── index.css
└── store.js
```

Rules of thumb:

- If a component is used by **one feature**, it goes in that feature's folder.
- If it's used **everywhere** and knows nothing about products, it goes in `ui/`.
- **All API calls** go in `services/`, so components never call `fetch` directly.

```js
// services/apiShop.js
const API_URL = "https://api.handmade-co.example/api";   // your shop's API

export async function getProducts() {
  const res = await fetch(`${API_URL}/products`);
  if (!res.ok) throw Error("Failed getting products");
  const { data } = await res.json();
  return data;
}

export async function getOrder(id) {
  const res = await fetch(`${API_URL}/order/${id}`);
  if (!res.ok) throw Error(`Couldn't find order #${id}`);
  const { data } = await res.json();
  return data;
}

export async function createOrder(newOrder) {
  const res = await fetch(`${API_URL}/order`, {
    method: "POST",
    body: JSON.stringify(newOrder),
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw Error("Failed creating your order");
  const { data } = await res.json();
  return data;
}
```

## Step 3: Tailwind CSS from zero

### What is Tailwind?

Tailwind is a CSS framework made of thousands of tiny **utility classes**. Each class does **one** small thing. You build a design by combining them directly in your JSX.

:::analogy Think of LEGO for styling
Normal CSS is like sculpting each brick from clay: invent a class name, switch to a CSS file, write the rules. Tailwind hands you a box of ready-made bricks: `p-4` (padding), `bg-yellow-400` (background colour), `rounded-full` (round corners). You snap them together right where you need them.
:::

```jsx
// Normal CSS: two files
<button className="order-btn">Order now</button>
/* .order-btn { background: #facc15; padding: 12px 16px; border-radius: 9999px; font-weight: 600; } */

// Tailwind: one place
<button className="rounded-full bg-yellow-400 px-4 py-3 font-semibold">Order now</button>
```

| Pros | Cons |
|---|---|
| No more inventing class names | Long `className` strings |
| No switching between files | You need to learn the class names (the docs help) |
| A built-in design system: consistent spacing and colours | Mixing styling and markup bothers some people |
| Responsive design is very easy | |
| Only classes you actually use end up in the final CSS | |

### Installing Tailwind (v4 with Vite)

```bash
npm install tailwindcss @tailwindcss/vite
```

```js
// vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

```css
/* index.css */
@import "tailwindcss";
```

:::tip Older projects use Tailwind v3
In v3 you ran `npx tailwindcss init`, edited `tailwind.config.js`, and wrote `@tailwind base; @tailwind components; @tailwind utilities;` in your CSS. In v4 there's no config file by default; you customise with `@theme` in CSS. **The class names in your JSX work the same in both.**
:::

Install the **Tailwind CSS IntelliSense** extension in VS Code (autocomplete and colour previews) and the **prettier-plugin-tailwindcss** plugin (sorts classes automatically).

### The class-name system

Once you see the pattern, you can guess most classes:

| What | Classes | Notes |
|---|---|---|
| Padding | `p-4`, `px-4` (left+right), `py-2` (top+bottom), `pt-1` | 1 unit = 0.25rem = 4px, so `p-4` = 16px |
| Margin | `m-4`, `mx-auto`, `mt-8`, `-mt-2` | `mx-auto` centres a block |
| Space between children | `space-x-4`, `space-y-2`, `gap-4` | `gap` works with flex and grid |
| Width / height | `w-full`, `w-64`, `h-screen`, `max-w-3xl` | |
| Text size | `text-xs` … `text-sm`, `text-base`, `text-xl` … `text-6xl` | |
| Font weight | `font-normal`, `font-medium`, `font-semibold`, `font-bold` | |
| Colours | `text-stone-700`, `bg-yellow-400`, `border-stone-200` | shades go 50 (lightest) → 950 (darkest) |
| Borders | `border`, `border-b-2`, `rounded`, `rounded-full` | |
| Flexbox | `flex`, `items-center`, `justify-between`, `flex-col`, `grow` | |
| Grid | `grid`, `grid-cols-3`, `grid-rows-[auto_1fr_auto]` | `[ ]` = any custom value |
| Shadows / effects | `shadow`, `shadow-lg`, `opacity-50`, `grayscale` | |
| Text style | `uppercase`, `tracking-wide`, `italic`, `truncate` | |

Play with real classes on a button below:

[[demo:tailwind]]

### Responsive design: mobile first

Tailwind styles are **mobile-first**. A class without a prefix applies to **all** screen sizes. A prefix like `sm:` or `md:` means "from this width **and up**".

| Prefix | Applies from |
|---|---|
| (none) | 0px: all screens |
| `sm:` | 640px |
| `md:` | 768px |
| `lg:` | 1024px |
| `xl:` | 1280px |

```jsx
// small text on phones, bigger from tablet up; stacked on phones, side by side from sm up
<h1 className="text-xl md:text-3xl">Made by hand.</h1>
<div className="flex flex-col gap-2 sm:flex-row sm:items-center">...</div>
```

:::warn Don't think "desktop first"
Write the phone version first (no prefix), then add `sm:`/`md:` changes for bigger screens. Writing `md:` and expecting it to apply to phones is a very common confusion.
:::

### States: hover, focus, disabled

```jsx
<button className="bg-yellow-400 hover:bg-yellow-300 focus:outline-none focus:ring focus:ring-yellow-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors duration-300">
  Order now
</button>

<input className="w-full rounded-full border border-stone-200 px-4 py-2 text-sm placeholder:text-stone-400 focus:outline-none focus:ring focus:ring-yellow-400" />
```

### Layout with flex and grid

```jsx
// AppLayout: header, scrollable content, cart bar at the bottom
function AppLayout() {
  return (
    <div className="grid h-screen grid-rows-[auto_1fr_auto]">
      <Header />
      <div className="overflow-scroll">
        <main className="mx-auto max-w-3xl">
          <Outlet />
        </main>
      </div>
      <CartOverview />
    </div>
  );
}

// Header: logo left, search middle, user right
function Header() {
  return (
    <header className="flex items-center justify-between border-b border-stone-200 bg-yellow-400 px-4 py-3 uppercase sm:px-6">
      <Link to="/" className="tracking-widest">Handmade Co.</Link>
      <SearchOrder />
      <Username />
    </header>
  );
}

// A list with lines between the items
<ul className="divide-y divide-stone-200 px-2">
  {products.map((product) => <ProductItem product={product} key={product.id} />)}
</ul>
```

### Customising the theme

```css
/* Tailwind v4: in your CSS */
@import "tailwindcss";

@theme {
  --font-sans: "Roboto Mono", monospace;
  --color-brand: #123456;
}
/* now you can use font-sans and bg-brand, text-brand ... */
```

```js
// Tailwind v3 (older projects): tailwind.config.js
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    fontFamily: { sans: "Roboto Mono, monospace" },
    extend: { colors: { brand: "#123456" }, height: { screen: "100dvh" } },
  },
};
```

### Reusing styles: make a component, not a copy

Never copy the same 15 classes onto every button. Make one `Button` component with **types**:

```jsx
function Button({ children, disabled, to, type = "primary", onClick }) {
  const base =
    "inline-block text-sm rounded-full bg-yellow-400 font-semibold uppercase tracking-wide text-stone-800 transition-colors duration-300 hover:bg-yellow-300 focus:outline-none focus:ring focus:ring-yellow-300 focus:ring-offset-2 disabled:cursor-not-allowed";

  const styles = {
    primary: base + " px-4 py-3 md:px-6 md:py-4",
    small: base + " px-4 py-2 md:px-5 md:py-2.5 text-xs",
    round: base + " px-2.5 py-1 md:px-3.5 md:py-2 text-sm",
    secondary:
      "inline-block text-sm rounded-full border-2 border-stone-300 font-semibold uppercase tracking-wide text-stone-400 transition-colors duration-300 hover:bg-stone-300 hover:text-stone-800 focus:outline-none focus:ring focus:ring-stone-200 focus:ring-offset-2 px-4 py-2.5 md:px-6 md:py-3.5",
  };

  if (to) return <Link to={to} className={styles[type]}>{children}</Link>;

  if (onClick)
    return <button onClick={onClick} disabled={disabled} className={styles[type]}>{children}</button>;

  return <button disabled={disabled} className={styles[type]}>{children}</button>;
}

// One component, four looks, links or buttons
<Button to="/shop">Start shopping</Button>
<Button type="small" onClick={handleAddToCart}>Add to cart</Button>
<Button type="round" onClick={increase}>+</Button>
<Button type="secondary" onClick={clearCart}>Clear cart</Button>
```

:::tip Two helpers you'll see in real projects
`clsx` joins class names conditionally: `clsx("btn", isActive && "bg-yellow-400")`. `tailwind-merge` fixes conflicts like `"px-2 px-4"` → `"px-4"`. Many projects combine them into a tiny `cn()` helper (shadcn/ui does this).
:::

### When to use `@apply`

For things that **aren't** components, like a style shared by every `<input>`, you can create a CSS class from Tailwind utilities:

```css
@layer components {
  .input {
    @apply rounded-full border border-stone-200 px-4 py-2 text-sm transition-all duration-300 focus:outline-none focus:ring focus:ring-yellow-400 md:px-6 md:py-3;
  }
}
```

Use it rarely. If something has logic or variants, it should be a React component.

## Step 4: useFetcher, updating without navigating

On the order page there's an "Add gift wrap" button. Clicking it should update the order **without leaving the page**. React Router's `useFetcher` lets you call a loader or action from anywhere, without navigating.

```jsx
// features/order/UpdateOrder.jsx
import { useFetcher } from "react-router-dom";
import { updateOrder } from "../../services/apiShop";

function UpdateOrder({ order }) {
  const fetcher = useFetcher();
  return (
    <fetcher.Form method="PATCH" className="text-right">
      <Button type="primary">Add gift wrap</Button>
    </fetcher.Form>
  );
}

export async function action({ params }) {
  await updateOrder(params.orderId, { giftWrap: true });
  return null;   // the page's loader re-runs automatically ("revalidation"), so the page updates
}

// in the router
{ path: "/order/:orderId", element: <Order />, loader: orderLoader, action: updateOrderAction }
```

You can also **load another route's data** in the background:

```jsx
// Load the product list (for materials) while showing an order
const fetcher = useFetcher();

useEffect(() => {
  if (!fetcher.data && fetcher.state === "idle") fetcher.load("/shop");
}, [fetcher]);

const materials = fetcher.data?.find((product) => product.id === item.productId)?.materials ?? [];
```

## Small helpers that every project has

```js
// utils/helpers.js
export function formatCurrency(value) {
  return new Intl.NumberFormat("en", { style: "currency", currency: "EUR" }).format(value);
}

export function formatDate(dateStr) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(dateStr));
}

export function calcMinutesLeft(dateStr) {
  const d1 = new Date().getTime();
  const d2 = new Date(dateStr).getTime();
  return Math.round((d2 - d1) / 60000);
}
```

:::tip Use ₹ for an Indian audience
`new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(1234567)` gives `₹12,34,567.00`, with Indian digit grouping built in.
:::

:::try Try it yourself
1. Build the Handmade Co. header and a product item with Tailwind, phone layout first, then improve it for `sm:` and up.
2. Make a `Button` with `primary`, `small` and `secondary` types that can render as a `Link` or a `button`.
3. Add a dark mode: put `dark:` classes on the layout (`dark:bg-stone-900 dark:text-stone-100`) and test with your system's dark setting.
:::

## Mini project: Responsive Product Page
A small shop page (navbar, hero, product grid and a cart counter) styled only with Tailwind classes, built phone-first and then improved for bigger screens. It starts from an empty Vite project.

:::tip What you'll practise
- Setting up Tailwind CSS v4 with Vite
- Spacing, colours, typography, flex and grid utilities
- Mobile-first responsive design with `sm:`, `md:` and `lg:`
- `hover:`, `focus:`, `disabled:` and `dark:` states
- Keeping a reusable `Button` component instead of repeating classes
:::

### Project setup
```bash
npm create vite@latest tailwind-shop -- --template react
cd tailwind-shop
npm install tailwindcss @tailwindcss/vite
```
Add the plugin in **vite.config.js**:
```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```
Replace everything in **src/index.css** with one line, then run `npm run dev`:
```css
@import "tailwindcss";
```

### Project code
**src/App.jsx**
```jsx
import { useState } from "react";

const products = [
  { id: 1, name: "Clay Mug", price: 349, soldOut: false },
  { id: 2, name: "Bamboo Lamp", price: 1299, soldOut: false },
  { id: 3, name: "Linen Cushion", price: 699, soldOut: true },
  { id: 4, name: "Brass Bowl", price: 899, soldOut: false },
];

function Button({ children, ...props }) {
  return (
    <button
      {...props}
      className="rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-stone-800
        transition-colors hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2
        disabled:cursor-not-allowed disabled:bg-stone-300"
    >
      {children}
    </button>
  );
}

export default function App() {
  const [cart, setCart] = useState(0);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 dark:bg-stone-900 dark:text-stone-100">
      <header className="flex items-center justify-between border-b border-stone-200 px-4 py-3 sm:px-8">
        <span className="text-lg font-bold tracking-widest uppercase">Handmade Co.</span>
        <span className="rounded-full bg-stone-800 px-3 py-1 text-sm text-white">🛒 {cart}</span>
      </header>

      <section className="px-4 py-10 text-center sm:py-16">
        <h1 className="mb-4 text-2xl font-semibold md:text-4xl">
          Things for your home.
          <br />
          <span className="text-amber-500">Made by hand.</span>
        </h1>
        <p className="mx-auto max-w-md text-stone-500">Small batches, honest prices, delivered in 3 days.</p>
      </section>

      <ul className="mx-auto grid max-w-5xl gap-4 px-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <li key={p.id} className={`flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-stone-800 ${p.soldOut ? "opacity-60 grayscale" : ""}`}>
            <div className="aspect-square rounded-lg bg-stone-200 dark:bg-stone-700" />
            <p className="font-medium">{p.name}</p>
            <div className="mt-auto flex items-center justify-between">
              <p className="text-sm">{p.soldOut ? "Sold out" : `₹${p.price}`}</p>
              <Button disabled={p.soldOut} onClick={() => setCart((c) => c + 1)}>Add</Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### How the project works
- **Mobile first:** classes without a prefix apply to phones. `sm:grid-cols-2` and `lg:grid-cols-4` add columns only on bigger screens. Resize the window to watch it.
- `hover:`, `focus:` and `disabled:` style each state right on the element.
- `dark:` classes follow your system's dark mode.
- The long class list lives once, inside `Button`. That's how you keep Tailwind code tidy: repeat components, not classes.

:::try Stretch goals
- Add a mobile menu that's hidden on phones (`hidden sm:flex`) with a ☰ button to open it.
- Add a custom colour and font in `index.css` with `@theme { --color-brand: #0a5cff; }` and use `bg-brand`.
- Turn the cart counter into a slide-in panel listing the items.
:::

:::quiz
Q: What does `md:text-3xl` mean?
- 3xl text only on phones
- *3xl text from 768px wide and up
- 3xl text only between 768px and 1024px
> Prefixes mean "from this breakpoint and up". Tailwind is mobile-first.

Q: How big is `p-4`?
- 4px
- *16px (4 × 0.25rem)
- 4rem
> Each spacing unit is 0.25rem = 4px.

Q: You use the same 15 Tailwind classes on 20 buttons. Best fix?
- Copy-paste is fine
- *Create a reusable Button component with variants
- Write inline styles instead
> Components are the main way to reuse styles in React + Tailwind.

Q: Where should the product list live in the Handmade Co. shop?
- In Redux
- *It's server state: load it with a route loader (or React Query)
- In localStorage
> It lives on the server and can change; UI state tools aren't the right home.
:::

:::remember
- Plan first: requirements → pages → features → state (UI vs server, local vs global) → stack.
- Organise by feature; shared UI in `ui/`, API calls in `services/`.
- Tailwind = small utility classes; learn the patterns (p, m, text, bg, flex, grid).
- Mobile-first: no prefix = all sizes; `sm:`/`md:`/`lg:` = from that width up.
- Reuse styles with components (and `clsx`/`cn`), rarely with `@apply`.
- `useFetcher` runs actions/loaders without navigating.
:::
