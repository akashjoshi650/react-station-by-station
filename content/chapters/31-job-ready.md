# Getting Job-Ready

:::learn
- A checklist of every skill a React developer is expected to have
- How to build a portfolio, CV and GitHub profile that get interviews
- What happens in each interview round, and how to prepare
- 83 interview questions with answers you can practise out loud
- Live-coding tasks with solutions, and a front-end system design walkthrough
- A 30-day plan from "finished the course" to "applying"
:::

You've travelled the whole line. This last station turns your knowledge into a job.

## The React developer skills checklist

Tick these honestly. Anything unticked is your study list.

| Area | You can… |
|---|---|
| JavaScript | Use destructuring, spread, array methods, promises, async/await, modules, closures confidently |
| React core | Build components, pass props, manage state, render lists, handle forms, lift state up |
| How React works | Explain rendering, reconciliation, keys, batching, why children re-render |
| Hooks | Use `useState`, `useEffect` (with cleanup), `useRef`, `useReducer`, `useContext`, `useMemo`, `useCallback`, custom hooks |
| Routing | Build multi-page apps with React Router, nested routes, params, protected routes |
| State management | Choose between local state, Context, Redux Toolkit and React Query, and explain why |
| Server data | Fetch, cache, mutate and invalidate with React Query; handle loading/error/empty states |
| Styling | Build responsive UIs with Tailwind or CSS Modules / styled-components |
| Forms | React Hook Form + Zod with good UX and accessibility |
| TypeScript | Type props, state, events, reducers, context, API data |
| Next.js | Server vs Client Components, routing, data fetching, Server Actions, auth |
| Testing | Component tests with React Testing Library; mock APIs; one E2E test |
| Quality | Accessible HTML, no secrets in the front end, clean component structure |
| Tooling | Git branches and PRs, ESLint/Prettier, deploying to Vercel/Netlify |

## Your portfolio

Recruiters and hiring managers spend about **a minute** on your portfolio. Make that minute count.

### What to build

- **2–3 solid projects**, not ten tutorial clones.
- **At least one is your own idea**, solving a real problem (yours, a friend's, a local business's). This is what makes you memorable.
- Each project should show: routing, server data (React Query or Next.js), forms with validation, authentication, loading/error/empty states, responsive design, and deployment.

### Project ideas that use everything you've learned

| Idea | Shows off |
|---|---|
| **Job-application tracker** (Kanban board: applied → interview → offer) | Drag and drop, Supabase auth + database, React Query, optimistic updates |
| **Expense splitter for flatmates** (split shared bills, who owes whom) | Redux Toolkit, charts, TypeScript, tests |
| **Booking site for a local business** (salon, turf, tutor) | Next.js, Server Actions, Auth.js, SEO, email confirmations |
| **Personal finance dashboard** | Charts, filters in the URL, CSV import, dark mode |
| **Recipe or book discovery app** | Next.js SSG, search, favourites, image optimisation |
| **Study planner with spaced repetition** | useReducer state machine, localStorage, PWA |

### Each project needs

- A **live link** that works on a phone.
- A **README** with a screenshot, features, stack, how to run it, and a demo login (see chapter 30).
- Clean, consistent code: ESLint passing, no huge components, sensible folder structure.
- Ideally TypeScript and a few tests.

## Your CV and online presence

- **One page.** Put your skills section near the top: React, TypeScript, Next.js, Redux Toolkit, React Query, Tailwind, Testing Library, Git.
- For each project, write **what you built and what it demonstrates**, not "followed a course": "Built a hotel management dashboard with React Query, Supabase auth and server-side pagination; 100 Lighthouse accessibility score."
- Link your **GitHub**, **live projects** and **LinkedIn**.
- **GitHub**: pin your best 3–6 repos, write a short profile README, and commit regularly.
- **LinkedIn**: headline like "React Developer · TypeScript · Next.js". Post short write-ups of what you build and learn; it surprisingly often leads to messages from recruiters.

## The interview process

| Round | What happens | How to prepare |
|---|---|---|
| Recruiter screen | 15–30 min chat: background, interest, salary expectations | A 60-second "about me"; know why you want this role |
| Technical screen | Questions on JS/React, or a short coding exercise | The questions below; explain answers out loud |
| Take-home task | Build a small app in a few hours/days | Clean code, README, tests, handle edge cases, don't over-engineer |
| Live coding | Build a component or fix a bug while sharing your screen | Practise the tasks below while talking |
| System design (mid/senior) | Design a feature or a front-end architecture | The walkthrough below |
| Behavioural | Teamwork, conflict, mistakes, learning | 5–6 STAR stories |

:::key In every technical round: think out loud
Interviewers grade your **reasoning** as much as your answer. Say what you're thinking: "I'll keep the input text as local state because only this component needs it…". If you're stuck, say what you'd try next. Silence is the only wrong answer.
:::

## 83 interview questions

Click a question to reveal a short answer. Say your own answer out loud **before** you click.

### JavaScript

:::qa
Q: What's the difference between `let`, `const` and `var`?
A: `var` is function-scoped and hoisted; `let` and `const` are block-scoped. `const` can't be reassigned (but an object it holds can still be changed).
Q: What is a closure?
A: A function that remembers the variables from where it was created, even after that outer function has finished. Hooks, event handlers and stale closures in effects are all closures.
Q: `==` vs `===`?
A: `===` compares value and type without converting; `==` converts types first. Always use `===`.
Q: What's the difference between `||` and `??`?
A: `||` falls back on any falsy value (0, "", false, null, undefined); `??` only on null or undefined, so it keeps 0 and "".
Q: What do map, filter and reduce return?
A: map: a new array of the same length with transformed items. filter: a new array with only items that pass a test. reduce: a single value built from all items.
Q: How do Promises and async/await relate?
A: A Promise represents a future value. async/await is nicer syntax for working with Promises: `await` pauses inside an async function until the Promise settles; use try/catch for errors.
Q: What is the event loop, in one sentence?
A: JavaScript runs one thing at a time; async callbacks wait in queues, and the event loop runs them when the call stack is empty (microtasks like Promises before macrotasks like setTimeout).
Q: Shallow vs deep copy?
A: A shallow copy (`{...obj}`, `[...arr]`) copies the top level only; nested objects are still shared. A deep copy (`structuredClone(obj)`) copies everything.
Q: What is debouncing?
A: Waiting until something stops happening for N ms before acting, e.g. searching only after the user stops typing. Throttling instead runs at most once every N ms.
Q: What does `this` refer to in an arrow function?
A: Arrow functions don't have their own `this`; they use `this` from the surrounding scope.
:::

### React fundamentals

:::qa
Q: What is React, and why use it?
A: A library for building UIs from components, where the UI is a function of state. You describe what the screen should look like, and React efficiently updates the DOM when data changes.
Q: What is JSX?
A: A syntax that looks like HTML and compiles to function calls that create React elements (plain JS objects describing the UI).
Q: Props vs state?
A: Props are inputs from the parent and are read-only. State is data a component owns and changes with a setter, which triggers a re-render.
Q: Why do list items need keys, and why not use the index?
A: Keys let React match items between renders. Indexes change when items are added, removed or reordered, so React would attach state to the wrong items.
Q: What is lifting state up?
A: Moving shared state to the closest common parent of the components that need it, then passing it down as props, with callback props to change it.
Q: What is derived state, and why avoid storing it?
A: A value you can compute from existing state/props. Storing it duplicates data that can get out of sync; compute it during render instead.
Q: Controlled vs uncontrolled inputs?
A: Controlled: React state holds the value (value + onChange). Uncontrolled: the DOM holds it and you read it via a ref or FormData. Libraries like React Hook Form use uncontrolled inputs for performance.
Q: What is prop drilling and how do you avoid it?
A: Passing props through components that don't use them. Avoid with composition (children), Context, or a state library.
Q: What is the children prop?
A: Whatever is placed between a component's opening and closing tags. It enables composition and reusable layout components.
Q: What are fragments?
A: `<>...</>` lets you return several elements without adding an extra DOM node.
:::

### How React works

:::qa
Q: What triggers a re-render?
A: A state change in the component, a change in a context it reads, or its parent re-rendering.
Q: What is the virtual DOM?
A: The tree of React elements created on each render. React compares the new tree with the previous one to work out the minimal DOM changes.
Q: Explain reconciliation and diffing.
A: After a render, React compares old and new trees. Different element types at the same position are destroyed and recreated; the same type is kept and updated; keys identify list items.
Q: Render phase vs commit phase?
A: Render phase: React calls components and computes changes; it's pure and can be paused. Commit phase: React applies the changes to the DOM, synchronously.
Q: What is Fiber?
A: React's reconciliation engine: a tree of units of work holding state and hooks, which lets React pause, prioritise and resume rendering (concurrent features).
Q: What is batching?
A: React groups several state updates from the same event into one render. Since React 18 it's automatic everywhere.
Q: Why might state seem "not updated" right after calling setState?
A: Updates are scheduled; the variable in the current render is a snapshot. The new value appears on the next render. Use the callback form when you need the previous value.
Q: How do you reset a component's state?
A: Change its `key`; React treats it as a brand-new instance.
Q: What does StrictMode do?
A: In development only, it double-invokes renders and effects to reveal impure code and missing cleanups.
Q: What are synthetic events?
A: React's cross-browser wrapper around native events, handled with one listener per event type at the root.
:::

### Hooks

:::qa
Q: What are the rules of hooks, and why?
A: Call hooks only at the top level and only in components or custom hooks. React identifies hooks by call order, so the order must be the same on every render.
Q: Explain the useEffect dependency array.
A: No array: runs after every render. `[]`: only after mount. `[a, b]`: after mount and whenever a or b changes. Include every value from the component used inside.
Q: When does an effect's cleanup run?
A: Before the effect re-runs, and when the component unmounts. Use it to cancel requests, clear timers and remove listeners.
Q: How do you avoid race conditions when fetching in useEffect?
A: Abort the previous request in the cleanup with AbortController (or an ignore flag), or use a data library like React Query.
Q: useRef vs useState?
A: Both persist across renders. Changing a ref doesn't re-render and is synchronous; use it for DOM elements, timer IDs and values the UI doesn't show.
Q: useReducer vs useState?
A: useReducer centralises complex, related state transitions in a pure reducer driven by actions; useState is best for simple independent values.
Q: useMemo vs useCallback?
A: useMemo caches a computed value; useCallback caches a function. `useCallback(fn, deps)` equals `useMemo(() => fn, deps)`.
Q: What is React.memo, and when doesn't it help?
A: It skips re-rendering when props are shallowly equal. It doesn't help if props are new objects/functions each render, or if the component re-renders due to its own state or context.
Q: What is a custom hook?
A: A function starting with `use` that calls other hooks, to reuse stateful logic. Each component using it gets its own state.
Q: What is a stale closure?
A: A function (often an effect or interval callback) that captured old values because a dependency was missing. Fix by adding the dependency or using the callback form of the setter.
:::

### State management and data

:::qa
Q: When would you use Context?
A: For values many components need that change infrequently: theme, language, current user, a feature's shared state. Not for high-frequency updates or server data.
Q: Context vs Redux?
A: Context passes values down; all consumers re-render when the value changes. Redux is a full store with middleware, DevTools and fine-grained subscriptions via selectors; better for large, frequently changing global UI state.
Q: Explain the Redux data flow.
A: A component dispatches an action; (optional) middleware like a thunk runs async work; reducers compute the new state; components whose selected data changed re-render.
Q: What does Redux Toolkit improve?
A: createSlice generates actions and reducers, Immer allows "mutating" syntax safely, configureStore sets up thunks and DevTools, and RTK Query handles data fetching.
Q: What is a thunk?
A: A function dispatched instead of an action object; it receives dispatch and getState and can run async code before dispatching real actions.
Q: What is server state, and why React Query?
A: Data owned by a server: async, shared and can go stale. React Query caches it, deduplicates requests, refetches in the background, retries, and handles mutations with invalidation.
Q: What is a query key?
A: The cache identity of a query. Include every variable the query depends on, e.g. `["products", filter, page]`.
Q: What is an optimistic update?
A: Updating the UI before the server confirms, then rolling back if the request fails, so the app feels instant.
Q: Where would you keep filters and pagination state?
A: Usually in the URL (search params), so views can be shared, bookmarked and survive refreshes.
Q: How do you protect routes?
A: Redirect unauthenticated users in a ProtectedRoute or middleware for UX, but enforce real security on the server (RLS, API checks).
:::

### Performance, patterns and modern React

:::qa
Q: How do you find performance problems?
A: Measure with the React DevTools Profiler and Lighthouse first; then fix the slow parts (memoisation, splitting state, virtualising long lists, code splitting).
Q: What is code splitting?
A: Splitting the bundle into chunks loaded on demand with `lazy()` and `<Suspense>`, usually per route.
Q: What is Suspense?
A: A boundary that shows a fallback while something inside isn't ready yet: lazy code, data read with `use`, or streamed server content.
Q: useTransition vs useDeferredValue?
A: useTransition marks a state update as non-urgent when you control the setter; useDeferredValue gives a lagging copy of a value you receive.
Q: What are compound components?
A: A parent that provides shared state through context, with child components (Modal.Open, Modal.Window) that read it, giving a flexible API.
Q: What is a portal?
A: Rendering a component into a different DOM node (like document.body) while keeping it in the same React tree. Used for modals and tooltips.
Q: What is an error boundary?
A: A component that catches errors during rendering in its children and shows a fallback UI. It doesn't catch errors in event handlers or async code.
Q: What's new in React 19?
A: Actions (async transitions, form actions), useActionState, useFormStatus, useOptimistic, the `use` hook, ref as a prop, Context as provider, metadata in components, and stable Server Components.
Q: What does the React Compiler do?
A: Automatically memoises components and values at build time, removing most manual useMemo/useCallback/memo, as long as the code follows the Rules of React.
Q: HOC vs render props vs custom hooks?
A: All share logic. HOCs wrap components; render props pass a function that returns JSX; custom hooks share stateful logic without changing the component tree and are the modern default.
:::

### Next.js

:::qa
Q: Server Components vs Client Components?
A: Server Components run only on the server, can be async and access data directly, and send no JS. Client Components (`"use client"`) run in the browser too and handle state, effects and events.
Q: SSR vs SSG vs ISR?
A: SSR renders on each request; SSG renders at build time; ISR is static but regenerated in the background after a set time or on demand.
Q: What is hydration, and what causes hydration errors?
A: React attaching interactivity to server-rendered HTML. Errors happen when the first client render differs from the server HTML, e.g. using Date.now(), random values or window during render.
Q: What are Server Actions?
A: `"use server"` async functions you call from forms or client code to run mutations on the server. Always authenticate, authorise and validate inside them.
Q: How does routing work in the App Router?
A: Folders in `app/` are routes; `page.js` makes them public; `layout.js` wraps them; `[param]` is dynamic; `loading.js`, `error.js` and `not-found.js` handle states.
Q: How do you protect pages in Next.js?
A: Check the session in middleware (proxy in Next.js 16) to redirect early, and check again in Server Components and Server Actions.
Q: Why use next/image?
A: Automatic resizing, modern formats, lazy loading and no layout shift.
Q: What does revalidatePath do?
A: Clears cached data for a route so it re-renders with fresh data after a mutation.
Q: What's the difference between SSR and RSC?
A: SSR turns components into HTML for a fast first load, and the browser still downloads their code to hydrate. RSC keeps a component's code on the server and sends only its result, on the first load and on later navigations.
Q: Can a Client Component render a Server Component?
A: It can't import one, but it can render one passed in as `children` or another prop, because a Server Component higher up created it.
Q: What does `"use cache"` do, and how do you clear it?
A: It saves an async function's result across requests. `cacheLife` sets how long; `cacheTag` labels it, so `updateTag` (fresh now) or `revalidateTag` (refresh in the background) can clear it.
:::

### TypeScript, testing, accessibility and security

:::qa
Q: How do you type a component's props and children?
A: With a type or interface; children as `React.ReactNode`. Extend native element props with `React.ComponentProps<"button">`.
Q: How do you type a reducer's actions?
A: With a discriminated union: `{ type: "add"; payload: Item } | { type: "remove"; payload: number }`, so each case knows its payload type.
Q: Does TypeScript validate API responses?
A: No; types are removed at build time. Validate external data at runtime with Zod.
Q: What's the philosophy of React Testing Library?
A: Test behaviour the way users experience it: find elements by role/label/text, interact with userEvent, assert on what's visible; avoid testing implementation details.
Q: getBy vs queryBy vs findBy?
A: getBy throws if missing; queryBy returns null (for asserting absence); findBy waits asynchronously for an element to appear.
Q: How do you test components that fetch data?
A: Mock the network with MSW, render with the needed providers, and use findBy queries for the loaded state; also test error and empty states.
Q: Name three accessibility basics.
A: Use semantic elements (button, not div), label every input and give images alt text, and make everything keyboard-usable with visible focus.
Q: Is React safe from XSS?
A: React escapes values in JSX by default. The risks are dangerouslySetInnerHTML with unsanitised content and user-supplied URLs (javascript:). Sanitise with DOMPurify and validate URLs.
Q: Can you keep an API secret in a React app?
A: No. Everything in the bundle is public, including VITE_ and NEXT_PUBLIC_ variables. Keep secrets on a server.
Q: Where should auth tokens be stored?
A: Preferably in httpOnly cookies set by the server, which JavaScript (and XSS) can't read; localStorage is readable by any script on the page.
Q: What are Core Web Vitals?
A: Google's user-experience metrics: LCP (how fast the main content loads), INP (how fast the page responds to input), CLS (how much the layout shifts).
Q: How would you make a modal accessible?
A: role="dialog" with aria-modal and a label, move focus into it, trap Tab inside, close on Escape, and return focus to the trigger when it closes.
:::

## Live-coding tasks (with solutions)

Practise each one **from scratch**, timing yourself at 20–30 minutes, talking out loud.

### 1. useDebounce

```jsx
function useDebounce(value, delay = 500) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);          // restart the timer on every change
  }, [value, delay]);
  return debounced;
}
```

### 2. Search an API as the user types

```jsx
function UserSearch() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 400);
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState("idle");   // idle | loading | error | done

  useEffect(() => {
    if (!debouncedQuery) { setUsers([]); setStatus("idle"); return; }
    const controller = new AbortController();
    setStatus("loading");
    fetch(`https://dummyjson.com/users/search?q=${encodeURIComponent(debouncedQuery)}`, { signal: controller.signal })
      .then((res) => { if (!res.ok) throw new Error(); return res.json(); })
      .then((data) => { setUsers(data.users); setStatus("done"); })
      .catch((err) => { if (err.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, [debouncedQuery]);

  return (
    <div>
      <label htmlFor="q">Search users</label>
      <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} />
      {status === "loading" && <p role="status">Searching…</p>}
      {status === "error" && <p role="alert">Something went wrong.</p>}
      {status === "done" && users.length === 0 && <p>No users found.</p>}
      <ul>{users.map((u) => <li key={u.id}>{u.firstName} {u.lastName}</li>)}</ul>
    </div>
  );
}
```

Talking points: debouncing, aborting stale requests, all four states, accessible label and status messages, and "in a real app I'd use React Query".

### 3. Todo list with useReducer and localStorage

```jsx
function reducer(state, action) {
  switch (action.type) {
    case "added": return [...state, { id: crypto.randomUUID(), text: action.text, done: false }];
    case "toggled": return state.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
    case "deleted": return state.filter((t) => t.id !== action.id);
    default: throw new Error("Unknown action: " + action.type);
  }
}

function Todos() {
  const [todos, dispatch] = useReducer(reducer, [], () => JSON.parse(localStorage.getItem("todos") ?? "[]"));
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => localStorage.setItem("todos", JSON.stringify(todos)), [todos]);

  const visible = todos.filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done));

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) dispatch({ type: "added", text }); setText(""); }}>
        <input aria-label="New todo" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>
      {["all", "open", "done"].map((f) => (
        <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
      ))}
      <ul>
        {visible.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => dispatch({ type: "toggled", id: t.id })} />
              {t.text}
            </label>
            <button aria-label={`Delete ${t.text}`} onClick={() => dispatch({ type: "deleted", id: t.id })}>✕</button>
          </li>
        ))}
      </ul>
      <p>{todos.filter((t) => !t.done).length} items left</p>
    </>
  );
}
```

### 4. Infinite scroll

```jsx
function InfiniteList() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const sentinel = useRef(null);

  useEffect(() => {
    let ignore = false;
    fetch(`https://dummyjson.com/products?limit=20&skip=${page * 20}`)
      .then((r) => r.json())
      .then((data) => {
        if (ignore) return;
        setItems((prev) => [...prev, ...data.products]);
        setHasMore((page + 1) * 20 < data.total);
      });
    return () => { ignore = true; };
  }, [page]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && hasMore) setPage((p) => p + 1);   // the sentinel came into view
    });
    if (sentinel.current) observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore]);

  return (
    <>
      <ul>{items.map((p) => <li key={p.id}>{p.title}</li>)}</ul>
      {hasMore ? <div ref={sentinel}>Loading more…</div> : <p>That's everything!</p>}
    </>
  );
}
```

### More tasks to practise

- Accordion where only one panel is open (then make it a compound component).
- Tabs with keyboard arrow navigation.
- A star rating component with hover preview.
- A countdown timer with start, pause and reset.
- A modal with focus trapping and Escape to close.
- A form with validation (React Hook Form + Zod).
- Fix a bug: a missing dependency, a mutated array, an index key.

## Front-end system design: "Design an autocomplete"

Mid-level and senior interviews often ask you to **design** a feature. Use this structure:

1. **Clarify requirements.** What are we searching? How many results? Mobile? Recent searches? Keyboard support?
2. **Components.** `Autocomplete` (input + state), `SuggestionList`, `SuggestionItem`, maybe a compound API: `<Autocomplete.Input>`, `<Autocomplete.List>`.
3. **State.** `query` (local), `debouncedQuery`, `highlightedIndex` (local), `isOpen`; results are **server state** (React Query keyed by `["search", debouncedQuery]`).
4. **Data fetching.** Debounce (~300 ms); cancel stale requests; cache results so going back to an earlier query is instant; minimum 2 characters; handle errors and empty results.
5. **Performance.** Limit results; virtualise if huge; memoise the list items; avoid layout shift.
6. **Accessibility.** `role="combobox"` on the input with `aria-expanded`, `aria-controls` and `aria-activedescendant`; `role="listbox"` and `role="option"`; arrow keys, Enter, Escape; announce the result count with `aria-live`.
7. **Edge cases.** Slow network, offline, special characters (`encodeURIComponent`), very long text, no results, rate limits.
8. **Testing.** Typing shows results (MSW), arrow keys move the highlight, Enter selects, Escape closes.

The same structure works for "design an infinite feed", "design a shopping cart", or "design a dashboard".

## Behavioural questions: the STAR method

Prepare 5–6 stories from your projects, studies or previous jobs, told as:

- **S**ituation: the context, in one or two sentences.
- **T**ask: what you needed to achieve.
- **A**ction: what **you** did (say "I", not "we").
- **R**esult: what happened, ideally with a number, and what you learned.

Common prompts: a bug you were proud to fix · a time you learned something quickly · a disagreement about a technical choice · a mistake and what you changed · a project you're proud of · how you handle feedback.

## A 30-day plan after the course

| Week | Focus |
|---|---|
| **1** | Combine three mini projects into one app of your own **in TypeScript**; fix every ESLint warning; add 10 tests |
| **2** | Start **your own project** (pick from the ideas above). Plan it with the five planning steps from the Tailwind station; build the core with React Query + Router or Next.js |
| **3** | Finish it: auth, forms with Zod, accessibility pass, Lighthouse 90+, deploy, README with screenshots |
| **4** | CV + LinkedIn + GitHub polish. 1 hour of interview questions daily, out loud. 2 live-coding tasks per day. Start applying: **10–15 targeted applications a week** |

:::tip Keep going after you start applying
Applying and learning happen at the same time. Each interview teaches you what to study next. Write down every question you couldn't answer, look it up that evening, and add it to your notes.
:::

:::remember
- Use the skills checklist to find your gaps.
- 2–3 strong, deployed projects with great READMEs; at least one is your own idea.
- Think out loud in every technical round.
- Practise the 80 questions and the live-coding tasks out loud, not just in your head.
- Design questions: requirements → components → state → data → performance → accessibility → edge cases → tests.
- Prepare STAR stories, and keep learning while you apply.
:::
