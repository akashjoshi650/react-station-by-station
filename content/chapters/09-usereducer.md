# useReducer: From Zero to Hero

:::learn
- Why `useState` gets messy, and how `useReducer` cleans it up
- The 4 parts: state, action, reducer, dispatch
- Five complete examples: counter, todo list, form, shopping cart, and the React Quiz
- How to update nested data without mutating, and how to test a reducer
- Why learning `useReducer` makes Redux easy
- Build a mini project from scratch: Task Board
:::

This is one of the most important chapters in the guide. Once `useReducer` clicks, **Redux will feel like an old friend**, because Redux is built on exactly the same idea.

## The problem: too many useStates

Look at this quiz component written with `useState`:

```jsx
const [questions, setQuestions] = useState([]);
const [status, setStatus] = useState("loading");
const [index, setIndex] = useState(0);
const [answer, setAnswer] = useState(null);
const [points, setPoints] = useState(0);
const [highscore, setHighscore] = useState(0);
const [secondsRemaining, setSecondsRemaining] = useState(null);

function handleAnswer(option) {
  setAnswer(option);
  if (option === questions[index].correctOption) setPoints((p) => p + questions[index].points);
}

function handleRestart() {
  setIndex(0);
  setAnswer(null);
  setPoints(0);
  setStatus("ready");
  setSecondsRemaining(null);
  // ...did I forget one? 😬
}
```

Problems:

- **Seven** setters scattered across many functions.
- One user action (restart) has to update **five** pieces of state, and it's easy to forget one.
- The rules of *how* state changes are spread all over the component.

## The idea: send messages, don't change things yourself

:::analogy Think of a TV remote
You don't open the TV and rewire it to change the channel. You press a button, and the remote sends a **message** like `"CHANNEL_UP"`. Inside the TV, one circuit **decides what that message means** and changes the channel.

- The button press = **dispatch**
- The message `{ type: "CHANNEL_UP" }` = an **action**
- The TV's circuit that decides what happens = the **reducer**
- The current channel and volume = the **state**
:::

With `useReducer`, your component stops saying "set this, set that". It just says **what happened**: `dispatch({ type: "restart" })`. One function, the reducer, decides how the state changes.

[[fig:reducer-flow|The useReducer cycle: an event dispatches an action; the reducer uses the current state and the action to return the next state; React re-renders.]]

## The 4 parts

| Part | What it is | Example |
|---|---|---|
| **state** | The current data | `{ count: 0, step: 1 }` |
| **action** | An object describing *what happened* | `{ type: "inc" }` or `{ type: "setStep", payload: 5 }` |
| **reducer** | A function `(state, action) => newState` | the "rule book" |
| **dispatch** | The function you call to send an action | `dispatch({ type: "inc" })` |

```jsx
const [state, dispatch] = useReducer(reducer, initialState);
```

- `action.type` says **what** happened (a string, by convention).
- `action.payload` carries **extra data** if needed (the new step, the answer the user chose…). The name `payload` is just a convention.

## Example 1: a counter with a step

Let's build it in small steps.

**Step 1: the starting state.**

```jsx
const initialState = { count: 0, step: 1 };
```

**Step 2: the reducer** (the rule book). It receives the current state and an action, and **returns the new state**.

```jsx
function reducer(state, action) {
  switch (action.type) {
    case "inc":
      return { ...state, count: state.count + state.step };
    case "dec":
      return { ...state, count: state.count - state.step };
    case "setCount":
      return { ...state, count: action.payload };
    case "setStep":
      return { ...state, step: action.payload };
    case "reset":
      return initialState;
    default:
      throw new Error("Unknown action: " + action.type);
  }
}
```

**Step 3: use it in the component.**

```jsx
import { useReducer } from "react";

function DateCounter() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { count, step } = state;

  return (
    <div className="counter">
      <input
        type="range" min="1" max="10"
        value={step}
        onChange={(e) => dispatch({ type: "setStep", payload: Number(e.target.value) })}
      />
      <span>Step: {step}</span>

      <button onClick={() => dispatch({ type: "dec" })}>−</button>
      <input value={count} onChange={(e) => dispatch({ type: "setCount", payload: Number(e.target.value) })} />
      <button onClick={() => dispatch({ type: "inc" })}>+</button>

      <button onClick={() => dispatch({ type: "reset" })}>Reset</button>
    </div>
  );
}
```

Notice how **simple the component became**: it just reports what the user did. Play with this exact reducer below. Each click sends an action; you can see the state before and after.

[[demo:reducer]]

:::community Predict, run, explain: suggested by Fidelis A. on LinkedIn
Watching a demo is easy; predicting it is what proves you understand. Turn on **Predict mode** in the demos on this page. Before each dispatch, choose what you think the next state will be, run it, then **explain out loud** why you were right or wrong. Interviewers test exactly this: "here's a reducer and an action, what's the next state?"
:::

## The 5 rules of a reducer

1. **Always return a new state.** Never change `state` directly. Use spread: `{ ...state, count: 1 }`.
2. **Keep it pure.** No fetching, no timers, no `Math.random()`, no `localStorage` inside. Same input → same output, always.
3. **Return the whole state**, not just the part you changed. `return { count: 1 }` would delete `step`! Spread the rest: `{ ...state, count: 1 }`.
4. **Handle unknown actions.** Throw an error in `default`, so typos like `"incc"` are caught immediately.
5. **Put calculations in the reducer, side effects outside.** Fetch in a `useEffect` or event handler, then `dispatch` the result.

:::warn The #1 reducer bug
Forgetting `...state`. If your state suddenly "loses" fields after an action, you returned only part of it.
:::

## Example 2: a todo list

```jsx
const initialState = { todos: [], filter: "all" };

function todoReducer(state, action) {
  switch (action.type) {
    case "todo/added":
      return {
        ...state,
        todos: [...state.todos, { id: Date.now(), text: action.payload, done: false }],
      };
    case "todo/toggled":
      return {
        ...state,
        todos: state.todos.map((t) => (t.id === action.payload ? { ...t, done: !t.done } : t)),
      };
    case "todo/deleted":
      return { ...state, todos: state.todos.filter((t) => t.id !== action.payload) };
    case "todo/edited":
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.payload.id ? { ...t, text: action.payload.text } : t
        ),
      };
    case "todos/clearedDone":
      return { ...state, todos: state.todos.filter((t) => !t.done) };
    case "filter/changed":
      return { ...state, filter: action.payload };
    default:
      throw new Error("Unknown action: " + action.type);
  }
}

function TodoApp() {
  const [{ todos, filter }, dispatch] = useReducer(todoReducer, initialState);
  const [text, setText] = useState("");   // local input text can stay as useState!

  const visibleTodos =                     // derived state
    filter === "done" ? todos.filter((t) => t.done)
    : filter === "open" ? todos.filter((t) => !t.done)
    : todos;

  function handleSubmit(e) {
    e.preventDefault();
    if (!text) return;
    dispatch({ type: "todo/added", payload: text });
    setText("");
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <input value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>
      {visibleTodos.map((t) => (
        <li key={t.id}>
          <input type="checkbox" checked={t.done} onChange={() => dispatch({ type: "todo/toggled", payload: t.id })} />
          {t.text}
          <button onClick={() => dispatch({ type: "todo/deleted", payload: t.id })}>✕</button>
        </li>
      ))}
      <button onClick={() => dispatch({ type: "todos/clearedDone" })}>Clear completed</button>
    </>
  );
}
```

:::tip Name actions as events: "domain/whatHappened"
`"todo/added"`, `"todo/toggled"`, `"cart/cleared"`. Past tense, describing what **happened**, not "setTodos". This is the same style Redux uses, so you're already practising.
:::

:::key You can mix useReducer and useState
The text in the input box only matters to the form, so it stays as simple `useState`. Use `useReducer` for the important, connected data.
:::

## Example 3: a form with many fields

Instead of one `useState` per field, use one action for **any** field change:

```jsx
const initialForm = { name: "", email: "", city: "", agree: false };

function formReducer(state, action) {
  switch (action.type) {
    case "field/changed":
      return { ...state, [action.field]: action.value };   // [ ] = use the variable as the key
    case "form/reset":
      return initialForm;
    default:
      throw new Error("Unknown action");
  }
}

function SignupForm() {
  const [form, dispatch] = useReducer(formReducer, initialForm);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    dispatch({ type: "field/changed", field: name, value: type === "checkbox" ? checked : value });
  }

  return (
    <form>
      <input name="name" value={form.name} onChange={handleChange} />
      <input name="email" value={form.email} onChange={handleChange} />
      <input name="city" value={form.city} onChange={handleChange} />
      <input name="agree" type="checkbox" checked={form.agree} onChange={handleChange} />
    </form>
  );
}
```

One handler, any number of fields.

## Example 4: a shopping cart

A cart has several actions that all touch the same list. Perfect for a reducer.

```jsx
const initialCart = { items: [] };

function cartReducer(state, action) {
  switch (action.type) {
    case "cart/itemAdded": {
      const exists = state.items.find((i) => i.id === action.payload.id);
      if (exists)
        return {
          ...state,
          items: state.items.map((i) => (i.id === action.payload.id ? { ...i, qty: i.qty + 1 } : i)),
        };
      return { ...state, items: [...state.items, { ...action.payload, qty: 1 }] };
    }
    case "cart/qtyDecreased":
      return {
        ...state,
        items: state.items
          .map((i) => (i.id === action.payload ? { ...i, qty: i.qty - 1 } : i))
          .filter((i) => i.qty > 0),              // remove when it reaches 0
      };
    case "cart/itemRemoved":
      return { ...state, items: state.items.filter((i) => i.id !== action.payload) };
    case "cart/cleared":
      return initialCart;
    default:
      throw new Error("Unknown action: " + action.type);
  }
}

// derived values — calculated, not stored
const totalQty = cart.items.reduce((sum, i) => sum + i.qty, 0);
const totalPrice = cart.items.reduce((sum, i) => sum + i.qty * i.price, 0);
```

Try the cart. Watch how every button is just one `dispatch`:

[[demo:cart]]

:::try Predict before you click (Fidelis's challenge)
Turn on Predict mode in the cart above and try this sequence: add **Margherita** twice, then press **−** once, then **−** again. Before every click, decide: what will Margherita's quantity be, and what happens to the total? Is the item still in the cart at the end? Then read `cart/qtyDecreased` in the reducer and explain why.
:::

:::key Use { } in a case when you declare variables
`case "cart/itemAdded": { const exists = ...; }`. The curly braces give the case its own scope, so variable names don't clash with other cases.
:::

## Example 5: a quiz app

The quiz has a clear **status** that moves through stages. Modelling it as one `status` field instead of many true/false flags is a pro move.

[[fig:quiz-status|The React Quiz as a status machine. Each arrow is an action.]]

```jsx
const SECS_PER_QUESTION = 30;

const initialState = {
  questions: [],
  status: "loading",   // "loading" | "error" | "ready" | "active" | "finished"
  index: 0,
  answer: null,
  points: 0,
  highscore: 0,
  secondsRemaining: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "dataReceived":
      return { ...state, questions: action.payload, status: "ready" };
    case "dataFailed":
      return { ...state, status: "error" };
    case "start":
      return { ...state, status: "active", secondsRemaining: state.questions.length * SECS_PER_QUESTION };
    case "newAnswer": {
      const question = state.questions.at(state.index);
      const isCorrect = action.payload === question.correctOption;
      return {
        ...state,
        answer: action.payload,
        points: isCorrect ? state.points + question.points : state.points,
      };
    }
    case "nextQuestion":
      return { ...state, index: state.index + 1, answer: null };
    case "finish":
      return { ...state, status: "finished", highscore: Math.max(state.points, state.highscore) };
    case "restart":
      return { ...initialState, questions: state.questions, status: "ready", highscore: state.highscore };
    case "tick":
      return {
        ...state,
        secondsRemaining: state.secondsRemaining - 1,
        status: state.secondsRemaining === 0 ? "finished" : state.status,
      };
    default:
      throw new Error("Unknown action: " + action.type);
  }
}
```

Compare the `restart` case with the messy `handleRestart` at the top of this chapter: one line, and nothing can be forgotten.

The component fetches data in an effect (a side effect, so it's **outside** the reducer), then dispatches the result:

```jsx
export default function App() {
  const [{ questions, status, index, answer, points, highscore, secondsRemaining }, dispatch] =
    useReducer(reducer, initialState);

  const numQuestions = questions.length;                                   // derived
  const maxPoints = questions.reduce((sum, q) => sum + q.points, 0);       // derived

  useEffect(() => {
    fetch("http://localhost:9000/questions")
      .then((res) => res.json())
      .then((data) => dispatch({ type: "dataReceived", payload: data }))
      .catch(() => dispatch({ type: "dataFailed" }));
  }, []);

  return (
    <div className="app">
      <Header />
      <Main>
        {status === "loading" && <Loader />}
        {status === "error" && <Error />}
        {status === "ready" && <StartScreen numQuestions={numQuestions} dispatch={dispatch} />}
        {status === "active" && (
          <>
            <Progress index={index} numQuestions={numQuestions} points={points} maxPoints={maxPoints} answer={answer} />
            <Question question={questions[index]} dispatch={dispatch} answer={answer} />
            <Footer>
              <Timer dispatch={dispatch} secondsRemaining={secondsRemaining} />
              <NextButton dispatch={dispatch} answer={answer} index={index} numQuestions={numQuestions} />
            </Footer>
          </>
        )}
        {status === "finished" && (
          <FinishScreen points={points} maxPoints={maxPoints} highscore={highscore} dispatch={dispatch} />
        )}
      </Main>
    </div>
  );
}
```

The child components just dispatch:

```jsx
function Options({ question, dispatch, answer }) {
  const hasAnswered = answer !== null;
  return (
    <div className="options">
      {question.options.map((option, index) => (
        <button
          key={option}
          className={`btn btn-option ${index === answer ? "answer" : ""} ${
            hasAnswered ? (index === question.correctOption ? "correct" : "wrong") : ""
          }`}
          disabled={hasAnswered}
          onClick={() => dispatch({ type: "newAnswer", payload: index })}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function Timer({ dispatch, secondsRemaining }) {
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;

  useEffect(() => {
    const id = setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => clearInterval(id);
  }, [dispatch]);

  return <div className="timer">{mins < 10 && "0"}{mins}:{secs < 10 && "0"}{secs}</div>;
}
```

:::tip dispatch never changes
React guarantees `dispatch` is the **same function on every render**. So it's safe to pass it down to children, and safe in dependency arrays (it will never re-trigger an effect).
:::

## Immutable update cheat sheet

Reducers must return **new** objects. Here's how to change every common shape of data:

```js
// Change a top-level field
return { ...state, status: "active" };

// Change a field inside a nested object
return { ...state, user: { ...state.user, name: "Asha" } };

// Change a field two levels deep
return {
  ...state,
  user: { ...state.user, address: { ...state.user.address, city: "Pune" } },
};

// Add to an array
return { ...state, items: [...state.items, newItem] };

// Add to the start of an array
return { ...state, items: [newItem, ...state.items] };

// Remove from an array
return { ...state, items: state.items.filter((i) => i.id !== id) };

// Update one item in an array
return { ...state, items: state.items.map((i) => (i.id === id ? { ...i, done: true } : i)) };

// Toggle a boolean
return { ...state, isOpen: !state.isOpen };

// Increment a number in a nested object
return { ...state, stats: { ...state.stats, views: state.stats.views + 1 } };
```

:::tip Deeply nested? Flatten your state
If you write `...` five times for one change, your state is probably too nested. Store things flat (e.g. `cities` as one array) and look them up by ID. Or use Redux Toolkit, which lets you write "mutating" code safely (chapter 14).
:::

## Lazy initialisation

`useReducer` has an optional third argument: a function that **creates the initial state**. Handy for reading from localStorage once:

```jsx
function init(initialState) {
  const saved = localStorage.getItem("cart");
  return saved ? JSON.parse(saved) : initialState;
}

const [cart, dispatch] = useReducer(cartReducer, initialCart, init);

// save on every change
useEffect(() => localStorage.setItem("cart", JSON.stringify(cart)), [cart]);
```

## Testing a reducer is easy

Because a reducer is a **pure function**, you can test it without React at all:

```js
import { describe, it, expect } from "vitest";
import { cartReducer } from "./cartReducer";

describe("cartReducer", () => {
  it("adds a new item with qty 1", () => {
    const next = cartReducer({ items: [] }, { type: "cart/itemAdded", payload: { id: 1, price: 10 } });
    expect(next.items).toEqual([{ id: 1, price: 10, qty: 1 }]);
  });

  it("does not mutate the old state", () => {
    const prev = { items: [] };
    cartReducer(prev, { type: "cart/itemAdded", payload: { id: 1, price: 10 } });
    expect(prev.items).toHaveLength(0);
  });
});
```

## useState or useReducer?

| Choose useState when… | Choose useReducer when… |
|---|---|
| The state is a simple, independent value | Several pieces of state change together |
| One or two ways to change it | Many different actions (add, remove, reset…) |
| Logic is small | The update logic is getting complicated |
| e.g. `isOpen`, input text | e.g. a quiz, a cart, a multi-step form |

:::key A great way to think about it
`useState` is a light switch: on, off, done. `useReducer` is a control panel: many buttons, one place that knows what each button does.
:::

## The bridge to Context and Redux

- **useReducer + Context** = share the state and `dispatch` with the whole component tree. You'll see how in the Context API station.
- **Redux** = the same reducer + dispatch idea, but the state lives **outside** React in one global "store", with extra tools. You'll see in chapter 13 that a Redux reducer looks *exactly* like the ones you wrote here.

## Common mistakes

1. Forgetting `...state` and losing fields.
2. Mutating: `state.items.push(x); return state;`, which returns the *same* object.
3. Fetching or using `Math.random()` inside the reducer.
4. Forgetting `return` in a case (falls through to the next case!).
5. Misspelled action types without a `default` error, which then fail silently.
6. Forgetting the `payload`: `dispatch({ type: "setStep" })` → `action.payload` is undefined.

:::try Try it yourself (three levels)
1. **Easy:** Build a 3-step "wizard" box (step 1, 2, 3 with Previous/Next buttons and a close button) using `useReducer` (actions: `next`, `previous`, `toggleOpen`).
2. **Medium:** Build a bank account with actions `openAccount` (balance 500), `deposit`, `withdraw`, `requestLoan` (only one loan of 5000 at a time), `payLoan` and `closeAccount` (only if balance is 0). Disable buttons when the account isn't open.
3. **Hard:** Add the cart from Example 4 to a product list, save it to localStorage with lazy init, and write two tests for the reducer.
:::

## Mini project: Task Board
A three-column board (To do, Doing, Done) where every change goes through one reducer. It starts from an empty Vite project.

:::tip What you'll practise
- Designing state and action names before writing code
- A reducer with a `switch` and several action types
- Dispatching actions with a `payload`
- Deriving counts from reducer state
:::

### Project setup
```bash
npm create vite@latest task-board -- --template react
cd task-board && npm install && npm run dev
```

### Project code
**src/App.jsx**
```jsx
import { useReducer, useState } from "react";

const COLUMNS = ["todo", "doing", "done"];
const LABELS = { todo: "To do", doing: "Doing", done: "Done" };

const initialState = {
  tasks: [
    { id: 1, title: "Learn useReducer", status: "doing" },
    { id: 2, title: "Build the task board", status: "todo" },
  ],
};

function reducer(state, action) {
  switch (action.type) {
    case "task/added":
      return {
        ...state,
        tasks: [...state.tasks, { id: Date.now(), title: action.payload, status: "todo" }],
      };
    case "task/moved": {
      const { id, direction } = action.payload;
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== id) return t;
          const next = COLUMNS.indexOf(t.status) + direction;
          return COLUMNS[next] ? { ...t, status: COLUMNS[next] } : t;
        }),
      };
    }
    case "task/deleted":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.payload) };
    case "board/clearedDone":
      return { ...state, tasks: state.tasks.filter((t) => t.status !== "done") };
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

export default function App() {
  const [{ tasks }, dispatch] = useReducer(reducer, initialState);
  const [title, setTitle] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    dispatch({ type: "task/added", payload: title.trim() });
    setTitle("");
  }

  const doneCount = tasks.filter((t) => t.status === "done").length;

  return (
    <div style={{ maxWidth: 900, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Task Board</h1>
      <form onSubmit={handleSubmit}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New task…" />
        <button>Add</button>
      </form>
      <p>{doneCount} of {tasks.length} done</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {COLUMNS.map((col) => (
          <section key={col} style={{ background: "#f1f3f5", borderRadius: 12, padding: 12 }}>
            <h2>{LABELS[col]}</h2>
            {tasks.filter((t) => t.status === col).map((t) => (
              <div key={t.id} style={{ background: "white", borderRadius: 8, padding: 8, marginBottom: 8 }}>
                {t.title}
                <div>
                  <button disabled={col === "todo"} onClick={() => dispatch({ type: "task/moved", payload: { id: t.id, direction: -1 } })}>←</button>
                  <button disabled={col === "done"} onClick={() => dispatch({ type: "task/moved", payload: { id: t.id, direction: 1 } })}>→</button>
                  <button onClick={() => dispatch({ type: "task/deleted", payload: t.id })}>🗑</button>
                </div>
              </div>
            ))}
            {col === "done" && doneCount > 0 && (
              <button onClick={() => dispatch({ type: "board/clearedDone" })}>Clear done</button>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
```

### How the project works
- **All the rules live in one place**, the reducer. The component only says *what happened* (`task/moved`), never *how* to change the array.
- Every case returns a **new** state object; nothing is mutated.
- The `default` case throws, so a typo in an action type shows up immediately instead of silently doing nothing.
- `doneCount` is derived from `tasks`, so it's never stored.

:::try Stretch goals
- Add a `task/renamed` action and an edit button.
- Save the board to `localStorage` with a `useEffect` on `tasks`, and load it as the initial state.
- Add a `priority` field and a `board/sortedByPriority` action.
:::

:::quiz
Q: What does a reducer function receive?
- Only the action
- *The current state and an action
- dispatch and the action
> `reducer(state, action)`, and it returns the next state.

Q: Where should you fetch data when using useReducer?
- Inside the reducer
- *In a useEffect or event handler, then dispatch the result
- In the initial state
> Reducers must be pure. Do side effects outside, then dispatch what happened.

Q: What's wrong with `case "inc": return { count: state.count + 1 };` if state is `{ count, step }`?
- Nothing
- *It drops `step` from the state
- It mutates state
> Always spread the old state: `{ ...state, count: state.count + 1 }`.

Q: What does `dispatch({ type: "newAnswer", payload: 2 })` mean?
- Set the answer state to 2 directly
- *Send an action saying "a new answer happened, and the answer is 2"; the reducer decides what to do
- Call the newAnswer function
> Components describe what happened; the reducer owns the rules.
:::

:::remember
- `const [state, dispatch] = useReducer(reducer, initialState)`.
- Components **dispatch actions** (`{ type, payload }`) that describe what happened.
- The **reducer** is a pure rule book: `(state, action) => newState`, always a new object.
- Model app stages as one `status` field.
- Side effects stay outside the reducer.
- Master this, and Redux is 80% done.
:::
