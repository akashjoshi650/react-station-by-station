# Your First React App

:::learn
- What components are, and why React is built from them
- How to write JSX (React's HTML-like syntax)
- How to pass data with props, show lists, and show things only sometimes
- Build a mini project from scratch: Team Profile Cards
:::

## Setting up a project

We'll use **Vite**, a fast tool that creates and runs React projects. Our example for this station is a small **team page**: a card for each person on a team. Open a terminal:

```bash
npm create vite@latest team-cards -- --template react
cd team-cards
npm install
npm run dev
```

Open the link it prints (usually `http://localhost:5173`) and you have a running React app.

```text
team-cards/
├── index.html        ← the ONE html page of the app
├── package.json      ← list of libraries
└── src/
    ├── main.jsx      ← starts React and puts <App /> on the page
    ├── App.jsx       ← your main component
    └── index.css
```

```jsx
// src/main.jsx — this is the starting point
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

:::tip Why do my console.logs show twice?
`StrictMode` runs your components twice while you develop, to catch bugs early. It doesn't happen in the real (production) app. Nothing is wrong!
:::

## Components: the LEGO bricks of React

A **component** is a piece of the screen with its own look and logic: a button, a header, a profile card. Big apps are just many small components put together.

:::analogy Think of it like LEGO
You don't build a LEGO castle from one giant block. You build small pieces (walls, towers, doors) and snap them together. And you can reuse the same door piece five times.
:::

In code, a component is simply **a JavaScript function that returns what should appear on screen**:

```jsx
function ProfileCard() {
  return (
    <div className="card">
      <img src="team/asha.jpg" alt="Asha Verma smiling" />
      <h3>Asha Verma</h3>
      <p>Frontend developer · React, CSS</p>
    </div>
  );
}

export default function App() {
  return (
    <div className="container">
      <Header />
      <TeamList />
      <Footer />
    </div>
  );
}
```

Three rules for components:

1. The name **starts with a capital letter**: `ProfileCard`, not `profileCard`.
2. It returns **one parent element**. Wrap several things in a `<div>` or an empty `<>...</>`.
3. Use it like an HTML tag: `<ProfileCard />`.

Components inside components make a **component tree**:

[[fig:component-tree|The team page as a tree. App is the root; it contains Header, TeamList and Footer.]]

## JSX: HTML inside JavaScript

That HTML-looking code is called **JSX**. It looks like HTML, but it's really JavaScript underneath. A tool turns every tag into a function call that creates an object describing the screen.

A few differences from normal HTML:

| In HTML | In JSX | Why |
|---|---|---|
| `class="box"` | `className="box"` | `class` is a reserved word in JavaScript |
| `for="email"` | `htmlFor="email"` | same reason |
| `onclick="..."` | `onClick={handleClick}` | camelCase, and you pass a function |
| `style="color: red"` | `style={{ color: "red" }}` | style is an object |
| `<img>` | `<img />` | every tag must be closed |

### Curly braces `{}` = "JavaScript goes here"

```jsx
const name = "Asha";
const experience = 4;

<h3>{name}</h3>
<p>Joined in {2026 - experience}</p>
<p>{experience > 5 ? "Senior" : "Junior"}</p>
```

You can put any **expression** (something that produces a value) inside `{}`. You can't put **statements** like `if`, `for` or `const`.

## Props: sending data to a component

Right now `ProfileCard` always shows Asha. To make it reusable, we pass data **into** it with **props** (short for properties).

:::analogy Think of props like a parcel
The parent packs a parcel (`name="Ravi Kumar"`, `experience={6}`) and sends it to the child. The child opens the parcel and uses what's inside, but it's **not allowed to change** what's in the parcel. Only the sender can send a different one.
:::

```jsx
function TeamList() {
  return (
    <main>
      <ProfileCard name="Ravi Kumar" role="Backend developer" experience={6} />
      <ProfileCard name="Meera Iyer" role="Designer" experience={2} onLeave />
    </main>
  );
}

function ProfileCard({ name, role, experience, onLeave }) {
  return (
    <li className={onLeave ? "card away" : "card"}>
      <h3>{name}</h3>
      <p>{role}</p>
      <span>{onLeave ? "ON LEAVE" : `${experience} years here`}</span>
    </li>
  );
}
```

- Text goes in quotes: `name="Ravi Kumar"`.
- Everything else goes in curly braces: `experience={6}`, `skills={["Node", "SQL"]}`, `onClick={handleClick}`.
- Writing just `onLeave` means `onLeave={true}`.

:::key Data flows one way: down
Props go from **parent to child**, never the other way. To find out where a value comes from, look **up** the tree. This "one-way data flow" makes React apps predictable.
:::

## Showing lists with map

Real data comes in arrays. Use `map` to turn each item into JSX:

```jsx
const teamData = [
  { id: 1, name: "Asha Verma", role: "Frontend developer", onLeave: false },
  { id: 2, name: "Ravi Kumar", role: "Backend developer", onLeave: false },
  { id: 3, name: "Meera Iyer", role: "Designer", onLeave: true },
];

function TeamList() {
  return (
    <ul className="team">
      {teamData.map((person) => (
        <ProfileCard key={person.id} person={person} />
      ))}
    </ul>
  );
}
```

Every item in a list needs a **`key`**: a unique, stable ID. React uses it to tell the items apart when the list changes.

:::warn Avoid using the index as key
`key={index}` breaks when items are added, removed or reordered, because the indexes shift and React mixes up which item is which. Use a real ID from your data.
:::

## Showing things only sometimes

```jsx
// 1. && : show it, or show nothing
{isOnline && <p>We're online until 18:00!</p>}

// 2. Ternary : show A or B
{team.length > 0 ? <TeamList /> : <p>No team members yet.</p>}

// 3. Early return : the whole component changes
function ProfileCard({ person }) {
  if (person.onLeave) return null;     // null = show nothing
  return <li>{person.name}</li>;
}
```

## Fragments

Need to return two elements but don't want an extra `<div>`? Use a fragment:

```jsx
return (
  <>
    <h2>Our team</h2>
    <p>Small team, big ideas.</p>
  </>
);
```

## Ways to style components

| Way | Example | Good for |
|---|---|---|
| Inline style | `style={{ fontSize: 24 }}` | quick tests |
| Plain CSS file | `import "./index.css"` | small apps, global styles |
| CSS Modules | `import styles from "./Nav.module.css"` | styles scoped to one component |
| Tailwind CSS | `className="px-4 py-2 bg-yellow-400"` | fast styling with utility classes |
| styled-components | ``const Button = styled.button`...` `` | styles that change with props |

:::try Try it yourself: a playlist
Build `Header`, `Playlist`, `Song` and `Footer`. Show the songs from a `songData` array (`{ id, title, artist, minutes, available }`). Grey out songs that aren't available. In the footer, show "Good morning" or "Good evening" based on the current hour (`new Date().getHours()`).
:::

## Mini project: Team Profile Cards
A one-page "Meet the team" app built from components. It starts from an empty Vite project, so you don't need anything from earlier chapters.

:::tip What you'll practise
- Splitting a page into components (`App`, `Header`, `TeamList`, `ProfileCard`)
- Passing data with props and destructuring them
- Rendering a list with `map` and a `key`
- Showing things only sometimes with `&&` and the ternary
:::

### Project setup
```bash
npm create vite@latest team-cards -- --template react
cd team-cards
npm install
npm run dev
```
Delete everything inside `src/App.jsx` and `src/App.css`, then add the code below.

### Project code
**src/App.jsx**
```jsx
import "./App.css";

const team = [
  { id: 1, name: "Asha Verma", role: "Frontend developer", skills: ["React", "CSS"], available: true },
  { id: 2, name: "Ravi Kumar", role: "Backend developer", skills: ["Node", "SQL"], available: false },
  { id: 3, name: "Meera Iyer", role: "Designer", skills: ["Figma"], available: true },
];

export default function App() {
  return (
    <div className="app">
      <Header count={team.length} />
      <TeamList people={team} />
      <Footer />
    </div>
  );
}

function Header({ count }) {
  return (
    <header>
      <h1>Meet the team</h1>
      <p>{count} people building cool things</p>
    </header>
  );
}

function TeamList({ people }) {
  if (people.length === 0) return <p>No one here yet.</p>;

  return (
    <ul className="grid">
      {people.map((person) => (
        <ProfileCard key={person.id} person={person} />
      ))}
    </ul>
  );
}

function ProfileCard({ person }) {
  const { name, role, skills, available } = person;
  const initials = name.split(" ").map((w) => w[0]).join("");

  return (
    <li className={available ? "card" : "card away"}>
      <div className="avatar">{initials}</div>
      <h2>{name}</h2>
      <p>{role}</p>
      <p className="skills">{skills.join(" · ")}</p>
      {available ? <span className="badge">Available</span> : <span className="badge off">On leave</span>}
    </li>
  );
}

function Footer() {
  const hour = new Date().getHours();
  const isOpen = hour >= 9 && hour < 18;
  return <footer>{isOpen && <p>We're online now. Say hi!</p>}</footer>;
}
```

**src/App.css**
```css
.app { max-width: 900px; margin: 0 auto; padding: 24px; font-family: system-ui; }
.grid { list-style: none; padding: 0; display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
.card { border: 1px solid #ddd; border-radius: 12px; padding: 16px; text-align: center; }
.card.away { opacity: 0.6; }
.avatar { width: 56px; height: 56px; margin: 0 auto; border-radius: 50%; background: #0a5cff; color: white; display: grid; place-items: center; font-weight: 700; }
.skills { color: #666; font-size: 14px; }
.badge { background: #00a05a; color: white; border-radius: 99px; padding: 2px 10px; font-size: 12px; }
.badge.off { background: #999; }
```

### How the project works
- `App` holds the data and passes it **down** as props: `TeamList` gets `people`, each `ProfileCard` gets one `person`.
- `people.map(...)` turns an array of objects into an array of cards. The `key` lets React tell the cards apart.
- `available ? ... : ...` picks one of two badges; `isOpen && ...` shows the footer message only during office hours.
- The early `return` in `TeamList` shows a message when the list is empty.

:::try Stretch goals
- Add an `email` to each person and show a "Contact" link only when the email exists.
- Make a `SkillTag` component and render each skill as its own coloured tag.
- Sort the list so available people come first (sort a **copy**: `[...people].sort(...)`).
:::

:::quiz
Q: Which of these is a valid component name?
- profileCard
- *ProfileCard
- profile-card
> Component names must start with a capital letter, so React can tell them apart from normal HTML tags like `div`.

Q: Can a child component change its own props?
- Yes, with `props.name = "new"`
- *No, props are read-only for the child
- Only if they are numbers
> Props belong to the parent. A child that needs data to change uses state, or asks the parent to change it.

Q: Why does each item in a list need a `key`?
- To style it with CSS
- *So React can tell list items apart between renders
- It's needed for accessibility
> Keys let React match old and new items, so it updates, adds and removes the right ones.
:::

:::remember
- A component is a function that returns JSX. Capital letter, one parent element.
- JSX is JavaScript: `className`, `{}` for values, close every tag.
- Props pass data down, like a parcel. Children can't change them.
- Lists: `array.map(item => <Item key={item.id} />)`.
- Conditional: `&&`, ternary `? :`, or an early `return null`.
:::
