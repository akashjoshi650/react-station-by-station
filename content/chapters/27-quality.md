# Clean Code, Accessibility and Security

:::learn
- How to write React code your teammates will thank you for
- The 12 most common React anti-patterns, and what to do instead
- Accessibility (a11y): building apps everyone can use, including keyboard and screen-reader users
- Front-end security: XSS, secrets, tokens and validating data
- Error handling, logging and a performance checklist
- Build a mini project from scratch: An Accessible, Safe Comment Form
:::

Knowing React's features makes you a React developer. Writing **clean, accessible, secure** React makes you a developer people want on their team. This chapter is the difference.

## Part 1: Clean code

### Naming

| Thing | Convention | Example |
|---|---|---|
| Components | PascalCase, a noun | `CabinTable`, `UserAvatar` |
| Hooks | `use` + what it gives | `useCabins`, `useOutsideClick` |
| Event handler functions | `handle` + event | `handleSubmit`, `handleDeleteCabin` |
| Event handler props | `on` + event | `onSubmit`, `onDeleteCabin` |
| Booleans | `is`/`has`/`can`/`should` | `isLoading`, `hasError`, `canEdit` |
| Constants | UPPER_SNAKE_CASE | `PAGE_SIZE`, `API_URL` |
| Files | match the component | `CabinTable.jsx`, `useCabins.js` |

### Small, focused components

A component should do **one job**. Warning signs it's too big:

- It's longer than about 150–200 lines.
- It has many unrelated `useState`s.
- You scroll to understand it.
- Its name needs "And" (`FormAndListAndStats`).

Split it by responsibility: data (a custom hook), layout, and smaller presentational pieces.

```jsx
// ❌ one component fetching, filtering, sorting and rendering
function CabinsPage() { /* 300 lines */ }

// ✅ each piece has one job
function CabinsPage() {
  return (
    <>
      <Row type="horizontal"><Heading as="h1">All cabins</Heading><CabinTableOperations /></Row>
      <CabinTable />
      <AddCabin />
    </>
  );
}
function CabinTable() {
  const { isPending, cabins } = useCabins();            // data logic in a hook
  const sortedCabins = useSortedFilteredCabins(cabins); // filtering logic in a hook
  if (isPending) return <Spinner />;
  return <Table>{/* ... */}</Table>;
}
```

### Keep logic out of JSX

```jsx
// ❌ hard to read
return <p>{items.filter((i) => i.packed).length === items.length && items.length > 0 ? "All packed!" : `${Math.round((items.filter((i) => i.packed).length / items.length) * 100)}% packed`}</p>;

// ✅ name things first
const numPacked = items.filter((i) => i.packed).length;
const percentage = items.length ? Math.round((numPacked / items.length) * 100) : 0;
const allPacked = items.length > 0 && percentage === 100;
return <p>{allPacked ? "All packed!" : `${percentage}% packed`}</p>;
```

### The 12 most common anti-patterns

| # | Anti-pattern | Do this instead |
|---|---|---|
| 1 | Storing **derived state** (`fullName`, `total`) in `useState` | Calculate it during render |
| 2 | `useEffect` to **sync state** from props or other state | Calculate it, or reset with a `key` |
| 3 | `useEffect` for **user actions** (submit → effect) | Do it in the event handler |
| 4 | **Defining a component inside another component** | Define every component at the top level of a file |
| 5 | **Mutating state** (`push`, `obj.x = 1`) | Copy: spread, `map`, `filter` |
| 6 | **Index as key** in changing lists | A stable ID |
| 7 | **Prop drilling** through many layers | Composition, Context, or a store |
| 8 | Fetching in `useEffect` **everywhere** | React Query / framework data loading |
| 9 | One **giant Context** for everything | Split contexts by concern; memoise values |
| 10 | `useMemo`/`useCallback` **on everything** | Measure first, or use the React Compiler |
| 11 | **Copying props into state** (`useState(props.user)`) | Use the prop directly |
| 12 | **Huge components** with many unrelated states | Split into hooks and smaller components |

:::warn #4 deserves its own warning
```jsx
function App() {
  function Item({ text }) { return <li>{text}</li>; }   // ❌ a NEW component type every render
  return <ul>{items.map((i) => <Item key={i.id} text={i.text} />)}</ul>;
}
```
Because `Item` is re-created on every render of `App`, React sees a **different component type** each time, destroys and recreates every `Item`, and **loses their state** (and focus in inputs). Always define components outside other components.
:::

### Folder structure that scales

```text
src/
├── features/          ← one folder per business feature (bookings/, cabins/, auth/)
│   └── cabins/        CabinTable.jsx, CabinRow.jsx, useCabins.js, useCreateCabin.js
├── ui/                ← reusable, feature-free components (Button, Modal, Table, Spinner)
├── hooks/             ← reusable, feature-free hooks (useOutsideClick, useLocalStorageState)
├── services/          ← API functions (apiCabins.js, supabase.js)
├── context/           ← app-wide contexts (DarkModeContext)
├── pages/             ← thin route components that compose features
├── styles/            ← global styles
└── utils/             ← pure helper functions (formatCurrency, constants)
```

**Pages** stay thin: they arrange feature components. **Features** hold the real logic. **ui/** never imports from **features/**.

## Part 2: Accessibility (a11y)

Accessibility means **everyone can use your app**: people who navigate with a keyboard, use screen readers, have low vision or colour blindness, or have a temporary injury. In many countries it's also a legal requirement, and it improves SEO and usability for everyone.

:::analogy Think of ramps and lifts
A building with only stairs works for most people, until someone arrives with a wheelchair, a pram or a heavy suitcase. Ramps help them, and everyone else uses them too. Accessible websites are the same.
:::

### 1. Use the right HTML element

The single most important rule. Native elements come with keyboard support and screen-reader meaning **for free**.

```jsx
// ❌ looks like a button, but keyboard users can't reach it and screen readers don't call it a button
<div className="btn" onClick={handleDelete}>Delete</div>

// ✅ focusable, works with Enter and Space, announced as "Delete, button"
<button type="button" onClick={handleDelete}>Delete</button>
```

| Use | For |
|---|---|
| `<button>` | Actions (save, delete, open modal) |
| `<a href>` / `<Link>` | Navigation to another page |
| `<nav>`, `<main>`, `<header>`, `<footer>`, `<aside>` | Page landmarks (screen readers jump between them) |
| `<h1>`…`<h6>` in order | Headings: one `h1` per page, don't skip levels |
| `<ul>`/`<ol>` + `<li>` | Lists |
| `<table>` with `<th>` | Real tabular data |
| `<label>` | Every form input |

### 2. Text alternatives

```jsx
<img src={cabin.image} alt={`Cabin ${cabin.name}, a wooden cabin among pine trees`} />
<img src="/divider.svg" alt="" />     {/* decorative: empty alt so screen readers skip it */}

// icon-only buttons need a name
<button aria-label="Close modal" onClick={close}><HiXMark aria-hidden="true" /></button>
```

### 3. Keyboard support

- Everything clickable must be reachable with **Tab** and usable with **Enter/Space**.
- Never remove focus outlines without a replacement: `:focus-visible { outline: 3px solid … }`.
- Modals: move focus **into** the modal when it opens, keep Tab inside it, close on **Escape**, and return focus to the button that opened it. (The native `<dialog>` element and libraries like Radix do this for you.)

```jsx
function Modal({ onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    ref.current?.focus();                                  // move focus in
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previouslyFocused?.focus();                          // give focus back
    };
  }, [onClose]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={ref}>
      {children}
    </div>,
    document.body
  );
}
```

### 4. ARIA: only when HTML isn't enough

ARIA attributes add meaning for assistive technology. **The first rule of ARIA: don't use ARIA if a native element does the job.** Useful ones:

| Attribute | Use |
|---|---|
| `aria-label` | A name for an element with no visible text (icon buttons) |
| `aria-labelledby` / `aria-describedby` | Point to the element that names/describes this one |
| `aria-expanded` | Is this menu/accordion open? |
| `aria-invalid` | This field has an error |
| `aria-live="polite"` / `role="status"` | Announce changes (e.g. "3 results found", "Saved") |
| `role="alert"` | Announce important messages immediately (errors) |
| `aria-hidden="true"` | Hide decorative things (icons next to text) from screen readers |

```jsx
<button aria-expanded={isOpen} aria-controls="faq-1" onClick={() => setIsOpen((o) => !o)}>
  What is the cancellation policy?
</button>
<div id="faq-1" hidden={!isOpen}>You can cancel up to 48 hours before arrival.</div>

<p role="status">{results.length} cabins found</p>
```

### 5. Colour and motion

- Text needs enough **contrast** against its background (WCAG AA: 4.5:1 for normal text).
- Don't use **colour alone** to show meaning: add text or an icon ("Error:", ✓).
- Respect people who get motion sickness:

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

### How to check accessibility

1. **Unplug your mouse.** Can you use the whole app with Tab, Enter, Space, Escape and the arrow keys?
2. Run **Lighthouse** (Chrome DevTools) or the **axe DevTools** extension.
3. Install **eslint-plugin-jsx-a11y**: it flags issues as you type.
4. Try a **screen reader**: VoiceOver (Mac: Cmd+F5) or NVDA (Windows, free).
5. Use `getByRole` in your tests (chapter 25): if tests can't find it by role, users can't either.

## Part 3: Front-end security

### XSS: cross-site scripting

XSS is when an attacker gets **their JavaScript to run on your page** (for example, a "comment" containing a `<script>`). Then they can steal tokens or act as your user.

**Good news:** React **escapes** everything you put in `{}` by default. `{comment.text}` is shown as text, never run as code.

**The danger zones:**

```jsx
// 1. dangerouslySetInnerHTML — the name is a warning
<div dangerouslySetInnerHTML={{ __html: userHtml }} />            // ❌ never with untrusted content

import DOMPurify from "dompurify";
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userHtml) }} />   // ✅ clean it first

// 2. user-supplied URLs
<a href={user.website}>Website</a>     // ❌ "javascript:alert(1)" is a valid href!
const safe = /^https?:\/\//i.test(user.website) ? user.website : "#";
<a href={safe} target="_blank" rel="noopener noreferrer">Website</a>       // ✅
```

### Secrets don't belong in the front end

**Everything in your React bundle is public.** Anyone can open DevTools and read it.

- `VITE_…` (Vite) and `NEXT_PUBLIC_…` (Next.js) variables are **sent to the browser**. Only put public values there (a Supabase anon key with RLS, a public analytics ID).
- **Never** put payment secret keys, database passwords, Supabase `service_role` keys or private API keys in front-end code. Keep them on a server: an API route, a Server Action, or a serverless function.
- Add `.env*.local` to `.gitignore`. If a secret is ever pushed to GitHub, **rotate it** (create a new one); deleting the commit isn't enough.

### Authentication tokens

| Where to store a token | Risk |
|---|---|
| `localStorage` | Any XSS can read it |
| **httpOnly cookie** (set by the server) | JavaScript can't read it, so XSS can't steal it; needs CSRF protection (SameSite cookies help) |

Auth libraries (Supabase, Auth.js) handle this for you; prefer them over building your own.

### Validate everything on the server

Front-end validation is for **user experience**. The server must **always** check again: is the user logged in, are they allowed to do this, is the data valid? Hiding a "Delete" button doesn't stop someone calling the API directly. (Server Actions: chapter 22. Zod on the server: chapter 24.)

### Dependencies

- Run `npm audit` regularly, and update packages.
- Before installing a package, check it's maintained and widely used. Fewer dependencies = less risk.

## Part 4: Error handling and monitoring

Users will hit errors. The question is whether they see a blank page or a helpful message, and whether **you** find out.

- **Error boundaries** around the app and around risky sections (chapter 20).
- **Every async action** has an error path: `try/catch`, React Query's `error`, toasts.
- **Helpful messages**: "Couldn't load cabins. Check your connection and try again." beats "Error 500".
- **Error monitoring** in production with a service like **Sentry**: it reports crashes with the stack trace, browser and the steps that led there.

```jsx
// main.jsx
import * as Sentry from "@sentry/react";
Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN });

// report errors caught by an error boundary
<ErrorBoundary FallbackComponent={ErrorFallback} onError={(error) => Sentry.captureException(error)}>
```

## Part 5: Performance checklist

| Area | Check |
|---|---|
| Bundle | Split routes with `lazy`; check sizes after `npm run build`; remove unused libraries |
| Images | Right size, modern formats (WebP/AVIF), `loading="lazy"`, `width`/`height` set (or `next/image`) |
| Data | React Query caching; no fetch waterfalls (`Promise.all`); pagination for long lists |
| Rendering | Profile first; `memo` / React Compiler for slow trees; virtualise lists of 1000+ rows (`react-window`) |
| Fonts | Self-host or `next/font`; `font-display: swap` |
| Measure | Lighthouse; **Core Web Vitals**: LCP (main content loads fast), INP (responds to input fast), CLS (nothing jumps around) |

:::try Try it yourself
1. Take one of your projects and fix every anti-pattern from the table above that you find.
2. Unplug your mouse and complete the main flow with the keyboard only. Fix whatever blocks you.
3. Run Lighthouse and axe DevTools, and get Accessibility to 100.
4. Search your code for `dangerouslySetInnerHTML`, `localStorage.setItem("token"`, and any secret keys in `VITE_` variables.
:::

## Mini project: An Accessible, Safe Comment Form
A small comment form and preview that works with only a keyboard, talks to screen readers, and can't be tricked into running someone's script. It starts from an empty Vite project.

:::tip What you'll practise
- Real `<label>`s, `aria-invalid`, `aria-describedby` and an `aria-live` region
- Moving focus to the first error
- Why `dangerouslySetInnerHTML` is dangerous, and cleaning HTML with DOMPurify
- Small, clearly named functions instead of one giant component
:::

### Project setup
```bash
npm create vite@latest safe-comments -- --template react
cd safe-comments && npm install dompurify && npm run dev
```

### Project code
**src/validate.js**
```js
export function validateComment({ name, comment }) {
  const errors = {};
  if (!name.trim()) errors.name = "Please enter your name.";
  if (comment.trim().length < 10) errors.comment = "Comments need at least 10 characters.";
  return errors;
}
```

**src/App.jsx**
```jsx
import { useId, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { validateComment } from "./validate";

export default function App() {
  const [values, setValues] = useState({ name: "", comment: "" });
  const [errors, setErrors] = useState({});
  const [posted, setPosted] = useState([]);
  const [status, setStatus] = useState("");
  const refs = { name: useRef(null), comment: useRef(null) };

  function handleChange(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const found = validateComment(values);
    setErrors(found);

    const firstError = Object.keys(found)[0];
    if (firstError) {
      refs[firstError].current.focus();
      setStatus(`There are ${Object.keys(found).length} problems with the form.`);
      return;
    }

    // Allow only a few harmless tags; strip scripts and event handlers
    const safeHtml = DOMPurify.sanitize(values.comment, { ALLOWED_TAGS: ["b", "i", "em", "strong", "a"] });
    setPosted((p) => [...p, { id: crypto.randomUUID(), name: values.name, html: safeHtml }]);
    setValues({ name: "", comment: "" });
    setStatus("Comment posted.");
  }

  return (
    <main style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Leave a comment</h1>
      <form onSubmit={handleSubmit} noValidate>
        <TextField label="Your name" name="name" value={values.name} onChange={handleChange} error={errors.name} inputRef={refs.name} />
        <TextField label="Comment (you can use <b> and <i>)" name="comment" value={values.comment} onChange={handleChange} error={errors.comment} inputRef={refs.comment} multiline />
        <button type="submit">Post comment</button>
      </form>

      <p aria-live="polite" style={{ minHeight: 24 }}>{status}</p>

      <h2>Comments</h2>
      <ul>
        {posted.map((c) => (
          <li key={c.id}>
            <strong>{c.name}</strong>: <span dangerouslySetInnerHTML={{ __html: c.html }} />
          </li>
        ))}
      </ul>
    </main>
  );
}

function TextField({ label, name, value, onChange, error, inputRef, multiline = false }) {
  const id = useId();
  const errorId = `${id}-error`;
  const Tag = multiline ? "textarea" : "input";
  return (
    <div style={{ display: "grid", gap: 4, marginBottom: 12 }}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} name={name} value={value} onChange={onChange} ref={inputRef}
        aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} rows={multiline ? 4 : undefined} />
      {error && <span id={errorId} style={{ color: "#b00020" }}>{error}</span>}
    </div>
  );
}
```

### How the project works
- Every input has a real `<label htmlFor>`, so clicking the text focuses the field and screen readers read it out.
- `aria-invalid` and `aria-describedby` connect each error message to its input. The `aria-live` paragraph announces "Comment posted." without moving focus.
- On a failed submit, focus jumps to the first broken field, so keyboard users aren't lost.
- Try posting `<img src=x onerror="alert('hacked')"> hello there`. DOMPurify strips the dangerous part before it ever reaches `dangerouslySetInnerHTML`.
- Validation is a small pure function in its own file, easy to read and to test.

:::try Stretch goals
- Use the form with only <kbd>Tab</kbd>, <kbd>Shift</kbd>+<kbd>Tab</kbd> and <kbd>Enter</kbd>. Fix anything that's awkward.
- Run the Lighthouse accessibility audit in Chrome DevTools and aim for 100.
- Remove `DOMPurify.sanitize` for a moment, post the `<img onerror>` example, and see why it matters (then put it back!).
:::

:::quiz
Q: What's wrong with defining a component inside another component?
- It's slower to type
- *It's a new component type every render, so React destroys and recreates it and loses its state
- Nothing
> Always define components at the top level of a module.

Q: An icon-only close button. What does it need for screen readers?
- A title attribute only
- *An accessible name, e.g. `aria-label="Close modal"`
- Nothing; icons are read automatically
> Without text or a label, it's announced as just "button".

Q: Is `{userComment}` in JSX safe from XSS?
- *Yes, React escapes it and shows it as text
- No, it runs any script inside
> The danger is `dangerouslySetInnerHTML` and user-supplied URLs.

Q: Where should a payment provider's secret key live?
- In a VITE_ environment variable
- In localStorage
- *Only on a server (API route, Server Action, serverless function)
> Everything in the front-end bundle is public.
:::

:::remember
- Name things clearly; keep components small and focused; keep logic out of JSX.
- Avoid the classic anti-patterns: derived state in useState, effects for syncing, nested component definitions, mutation, index keys.
- Accessibility starts with the right HTML elements, labels, alt text and keyboard support; add ARIA only when needed.
- React escapes text by default; be careful with `dangerouslySetInnerHTML` and URLs.
- No secrets in the front end; validate and authorise on the server.
- Catch errors, show helpful messages, monitor production, and measure performance.
:::
