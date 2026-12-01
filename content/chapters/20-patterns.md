# Advanced React Patterns

:::learn
- Why reusable components need patterns at all
- Render props and higher-order components (HOCs), and when you'd still use them
- Compound components: how libraries build flexible APIs like `<Modal.Open>` and `<Table.Row>`
- Portals, detecting clicks outside, and `cloneElement`
- Error boundaries: no more blank white screens
- Build a mini project from scratch: A Compound Modal and a Render-Prop List
:::

## Why patterns?

So far, you've reused two things:

| You want to reuse… | Tool |
|---|---|
| A piece of **UI** (markup + styles) | A component with props |
| A piece of **stateful logic** | A custom hook |

But some situations are trickier: a component that should **render different things** inside (a list that shows products *or* companies), or a group of components that **share state invisibly** (a modal's open button and its window). That's what these patterns solve. They're how libraries like Radix, Headless UI, MUI and React Router are built, and senior interviews ask about them.

## Pattern 1: render props

**Pass a function as a prop that tells the component *what* to render.** The component keeps the logic; you decide the look.

:::analogy Think of a printing shop
The shop (the component) owns the printer and knows how to print, collate and staple (the logic). You hand over the design of each page (the render function). Same shop, totally different booklets.
:::

```jsx
function List({ title, items, render }) {
  const [isOpen, setIsOpen] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const displayItems = isCollapsed ? items.slice(0, 3) : items;

  return (
    <div className="list-container">
      <div className="heading">
        <h2>{title}</h2>
        <button onClick={() => setIsOpen((isOpen) => !isOpen)}>{isOpen ? "Hide" : "Show"}</button>
      </div>
      {isOpen && <ul className="list">{displayItems.map(render)}</ul>}
      <button onClick={() => setIsCollapsed((c) => !c)}>
        {isCollapsed ? `Show all ${items.length}` : "Show less"}
      </button>
    </div>
  );
}

// Same List logic, two completely different item designs
<List title="Products" items={products} render={(product) => <ProductItem key={product.productName} product={product} />} />
<List title="Companies" items={companies} render={(company) => <CompanyItem key={company.companyName} company={company} />} />
```

**When you'll see it today:** virtualised lists (`react-window`), some animation and form libraries, and older code. Most other uses have been replaced by custom hooks.

## Pattern 2: higher-order components (HOCs)

**A function that takes a component and returns a new, enhanced component.** Useful when you want to add features to a component you **can't change** (for example, from a library).

:::analogy Think of a phone case
You can't redesign your phone, but you can put it in a case that adds a stand and a card holder. The phone works exactly the same; it just has extras. An HOC wraps a component the same way.
:::

```jsx
// A component we can't (or don't want to) change
function ProductList({ title, items }) {
  return <ul className="list">{items.map((p) => <ProductItem key={p.productName} product={p} />)}</ul>;
}

// The HOC: by convention its name starts with "with"
function withToggles(WrappedComponent) {
  return function List(props) {
    const [isOpen, setIsOpen] = useState(true);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const displayItems = isCollapsed ? props.items.slice(0, 3) : props.items;

    return (
      <div className="list-container">
        <div className="heading">
          <h2>{props.title}</h2>
          <button onClick={() => setIsOpen((o) => !o)}>{isOpen ? "Hide" : "Show"}</button>
        </div>
        {isOpen && <WrappedComponent {...props} items={displayItems} />}
        <button onClick={() => setIsCollapsed((c) => !c)}>{isCollapsed ? "Show all" : "Show less"}</button>
      </div>
    );
  };
}

const ProductListWithToggles = withToggles(ProductList);
<ProductListWithToggles title="Products HOC" items={products} />
```

You'll recognise HOCs in older code: Redux's `connect(mapStateToProps)(Component)`, React Router v5's `withRouter`, and `memo(Component)` is technically one too.

## Pattern 3: compound components

This is the most useful pattern of the three. **A group of components that work together**, sharing state through a context created by the parent. The user arranges the pieces however they like.

:::analogy Think of HTML's select and option
`<select>` and `<option>` only make sense together. The `<select>` knows which option is chosen; each `<option>` just declares itself. You can put options in any order, add or remove them, and it just works. Compound components bring that idea to your own components.
:::

[[fig:compound|Compound components share hidden state through a context created by the parent.]]

### A counter, built step by step

```jsx
import { createContext, useContext, useState } from "react";

// 1. Create a context
const CounterContext = createContext();

// 2. The parent component owns the state and provides it
function Counter({ children }) {
  const [count, setCount] = useState(0);
  const increase = () => setCount((c) => c + 1);
  const decrease = () => setCount((c) => c - 1);

  return (
    <CounterContext.Provider value={{ count, increase, decrease }}>
      <span>{children}</span>
    </CounterContext.Provider>
  );
}

// 3. Child components read what they need
function Count() {
  const { count } = useContext(CounterContext);
  return <span>{count}</span>;
}
function Label({ children }) {
  return <span>{children}</span>;
}
function Increase({ icon }) {
  const { increase } = useContext(CounterContext);
  return <button onClick={increase}>{icon}</button>;
}
function Decrease({ icon }) {
  const { decrease } = useContext(CounterContext);
  return <button onClick={decrease}>{icon}</button>;
}

// 4. Attach the children to the parent as properties
Counter.Count = Count;
Counter.Label = Label;
Counter.Increase = Increase;
Counter.Decrease = Decrease;

export default Counter;
```

```jsx
// Use it in any order, with any subset — no long list of props
<Counter>
  <Counter.Label>My super flexible counter</Counter.Label>
  <Counter.Decrease icon="-" />
  <Counter.Count />
  <Counter.Increase icon="+" />
</Counter>

<Counter>
  <Counter.Count />
  <Counter.Increase icon="➕ Add one" />
</Counter>
```

Compare with the alternative: `<Counter label="…" showDecrease decreaseIcon="-" increaseIcon="+" countPosition="middle" …/>`, a "prop explosion" that never stops growing.

## Real example: a reusable Modal with a portal

### Portals

A **portal** renders a component into a **different place in the DOM** (usually the end of `<body>`), while keeping it in the **same place in the React tree**. So it still receives props and context normally, but no parent's `overflow: hidden` or `z-index` can trap it.

:::analogy Think of a teleporter
You write the modal inside your component (so it can use your component's data), and React teleports the actual HTML to the end of the page, above everything else.
:::

```jsx
import { createPortal } from "react-dom";

function Modal({ children, onClose }) {
  return createPortal(
    <Overlay>
      <StyledModal>
        <Button onClick={onClose}><HiXMark /></Button>
        <div>{children}</div>
      </StyledModal>
    </Overlay>,
    document.body       // ← where it actually appears in the DOM
  );
}
```

### The compound Modal

A modal is opened by a button and shows a window. Without a pattern, the parent must hold `isOpen` state and pass it around. With compound components, the Modal manages itself:

```jsx
import { cloneElement, createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";

const ModalContext = createContext();

function Modal({ children }) {
  const [openName, setOpenName] = useState("");      // which window is open ("" = none)
  const close = () => setOpenName("");
  const open = setOpenName;

  return <ModalContext.Provider value={{ openName, close, open }}>{children}</ModalContext.Provider>;
}

function Open({ children, opens: opensWindowName }) {
  const { open } = useContext(ModalContext);
  // add an onClick to whatever button we were given
  return cloneElement(children, { onClick: () => open(opensWindowName) });
}

function Window({ children, name }) {
  const { openName, close } = useContext(ModalContext);
  const ref = useOutsideClick(close);

  if (name !== openName) return null;

  return createPortal(
    <Overlay>
      <StyledModal ref={ref}>
        <Button onClick={close}><HiXMark /></Button>
        {/* give the content a way to close the modal */}
        <div>{cloneElement(children, { onCloseModal: close })}</div>
      </StyledModal>
    </Overlay>,
    document.body
  );
}

Modal.Open = Open;
Modal.Window = Window;
export default Modal;
```

```jsx
// Two windows, one Modal, zero state in the parent
<Modal>
  <Modal.Open opens="product-form">
    <Button>Add new product</Button>
  </Modal.Open>
  <Modal.Window name="product-form">
    <CreateProductForm />
  </Modal.Window>

  <Modal.Open opens="delete">
    <Button $variation="danger">Delete</Button>
  </Modal.Open>
  <Modal.Window name="delete">
    <ConfirmDelete resourceName="products" onConfirm={() => deleteProduct(productId)} />
  </Modal.Window>
</Modal>
```

:::tip About cloneElement
`cloneElement(element, extraProps)` copies an element and adds props to it. It's handy here, but it's considered a bit fragile (the child must accept those props). An alternative is a render prop: `<Modal.Window>{({ close }) => <Form onCloseModal={close} />}</Modal.Window>`.
:::

### Closing when clicking outside: useOutsideClick

```jsx
import { useEffect, useRef } from "react";

export function useOutsideClick(handler, listenCapturing = true) {
  const ref = useRef();

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) handler();   // click was outside
    }
    document.addEventListener("click", handleClick, listenCapturing);
    return () => document.removeEventListener("click", handleClick, listenCapturing);
  }, [handler, listenCapturing]);

  return ref;
}
```

Why `listenCapturing = true`? The click that **opens** the modal would otherwise bubble up to the document and immediately count as an "outside click", closing it again. Listening in the **capturing phase** (top-down, before bubbling) avoids that.

## Compound components in the wild: Table and Menus

The same pattern builds a flexible table, using a CSS grid layout shared through context:

```jsx
const TableContext = createContext();

function Table({ columns, children }) {
  return (
    <TableContext.Provider value={{ columns }}>
      <StyledTable role="table">{children}</StyledTable>
    </TableContext.Provider>
  );
}
function Header({ children }) {
  const { columns } = useContext(TableContext);
  return <StyledHeader role="row" columns={columns} as="header">{children}</StyledHeader>;
}
function Row({ children }) {
  const { columns } = useContext(TableContext);
  return <StyledRow role="row" columns={columns}>{children}</StyledRow>;
}
function Body({ data, render }) {                 // ← a render prop inside a compound component!
  if (!data.length) return <Empty>No data to show at the moment</Empty>;
  return <StyledBody>{data.map(render)}</StyledBody>;
}
Table.Header = Header;
Table.Row = Row;
Table.Body = Body;
Table.Footer = Footer;

// Usage
<Table columns="0.6fr 1.8fr 2.2fr 1fr 1fr 1fr">
  <Table.Header>
    <div></div><div>Product</div><div>Category</div><div>Price</div><div>Discount</div><div></div>
  </Table.Header>
  <Table.Body data={sortedProducts} render={(product) => <ProductRow product={product} key={product.id} />} />
</Table>
```

And a dropdown menu for each table row (`Menus.Toggle`, `Menus.List`, `Menus.Button`) where only one menu can be open at a time across the whole table: the parent `Menus` stores `openId`, and each toggle compares its own id.

## Error boundaries

If a component throws an error **while rendering**, React removes the entire tree and the user sees a **blank white page**. An **error boundary** catches render errors in its children and shows a fallback instead.

:::analogy Think of a circuit breaker
When one appliance short-circuits, the breaker trips for that circuit instead of the whole building losing power. An error boundary contains the damage and shows a friendly message.
:::

```bash
npm install react-error-boundary
```

```jsx
import { ErrorBoundary } from "react-error-boundary";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback} onReset={() => window.location.replace("/")}>
      <App />
    </ErrorBoundary>
  </StrictMode>
);

function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <>
      <GlobalStyles />
      <StyledErrorFallback>
        <Box>
          <Heading as="h1">Something went wrong 🧐</Heading>
          <p>{error.message}</p>
          <Button $size="large" onClick={resetErrorBoundary}>Try again</Button>
        </Box>
      </StyledErrorFallback>
    </>
  );
}
```

You can place boundaries around **sections** too (a sidebar, a widget), so one broken part doesn't take down the page.

:::warn What error boundaries don't catch
Only errors **during rendering** (and in lifecycle code). Errors in **event handlers** and **async code** (fetching) are not caught: use `try/catch`, or let React Query give you `error`. The built-in way to write an error boundary is still a **class component**, which is why everyone uses the `react-error-boundary` library.
:::

## Choosing a pattern

| Need | Pattern |
|---|---|
| Reuse stateful logic | Custom hook |
| Reuse UI with different content | `children` / composition |
| Component controls logic, caller controls each item's look | Render prop |
| Add behaviour to a component you can't change | HOC |
| A set of parts that share state, flexible layout | Compound components |
| Escape parent CSS (modals, tooltips, toasts) | Portal |
| Stop render crashes taking down the app | Error boundary |

:::try Try it yourself
1. Build a compound `Accordion` with `Accordion.Item`, `Accordion.Title`, `Accordion.Content`, where only one item can be open.
2. Build a compound `Tabs` (`Tabs.List`, `Tabs.Tab`, `Tabs.Panel`) with keyboard arrow navigation.
3. Rebuild the Modal from this chapter, with a portal, `useOutsideClick` and closing on Escape (a small `useKey("Escape", close)` hook that adds a `keydown` listener in an effect).
:::

## Mini project: A Compound Modal and a Render-Prop List
Two reusable building blocks that real teams use everywhere: a `Modal` built with the compound component pattern, and a `List` that lets the parent decide how each item looks with a render prop. It starts from an empty Vite project.

:::tip What you'll practise
- The compound component pattern with Context
- `cloneElement` to wire a trigger button
- Rendering into `document.body` with `createPortal`
- Render props, and closing a modal on outside click with a custom hook
:::

### Project setup
```bash
npm create vite@latest modal-patterns -- --template react
cd modal-patterns && npm install && npm run dev
```

### Project code
**src/Modal.jsx**
```jsx
import { cloneElement, createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ModalContext = createContext(null);

export default function Modal({ children }) {
  const [openName, setOpenName] = useState("");
  const close = () => setOpenName("");
  return <ModalContext.Provider value={{ openName, open: setOpenName, close }}>{children}</ModalContext.Provider>;
}

function Open({ children, opens }) {
  const { open } = useContext(ModalContext);
  return cloneElement(children, { onClick: () => open(opens) });
}

function useOutsideClick(handler) {
  const ref = useRef(null);
  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) handler();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [handler]);
  return ref;
}

function Window({ children, name }) {
  const { openName, close } = useContext(ModalContext);
  const ref = useOutsideClick(close);
  if (name !== openName) return null;

  return createPortal(
    <div style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.4)", display: "grid", placeItems: "center" }}>
      <div ref={ref} style={{ background: "white", padding: 24, borderRadius: 12, minWidth: 300 }}>
        <button onClick={close} style={{ float: "right" }}>✕</button>
        {cloneElement(children, { onClose: close })}
      </div>
    </div>,
    document.body
  );
}

Modal.Open = Open;
Modal.Window = Window;
```

**src/List.jsx**
```jsx
import { useState } from "react";

export default function List({ title, items, render, limit = 3 }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, limit);
  return (
    <div>
      <h2>{title}</h2>
      <ul>{visible.map(render)}</ul>
      {items.length > limit && (
        <button onClick={() => setShowAll((s) => !s)}>{showAll ? "Show less" : `Show all ${items.length}`}</button>
      )}
    </div>
  );
}
```

**src/App.jsx**
```jsx
import Modal from "./Modal";
import List from "./List";

const people = ["Asha", "Ravi", "Meera", "Kabir", "Zoya"];
const products = [{ name: "Mug", price: 349 }, { name: "Lamp", price: 1299 }, { name: "Pen", price: 49 }, { name: "Desk", price: 8999 }];

function ConfirmDelete({ onClose }) {
  return (
    <>
      <h3>Delete this item?</h3>
      <button onClick={onClose}>Cancel</button> <button onClick={() => { alert("Deleted"); onClose(); }}>Delete</button>
    </>
  );
}

export default function App() {
  return (
    <div style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <Modal>
        <Modal.Open opens="delete"><button>Delete item</button></Modal.Open>
        <Modal.Open opens="info"><button>About</button></Modal.Open>

        <Modal.Window name="delete"><ConfirmDelete /></Modal.Window>
        <Modal.Window name="info"><p>Made with the compound component pattern.</p></Modal.Window>
      </Modal>

      <List title="People" items={people} render={(p) => <li key={p}>👤 {p}</li>} />
      <List title="Products" items={products} render={(p) => <li key={p.name}>{p.name}: ₹{p.price}</li>} />
    </div>
  );
}
```

### How the project works
- **Compound component:** `Modal`, `Modal.Open` and `Modal.Window` share state through a private context. The parent just arranges them, like `<select>` and `<option>`.
- `cloneElement` adds an `onClick` to whatever button you pass to `Open`, and an `onClose` to whatever content you put in `Window`.
- `createPortal` renders the modal straight into `<body>`, so no parent's `overflow: hidden` can clip it.
- **Render prop:** `List` handles the "show all" logic; the parent passes `render` to decide what each item looks like. Same logic, two very different lists.

:::try Stretch goals
- Close the modal with the <kbd>Escape</kbd> key.
- Build a compound `Tabs` component: `<Tabs>`, `<Tabs.Tab>`, `<Tabs.Panel>`.
- Turn `List` into a custom hook `useShowAll(items, limit)` and compare which version you prefer.
:::

:::quiz
Q: What is a render prop?
- A prop that's rendered as text
- *A function prop that the component calls to decide what to render
- The `children` prop
> e.g. `render={(item) => <ProductItem item={item} />}`.

Q: What is a higher-order component?
- A component at the top of the tree
- *A function that takes a component and returns an enhanced component
- A component with more than 10 props
> By convention named `withSomething`.

Q: How do compound components share state?
- Through props on every child
- *Through a context created by the parent
- Through localStorage
> The parent provides; `Modal.Open` and `Modal.Window` consume.

Q: Will an error boundary catch an error thrown inside an onClick handler?
- Yes
- *No, only errors during rendering
> Handle event and async errors with try/catch or your data library's error state.
:::

:::remember
- Custom hooks reuse logic; components reuse UI; patterns solve the in-between cases.
- Render props: the caller passes a function that returns JSX.
- HOCs: `withX(Component)` wraps and enhances a component.
- Compound components: a parent with context + children that read it (`Modal.Open`, `Modal.Window`).
- Portals render elsewhere in the DOM but stay in the React tree.
- Error boundaries catch render errors; event and async errors need try/catch.
:::
