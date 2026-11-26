# Start Here

:::learn
- How this guide is organised, and how to get the most out of it
- What React actually is, in one minute
- The 12 projects from the course, and what each one teaches
:::

Welcome! This guide follows **The Ultimate React Course** by Jonas Schmedtmann, step by step. It's written for **beginners**: if a word sounds scary, it gets explained the first time it shows up. You don't need a computer science degree. You need curiosity and a code editor.

## How every chapter works

Each chapter is a station on the map. At every station you'll find the same things:

- **"Think of it like…" boxes** that explain an idea with something from everyday life.
- **Small code examples**, built up one step at a time. Every code block has a **Copy** button.
- **Live demos** you can click right inside the page, so you can *see* what React is doing.
- **"Try it yourself" exercises** to do in your own editor.
- **A short quiz** at the end. Click an answer to check yourself.
- **A "Remember" list**: the 4–6 things to keep from the chapter.

When you finish a chapter, press **Mark as done** at the bottom. Your progress shows on the map on the home page (it's saved in this browser only).

## React in one minute

Imagine a scoreboard at a cricket match. When a batter hits a four, someone has to update the runs, the balls faced, the run rate… If they update things by hand, one at a time, sooner or later something will be wrong.

Now imagine a magic scoreboard: you just tell it **"the score is now 145 for 3"**, and it works out by itself which numbers on the board need to change.

**That magic scoreboard is React.** You describe *what* the screen should show for your data, and React figures out *how* to update the page.

:::analogy Think of it like a magic scoreboard
In plain JavaScript you change the page by hand (find this element, change its text, add a class…). In React you only change the **data**, and React updates the page to match. This idea is written as **UI = f(state)**: the user interface is a function of your data.
:::

## The projects you'll build

| Project | What it teaches you |
|---|---|
| Pizza Menu | Components, JSX, props, lists, showing things conditionally |
| Steps | `useState`, clicking buttons, updating state |
| Far Away (packing list) | Forms, lifting state up, derived state |
| Eat-'N-Split | Thinking in React: where should state live? |
| Star Rating | Building a reusable component |
| usePopcorn | `useEffect`, fetching data, `useRef`, custom hooks |
| React Quiz | `useReducer`, then the Context API |
| WorldWise | React Router, Context + reducer, performance |
| Bank Account | Redux and Redux Toolkit |
| Fast React Pizza | Router data loading, Redux Toolkit, Tailwind CSS |
| The Wild Oasis | React Query, Supabase, styled-components, advanced patterns |
| The Wild Oasis website | Next.js, Server Components, Server Actions |

## A study plan that works

1. **Watch, then code along once.** Don't just watch: type the code yourself.
2. **Read the matching chapter here** to make sure the *why* is clear.
3. **Rebuild the project from memory** the next day. Look things up only when stuck.
4. **Keep a "bugs I fixed" file.** For each bug, write what went wrong and why. It's gold for interviews.
5. **Build one project of your own** after the Wild Oasis section. Recruiters love seeing something you designed yourself.

:::tip Don't rush the middle chapters
Chapters on **state, useEffect, useReducer and Redux** are where most beginners get stuck. They're also what interviewers ask about most. Take your time there, and use the live demos.
:::

:::remember
- React keeps the screen in sync with your data. You change data; React changes the page.
- Each chapter: analogy → small steps → demo → exercise → quiz.
- Code along, then rebuild from memory. That's how it sticks.
:::
