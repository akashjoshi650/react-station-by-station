# Start Here

:::learn
- How this guide is organised, and how to get the most out of it
- What React actually is, in one minute
- The small, self-contained project at the end of every station
:::

Welcome! This guide follows **The Ultimate React Course** by Jonas Schmedtmann, step by step. It's written for **beginners**: if a word sounds scary, it gets explained the first time it shows up. You don't need a computer science degree. You need curiosity and a code editor.

## How every chapter works

Each chapter is a station on the map. At every station you'll find the same things:

- **"Think of it like…" boxes** that explain an idea with something from everyday life.
- **Small code examples**, built up one step at a time. Every code block has a **Copy** button.
- **Live demos** you can click right inside the page, so you can *see* what React is doing.
- **"Try it yourself" exercises** to do in your own editor.
- **A mini project** near the end: a small app built from scratch that uses only that station's topic.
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

## The mini projects you'll build

Every station ends with its **own small project** that you build from an empty folder. Nothing carries over from one station to the next, so you never have to remember where a big app was left last time: open any station, read it, build its mini project, done. Each one is small enough to finish in one sitting, and focused on that station's topic only.

| Station | Mini project |
|---|---|
| 1. [JavaScript You Need for React](#javascript) | Class Marks Report |
| 2. [Your First React App](#first-app) | Team Profile Cards |
| 3. [State: Giving Components a Memory](#state) | Flashcards |
| 4. [Forms, Lifting State and Derived State](#forms) | Expense Tracker |
| 5. [Thinking in React and Reusable Components](#thinking-in-react) | A Reusable Accordion |
| 6. [How React Works Behind the Scenes](#how-react-works) | The Render Lab |
| 7. [useEffect and Fetching Data](#useeffect) | GitHub Profile Finder |
| 8. [The Hooks Toolbox: Every Hook Explained](#hooks-toolbox) | Focus Timer (Pomodoro) |
| 9. [useReducer: From Zero to Hero](#usereducer) | Task Board |
| 10. [React Router: Pages Without Page Reloads](#router) | Recipe Book |
| 11. [The Context API: Sharing Data Without Prop Drilling](#context) | Toast Notifications |
| 12. [Performance: Making Apps Fast](#performance) | Fast Song Search |
| 13. [Redux, Part 1: The Big Idea](#redux-basics) | Live Poll |
| 14. [Redux, Part 2: Redux Toolkit, Step by Step](#redux-toolkit) | Movie Watchlist |
| 15. [Redux, Part 3: Async Redux (Thunks and RTK Query)](#async-redux) | User Directory |
| 16. [Redux, Part 4: Choosing Tools and Best Practices](#choosing-tools) | Notes App with the Right State in the Right Place |
| 17. [Professional React: Planning and Tailwind CSS](#tailwind) | Responsive Product Page |
| 18. [Styled Components, Supabase and Auth](#wild-oasis) | Pet Adoption Board with Login |
| 19. [React Query: Managing Server Data](#react-query) | Reading List |
| 20. [Advanced React Patterns](#patterns) | A Compound Modal and a Render-Prop List |
| 21. [Next.js with the App Router](#next-js) | Mini Blog with the App Router |
| 22. [React Server Components (RSC): Server and Client Together](#rsc) | Café Menu |
| 23. [Next.js: Data, Server Actions and Auth](#server-actions) | Guestbook with Server Actions |
| 24. [Caching in Next.js: What to Remember, and for How Long](#caching) | Stationery Shop |
| 25. [TypeScript with React](#typescript) | Typed Shopping List |
| 26. [Forms Done Right: React Hook Form and Zod](#forms-and-zod) | Sign-up Form That Validates Itself |
| 27. [Testing React Apps](#testing) | Test a Todo App |
| 28. [Modern React: React 19, Suspense and the Compiler](#react-19) | Comment Box with React 19 Features |
| 29. [Clean Code, Accessibility and Security](#clean-and-safe-code) | An Accessible, Safe Photo Gallery |
| 30. [Tools, Git and Deployment](#tools-and-deploy) | Ship a Tiny App, the Professional Way |
| 32. [Server or useEffect? Where Should Data Fetching Live?](#server-or-useeffect) | Same Data, Two Ways |

## A study plan that works

1. **Watch, then code along once.** Don't just watch: type the code yourself.
2. **Read the matching chapter here** to make sure the *why* is clear.
3. **Build the station's mini project**, then rebuild it from memory the next day. Look things up only when stuck.
4. **Keep a "bugs I fixed" file.** For each bug, write what went wrong and why. It's gold for interviews.
5. **Combine a few mini projects into one app of your own** once you reach the "Real apps" line. Recruiters love seeing something you designed yourself.

:::tip Don't rush the middle chapters
Chapters on **state, useEffect, useReducer and Redux** are where most beginners get stuck. They're also what interviewers ask about most. Take your time there, and use the live demos.
:::

:::remember
- React keeps the screen in sync with your data. You change data; React changes the page.
- Each chapter: analogy → small steps → demo → exercise → quiz.
- Every station has its own mini project. Build it, then rebuild it from memory. That's how it sticks.
:::
