# TypeScript with React

:::learn
- What TypeScript is, why almost every React job asks for it, and how to start
- The basic types you'll use 95% of the time
- Typing props, children, state, events, refs and context
- Typing `useReducer` actions so typos become impossible
- TypeScript with Redux Toolkit, React Query and API data
- Reading TypeScript errors without panic
- Build a mini project from scratch: Typed Shopping List
:::

The earlier stations use JavaScript, but **most React job listings today ask for TypeScript**. Good news: you already know the hard part (React). TypeScript just adds labels.

## What is TypeScript?

TypeScript is **JavaScript with types**. You describe what shape your data has, and your editor checks your code **as you type**, long before you run it.

:::analogy Think of labelled containers in a kitchen
In plain JavaScript, every container is unlabelled: you find out it's salt, not sugar, only when you taste the tea (at runtime, in front of the user). TypeScript puts a label on every container. If you try to put salt in the sugar jar, your editor shouts **immediately**.
:::

```ts
function add(a: number, b: number) {
  return a + b;
}

add(2, 3);        // ✅
add(2, "3");      // ❌ red underline: Argument of type 'string' is not assignable to parameter of type 'number'
```

Why companies love it:

- **Bugs caught early**: typos, missing props, `undefined` errors.
- **Autocomplete everywhere**: your editor knows every prop and field.
- **Safe refactoring**: rename a prop, and TypeScript shows every place that breaks.
- **Self-documenting code**: the types tell teammates how to use a component.

TypeScript code is compiled (stripped of types) into normal JavaScript. Browsers never see the types.

## Starting a project

```bash
npm create vite@latest my-app -- --template react-ts
```

Files end in **`.tsx`** (TypeScript + JSX) or **`.ts`** (no JSX). Next.js asks "Would you like to use TypeScript?": say yes.

## The basic types

```ts
// primitives
let name: string = "Asha";
let age: number = 26;
let isAdmin: boolean = false;

// TypeScript usually INFERS types, so you rarely write them for variables
let city = "Pune";           // inferred: string
city = 42;                   // ❌ error

// arrays
let scores: number[] = [10, 20];
let names: Array<string> = ["a", "b"];

// objects: describe their shape with a type
type User = {
  id: number;
  name: string;
  email?: string;            // ? = optional (may be undefined)
  readonly createdAt: string; // can't be changed after creation
};

const u: User = { id: 1, name: "Asha", createdAt: "2026-11-25" };

// union: one of several types
let status: "loading" | "error" | "ready";   // only these exact strings
let id: string | number;

// functions
function greet(user: User): string {
  return `Hi ${user.name}`;
}
const double = (n: number) => n * 2;          // return type inferred: number

// any vs unknown
let a: any;       // turns type checking OFF — avoid
let b: unknown;   // "I don't know yet" — you must check before using it (safe)
```

### type vs interface

```ts
type Product = { id: number; name: string };        // type alias
interface Product2 { id: number; name: string }     // interface
```

Both describe object shapes and work almost the same. Pick one style per project; many React teams use `type` everywhere because it also handles unions.

## Typing props

```tsx
type GroceryItemProps = {
  name: string;
  price: number;
  soldOut?: boolean;                  // optional
  tags: string[];
  onAddToCart: (id: number) => void;  // a function that takes a number and returns nothing
};

function GroceryItem({ name, price, soldOut = false, tags, onAddToCart }: GroceryItemProps) {
  return (
    <li className={soldOut ? "sold-out" : ""}>
      <h3>{name}</h3>
      <p>{tags.join(", ")}</p>
      <span>{soldOut ? "SOLD OUT" : `$${price}`}</span>
    </li>
  );
}

<GroceryItem name="Oat milk" price={3} tags={["dairy-free"]} onAddToCart={handleAdd} />
<GroceryItem name="Oat milk" />    // ❌ error: price, tags and onAddToCart are missing
```

### Typing children

```tsx
type BoxProps = { title?: string; children: React.ReactNode };   // ReactNode = anything React can render

function Box({ title, children }: BoxProps) {
  return <div className="box">{title && <h2>{title}</h2>}{children}</div>;
}
```

### Extending normal HTML props

Want a `Button` that accepts every normal `<button>` prop (`type`, `disabled`, `onClick`, `aria-*`…) plus your own?

```tsx
type ButtonProps = React.ComponentProps<"button"> & {
  variation?: "primary" | "secondary" | "danger";
};

function Button({ variation = "primary", className = "", ...rest }: ButtonProps) {
  return <button className={`btn btn-${variation} ${className}`} {...rest} />;
}

<Button variation="danger" type="submit" disabled={isLoading}>Delete</Button>
<Button variation="purple">Hi</Button>   // ❌ error: not one of the allowed variations
```

## Typing state

```tsx
const [count, setCount] = useState(0);             // inferred: number
const [name, setName] = useState("");              // inferred: string

// when the start value doesn't show the full type, say it explicitly with <>
const [user, setUser] = useState<User | null>(null);
const [todos, setTodos] = useState<Todo[]>([]);

user.name;      // ❌ error: 'user' is possibly 'null'
user?.name;     // ✅
if (user) user.name;   // ✅ TypeScript knows it's a User inside the if ("narrowing")
```

## Typing events

```tsx
function Form() {
  const [description, setDescription] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setDescription(e.target.value);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
  }

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    console.log(e.clientX);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input value={description} onChange={handleChange} />
      {/* inline handlers are typed automatically — no annotation needed */}
      <input onChange={(e) => setDescription(e.target.value)} />
      <button onClick={handleClick}>Add</button>
    </form>
  );
}
```

:::tip The easy trick for event types
Write the handler inline first, then hover over `e` in VS Code. It shows you the exact type (e.g. `React.ChangeEvent<HTMLSelectElement>`). Copy it into your named function.
:::

## Typing refs

```tsx
const inputEl = useRef<HTMLInputElement>(null);

useEffect(() => {
  inputEl.current?.focus();     // ?. because it's null until React attaches it
}, []);

<input ref={inputEl} />

// a ref that stores a value (not a DOM element)
const timerId = useRef<number | null>(null);
```

## Typing useReducer: the best part

This is where TypeScript really shines. Describe every action, and **misspelled action types or missing payloads become impossible**.

```tsx
type Question = { question: string; options: string[]; correctOption: number; points: number };

type State = {
  questions: Question[];
  status: "loading" | "error" | "ready" | "active" | "finished";
  index: number;
  answer: number | null;
  points: number;
};

// a "discriminated union": each action has a different type and its own payload
type Action =
  | { type: "dataReceived"; payload: Question[] }
  | { type: "dataFailed" }
  | { type: "start" }
  | { type: "newAnswer"; payload: number }
  | { type: "nextQuestion" }
  | { type: "restart" };

const initialState: State = { questions: [], status: "loading", index: 0, answer: null, points: 0 };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "dataReceived":
      return { ...state, questions: action.payload, status: "ready" };   // payload is Question[] here
    case "dataFailed":
      return { ...state, status: "error" };
    case "start":
      return { ...state, status: "active" };
    case "newAnswer": {
      const q = state.questions[state.index];
      return { ...state, answer: action.payload, points: action.payload === q.correctOption ? state.points + q.points : state.points };
    }
    case "nextQuestion":
      return { ...state, index: state.index + 1, answer: null };
    case "restart":
      return { ...initialState, questions: state.questions, status: "ready" };
    default: {
      const _exhaustive: never = action;   // error here if you forgot to handle an action type
      return state;
    }
  }
}

const [state, dispatch] = useReducer(reducer, initialState);

dispatch({ type: "newAnswer", payload: 2 });     // ✅
dispatch({ type: "newAnswr", payload: 2 });      // ❌ typo caught
dispatch({ type: "newAnswer" });                 // ❌ payload missing
```

Inside each `case`, TypeScript **knows** which action it is, so `action.payload` has the right type automatically. The `never` trick in `default` makes TypeScript complain if you add an action type and forget to handle it.

## Typing context

```tsx
type Theme = "light" | "dark";
type ThemeContextValue = { theme: Theme; toggleTheme: () => void };

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) throw new Error("useTheme must be used inside ThemeProvider");
  return context;           // type: ThemeContextValue (undefined was ruled out above)
}
```

## Typing custom hooks

```tsx
function useLocalStorageState<T>(initialState: T, key: string) {
  const [value, setValue] = useState<T>(() => {
    const stored = localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : initialState;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [value, key]);

  return [value, setValue] as const;    // "as const" keeps it a [T, setter] pair, not a mixed array
}

const [list, setList] = useLocalStorageState<Product[]>([], "shopping-list");
```

`<T>` is a **generic**: a type parameter. It means "this works for any type, and whatever type you give, I'll keep it consistent". Like a function argument, but for types.

## Typing API data

```ts
type Product = {
  id: number;
  name: string;
  category: "fruit" | "dairy" | "bakery" | "other";
  price: number;
  inStock: boolean;
  image: string;
};

export async function getProducts(): Promise<Product[]> {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Products could not be loaded");
  return res.json();        // ⚠️ TypeScript trusts you here — it can't check the server
}
```

:::warn Types don't exist at runtime
TypeScript can't check what a server **actually** sends. `res.json()` might return anything. For data you don't control, validate it at runtime with **Zod** (the Forms and Zod station): `ProductSchema.array().parse(await res.json())` checks the data *and* gives you the type.
:::

Supabase can **generate types from your database**: `npx supabase gen types typescript --project-id <id> > database.types.ts`, then `createClient<Database>(url, key)` gives you typed queries.

## TypeScript with React Query

```tsx
const { data: products, isPending } = useQuery({
  queryKey: ["products"],
  queryFn: getProducts,          // returns Promise<Product[]>, so data is Product[] | undefined
});

products?.map((c) => c.name);    // autocomplete for every field
```

## TypeScript with Redux Toolkit

```ts
// cartSlice.ts
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type CartItem = { productId: number; name: string; quantity: number; unitPrice: number; totalPrice: number };
type CartState = { cart: CartItem[] };

const initialState: CartState = { cart: [] };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addItem(state, action: PayloadAction<CartItem>) {
      state.cart.push(action.payload);
    },
    deleteItem(state, action: PayloadAction<number>) {
      state.cart = state.cart.filter((item) => item.productId !== action.payload);
    },
  },
});

// store.ts
export const store = configureStore({ reducer: { cart: cartSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// hooks.ts — use these instead of the plain hooks
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

// selectors are typed too
export const getCart = (state: RootState) => state.cart.cart;
```

## Generic components

A component that works with **any** kind of item, but stays type-safe:

```tsx
type ListProps<T> = {
  items: T[];
  render: (item: T) => React.ReactNode;
};

function List<T>({ items, render }: ListProps<T>) {
  return <ul>{items.map(render)}</ul>;
}

<List items={products} render={(p) => <li key={p.id}>{p.title}</li>} />   // p is a Product
<List items={users} render={(u) => <li key={u.id}>{u.email}</li>} />       // u is a User
```

## Reading TypeScript errors

TypeScript errors look scary but follow a pattern. Read the **last line first**:

```text
Type '{ name: string; }' is not assignable to type 'GroceryItemProps'.
  Property 'price' is missing in type '{ name: string; }' but required in type 'GroceryItemProps'.
```

Translation: "You passed an object with only `name`, but `GroceryItemProps` also needs `price`."

| Error says | Usually means |
|---|---|
| `Property 'x' does not exist on type 'Y'` | Typo, or the type is missing that field |
| `'x' is possibly 'null'` / `'undefined'` | Check it first (`if (x)`, `x?.`) |
| `Type 'string' is not assignable to type 'number'` | Wrong type of value; convert with `Number()` |
| `Argument of type … is not assignable to parameter of type …` | Calling a function with the wrong arguments |
| `Object is of type 'unknown'` | Narrow it first, e.g. `if (err instanceof Error)` |

```ts
// a common one: errors in catch blocks are "unknown"
try { ... } catch (err) {
  if (err instanceof Error) setError(err.message);
}
```

## Moving an existing project to TypeScript

1. Add TypeScript: `npm install -D typescript @types/react @types/react-dom` and a `tsconfig.json` (copy one from a Vite TS template).
2. Rename **one** file at a time from `.jsx` to `.tsx`, starting with small leaf components.
3. Fix the red underlines; use `unknown` and narrow instead of `any`.
4. Turn on `"strict": true` early. It's harder at first, but it's what catches real bugs.

:::try Try it yourself
1. Write a small counter or quiz reducer in TypeScript with a discriminated `Action` union. Try misspelling an action type and watch TypeScript catch it.
2. Type a `Button` that extends `React.ComponentProps<"button">` with a `variation` union.
3. Write a small cart slice (add, remove, change quantity) with Redux Toolkit in TypeScript, using `PayloadAction` and typed hooks.
:::

## Mini project: Typed Shopping List
A shopping list app written in TypeScript from the first line: typed props, a typed reducer with a union of actions, typed events and a typed fetch. It starts from an empty Vite project.

:::tip What you'll practise
- `type` for data, props and union types
- Typing `useState`, `useReducer` and event handlers
- A discriminated union of actions that the compiler checks
- Typing data that comes from `fetch`
:::

### Project setup
```bash
npm create vite@latest typed-list -- --template react-ts
cd typed-list && npm install && npm run dev
```

### Project code
**src/types.ts**
```ts
export type Category = "fruit" | "dairy" | "bakery" | "other";

export type Item = {
  id: string;
  name: string;
  quantity: number;
  category: Category;
  bought: boolean;
};

export type Action =
  | { type: "added"; payload: { name: string; category: Category } }
  | { type: "toggled"; payload: string }
  | { type: "quantityChanged"; payload: { id: string; quantity: number } }
  | { type: "cleared" };
```

**src/App.tsx**
```tsx
import { useEffect, useReducer, useState, type FormEvent } from "react";
import type { Action, Category, Item } from "./types";

function reducer(items: Item[], action: Action): Item[] {
  switch (action.type) {
    case "added":
      return [...items, { id: crypto.randomUUID(), quantity: 1, bought: false, ...action.payload }];
    case "toggled":
      return items.map((i) => (i.id === action.payload ? { ...i, bought: !i.bought } : i));
    case "quantityChanged":
      return items.map((i) => (i.id === action.payload.id ? { ...i, quantity: action.payload.quantity } : i));
    case "cleared":
      return [];
  }
}

type Tip = { id: number; title: string };

export default function App() {
  const [items, dispatch] = useReducer(reducer, []);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("fruit");
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    fetch("https://jsonplaceholder.typicode.com/todos/1")
      .then((res) => res.json() as Promise<Tip>)
      .then(setTip);
  }, []);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    dispatch({ type: "added", payload: { name: name.trim(), category } });
    setName("");
  }

  return (
    <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>🛒 Shopping List</h1>
      {tip && <p>Tip of the day: {tip.title}</p>}
      <form onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item…" />
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          <option value="fruit">Fruit</option>
          <option value="dairy">Dairy</option>
          <option value="bakery">Bakery</option>
          <option value="other">Other</option>
        </select>
        <button>Add</button>
      </form>
      <ul>
        {items.map((item) => (
          <ListItem key={item.id} item={item} dispatch={dispatch} />
        ))}
      </ul>
      {items.length > 0 && <button onClick={() => dispatch({ type: "cleared" })}>Clear list</button>}
    </div>
  );
}

type ListItemProps = {
  item: Item;
  dispatch: React.Dispatch<Action>;
};

function ListItem({ item, dispatch }: ListItemProps) {
  return (
    <li style={{ textDecoration: item.bought ? "line-through" : "none" }}>
      <input type="checkbox" checked={item.bought} onChange={() => dispatch({ type: "toggled", payload: item.id })} />
      {item.name} ({item.category}) ×
      <input
        type="number"
        min={1}
        value={item.quantity}
        onChange={(e) => dispatch({ type: "quantityChanged", payload: { id: item.id, quantity: Number(e.target.value) } })}
        style={{ width: 48 }}
      />
    </li>
  );
}
```

### How the project works
- `Category` is a union of four strings, so `category: "veg"` is a red squiggle before you even run the app.
- `Action` is a **discriminated union**: inside `case "toggled"`, TypeScript knows `payload` is a string; inside `case "added"`, it knows it's `{ name, category }`.
- The reducer has no `default` case, yet TypeScript is happy because every action type is handled. Add a new action to the union and forget its case: you get an error.
- `useState<Tip | null>(null)` says "a Tip, or nothing yet", which forces the `tip &&` check before using it.

:::try Stretch goals
- Add a `"removed"` action and watch TypeScript point at the reducer until you handle it.
- Validate the fetched data at runtime with Zod instead of trusting `as Promise<Tip>`.
- Make a generic `Select<T extends string>` component that works for any union of strings.
:::

:::quiz
Q: How do you type a component's children?
- `children: string`
- *`children: React.ReactNode`
- `children: JSX`
> ReactNode covers everything React can render: text, elements, arrays, null…

Q: Your state starts as null but will hold a User. How do you write it?
- `useState(null)`
- *`useState<User | null>(null)`
- `useState<User>(null)`
> Tell TypeScript the full type with a generic, including null.

Q: What is a discriminated union useful for in reducers?
- Making reducers faster
- *Each action type has its own payload type, so typos and missing payloads are caught
- Removing the switch statement
> TypeScript narrows `action` inside each case.

Q: Does TypeScript check the data your API returns at runtime?
- Yes, always
- *No, types are removed at build time; validate external data with something like Zod
> TypeScript only checks your code, not what arrives over the network.
:::

:::remember
- TypeScript = JavaScript + types, checked in your editor; most React jobs expect it.
- Props: `type Props = {...}`; `children: React.ReactNode`; extend HTML props with `React.ComponentProps<"button">`.
- State: `useState<User | null>(null)`; events: `React.ChangeEvent<HTMLInputElement>`; refs: `useRef<HTMLInputElement>(null)`.
- Reducers: a discriminated `Action` union makes dispatch typo-proof.
- Context: `createContext<Value | undefined>(undefined)` + a hook that checks for undefined.
- Redux: `PayloadAction<T>`, `RootState`, `AppDispatch`, typed hooks. Validate API data with Zod.
:::
