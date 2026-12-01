# State: Giving Components a Memory

:::learn
- What state is, and why a normal variable isn't enough
- How to use `useState` with numbers, booleans, strings, objects and arrays
- The 6 most common state mistakes (and how to avoid them)
- Build a mini project from scratch: Flashcards
:::

## Why a normal variable doesn't work

Let's try to build a counter with a normal variable:

```jsx
function Counter() {
  let count = 0;
  return <button onClick={() => (count = count + 1)}>Clicked {count} times</button>;
}
```

Click it all you like: the screen always says **0**. Two things are wrong:

1. Changing a variable **doesn't tell React** to update the screen.
2. Every time React runs the component again, `let count = 0` **resets** it.

We need a variable that React **remembers between renders**, and that **updates the screen** when it changes. That's **state**.

:::analogy Think of state like a whiteboard in a classroom
Each component has its own small whiteboard. Whatever is written there stays, even when the teacher (React) re-reads the lesson. And whenever someone writes something new on the whiteboard, the teacher immediately redraws the lesson for the class to match.
:::

## useState step by step

```jsx
import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);
  //     ↑ value  ↑ function to change it    ↑ starting value

  return (
    <button onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </button>
  );
}
```

1. `useState(0)` creates a piece of state that starts at `0`.
2. It gives back **two things** in an array: the current value, and a **setter** function.
3. We destructure them into `count` and `setCount`.
4. Calling `setCount(1)` tells React: "the value is now 1, please **re-render**".
5. React runs `Counter` again. This time `useState` hands back `1`, so the screen shows 1.

Click this real counter. The log shows each time React re-ran the component (a "render"):

[[demo:counter]]

[[fig:state-flow|What happens when you update state: event, setter, re-render, compare, update the screen.]]

## Events: reacting to clicks and typing

To react to the user, pass a **function** to an event prop like `onClick`, `onChange` or `onSubmit`.

```jsx
<button onClick={handleNext}>Next</button>          // ✅ passes the function
<button onClick={handleNext()}>Next</button>        // ❌ CALLS it immediately, during render
<button onClick={() => handleDelete(id)}>X</button> // ✅ wrap it when you need arguments
```

## The Steps project

```jsx
const messages = ["Learn React", "Apply for jobs", "Invest your new income"];

export default function Steps() {
  const [step, setStep] = useState(1);
  const [isOpen, setIsOpen] = useState(true);

  function handlePrevious() {
    if (step > 1) setStep((s) => s - 1);
  }
  function handleNext() {
    if (step < 3) setStep((s) => s + 1);
  }

  return (
    <>
      <button className="close" onClick={() => setIsOpen((open) => !open)}>&times;</button>
      {isOpen && (
        <div className="steps">
          <p>Step {step}: {messages[step - 1]}</p>
          <button onClick={handlePrevious}>Previous</button>
          <button onClick={handleNext}>Next</button>
        </div>
      )}
    </>
  );
}
```

Notice: **one component can have many pieces of state** (`step` and `isOpen`), each with its own `useState`.

## State with different kinds of values

```jsx
const [count, setCount] = useState(0);              // number
const [isOpen, setIsOpen] = useState(false);        // boolean (on/off)
const [name, setName] = useState("");               // string
const [user, setUser] = useState({ name: "Asha", age: 25 });   // object
const [todos, setTodos] = useState([]);             // array
```

### Updating objects: copy, then change

```jsx
// ❌ Wrong — changes the old object; React may not notice
user.age = 26;
setUser(user);

// ✅ Right — make a new object with the change
setUser({ ...user, age: 26 });
```

### Updating arrays: the three magic lines

```jsx
setTodos((todos) => [...todos, newTodo]);                          // add
setTodos((todos) => todos.filter((t) => t.id !== id));             // delete
setTodos((todos) => todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));  // update
```

:::key Why "new object" and not "change the object"?
React checks if state changed by asking: **"is this the same object as before?"** If you change the inside of the old object, it's still the same object, so React thinks nothing happened. A new copy is clearly different, so React re-renders.
:::

## The callback form: `setX(x => ...)`

When the new value **depends on the old value**, pass a function instead of a value:

```jsx
// ❌ Clicking once adds only 1, not 3!
function addThree() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}

// ✅ Adds 3 — each callback gets the latest value
function addThree() {
  setCount((c) => c + 1);
  setCount((c) => c + 1);
  setCount((c) => c + 1);
}
```

Why? Inside one render, `count` is like a photo, frozen at its value. All three lines read the same frozen `count` (say 0) and all set it to 1. The callback version gets the *latest* value each time. Try both buttons:

[[demo:stale]]

:::analogy Each render is a photograph
When React renders your component, it's like taking a photo: within that photo, `count` never changes. Calling `setCount` doesn't change the photo you're holding. It asks React to take a **new** photo with the new value.
:::

## The 6 most common state mistakes

1. **Mutating** objects or arrays (`push`, `obj.x = 1`) instead of copying.
2. **Reading state right after setting it** and expecting the new value. It's still the old one until the next render.
3. **Calling the setter during render**: `setCount(5)` directly in the component body causes an infinite loop.
4. Writing `onClick={doThing()}` instead of `onClick={doThing}`.
5. Storing things that **can be calculated** (more in the next chapter).
6. Forgetting the callback form when the new value depends on the old one.

:::try Try it yourself: a date counter
Build a component with two pieces of state, `step` (starts at 1) and `count` (starts at 0). Buttons: step −/+, count −/+ (count changes by `step`). Below, show "Today is …" or "5 days from today is …" using `const date = new Date(); date.setDate(date.getDate() + count);`.
:::

## Mini project: Flashcards
A set of study flashcards: click a card to flip it and see the answer, and keep score of what you knew. It starts from an empty Vite project.

:::tip What you'll practise
- `useState` with a number, a string/ID and an object
- Handling click events
- Updating state with the callback form `setX(x => ...)`
- Updating an object in state without mutating it
:::

### Project setup
```bash
npm create vite@latest flashcards -- --template react
cd flashcards && npm install && npm run dev
```

### Project code
**src/App.jsx**
```jsx
import { useState } from "react";

const cards = [
  { id: 1, question: "What does useState return?", answer: "An array: [value, setter]" },
  { id: 2, question: "What triggers a re-render?", answer: "Calling a state setter with a new value" },
  { id: 3, question: "Can you change state directly?", answer: "No. Always use the setter and copy objects/arrays" },
  { id: 4, question: "Which tool creates a React project fast?", answer: "Vite" },
];

export default function App() {
  const [selectedId, setSelectedId] = useState(null);
  const [score, setScore] = useState({ knew: 0, didNot: 0 });

  function handleFlip(id) {
    setSelectedId((current) => (current === id ? null : id));
  }

  function handleMark(knewIt) {
    setScore((s) => (knewIt ? { ...s, knew: s.knew + 1 } : { ...s, didNot: s.didNot + 1 }));
    setSelectedId(null);
  }

  return (
    <div style={{ maxWidth: 640, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Flashcards</h1>
      <p>Knew it: {score.knew} · Didn't know: {score.didNot}</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {cards.map((card) => {
          const flipped = card.id === selectedId;
          return (
            <div
              key={card.id}
              onClick={() => handleFlip(card.id)}
              style={{
                padding: 24, minHeight: 100, borderRadius: 12, cursor: "pointer",
                background: flipped ? "#0a5cff" : "#f1f3f5", color: flipped ? "white" : "black",
              }}
            >
              {flipped ? card.answer : card.question}
            </div>
          );
        })}
      </div>

      {selectedId && (
        <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
          <button onClick={() => handleMark(true)}>I knew it</button>
          <button onClick={() => handleMark(false)}>I didn't</button>
        </div>
      )}

      <button style={{ marginTop: 16 }} onClick={() => setScore({ knew: 0, didNot: 0 })}>
        Reset score
      </button>
    </div>
  );
}
```

### How the project works
- `selectedId` remembers **which** card is flipped. Only one ID is stored, so only one card can be open at a time.
- `handleFlip` uses the callback form: if you click the open card again, it closes (`null`).
- `score` is an object. We never write `score.knew++`; we build a **new** object with `{ ...s, knew: s.knew + 1 }`.
- Every setter call asks React to re-render, and the cards redraw from the new state.

:::try Stretch goals
- Add a "Next card" mode that shows one card at a time, using an `index` state and Previous/Next buttons.
- Let several cards be open at once by storing an **array** of open IDs.
- Show the percentage you knew, calculated from `score` (don't store it in state).
:::

:::quiz
Q: What does useState return?
- Only the current value
- *An array with the current value and a function to update it
- An object with get() and set()
> `const [value, setValue] = useState(initial)` — value first, setter second.

Q: You call `setCount(count + 1)` three times in one click, starting from 0. What is count after the click?
- 3
- *1
- 0
> All three calls read the same frozen value (0) from the current render. Use `setCount(c => c + 1)` to add 3.

Q: Which update is correct for state `user`?
- `user.name = "Ravi"; setUser(user);`
- *`setUser({ ...user, name: "Ravi" });`
- `setUser(user.name = "Ravi");`
> Always create a new object. Spread copies the old fields, then we overwrite `name`.
:::

:::remember
- State is a component's memory. Changing it with the setter re-renders the component.
- `const [x, setX] = useState(start)`.
- Never mutate: copy objects with `{...obj}` and arrays with `[...arr]`, `filter`, `map`.
- Use `setX(prev => ...)` when the new value depends on the old one.
- Each render is a snapshot: state doesn't change *inside* a render.
:::
