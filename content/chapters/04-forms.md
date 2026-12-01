# Forms, Lifting State and Derived State

:::learn
- How to build forms the React way ("controlled inputs")
- How two components can share the same state ("lifting state up")
- Why you shouldn't store values you can calculate ("derived state")
- The `children` prop
- Build a mini project from scratch: Expense Tracker
:::

## Controlled inputs

In normal HTML, an input remembers its own text. In React, we usually let **state** remember it instead. Then React is the "single source of truth".

:::analogy Think of a puppet
A controlled input is a puppet: it shows exactly what state tells it to show. When the user types, the input says "they typed this", and *you* decide to update state, which makes the puppet show the new text.
:::

Three steps, every time:

```jsx
function Form() {
  const [description, setDescription] = useState("");   // 1. create state

  return (
    <input
      value={description}                               // 2. input shows the state
      onChange={(e) => setDescription(e.target.value)}   // 3. typing updates the state
    />
  );
}
```

`e.target.value` is the text the user just typed. It's **always a string**, even for number inputs, so use `Number(e.target.value)` when you need a number.

## A complete form: adding an expense

Our example for this station is a small **expense tracker**: a form to add what you spent, a list of expenses, and a summary at the bottom.

```jsx
function ExpenseForm({ onAddExpense }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");

  function handleSubmit(e) {
    e.preventDefault();               // stop the browser from reloading the page
    if (!title || !amount) return;    // ignore empty submissions

    const newExpense = { id: Date.now(), title, amount: Number(amount), category, settled: false };
    onAddExpense(newExpense);         // tell the parent about the new expense

    setTitle("");                     // clear the form
    setAmount("");
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <h3>What did you spend money on?</h3>
      <select value={category} onChange={(e) => setCategory(e.target.value)}>
        {["Food", "Travel", "Bills", "Fun"].map((c) => (
          <option value={c} key={c}>{c}</option>
        ))}
      </select>
      <input type="text" placeholder="What?" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input type="number" placeholder="₹" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <button>Add</button>
    </form>
  );
}
```

:::tip Use onSubmit on the form, not onClick on the button
`onSubmit` fires both when the button is clicked **and** when the user presses Enter. Just remember `e.preventDefault()`.
:::

## State vs props, side by side

| | State | Props |
|---|---|---|
| Who owns it? | The component itself | The parent |
| Can it change? | Yes, with its setter | Not by the child |
| Think of it as | The component's memory | Settings passed in from outside |
| Example | Is the menu open? | Which expense to show |

## Lifting state up

The ExpenseForm **adds** expenses. The ExpenseList **shows** them. The Summary component **adds them up**. They're siblings, so how do they share one list?

**Move the state up to their closest common parent**, then pass it down.

[[fig:lifting-state|Lifting state up: expenses live in App. ExpenseForm sends new expenses up through a function; ExpenseList and Summary receive the expenses as props.]]

:::analogy Think of a family fridge
Three siblings each keeping their own snacks in their own room can't share. Put the snacks in the kitchen fridge (the parent), and everyone can see and use them. If someone wants to add snacks, they don't hide them in their room; they put them in the fridge.
:::

```jsx
export default function App() {
  const [expenses, setExpenses] = useState([]);

  function handleAddExpense(expense) {
    setExpenses((expenses) => [...expenses, expense]);
  }
  function handleDeleteExpense(id) {
    setExpenses((expenses) => expenses.filter((e) => e.id !== id));
  }
  function handleToggleSettled(id) {
    setExpenses((expenses) =>
      expenses.map((e) => (e.id === id ? { ...e, settled: !e.settled } : e))
    );
  }

  return (
    <div className="app">
      <Logo />
      <ExpenseForm onAddExpense={handleAddExpense} />
      <ExpenseList expenses={expenses} onDeleteExpense={handleDeleteExpense} onToggleSettled={handleToggleSettled} />
      <Summary expenses={expenses} />
    </div>
  );
}
```

How a child changes the parent's state: the parent **passes a function down as a prop**, and the child **calls it**. This is called **inverse data flow**. Data goes down; requests to change it come up.

```jsx
function Expense({ expense, onDeleteExpense, onToggleSettled }) {
  return (
    <li>
      <input type="checkbox" checked={expense.settled} onChange={() => onToggleSettled(expense.id)} />
      <span style={expense.settled ? { textDecoration: "line-through" } : {}}>
        {expense.title} ({expense.category}): ₹{expense.amount}
      </span>
      <button onClick={() => onDeleteExpense(expense.id)}>❌</button>
    </li>
  );
}
```

:::key Naming convention
Props that are functions start with **on** (`onAddExpense`), and the functions that handle them start with **handle** (`handleAddExpense`). It makes code easy to read.
:::

## Derived state: don't store what you can calculate

The Summary needs: number of expenses, the total spent, and how much of it is settled. Should these be state? **No!** They can all be calculated from `expenses`.

```jsx
function Summary({ expenses }) {
  if (!expenses.length) return <p className="stats">Add your first expense above 💸</p>;

  // derived — recalculated on every render, always correct
  const count = expenses.length;
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const numSettled = expenses.filter((e) => e.settled).length;
  const percentage = Math.round((numSettled / count) * 100);

  return (
    <footer className="stats">
      {percentage === 100
        ? `All ${count} expenses settled. Nice! ✅`
        : `You spent ₹${total} on ${count} things, and ${numSettled} are settled (${percentage}%)`}
    </footer>
  );
}
```

If you put `total` in state, you'd have to remember to update it every time an expense changes. Forget once, and the number is wrong. Derived values **can't** get out of sync.

:::analogy Think of your age
You don't write your age in your diary every day; you store your **birth date** and calculate your age when needed. Store the source, derive the rest.
:::

### Sorting is derived too

```jsx
const [sortBy, setSortBy] = useState("input");   // only the CHOICE is state

let sortedExpenses;
if (sortBy === "input") sortedExpenses = expenses;
if (sortBy === "title")
  sortedExpenses = expenses.slice().sort((a, b) => a.title.localeCompare(b.title));
if (sortBy === "amount")
  sortedExpenses = expenses.slice().sort((a, b) => b.amount - a.amount);
```

## The children prop

Whatever you put **between** a component's opening and closing tags arrives as a special prop called `children`.

```jsx
function Button({ bgColor, onClick, children }) {
  return (
    <button style={{ backgroundColor: bgColor }} onClick={onClick}>
      {children}
    </button>
  );
}

<Button bgColor="#7950f2" onClick={handleNext}>
  Next <span>👉</span>
</Button>
```

:::analogy Think of a gift box
`Button` is an empty, decorated gift box. Whatever you put inside (text, icons, other components) is the gift. The box doesn't need to know what the gift is.
:::

:::try Try it yourself: a tip calculator
Build a tip calculator: an input for the bill, and two `<select>`s, "How did you like the service?" and "How did your friend like it?" (0%, 5%, 10%, 20%). Show the tip as the **average** of the two, and the total. Each select is its own component, so the percentages must be lifted up to the parent; the tip and total are derived. Add a Reset button.
:::

## Mini project: Expense Tracker
Add expenses with a form, see them in a list, delete them, filter by category and watch the total update. It starts from an empty Vite project.

:::tip What you'll practise
- Controlled inputs (`value` + `onChange`) and form submit
- Lifting state up to the closest common parent
- Passing functions down so children can ask the parent to change state
- Derived state: total and filtered list are **calculated**, not stored
:::

### Project setup
```bash
npm create vite@latest expense-tracker -- --template react
cd expense-tracker && npm install && npm run dev
```

### Project code
**src/App.jsx**
```jsx
import { useState } from "react";

const CATEGORIES = ["Food", "Travel", "Bills", "Fun"];

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [filter, setFilter] = useState("All");

  function handleAdd(expense) {
    setExpenses((list) => [...list, expense]);
  }
  function handleDelete(id) {
    setExpenses((list) => list.filter((e) => e.id !== id));
  }

  // Derived state: calculated on every render
  const visible = filter === "All" ? expenses : expenses.filter((e) => e.category === filter);
  const total = visible.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Expense Tracker</h1>
      <ExpenseForm onAdd={handleAdd} />
      <select value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option>All</option>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <ExpenseList expenses={visible} onDelete={handleDelete} />
      <p><strong>Total: ₹{total}</strong> ({visible.length} items)</p>
    </div>
  );
}

function ExpenseForm({ onAdd }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!title || !amount) return;
    onAdd({ id: crypto.randomUUID(), title, amount: Number(amount), category });
    setTitle("");
    setAmount("");
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
      <input placeholder="What?" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input type="number" placeholder="₹" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <select value={category} onChange={(e) => setCategory(e.target.value)}>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <button>Add</button>
    </form>
  );
}

function ExpenseList({ expenses, onDelete }) {
  if (expenses.length === 0) return <p>No expenses yet. Add your first one above.</p>;
  return (
    <ul>
      {expenses.map((e) => (
        <li key={e.id}>
          {e.title} ({e.category}): ₹{e.amount}{" "}
          <button onClick={() => onDelete(e.id)}>❌</button>
        </li>
      ))}
    </ul>
  );
}
```

### How the project works
- `ExpenseForm` owns its own input state, because nobody else needs half-typed text.
- `expenses` lives in `App`, the closest parent of both the form and the list: that's **lifting state up**.
- The form calls `onAdd(...)` and the list calls `onDelete(id)`: data goes down, requests to change it come up.
- `visible` and `total` are not in state. They're recalculated from `expenses` and `filter` each render, so they can never be out of sync.

:::try Stretch goals
- Add a "Sort by" select (newest, amount high→low) as more derived state. Sort a copy.
- Add an Edit button that fills the form with an existing expense.
- Show a small total per category under the list.
:::

:::quiz
Q: Two sibling components need the same state. Where should it live?
- In the first sibling
- In both siblings, kept in sync
- *In their closest common parent
> Lift it up to the closest parent they share, and pass it down as props.

Q: How does a child component change state that lives in its parent?
- It edits the parent's props
- *It calls a function the parent passed down as a prop
- It can't
> The parent passes e.g. `onAddExpense={handleAddExpense}`; the child calls `onAddExpense(newExpense)`.

Q: Should "total amount spent" be its own state?
- Yes, always store numbers in state
- *No, calculate it from the expenses array during render
- Only if the list is long
> It's derived state: compute it from `expenses` so it can never be out of date.
:::

:::remember
- Controlled input: `value={state}` + `onChange={e => setState(e.target.value)}`.
- Forms: use `onSubmit` and `e.preventDefault()`.
- Shared state goes to the closest common parent ("lift it up").
- Children change parent state by calling functions passed down as props.
- If you can calculate it, don't store it.
- `children` = whatever is between a component's tags.
:::
