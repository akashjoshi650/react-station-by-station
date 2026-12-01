# How React Works Behind the Scenes

:::learn
- What "rendering" really means (it's not what you think)
- The render phase and the commit phase
- How React decides what to keep and what to throw away
- Keys, batching, and why React re-renders children
- Build a mini project from scratch: The Render Lab
:::

This chapter is a favourite with interviewers. Don't worry: we'll explain it with a restaurant.

## Components, instances and elements

- A **component** is the recipe (the function you write).
- A **component instance** is one dish made from the recipe. Use `<Tab />` three times = three instances, each with its own state.
- A **React element** is the order slip: a plain JavaScript object that describes what should be on screen. JSX creates these.

```jsx
console.log(<Tab num={1} />);
// { type: Tab, props: { num: 1 }, key: null, ... }
```

:::warn Never call a component like a function
Write `<Tab />`, not `Tab()`. If you call it directly, React doesn't see it as a component, so its state and hooks break.
:::

## Rendering ≠ updating the screen

In React, **"rendering" means calling your component functions** to find out what the screen *should* look like. Changing the actual page comes later.

:::analogy Think of a restaurant kitchen
1. **Trigger:** a customer places a new order (state changes).
2. **Render phase:** the chef plans the new dish and compares it with the one already on the table. "Same plate, same rice, just add more dal." Nothing reaches the table yet.
3. **Commit phase:** the waiter carries out *only the changes* to the table, all at once.
4. **Paint:** the customer sees the new plate.
:::

[[fig:render-cycle|From a state update to pixels on the screen.]]

1. **Trigger.** A render happens for only two reasons: the app starts (initial render) or **some state changes**.
2. **Render phase.** React calls the component whose state changed, **and all its children**. It builds a new tree of React elements (often called the **virtual DOM**) and compares it with the previous tree. This comparison is called **reconciliation**. Nothing on the screen changes yet.
3. **Commit phase.** React updates the real web page (the **DOM**), but only the parts that changed, all in one go. This is done by `react-dom`.
4. **Paint.** The browser draws the new pixels.

:::key One sentence to remember
**Rendering is React calling your components. Committing is React touching the page.** A component can render and the page can stay exactly the same, if nothing changed.
:::

## Why not just rebuild the whole page?

Updating the real page is slow, and rebuilding it from scratch would lose things like the cursor position in an input and the scroll position. React's elements are cheap JavaScript objects, so React can rebuild *those*, compare, and touch the real page as little as possible.

## Fiber: React's to-do list

**Fiber** is React's internal engine for reconciliation. It keeps one "fiber" for every component instance, holding its state, props and hooks. It splits rendering into small units of work, so React can **pause, prioritise and resume** work: urgent updates (typing) can jump ahead of slow ones. That's what makes features like `useTransition` possible.

## How React compares trees (diffing)

Comparing two trees perfectly would take forever, so React uses two simple rules:

1. **If the element type changes at a position, throw the old one away.**
2. **If the type and position are the same, keep it and update only what changed.**

[[fig:diffing|Same type at the same position: kept, state survives. Different type: destroyed, state is lost.]]

So if `<div><SearchBar /></div>` becomes `<section><SearchBar /></section>`, the SearchBar is destroyed and created again, and **its state is reset**, even though SearchBar itself didn't change. Its parent did.

## The key prop: two superpowers

### 1. In lists: keep the right items

With stable keys, React knows "this is the same item, it just moved". Without them, adding an item to the top makes React think *every* item changed.

### 2. Reset a component on purpose

Sometimes you **want** state to reset. If the same component stays in the same place, React keeps its state, even if its props are for a totally different thing. Change its `key` and React treats it as brand new:

```jsx
// When a different friend is selected, the form starts fresh
<FormSplitBill key={selectedFriend.id} friend={selectedFriend} />
```

## Rules for your render code

Your component body must be **pure**: same props and state in → same JSX out. During render, **don't**:

- fetch data,
- start timers,
- change variables outside the component,
- call a state setter directly (that's an infinite loop).

Those are **side effects**. They belong in **event handlers** (preferred) or in **`useEffect`** (next chapter).

## Batching: many updates, one render

```jsx
function handleReset() {
  setAnswer("");
  setBest(true);
  setLikes(0);
}   // ← React re-renders ONCE, not three times
```

React waits until your event handler finishes, then does **one** render with all the changes. This is called **batching**, and since React 18 it happens everywhere (even inside timeouts and promises).

## Events in React

React doesn't put a listener on every button. It puts **one listener per event type at the root** of your app and figures out which component should handle it (that's called *event delegation*). Your handler gets a **synthetic event**: a wrapper around the browser's event that works the same in every browser.

```jsx
function handleSubmit(e) {
  e.preventDefault();   // stop default behaviour (like page reload)
  e.stopPropagation();  // stop the event from bubbling up
}
```

## Library vs framework

**React is a library**: it only handles the UI. You pick your own tools for the rest:

| Need | Popular choice |
|---|---|
| Routing (pages) | React Router |
| Server data | React Query |
| Global state | Context, Redux Toolkit, Zustand |
| Styling | Tailwind, CSS Modules, styled-components |
| Forms | React Hook Form |

A **framework** like **Next.js** makes these choices for you.

## Mini project: The Render Lab
A small app built to **see** React's rules happen: state kept or reset when components move, the `key` trick, and batched updates. It starts from an empty Vite project.

:::tip What you'll practise
- How React keeps or throws away state based on position in the tree
- Using `key` to reset a component on purpose
- Seeing state updates being batched into one render
- Why state is a snapshot inside an event handler
:::

### Project setup
```bash
npm create vite@latest render-lab -- --template react
cd render-lab && npm install && npm run dev
```

### Project code
**src/App.jsx**
```jsx
import { useState } from "react";

const users = [
  { id: "asha", name: "Asha" },
  { id: "ravi", name: "Ravi" },
];

export default function App() {
  const [userId, setUserId] = useState("asha");
  const [useKey, setUseKey] = useState(false);
  const user = users.find((u) => u.id === userId);

  return (
    <div style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Render Lab</h1>

      <h2>1. Same position = same state</h2>
      {users.map((u) => (
        <button key={u.id} onClick={() => setUserId(u.id)} disabled={u.id === userId}>
          Chat with {u.name}
        </button>
      ))}
      <label style={{ display: "block", margin: "8px 0" }}>
        <input type="checkbox" checked={useKey} onChange={(e) => setUseKey(e.target.checked)} />
        Give the chat box a key
      </label>
      {useKey ? <ChatBox key={user.id} to={user.name} /> : <ChatBox to={user.name} />}

      <h2>2. Batching</h2>
      <BatchDemo />
    </div>
  );
}

function ChatBox({ to }) {
  const [text, setText] = useState("");
  return (
    <div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message to ${to}`} rows={3} />
      <p style={{ color: "#666" }}>Type something, then switch user. Does the draft stay?</p>
    </div>
  );
}

let renders = 0;
function BatchDemo() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  renders++;

  function handleClick() {
    setA(a + 1);
    setA(a + 1); // same snapshot: still a + 1
    setB((x) => x + 1);
    console.log("Inside the handler a is still", a);
  }

  return (
    <div>
      <p>a = {a}, b = {b} · component rendered {renders} times</p>
      <button onClick={handleClick}>Update a twice and b once</button>
    </div>
  );
}
```

### What to try in the project
- **Without a key**, type a message and switch user: the draft **stays**. Same component type in the same spot, so React keeps its state and only changes the `to` prop.
- **Tick the key box** and switch again: the draft **resets**. A new `key` tells React "this is a different chat box", so it throws the old one away.
- **Batching:** one click calls three setters but the render counter goes up by **one** (it may count two in development because of Strict Mode's double render).
- `a` only goes up by 1, because both `setA(a + 1)` calls read the same snapshot. The console log shows the old value.

:::try Stretch goals
- Swap the `<ChatBox>` for a `<textarea>` directly in one branch of the ternary and see the state reset (different element type).
- Change `setA(a + 1)` twice to `setA((x) => x + 1)` twice and predict the result before clicking.
- Add a third user and show that `key` resets work for every switch.
:::

:::quiz
Q: What does "rendering" mean in React?
- Updating the web page
- *React calling component functions to work out what should be on screen
- The browser painting pixels
> Updating the page is the commit phase. Rendering is just calling your components and comparing results.

Q: A parent re-renders. What happens to its children by default?
- Nothing, they only re-render if their props changed
- *They re-render too
- They are destroyed and recreated
> By default, all children render when a parent renders. `memo` can skip this (chapter 12).

Q: How can you force a component to reset its state?
- Call it as a function
- *Give it a different `key`
- Reload the page
> A new key makes React see a brand-new component instance.
:::

:::remember
- Render phase = call components + compare (reconciliation). Commit phase = update the page.
- Renders are triggered only by the initial load or a state change.
- When a component renders, all its children render too.
- Different element type → destroyed and recreated. Same type → kept.
- Keys identify list items, and changing a key resets a component.
- Render code must be pure. Side effects go in event handlers or `useEffect`.
:::
