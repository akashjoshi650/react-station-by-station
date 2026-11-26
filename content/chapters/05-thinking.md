# Thinking in React and Reusable Components

:::learn
- How to turn a design into components
- A simple flowchart for deciding where state should live
- Prop drilling, and how component composition fixes it
- How to build a reusable component like a Star Rating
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
| Presentational | No: props in, JSX out | `Logo`, `Button`, `Movie` |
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
2. **Context API** (chapter 11),
3. A **global store** like Redux (chapters 13–16).

## Component composition

Instead of a component deciding *what* to render inside it, let it accept `children`. The parent fills it in.

```jsx
// ❌ Main must accept "movies" just to pass it to ListBox
function Main({ movies }) {
  return <main><ListBox movies={movies} /></main>;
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
  const [movies, setMovies] = useState(tempMovieData);
  const [watched, setWatched] = useState(tempWatchedData);

  return (
    <Main>
      <Box><MovieList movies={movies} /></Box>
      <Box><WatchedSummary watched={watched} /><WatchedList watched={watched} /></Box>
    </Main>
  );
}
```

Now `App` hands `movies` straight to `MovieList`. No drilling, and `Box` is reusable for anything.

## The Eat-'N-Split decisions

In this project you list friends, select one, and split a bill. Look at where each piece of state goes:

| State | Needed by | Lives in |
|---|---|---|
| `friends` list | FriendsList, FormSplitBill | App |
| `selectedFriend` | FriendsList (highlight), FormSplitBill | App |
| `showAddFriend` | the button and the form | App |
| bill, paidByUser, whoIsPaying | only the split form | FormSplitBill (local) |
| who owes whom | — | derived from `balance` |

```jsx
function handleSplitBill(value) {
  setFriends((friends) =>
    friends.map((friend) =>
      friend.id === selectedFriend.id ? { ...friend, balance: friend.balance + value } : friend
    )
  );
  setSelectedFriend(null);
}
```

## Building a reusable component: StarRating

A reusable component is like a mini library. Other developers use it through its **props**, which are its "settings panel" (its **API**). Give every setting a sensible **default**.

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
<StarRating onSetRating={setMovieRating} />
```

Two lessons hide in here:

1. **`onSetRating`** lets the parent get the value *out* of the component, without the component caring what the parent does with it.
2. Hover preview is **separate state** from the real rating: temporary UI state vs real data.

:::tip TypeScript is the modern way to document props
The course shows PropTypes. In most jobs, TypeScript does this job instead: `type Props = { maxRating?: number; onSetRating?: (r: number) => void }`. Learn basic TypeScript after this course.
:::

:::try Try it yourself: TextExpander
Build `<TextExpander collapsedNumWords={10}>long text…</TextExpander>` that shows only the first N words with a "Show more" button. Add props for button text, button colour, and starting expanded/collapsed, all with defaults.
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
