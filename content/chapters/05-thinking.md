# Thinking in React and Reusable Components

:::learn
- How to turn a design into components
- A simple flowchart for deciding where state should live
- Prop drilling, and how component composition fixes it
- How to build a reusable component like a Star Rating
- Build a mini project from scratch: A Reusable Accordion
:::

## Thinking in React, in 4 steps

"Thinking in React" means planning **before** you code. Here's the recipe:

1. **Break the design into components.** Draw boxes around parts of the screen.
2. **Build a static version** with fake data and no state. Just get it looking right.
3. **Decide what state you need, and where it lives.**
4. **Connect the data flow:** props go down, functions come up.

## How big should a component be?

Split a component into smaller ones when:

- it does **more than one job**,
- part of it could be **reused** somewhere else,
- it's getting **hard to read** (too long, too many props).

But don't split everything into tiny pieces from the start. **Start with bigger components and split when you feel the pain.**

| Kind of component | Has state? | Example |
|---|---|---|
| Presentational | No: props in, JSX out | `Logo`, `Button`, `QuestionCard` |
| Stateful | Yes, its own | `SearchBar`, `Form`, `StarRating` |
| Structural (layout) | Usually no | `App`, `Layout`, `Main` |

## Where should state live?

Ask these questions, in order:

[[fig:state-placement|A flowchart for deciding where a piece of state should live.]]

There are also **two big kinds of state** to know:

- **UI state**: things about the interface (is the menu open, what's typed in the search box, dark mode on/off).
- **Server state** (remote state): data that lives on a server (list of products, user profile). It needs loading, caching and refreshing. Later you'll use React Query for this.

:::key Rule of thumb
Always **start with local state** in the component that needs it. Only move it up (or make it global) when another component actually needs it.
:::

## Prop drilling

Sometimes a deeply nested component needs data from far up the tree. You pass it through every component in between, even ones that don't use it. That's **prop drilling**.

:::analogy Think of passing a note in class
The student in the last row needs a note from the front. It goes hand to hand through five students who don't care about it. Annoying, and if one forgets, it's lost.
:::

Two levels: fine. Five levels: painful. Fixes, in order of simplicity:

1. **Component composition** (next section),
2. **Context API** (the Context station),
3. A **global store** like Redux (the Redux stations).

## Component composition

Instead of a component deciding *what* to render inside it, let it accept `children`. The parent fills it in. Our example for this station is a small **help center**: a list of questions people ask, and the ones you've saved.

```jsx
// ❌ Main must accept "questions" just to pass it to ListBox
function Main({ questions }) {
  return <main><ListBox questions={questions} /></main>;
}

// ✅ Main is just an empty layout box
function Main({ children }) {
  return <main className="main">{children}</main>;
}

// A reusable box that can be opened and closed, with ANY content inside
function Box({ children }) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div className="box">
      <button className="btn-toggle" onClick={() => setIsOpen((open) => !open)}>
        {isOpen ? "–" : "+"}
      </button>
      {isOpen && children}
    </div>
  );
}

export default function App() {
  const [questions, setQuestions] = useState(sampleQuestions);
  const [saved, setSaved] = useState([]);

  return (
    <Main>
      <Box><QuestionList questions={questions} /></Box>
      <Box><SavedSummary saved={saved} /><SavedList saved={saved} /></Box>
    </Main>
  );
}
```

Now `App` hands `questions` straight to `QuestionList`. No drilling, and `Box` is reusable for anything.

## Deciding where state lives: the help center

In the help center you list questions, select one to read its answer, ask a new question, and mark answers as helpful. Look at where each piece of state goes:

| State | Needed by | Lives in |
|---|---|---|
| `questions` list | QuestionList, AnswerPanel | App |
| `selectedQuestion` | QuestionList (highlight), AnswerPanel | App |
| `showAskForm` | the button and the form | App |
| text typed into the new question | only the ask form | AskForm (local) |
| how many are still unanswered | — | derived from `questions` |

```jsx
function handleMarkHelpful(value) {
  setQuestions((questions) =>
    questions.map((q) =>
      q.id === selectedQuestion.id ? { ...q, helpfulCount: q.helpfulCount + value } : q
    )
  );
  setSelectedQuestion(null);
}
```

## Building a reusable component: StarRating

A help center needs a way to rate answers. Let's build that as a reusable component. A reusable component is like a mini library. Other developers use it through its **props**, which are its "settings panel" (its **API**). Give every setting a sensible **default**.

```jsx
export default function StarRating({
  maxRating = 5,
  color = "#fcc419",
  size = 48,
  messages = [],
  defaultRating = 0,
  onSetRating,
}) {
  const [rating, setRating] = useState(defaultRating);   // the real rating
  const [tempRating, setTempRating] = useState(0);        // preview while hovering

  function handleRating(r) {
    setRating(r);
    onSetRating?.(r);     // tell the parent, if it asked to know
  }

  const shown = tempRating || rating;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ display: "flex" }}>
        {Array.from({ length: maxRating }, (_, i) => (
          <Star
            key={i}
            full={shown >= i + 1}
            onRate={() => handleRating(i + 1)}
            onHoverIn={() => setTempRating(i + 1)}
            onHoverOut={() => setTempRating(0)}
            color={color}
            size={size}
          />
        ))}
      </div>
      <p style={{ color, fontSize: size / 1.5 }}>
        {messages.length === maxRating ? messages[shown - 1] : shown || ""}
      </p>
    </div>
  );
}

// Using it, from simple to fully customised
<StarRating />
<StarRating maxRating={10} />
<StarRating color="red" size={24} messages={["Terrible", "Bad", "Okay", "Good", "Amazing"]} />
<StarRating onSetRating={setAnswerRating} />
```

Two lessons hide in here:

1. **`onSetRating`** lets the parent get the value *out* of the component, without the component caring what the parent does with it.
2. Hover preview is **separate state** from the real rating: temporary UI state vs real data.

:::tip TypeScript is the modern way to document props
Older code uses PropTypes. In most jobs, TypeScript does this job instead: `type Props = { maxRating?: number; onSetRating?: (r: number) => void }`. The TypeScript station covers it.
:::

:::try Try it yourself: TextExpander
Build `<TextExpander collapsedNumWords={10}>long text…</TextExpander>` that shows only the first N words with a "Show more" button. Add props for button text, button colour, and starting expanded/collapsed, all with defaults.
:::

## Mini project: A Reusable Accordion
A FAQ page powered by one reusable `Accordion` component that you could drop into any app. It starts from an empty Vite project.

:::tip What you'll practise
- Splitting a UI into components and deciding where state lives
- Designing a component's props (its "public API")
- Using `children` so the content can be anything
- Making behaviour configurable (one panel open vs many)
:::

### Project setup
```bash
npm create vite@latest faq-accordion -- --template react
cd faq-accordion && npm install && npm run dev
```

### Project code
**src/Accordion.jsx**
```jsx
import { useState } from "react";

export default function Accordion({ items, allowMultiple = false, defaultOpen = [] }) {
  const [openIds, setOpenIds] = useState(defaultOpen);

  function toggle(id) {
    setOpenIds((open) => {
      if (open.includes(id)) return open.filter((x) => x !== id);
      return allowMultiple ? [...open, id] : [id];
    });
  }

  return (
    <div className="accordion">
      {items.map((item) => (
        <AccordionItem
          key={item.id}
          title={item.title}
          isOpen={openIds.includes(item.id)}
          onToggle={() => toggle(item.id)}
        >
          {item.content}
        </AccordionItem>
      ))}
    </div>
  );
}

function AccordionItem({ title, isOpen, onToggle, children }) {
  return (
    <div style={{ borderBottom: "1px solid #ddd" }}>
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        style={{ width: "100%", textAlign: "left", padding: 12, background: "none", border: 0, fontSize: 16 }}
      >
        {isOpen ? "−" : "+"} {title}
      </button>
      {isOpen && <div style={{ padding: "0 12px 12px" }}>{children}</div>}
    </div>
  );
}
```

**src/App.jsx**
```jsx
import Accordion from "./Accordion";

const faqs = [
  { id: "ship", title: "How long is delivery?", content: <p>3 to 5 working days.</p> },
  { id: "return", title: "Can I return an item?", content: <p>Yes, within 30 days. <a href="#">Read the policy</a>.</p> },
  { id: "pay", title: "Which payments do you accept?", content: <ul><li>UPI</li><li>Cards</li><li>Cash on delivery</li></ul> },
];

export default function App() {
  return (
    <div style={{ maxWidth: 560, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>FAQ</h1>
      <Accordion items={faqs} defaultOpen={["ship"]} />

      <h2 style={{ marginTop: 40 }}>Same component, many open at once</h2>
      <Accordion items={faqs} allowMultiple />
    </div>
  );
}
```

### How the project works
- **Where does state live?** Each item needs to know if it's open, but the rule "only one open" involves all items. So the state goes in the parent, `Accordion`, as a list of open IDs.
- `AccordionItem` is "dumb": it gets `isOpen` and `onToggle` and just displays.
- `children` lets each panel hold any JSX: text, links, lists.
- The props `allowMultiple` and `defaultOpen` make one component behave in two ways, which is what "reusable" means.

:::try Stretch goals
- Add "Open all" and "Close all" buttons (only when `allowMultiple` is true).
- Turn it into a `Tabs` component with the same `items` prop.
- Accept an `onChange(openIds)` prop so the parent can know what's open.
:::

:::quiz
Q: What is prop drilling?
- Passing too many props to one component
- *Passing props through components that don't use them, just to reach a deep child
- Changing props inside a child
> The fix: composition, Context, or a global store.

Q: How does component composition avoid prop drilling?
- By using global variables
- *The parent places the final child directly inside a layout component using `children`
- By merging components into one
> The layout component just renders `{children}`, so the data never passes through it.

Q: Where should "what the user typed in a search box" live, if only the search box uses it?
- *Local state in the search box
- Global state in Redux
- In the URL
> Start local. Move it only when another component needs it.
:::

:::remember
- Plan first: components → static version → state → data flow.
- Start with local state; lift it only when needed.
- UI state ≠ server state.
- Fix prop drilling with composition first (`children`), then Context or a store.
- Reusable components = good props with defaults + a callback prop to report changes.
:::
