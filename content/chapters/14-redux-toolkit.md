# Redux, Part 2: Redux Toolkit, Step by Step

:::learn
- Why Redux Toolkit (RTK) is the official way to write Redux today
- How Immer lets you write "mutating" code safely
- `createSlice` and `configureStore`, piece by piece
- Building a movie watchlist from scratch, step by step
- Using the store outside components, and the most common RTK mistakes
- Build a mini project from scratch: Movie Watchlist
:::

## Why Redux Toolkit?

Classic Redux works, but you write a lot of repetitive code: action type strings, action creators, `switch` statements, spreading `...state` everywhere. **Redux Toolkit** is the official, modern way to write Redux, and it removes most of that:

| Classic Redux | Redux Toolkit |
|---|---|
| Write action types and creators by hand | `createSlice` generates them |
| `switch` statements | an object of small functions |
| Spread `...state` everywhere | write "mutating" code; Immer makes it immutable |
| Set up thunks and DevTools yourself | `configureStore` does it automatically |

```bash
npm install @reduxjs/toolkit react-redux
```

## The magic ingredient: Immer

RTK uses a library called **Immer**. Inside an RTK reducer, you get a **draft** copy of the state. You can change the draft as if mutating it, and Immer watches what you did and produces a brand-new, correctly copied state for you.

[[fig:immer|Immer: you change a draft; Immer records the changes and produces a new immutable state. The original is never touched.]]

```js
// Classic: careful copying
return { ...state, user: { ...state.user, address: { ...state.user.address, city: "Pune" } } };

// RTK with Immer: just write it
state.user.address.city = "Pune";
```

:::analogy Think of tracing paper
Immer puts tracing paper over your state. You draw your changes on the tracing paper (the draft), as messily as you like. Immer then prints a clean new page combining the original with your changes. The original page underneath is never touched.
:::

:::warn Immer only works inside RTK reducers
`state.count += 1` is fine **inside `createSlice` reducers**. Anywhere else (components, `useState`, `useReducer`), mutating is still a bug.
:::

## Anatomy of createSlice

[[fig:slice-anatomy|What goes into createSlice, and what comes out.]]

```js
import { createSlice } from "@reduxjs/toolkit";

const counterSlice = createSlice({
  name: "counter",                 // used as the prefix of action types
  initialState: { value: 0 },
  reducers: {
    increment(state) {
      state.value += 1;
    },
    incrementBy(state, action) {
      state.value += action.payload;
    },
    reset() {
      return { value: 0 };         // you may also RETURN a whole new state
    },
  },
});

// createSlice made these for you:
export const { increment, incrementBy, reset } = counterSlice.actions;   // action creators
export default counterSlice.reducer;                                     // the reducer

increment();        // → { type: "counter/increment" }
incrementBy(5);     // → { type: "counter/incrementBy", payload: 5 }
```

Each function in `reducers` becomes:

1. a **case** in the reducer, and
2. an **action creator** with the type `"sliceName/functionName"`.

The first argument you pass to the action creator becomes `action.payload`.

## configureStore

```js
// store.js
import { configureStore } from "@reduxjs/toolkit";
import counterReducer from "./features/counter/counterSlice";

const store = configureStore({
  reducer: {
    counter: counterReducer,     // state.counter
  },
});

export default store;
```

`configureStore` combines your reducers, adds the thunk middleware (for async, next chapter), turns on Redux DevTools, and adds development checks that warn you about mistakes like accidental mutation.

## A first complete RTK app: a counter

```jsx
// main.jsx
<Provider store={store}><App /></Provider>

// Counter.jsx
import { useDispatch, useSelector } from "react-redux";
import { increment, incrementBy, reset } from "./counterSlice";

export default function Counter() {
  const value = useSelector((state) => state.counter.value);
  const dispatch = useDispatch();

  return (
    <div>
      <h2>{value}</h2>
      <button onClick={() => dispatch(increment())}>+1</button>
      <button onClick={() => dispatch(incrementBy(5))}>+5</button>
      <button onClick={() => dispatch(reset())}>Reset</button>
    </div>
  );
}
```

That's every piece of RTK you need for most apps: **slice → store → Provider → useSelector/useDispatch**.

## A slice with more than one argument: the profile

Our example for the rest of this station is a **movie watchlist**. Let's start with a tiny slice for the person using it:

```js
// features/profile/profileSlice.js
import { createSlice } from "@reduxjs/toolkit";

const profileSlice = createSlice({
  name: "profile",
  initialState: { fullName: "", favouriteGenre: "", createdAt: "" },
  reducers: {
    createProfile: {
      // "prepare" lets an action creator take MORE than one argument
      prepare(fullName, favouriteGenre) {
        // side-effect-ish values (like dates) belong in prepare, not in the reducer
        return { payload: { fullName, favouriteGenre, createdAt: new Date().toISOString() } };
      },
      reducer(state, action) {
        state.fullName = action.payload.fullName;
        state.favouriteGenre = action.payload.favouriteGenre;
        state.createdAt = action.payload.createdAt;
      },
    },
    updateName(state, action) {
      if (!action.payload.trim()) return;     // return nothing = no change
      state.fullName = action.payload;
    },
  },
});

export const { createProfile, updateName } = profileSlice.actions;
export default profileSlice.reducer;

// usage: dispatch(createProfile("Asha", "Sci-fi"))
```

In a component it's the same as any Redux code: `dispatch(createProfile("Asha", "Sci-fi"))` and `useSelector((state) => state.profile.fullName)`. RTK only changes how you *write* the Redux side.

:::key Two ways to change state in RTK, pick ONE per case
Either **mutate the draft** (`state.x = 1`, return nothing) **or return a new state** (`return { ...state, x: 1 }`). Never both in the same case.
:::

## Building the movie watchlist from scratch

Let's build a real feature step by step: a watchlist where you add movies, set how many people are joining you for each one (a "group size"), and remove them.

### Step 1: decide the shape of the state

```js
// One watchlist item:
{ movieId: 12, title: "Arrival", year: 2016, groupSize: 2, watched: false }

// The watchlist slice:
{ movies: [ /* items */ ] }
```

### Step 2: write the slice

```js
// features/watchlist/watchlistSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = { movies: [] };

const watchlistSlice = createSlice({
  name: "watchlist",
  initialState,
  reducers: {
    addMovie(state, action) {
      // payload = new movie object
      state.movies.push(action.payload);          // push is fine — Immer!
    },
    removeMovie(state, action) {
      // payload = movieId
      state.movies = state.movies.filter((m) => m.movieId !== action.payload);
    },
    toggleWatched(state, action) {
      const movie = state.movies.find((m) => m.movieId === action.payload);
      movie.watched = !movie.watched;
    },
    increaseGroupSize(state, action) {
      const movie = state.movies.find((m) => m.movieId === action.payload);
      movie.groupSize++;
    },
    decreaseGroupSize(state, action) {
      const movie = state.movies.find((m) => m.movieId === action.payload);
      movie.groupSize--;
      // reuse another reducer: remove the movie when nobody wants to watch it
      if (movie.groupSize === 0) watchlistSlice.caseReducers.removeMovie(state, action);
    },
    clearWatchlist(state) {
      state.movies = [];
    },
  },
});

export const { addMovie, removeMovie, toggleWatched, increaseGroupSize, decreaseGroupSize, clearWatchlist } = watchlistSlice.actions;
export default watchlistSlice.reducer;
```

### Step 3: write selectors next to the slice

Keep "how to read the watchlist" in the watchlist file, so components stay simple and you can change the state shape later in one place.

```js
// still in watchlistSlice.js
export const getWatchlist = (state) => state.watchlist.movies;

export const getMovieCount = (state) => state.watchlist.movies.length;

export const getWatchedCount = (state) =>
  state.watchlist.movies.reduce((sum, m) => sum + (m.watched ? 1 : 0), 0);

// a selector "factory": takes an id, returns a selector
export const getGroupSizeById = (id) => (state) =>
  state.watchlist.movies.find((m) => m.movieId === id)?.groupSize ?? 0;
```

### Step 4: register it in the store

```js
import { configureStore } from "@reduxjs/toolkit";
import profileReducer from "./features/profile/profileSlice";
import watchlistReducer from "./features/watchlist/watchlistSlice";

const store = configureStore({
  reducer: { profile: profileReducer, watchlist: watchlistReducer },
});
export default store;
```

### Step 5: "Add to watchlist" on each search result

```jsx
function MovieCard({ movie }) {
  const { id, title, year, genres, posterUrl, isReleased } = movie;
  const dispatch = useDispatch();
  const groupSize = useSelector(getGroupSizeById(id));
  const isOnList = groupSize > 0;

  function handleAdd() {
    const newMovie = { movieId: id, title, year, groupSize: 1, watched: false };
    dispatch(addMovie(newMovie));
  }

  return (
    <li className="flex gap-4 py-2">
      <img src={posterUrl} alt={`Poster of ${title}`} className={`h-24 ${!isReleased ? "opacity-70 grayscale" : ""}`} />
      <div className="flex grow flex-col pt-0.5">
        <p className="font-medium">{title} ({year})</p>
        <p className="text-sm capitalize italic text-stone-500">{genres.join(", ")}</p>
        <div className="mt-auto flex items-center justify-between">
          {isReleased ? <p className="text-sm">In cinemas now</p> : <p className="text-sm uppercase">Coming soon</p>}

          {isOnList && (
            <div className="flex items-center gap-3 sm:gap-8">
              <UpdateGroupSize movieId={id} groupSize={groupSize} />
              <RemoveMovie movieId={id} />
            </div>
          )}

          {isReleased && !isOnList && <Button type="small" onClick={handleAdd}>Add to watchlist</Button>}
        </div>
      </div>
    </li>
  );
}
```

### Step 6: small reusable controls

```jsx
function UpdateGroupSize({ movieId, groupSize }) {
  const dispatch = useDispatch();
  return (
    <div className="flex items-center gap-2 md:gap-3">
      <Button type="round" onClick={() => dispatch(decreaseGroupSize(movieId))}>-</Button>
      <span className="text-sm font-medium">{groupSize} 👥</span>
      <Button type="round" onClick={() => dispatch(increaseGroupSize(movieId))}>+</Button>
    </div>
  );
}

function RemoveMovie({ movieId }) {
  const dispatch = useDispatch();
  return <Button type="small" onClick={() => dispatch(removeMovie(movieId))}>Remove</Button>;
}
```

### Step 7: the overview bar and the watchlist page

```jsx
function WatchlistOverview() {
  const movieCount = useSelector(getMovieCount);
  const watchedCount = useSelector(getWatchedCount);

  if (!movieCount) return null;

  return (
    <div className="flex items-center justify-between bg-stone-800 px-4 py-4 uppercase text-stone-200">
      <p className="space-x-4 font-semibold text-stone-300">
        <span>{movieCount} movies</span>
        <span>{watchedCount} watched</span>
      </p>
      <Link to="/watchlist">Open watchlist &rarr;</Link>
    </div>
  );
}

function Watchlist() {
  const fullName = useSelector((state) => state.profile.fullName);
  const movies = useSelector(getWatchlist);
  const dispatch = useDispatch();

  if (!movies.length) return <EmptyWatchlist />;

  return (
    <div className="px-4 py-3">
      <h2 className="mt-7 text-xl font-semibold">Your watchlist, {fullName}</h2>
      <ul className="mt-3 divide-y divide-stone-200 border-b">
        {movies.map((movie) => <WatchlistItem movie={movie} key={movie.movieId} />)}
      </ul>
      <div className="mt-6 space-x-2">
        <Button to="/movie-night" type="primary">Plan a movie night</Button>
        <Button type="secondary" onClick={() => dispatch(clearWatchlist())}>Clear watchlist</Button>
      </div>
    </div>
  );
}
```

Look at how each component reads **only** what it needs, and the watchlist rules live in **one** file. This is what makes Redux code easy to maintain in a team.

## Using the store outside components

Hooks only work in components. In a React Router **action** or any plain JS file, import the store directly:

```js
import store from "../../store";
import { clearWatchlist } from "../watchlist/watchlistSlice";

export async function planMovieNightAction({ request }) {
  // ...save the movie night on the server...
  const night = await createMovieNight(plan);

  store.dispatch(clearWatchlist());   // ← dispatch directly on the store
  return redirect(`/movie-night/${night.id}`);
}
```

Use this sparingly. It skips some optimisations, but it's fine for cases like this.

## Common RTK mistakes

1. **Mutating and returning** in the same reducer: `state.x = 1; return state;` → pick one.
2. Forgetting to **export the actions** or **add the reducer to the store** → "Cannot read properties of undefined".
3. Writing `state = []` to clear an array. Reassigning the draft doesn't work! Write `state.movies = []`, or `return initialState`.
4. Putting **non-serialisable** values in state (functions, Promises, class instances, `Date` objects). Store dates as ISO strings.
5. Doing **side effects** in reducers (fetch, `Math.random()`, `Date.now()`). Use `prepare` or a thunk.
6. Selecting too much: `useSelector(state => state)` re-renders on every change.

:::try Try it yourself: an expense tracker with RTK
Create an `expenses` slice with state `{ items: [], budget: 0 }` and reducers `addExpense` (with a `prepare` that adds `id` and `date`), `removeExpense`, `editExpense`, `setBudget`. Write selectors `getTotalSpent` and `getRemaining`. Build three components (Form, List, Summary) that use only `useSelector`/`useDispatch`, with no props between them. Open Redux DevTools and time-travel through your actions.
:::

## Mini project: Movie Watchlist
Keep a list of movies to watch, tick them off, rate them and filter them, with all the state in a Redux Toolkit slice. It starts from an empty Vite project.

:::tip What you'll practise
- `configureStore` and `createSlice`
- "Mutating" reducer code that Immer makes safe
- A `prepare` callback to build the payload
- Selector functions, and the Redux DevTools
:::

### Project setup
```bash
npm create vite@latest watchlist -- --template react
cd watchlist && npm install @reduxjs/toolkit react-redux && npm run dev
```

### Project code
**src/watchlistSlice.js**
```js
import { createSlice } from "@reduxjs/toolkit";

const watchlistSlice = createSlice({
  name: "watchlist",
  initialState: { movies: [], filter: "all" },
  reducers: {
    movieAdded: {
      prepare(title) {
        return { payload: { id: crypto.randomUUID(), title, watched: false, rating: 0 } };
      },
      reducer(state, action) {
        state.movies.push(action.payload); // safe: Immer makes a copy for us
      },
    },
    movieToggled(state, action) {
      const movie = state.movies.find((m) => m.id === action.payload);
      if (movie) movie.watched = !movie.watched;
    },
    movieRated(state, action) {
      const { id, rating } = action.payload;
      const movie = state.movies.find((m) => m.id === id);
      if (movie) movie.rating = rating;
    },
    movieRemoved(state, action) {
      state.movies = state.movies.filter((m) => m.id !== action.payload);
    },
    filterChanged(state, action) {
      state.filter = action.payload;
    },
  },
});

export const { movieAdded, movieToggled, movieRated, movieRemoved, filterChanged } = watchlistSlice.actions;
export default watchlistSlice.reducer;

// Selectors
export const selectVisibleMovies = (state) => {
  const { movies, filter } = state.watchlist;
  if (filter === "watched") return movies.filter((m) => m.watched);
  if (filter === "toWatch") return movies.filter((m) => !m.watched);
  return movies;
};
export const selectCounts = (state) => ({
  total: state.watchlist.movies.length,
  watched: state.watchlist.movies.filter((m) => m.watched).length,
});
```

**src/store.js**
```js
import { configureStore } from "@reduxjs/toolkit";
import watchlistReducer from "./watchlistSlice";

export const store = configureStore({ reducer: { watchlist: watchlistReducer } });
```

**src/main.jsx**: wrap `<App />` in `<Provider store={store}>` from `react-redux`, as in any Redux app.

**src/App.jsx**
```jsx
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { filterChanged, movieAdded, movieRated, movieRemoved, movieToggled,
  selectCounts, selectVisibleMovies } from "./watchlistSlice";

export default function App() {
  const [title, setTitle] = useState("");
  const movies = useSelector(selectVisibleMovies);
  const { total, watched } = useSelector(selectCounts);
  const filter = useSelector((s) => s.watchlist.filter);
  const dispatch = useDispatch();

  function handleSubmit(e) {
    e.preventDefault();
    if (title.trim()) dispatch(movieAdded(title.trim()));
    setTitle("");
  }

  return (
    <div style={{ maxWidth: 520, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>🎬 Watchlist</h1>
      <form onSubmit={handleSubmit}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Movie title…" />
        <button>Add</button>
      </form>
      <p>{watched} of {total} watched</p>
      <select value={filter} onChange={(e) => dispatch(filterChanged(e.target.value))}>
        <option value="all">All</option>
        <option value="toWatch">To watch</option>
        <option value="watched">Watched</option>
      </select>
      <ul>
        {movies.map((m) => (
          <li key={m.id}>
            <input type="checkbox" checked={m.watched} onChange={() => dispatch(movieToggled(m.id))} />
            {m.title}{" "}
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => dispatch(movieRated({ id: m.id, rating: n }))}>
                {n <= m.rating ? "★" : "☆"}
              </button>
            ))}
            <button onClick={() => dispatch(movieRemoved(m.id))}>✕</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### How the project works
- `createSlice` writes the action types and action creators for you: `movieToggled(id)` returns `{ type: "watchlist/movieToggled", payload: id }`.
- Inside slice reducers you can write `movie.watched = !movie.watched`. Immer turns it into a safe copy.
- The `prepare` callback builds the full movie object, so the component only passes a title.
- Selectors keep "how to read the state" in one file. Open the Redux DevTools extension to see every action and the state after it.

:::try Stretch goals
- Save the watchlist in `localStorage` with `store.subscribe` and load it as `preloadedState`.
- Add a "sort by rating" option to `selectVisibleMovies`.
- Add a second slice, `settings`, with a dark-mode toggle.
:::

:::quiz
Q: Why can you write `movie.groupSize++` inside a createSlice reducer?
- RTK reducers are allowed to mutate state
- *Immer turns your changes on a draft into a new immutable state
- Because groupSize is a number
> The original state is never mutated; Immer produces a new object.

Q: `createSlice({ name: "watchlist", reducers: { addMovie(...) {} } })` — what is the type of the action `addMovie(x)` creates?
- "addMovie"
- *"watchlist/addMovie"
- "ADD_MOVIE"
> Action types are generated as `"sliceName/reducerName"`.

Q: How do you make an action creator accept two arguments, like `createProfile(fullName, genre)`?
- You can't
- *Use a `prepare` function that returns `{ payload: {...} }`
- Pass an array
> prepare(fullName, genre) { return { payload: { fullName, genre } }; }

Q: How do you clear the movies array correctly inside a reducer?
- `state = []`
- *`state.movies = []`
- `state.movies.length = 0; return state;`
> Reassigning the `state` variable itself does nothing. Change a property on the draft, or return a new object.
:::

:::remember
- RTK = the official way to write Redux. Less code, same ideas.
- `createSlice` → reducer + action creators (`"name/reducer"` types).
- Immer lets you "mutate" drafts safely, **only** inside slice reducers.
- `configureStore` → combines reducers + thunks + DevTools.
- Keep selectors in the slice file; select the smallest piece of state.
- Mutate **or** return, never both. Use `prepare` for multiple args or generated values.
:::
