# Next.js: Data, Server Actions and Auth

:::learn
- Static vs dynamic rendering and caching, explained simply
- Server Actions: forms and mutations with no API to build
- The React 19 hooks that go with them: `useFormStatus`, `useActionState`, `useOptimistic`, `useTransition`
- Authentication with Google using Auth.js (NextAuth), and protecting routes
- API route handlers, the older Pages Router, and deploying to Vercel
- Build a mini project from scratch: Guestbook with Server Actions
:::

## Static vs dynamic rendering

Next.js decides, **per route**, when to build the HTML.

:::analogy Think of newspapers vs live TV
- **Static rendering** is a printed newspaper: made once (at build time) and handed out instantly to everyone.
- **Dynamic rendering** is live TV: made fresh for each viewer, at the moment they ask.
- **ISR (Incremental Static Regeneration)** is a newspaper that's reprinted every hour: fast like print, but never too old.
:::

| | Static | Dynamic |
|---|---|---|
| HTML is built | At build time (or re-built in the background) | On every request |
| Speed | Fastest: served from a CDN | Slower: work per request |
| Freshness | As fresh as the last build/revalidation | Always fresh |
| Happens when | The route doesn't need request-specific data | You use `cookies()`, `headers()`, `searchParams`, or uncached data |
| Good for | Home, about, cabin list, cabin pages | Account pages, anything per-user |

```jsx
// Make a static page refresh at most once an hour (ISR)
export const revalidate = 3600;

// Force a route to always render dynamically
export const dynamic = "force-dynamic";
```

**Partial Prerendering (PPR)** combines the two: a static "shell" is sent instantly, and dynamic parts (wrapped in `<Suspense>`) stream in. For example, the cabin page is static, but the reservation form for the logged-in user is dynamic.

## Caching in plain words

Next.js can remember results at several levels so it does less work:

| Cache | Lives | Remembers |
|---|---|---|
| Request memoisation | One server request | The same `fetch` called twice in one render runs once |
| Data cache | Server, across requests | Results of fetches / cached functions |
| Full route cache | Server | The finished HTML of static routes |
| Router cache | The browser | Pages you've visited, for instant back/forward |

When data changes, you **revalidate** (clear) the relevant cache:

```js
import { revalidatePath } from "next/cache";
revalidatePath("/account/reservations");     // next visit re-renders this page with fresh data
```

:::warn Version notes: caching changed a lot
- **Next.js 14** (the course): `fetch` results were cached by default.
- **Next.js 15**: `fetch` is **not** cached by default; `params`/`searchParams` became Promises.
- **Next.js 16**: introduced **Cache Components** with a `"use cache"` directive for explicit caching, made Turbopack the default bundler, and renamed `middleware.js` to `proxy.js`.

The ideas (static vs dynamic, revalidate after changes) stay the same. Check the docs for the version your project uses.
:::

## Server Actions: changing data without an API

Before, to save a form you had to: build an API endpoint, `fetch` it from the browser, handle loading and errors, then refresh the data. A **Server Action** is an `async` function marked with **`"use server"`**. It runs on the server, but you can **call it directly from a form or a client component**.

:::analogy Think of a direct phone line
Normally the browser must call a public number (an API endpoint) you set up. A Server Action is a direct line from your form to a function on the server: you just call it. **But anyone can find that number**, so every action must check who's calling.
:::

```js
// app/_lib/actions.js
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "./auth";
import { supabase } from "./supabase";
import { getBookings } from "./data-service";

export async function updateGuest(formData) {
  // 1. Authentication: is someone logged in?
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  // 2. Validation: never trust form data
  const nationalID = formData.get("nationalID");
  const [nationality, countryFlag] = formData.get("nationality").split("%");
  if (!/^[a-zA-Z0-9]{6,12}$/.test(nationalID)) throw new Error("Please provide a valid national ID");

  // 3. Mutation
  const { error } = await supabase
    .from("guests")
    .update({ nationality, countryFlag, nationalID })
    .eq("id", session.user.guestId);
  if (error) throw new Error("Guest could not be updated");

  // 4. Revalidate so the page shows the new data
  revalidatePath("/account/profile");
}

export async function deleteReservation(bookingId) {
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  // 2b. Authorisation: does this booking belong to THIS user?
  const guestBookings = await getBookings(session.user.guestId);
  const guestBookingIds = guestBookings.map((b) => b.id);
  if (!guestBookingIds.includes(bookingId)) throw new Error("You are not allowed to delete this booking");

  const { error } = await supabase.from("bookings").delete().eq("id", bookingId);
  if (error) throw new Error("Booking could not be deleted");

  revalidatePath("/account/reservations");
}

export async function createBooking(bookingData, formData) {
  const session = await auth();
  if (!session) throw new Error("You must be logged in");

  const newBooking = {
    ...bookingData,
    guestId: session.user.guestId,
    numGuests: Number(formData.get("numGuests")),
    observations: formData.get("observations").slice(0, 1000),
    extrasPrice: 0,
    totalPrice: bookingData.cabinPrice,
    isPaid: false,
    hasBreakfast: false,
    status: "unconfirmed",
  };

  const { error } = await supabase.from("bookings").insert([newBooking]);
  if (error) throw new Error("Booking could not be created");

  revalidatePath(`/cabins/${bookingData.cabinId}`);
  redirect("/cabins/thankyou");
}

export async function signInAction() {
  await signIn("google", { redirectTo: "/account" });
}
export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
```

:::key The 4-step recipe for every Server Action
**1. Authenticate** (is someone logged in?) → **2. Authorise and validate** (are they allowed, and is the input OK?) → **3. Mutate** (change the data) → **4. Revalidate or redirect** (refresh what the user sees).
:::

### Calling an action from a form

```jsx
// app/_components/UpdateProfileForm.js
<form action={updateGuest} className="flex flex-col gap-6 bg-primary-900 px-12 py-8 text-lg">
  <label htmlFor="nationalID">National ID number</label>
  <input id="nationalID" name="nationalID" defaultValue={nationalID} className="rounded-sm bg-primary-200 px-5 py-3 text-primary-800" />
  {children /* the server-rendered country select */}
  <SubmitButton pendingLabel="Updating...">Update profile</SubmitButton>
</form>
```

The form's `action` is the Server Action. The browser sends the form data, Next.js runs the function on the server, and the page re-renders. This even works **before JavaScript has loaded** (progressive enhancement).

### Passing extra data with bind

A form only sends its fields. To also send data like the cabin ID and dates, **bind** them as the first argument:

```jsx
"use client";
function ReservationForm({ cabin, user }) {
  const { range, resetRange } = useReservation();
  const bookingData = { startDate: range.from, endDate: range.to, numNights, cabinPrice, cabinId: cabin.id };

  const createBookingWithData = createBooking.bind(null, bookingData);   // → createBooking(bookingData, formData)

  return (
    <form action={async (formData) => { await createBookingWithData(formData); resetRange(); }}>
      <select name="numGuests" required>...</select>
      <textarea name="observations" />
      <SubmitButton pendingLabel="Reserving...">Reserve now</SubmitButton>
    </form>
  );
}
```

### Calling an action from a button (not a form)

```jsx
"use client";
import { useTransition } from "react";

function DeleteReservation({ bookingId, onDelete }) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (window.confirm("Are you sure you want to delete this reservation?"))
      startTransition(() => onDelete(bookingId));   // isPending is true while it runs
  }

  return <button onClick={handleDelete}>{isPending ? <SpinnerMini /> : "Delete"}</button>;
}
```

## The React 19 hooks for actions

### useFormStatus: is my form submitting?

```jsx
"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, pendingLabel }) {
  const { pending } = useFormStatus();     // must be used INSIDE a <form>, in a child component
  return (
    <button disabled={pending} className="bg-accent-500 px-8 py-4 font-semibold text-primary-800 disabled:cursor-not-allowed disabled:bg-gray-500">
      {pending ? pendingLabel : children}
    </button>
  );
}
```

### useActionState: show errors returned by an action

Instead of throwing errors, an action can **return** a result, and the form displays it:

```js
// action
"use server";
export async function subscribe(prevState, formData) {
  const email = formData.get("email");
  if (!email.includes("@")) return { error: "Please enter a valid email" };
  await saveSubscriber(email);
  return { success: true };
}
```

```jsx
"use client";
import { useActionState } from "react";

function NewsletterForm() {
  const [state, formAction, isPending] = useActionState(subscribe, { error: null });
  return (
    <form action={formAction}>
      <input name="email" type="email" />
      <button disabled={isPending}>{isPending ? "Subscribing..." : "Subscribe"}</button>
      {state.error && <p className="text-red-500">{state.error}</p>}
      {state.success && <p>Thanks for subscribing!</p>}
    </form>
  );
}
```

### useOptimistic: update the UI before the server answers

```jsx
"use client";
import { useOptimistic } from "react";

function ReservationList({ bookings }) {
  const [optimisticBookings, optimisticDelete] = useOptimistic(
    bookings,                                               // the real data
    (curBookings, bookingId) => curBookings.filter((b) => b.id !== bookingId)   // how to update it optimistically
  );

  async function handleDelete(bookingId) {
    optimisticDelete(bookingId);                            // disappears from the screen immediately
    await deleteReservation(bookingId);                     // then the server action runs
  }                                                         // if it fails, React restores the real list

  return (
    <ul className="space-y-6">
      {optimisticBookings.map((booking) => <ReservationCard booking={booking} onDelete={handleDelete} key={booking.id} />)}
    </ul>
  );
}
```

## Authentication with Auth.js (NextAuth)

Let's say our cabin-booking site lets guests sign in with Google.

```bash
npm install next-auth@beta
```

```bash
# .env.local
AUTH_SECRET=...                 # generate with: npx auth secret
AUTH_GOOGLE_ID=...              # from Google Cloud Console → OAuth credentials
AUTH_GOOGLE_SECRET=...
```

```js
// app/_lib/auth.js
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { createGuest, getGuest } from "./data-service";

const authConfig = {
  providers: [Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET })],
  callbacks: {
    // used by middleware/proxy: may this request continue?
    authorized({ auth, request }) {
      return !!auth?.user;
    },
    // runs on sign-in: create the guest in OUR database the first time
    async signIn({ user }) {
      try {
        const existingGuest = await getGuest(user.email);
        if (!existingGuest) await createGuest({ email: user.email, fullName: user.name });
        return true;
      } catch {
        return false;
      }
    },
    // add our own guestId to the session object
    async session({ session }) {
      const guest = await getGuest(session.user.email);
      session.user.guestId = guest.id;
      return session;
    },
  },
  pages: { signIn: "/login" },
};

export const { auth, signIn, signOut, handlers: { GET, POST } } = NextAuth(authConfig);
```

```js
// app/api/auth/[...nextauth]/route.js — the endpoints Auth.js needs
export { GET, POST } from "@/app/_lib/auth";
```

### Protecting routes with middleware

Middleware runs **before** a route renders, on every matching request. If `authorized` returns false, the user is sent to the sign-in page.

```js
// middleware.js (Next.js 16 renames this file to proxy.js)
import { auth } from "@/app/_lib/auth";
export const middleware = auth;

export const config = { matcher: ["/account/:path*"] };   // only protect account pages
```

### Using the session

```jsx
// in any Server Component
import { auth } from "@/app/_lib/auth";

export default async function Navigation() {
  const session = await auth();
  return (
    <ul className="flex items-center gap-16">
      <li><Link href="/cabins">Cabins</Link></li>
      <li>
        {session?.user?.image ? (
          <Link href="/account" className="flex items-center gap-4">
            <img className="h-8 rounded-full" src={session.user.image} alt={session.user.name} referrerPolicy="no-referrer" />
            <span>Guest area</span>
          </Link>
        ) : (
          <Link href="/account">Guest area</Link>
        )}
      </li>
    </ul>
  );
}

// sign in / out buttons are just forms calling server actions
<form action={signInAction}>
  <button className="flex items-center gap-6 border border-primary-300 px-10 py-4 text-lg font-medium">
    <img src="https://authjs.dev/img/providers/google.svg" alt="Google logo" height="24" width="24" />
    <span>Continue with Google</span>
  </button>
</form>
```

[[fig:next-request|What happens when someone requests a page, and when they navigate later.]]

## API route handlers

A `route.js` file creates an API endpoint instead of a page:

```js
// app/api/cabins/[cabinId]/route.js
import { getBookedDatesByCabinId, getCabin } from "@/app/_lib/data-service";

export async function GET(request, { params }) {
  const { cabinId } = await params;
  try {
    const [cabin, bookedDates] = await Promise.all([getCabin(cabinId), getBookedDatesByCabinId(cabinId)]);
    return Response.json({ cabin, bookedDates });
  } catch {
    return Response.json({ message: "Cabin not found" }, { status: 404 });
  }
}
```

Inside your own Next.js app you rarely need these (Server Components read data, Server Actions change it). Use them for **other** consumers: a mobile app, webhooks from a payment provider, or public APIs.

## Fetching in parallel

```jsx
// ❌ waterfall: the second request waits for the first
const settings = await getSettings();
const bookedDates = await getBookedDatesByCabinId(cabin.id);

// ✅ both start at once
const [settings, bookedDates] = await Promise.all([getSettings(), getBookedDatesByCabinId(cabin.id)]);
```

## The Pages Router (older, still in many jobs)

Before the App Router, Next.js used a `pages/` folder. Many company codebases still do, so recognise it:

| App Router | Pages Router |
|---|---|
| `app/about/page.js` | `pages/about.js` |
| `layout.js` | `pages/_app.js` + `pages/_document.js` |
| `async` Server Component that awaits data | `getServerSideProps` (per request) |
| Static page + `revalidate` | `getStaticProps` + `revalidate` (ISR) |
| `generateStaticParams` | `getStaticPaths` |
| Server Actions | API routes in `pages/api/` |
| `export const metadata` | `<Head>` from `next/head` |
| All components can be server | All components are client components |

```jsx
// pages/cabins/[cabinId].js
export async function getServerSideProps({ params }) {
  const cabin = await getCabin(params.cabinId);
  if (!cabin) return { notFound: true };
  return { props: { cabin } };
}

export default function CabinPage({ cabin }) {
  return (
    <>
      <Head><title>Cabin {cabin.name}</title></Head>
      <Cabin cabin={cabin} />
    </>
  );
}
```

## Deploying to Vercel

1. Push your project to GitHub.
2. Sign in to vercel.com with GitHub, click **Add New → Project**, choose the repo.
3. Add your environment variables (Supabase keys, `AUTH_SECRET`, Google keys).
4. Deploy. Every push to `main` redeploys automatically; every pull request gets its own preview URL.
5. In Google Cloud Console, add the production URL to the OAuth **redirect URIs** (`https://your-site.vercel.app/api/auth/callback/google`).

:::try Try it yourself
Extend your Recipes site from the last chapter:
1. Add Google login with Auth.js and protect `/favourites` with middleware.
2. A "Save recipe" Server Action that checks the session, validates the id, inserts into a Supabase `favourites` table, and calls `revalidatePath`.
3. Use `useFormStatus` for the button, `useOptimistic` for removing favourites, and `useActionState` to show a validation error.
4. Deploy it to Vercel.
:::

## Mini project: Guestbook with Server Actions
A guestbook page where the form posts straight to a function on the server, with no API route. Messages are saved to a JSON file so you don't need a database. It starts from an empty Next.js project.

:::tip What you'll practise
- Writing a Server Action with `"use server"`
- Using it as a form `action`, reading `FormData`
- `revalidatePath` to show the new data
- Pending state with `useFormStatus`, and errors with `useActionState`
:::

### Project setup
```bash
npx create-next-app@latest guestbook-actions
# answer: TypeScript No, ESLint Yes, Tailwind No, src/ No, App Router Yes
cd guestbook-actions && npm run dev
```
Create **data/messages.json** containing `[]`.

### Project code
**app/actions.js**
```js
"use server";
import { readFile, writeFile } from "node:fs/promises";
import { revalidatePath } from "next/cache";

const FILE = process.cwd() + "/data/messages.json";

export async function getMessages() {
  return JSON.parse(await readFile(FILE, "utf8"));
}

export async function addMessage(prevState, formData) {
  const name = formData.get("name")?.toString().trim();
  const text = formData.get("text")?.toString().trim();

  if (!name || !text) return { error: "Please fill in both fields." };
  if (text.length > 200) return { error: "Keep it under 200 characters." };

  await new Promise((r) => setTimeout(r, 800)); // pretend the server is slow
  const messages = await getMessages();
  messages.unshift({ id: Date.now(), name, text, date: new Date().toISOString() });
  await writeFile(FILE, JSON.stringify(messages, null, 2));

  revalidatePath("/");
  return { error: "" };
}
```

**app/page.js**
```jsx
import { getMessages } from "./actions";
import MessageForm from "./MessageForm";

export default async function Home() {
  const messages = await getMessages();
  return (
    <main style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>📖 Guestbook</h1>
      <MessageForm />
      <ul>
        {messages.map((m) => (
          <li key={m.id}><strong>{m.name}</strong>: {m.text}</li>
        ))}
      </ul>
    </main>
  );
}
```

**app/MessageForm.js**
```jsx
"use client";
import { useActionState, useRef, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { addMessage } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Posting…" : "Post"}</button>;
}

export default function MessageForm() {
  const [state, formAction] = useActionState(addMessage, { error: "" });
  const formRef = useRef(null);

  useEffect(() => {
    if (state.error === "") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} style={{ display: "grid", gap: 8 }}>
      <input name="name" placeholder="Your name" />
      <textarea name="text" placeholder="Say something nice" rows={3} />
      <SubmitButton />
      {state.error && <p style={{ color: "crimson" }}>{state.error}</p>}
    </form>
  );
}
```

### How the project works
- `addMessage` runs **only on the server** (`"use server"`). Next.js creates a hidden endpoint for it, so you never write `fetch` or an API route.
- Because it's the form's `action`, the form even works before JavaScript loads.
- The server always re-checks the input. Never trust the browser.
- `revalidatePath("/")` tells Next.js the page's data changed, so the new message appears.
- `useFormStatus` gives the button its pending state; `useActionState` gives the form the returned error.

:::try Stretch goals
- Add a Delete button that calls a `deleteMessage(id)` action with `.bind(null, id)`.
- Use `useOptimistic` to show the new message instantly, before the server answers.
- Swap the JSON file for a Supabase table; only `actions.js` should need to change.
:::

:::quiz
Q: What marks a function as a Server Action?
- `"use client"`
- *`"use server"`
- `export async`
> Put `"use server"` at the top of the file or the top of the function.

Q: Why must every Server Action check the session?
- To make it faster
- *Server Actions are public HTTP endpoints anyone can call
> Authenticate, authorise and validate inside every action.

Q: What does `revalidatePath("/account")` do?
- Redirects to /account
- *Clears cached data for that page so it re-renders with fresh data
- Checks that the path exists
> Call it after a mutation so users see the change.

Q: Where must useFormStatus be used?
- In the component that renders the form
- *In a component rendered inside the form
- Anywhere
> It reads the status of the parent form, so it must be a child of it.

Q: Which is the Pages Router way to fetch data on every request?
- generateStaticParams
- *getServerSideProps
- useEffect
> getStaticProps is for build time; getServerSideProps runs per request.
:::

:::remember
- Static = built once and cached (ISR refreshes it); dynamic = rendered per request.
- Revalidate after changes with `revalidatePath`; caching defaults differ between Next.js versions.
- Server Actions (`"use server"`): authenticate → authorise/validate → mutate → revalidate/redirect.
- `useFormStatus` for pending buttons, `useActionState` for returned errors, `useOptimistic` for instant UI, `useTransition` for buttons.
- Auth.js: `auth()` reads the session; middleware/proxy protects routes; callbacks connect to your database.
- Route handlers are for external consumers; recognise the Pages Router; deploy on Vercel.
:::
