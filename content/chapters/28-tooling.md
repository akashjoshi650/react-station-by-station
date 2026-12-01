# Tools, Git and Deployment

:::learn
- Setting up a professional React project: Vite vs Next.js, ESLint, Prettier, path aliases, environment variables
- Debugging like a pro: React DevTools, the Network tab, breakpoints
- Git and GitHub the way teams use them: branches, commits, pull requests
- Automatic checks with Husky and GitHub Actions
- Deploying a Vite app and a Next.js app, with a custom domain
- Build a mini project from scratch: Ship a Tiny App, the Professional Way
:::

## Choosing how to start a project

| Choose | When |
|---|---|
| **Vite** (`npm create vite@latest`) | A single-page app: dashboards, tools, apps behind a login, learning projects |
| **Next.js** (`npx create-next-app@latest`) | Public websites that need SEO and fast first load, full-stack apps, Server Components |
| **React Router framework mode** | Similar goals to Next.js, if your team prefers React Router |
| ~~Create React App~~ | Deprecated: don't use it for new projects |

### npm, pnpm, yarn

All three install packages from the same registry. `npm` comes with Node. Many teams use **pnpm** because it's faster and uses less disk space. Commands are nearly identical (`pnpm install`, `pnpm dev`). Use whatever the project already uses (look for `package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`), and **commit the lock file**.

### Versions in package.json

```json
"react": "^19.2.0"
```

`^` means "any version that's compatible", i.e. the same **major** number (19.x.x). Version numbers are `MAJOR.MINOR.PATCH`: a major bump may break things; minor adds features; patch fixes bugs.

## ESLint: catching mistakes as you type

ESLint reads your code and warns about bugs and bad patterns. Vite and Next.js templates include it. The two React rules you must have:

- **`react-hooks/rules-of-hooks`**: hooks only at the top level.
- **`react-hooks/exhaustive-deps`**: missing dependencies in `useEffect`/`useMemo`/`useCallback`.

```js
// eslint.config.js (the modern "flat config", as in the Vite template)
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import jsxA11y from "eslint-plugin-jsx-a11y";

export default [
  { ignores: ["dist"] },
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: { ecmaVersion: "latest", globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh, "jsx-a11y": jsxA11y },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,
      "no-unused-vars": "warn",
    },
  },
];
```

Install the **ESLint** extension in VS Code to see warnings inline. Run `npm run lint` to check the whole project.

:::warn Don't silence exhaustive-deps
When `react-hooks/exhaustive-deps` complains, the fix is almost never `// eslint-disable-next-line`. It's telling you about a real stale-value bug. Add the dependency, move the function inside the effect, or use `useCallback`.
:::

## Prettier: never argue about formatting again

Prettier formats your code automatically: indentation, quotes, line breaks. Teams use it so every file looks the same.

```bash
npm install -D prettier prettier-plugin-tailwindcss
```

```json
// .prettierrc
{ "semi": true, "singleQuote": false, "printWidth": 100, "plugins": ["prettier-plugin-tailwindcss"] }
```

In VS Code: install the **Prettier** extension, then turn on **Format On Save**.

## Useful VS Code setup

| Extension | Why |
|---|---|
| ESLint, Prettier | Errors and formatting |
| ES7+ React snippets | Type `rfc` → a component skeleton |
| Tailwind CSS IntelliSense | Class autocomplete |
| vscode-styled-components | CSS highlighting in styled-components |
| Error Lens | Shows errors right on the line |
| GitLens | See who changed each line and why |
| Pretty TypeScript Errors | Readable TS errors |

## Path aliases: no more `../../../`

```js
// vite.config.js
import path from "node:path";
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
```

```json
// jsconfig.json (or tsconfig.json) so the editor understands it too
{ "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["src/*"] } } }
```

```js
import Button from "@/ui/Button";       // instead of "../../../ui/Button"
```

Next.js sets up `@/` for you.

## Environment variables

```bash
# .env                 shared defaults (no secrets)
# .env.local           your machine's values and secrets — NEVER commit
# .env.production      values for production builds
VITE_API_URL=https://api.example.com
```

```js
const url = import.meta.env.VITE_API_URL;    // Vite: only VITE_ variables reach your code
const mode = import.meta.env.MODE;           // "development" or "production"
```

Restart the dev server after changing `.env` files. On your hosting provider, set the same variables in its dashboard.

## Debugging like a pro

When something doesn't work, go through these in order:

1. **Read the error message**, all of it, including the file and line. Most errors tell you exactly what's wrong.
2. **Console**: `console.log` the values you *think* you have. (`console.table(arrayOfObjects)` is great for lists.)
3. **React DevTools → Components**: click a component to see its current props, state and hooks. You can even edit state live.
4. **React DevTools → Profiler**: which components rendered, why, and how long it took.
5. **Network tab**: did the request go out? What URL, status code, and response? (Most "the data doesn't show" bugs are here: 401, 404, CORS, wrong URL.)
6. **Breakpoints**: put `debugger;` in your code (or click a line number in the Sources tab). The browser pauses there, and you can inspect every variable and step through line by line.
7. **Redux DevTools / React Query DevTools** for store and cache problems.
8. **Explain the problem out loud** (rubber-duck debugging), or write a tiny version that reproduces it.

:::tip Search smart
Copy the **exact** error message (without your file names) into a search engine or the docs. Include the library and version: "React Query v5 invalidateQueries not refetching".
:::

## Git and GitHub, the team way

:::analogy Think of Git as save points in a video game
Every commit is a save point you can go back to. A branch is a parallel save slot where you can try something risky without touching your main game. A pull request is asking a friend to check your run before it becomes the official save.
:::

### The everyday commands

```bash
git status                       # what changed?
git add .                        # stage all changes
git commit -m "feat(cart): add quantity buttons"
git push                         # send commits to GitHub
git pull                         # get teammates' changes

git switch -c feature/cart-quantity   # create and switch to a new branch
git switch main                       # go back to main
git log --oneline                     # history
git diff                              # what exactly changed?
git restore src/App.jsx               # throw away uncommitted changes in a file
```

### The feature-branch workflow

1. `main` always works and is what's deployed.
2. For each task, create a branch: `feature/booking-filter`, `fix/cart-total`.
3. Commit small, logical steps with clear messages.
4. Push the branch and open a **pull request (PR)** on GitHub.
5. Automatic checks run (lint, tests, build); a teammate **reviews** the code.
6. Fix the feedback, then **merge** into `main`. The app deploys automatically.

### Good commit messages

Many teams use **Conventional Commits**: `type(scope): what changed`.

| Type | For |
|---|---|
| `feat` | A new feature: `feat(auth): add Google login` |
| `fix` | A bug fix: `fix(cart): correct total for priority orders` |
| `refactor` | Code change without behaviour change |
| `style` | Formatting only |
| `test` | Adding or fixing tests |
| `docs` | README and docs |
| `chore` | Tooling, dependencies |

### A good pull request

- A clear title and a short description: **what** changed and **why**.
- Screenshots or a short video for UI changes.
- Small: under ~400 lines changed is much easier to review.
- Self-review your own diff before asking others.

### .gitignore

```text
node_modules
dist
.next
.env*.local
.DS_Store
coverage
```

## Automatic checks before every commit: Husky + lint-staged

```bash
npm install -D husky lint-staged
npx husky init
```

```json
// package.json
"lint-staged": {
  "*.{js,jsx,ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.{css,md,json}": ["prettier --write"]
}
```

```bash
# .husky/pre-commit
npx lint-staged
```

Now every commit is automatically linted and formatted.

## Continuous Integration with GitHub Actions

CI runs your checks on GitHub for **every push and pull request**, so broken code can't sneak into `main`.

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run test:run
      - run: npm run build
```

A green tick on your PR = lint, tests and build all passed.

## Deploying

### A Vite app (Netlify or Vercel)

```bash
npm run build          # creates the dist/ folder: plain HTML, CSS and JS
npm run preview        # test the production build locally
```

1. Push to GitHub.
2. On **Netlify** or **Vercel**: "Add new project" → pick the repo. Build command `npm run build`, output folder `dist`.
3. Add your environment variables in the dashboard.
4. **Single-page app redirects**: when someone opens `/cabins` directly, the server must still send `index.html` (React Router handles the rest). Otherwise they get a 404.

```text
# Netlify: public/_redirects
/*    /index.html   200
```

```json
// Vercel: vercel.json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### A Next.js app (Vercel)

Vercel is made by the Next.js team, so it works with zero config: import the repo, add environment variables, deploy. Every pull request gets its own **preview URL** to share with reviewers.

### Custom domain

Buy a domain (from any registrar), then in Vercel/Netlify **Domains → Add**, and follow the DNS instructions (usually an `A` or `CNAME` record). HTTPS is set up automatically.

### After deploying

- Open the live site on your **phone**.
- Check the browser console for errors.
- Test login and any third-party redirects (OAuth redirect URLs must include the production domain).
- Run Lighthouse on the live URL.
- Add the link to your GitHub README and your CV.

## A great README

```markdown
# The Wild Oasis — Hotel Management Dashboard

Internal app for a boutique hotel to manage cabins, bookings and check-ins.

**Live demo:** https://the-wild-oasis.vercel.app (test login: test@example.com / test1234)

![Dashboard screenshot](./screenshot.png)

## Features
- Authentication with protected routes
- Cabins CRUD with image upload
- Bookings with filtering, sorting and server-side pagination
- Check-in / check-out flow
- Dashboard with sales and occupancy charts
- Dark mode

## Tech stack
React, React Router, React Query, styled-components, React Hook Form, Supabase, Recharts

## Run locally
npm install
cp .env.example .env.local   # add your Supabase keys
npm run dev

## What I learned
Server state vs UI state, compound components, optimistic updates…
```

:::try Try it yourself
1. Add ESLint (with the hooks and a11y plugins) and Prettier to one of your projects; fix every warning.
2. Add Husky + lint-staged and a GitHub Actions CI workflow.
3. Deploy the project, set up SPA redirects, and test a deep link like `/cabins/1` in a new tab.
4. Write a README like the example, with a screenshot and a demo login.
:::

## Mini project: Ship a Tiny App, the Professional Way
Take a tiny "Quote of the Day" app from an empty folder to a live URL: linting, formatting, Git, an environment variable, automatic checks on every push, and deployment. The app itself is small on purpose; the tooling is the project.

:::tip What you'll practise
- ESLint and Prettier working together
- Git: commits, a branch and a pull request
- Environment variables with Vite (`VITE_` prefix)
- A GitHub Actions workflow that lints and builds every push
- Deploying to Vercel or Netlify
:::

### Project setup
```bash
npm create vite@latest quote-of-the-day -- --template react
cd quote-of-the-day
npm install
npm install -D prettier eslint-config-prettier
git init && git add . && git commit -m "Start project"
```
Add `"format": "prettier --write ."` to the `scripts` in **package.json**, and create **.env.local** (Vite reads it automatically; Git ignores it):
```bash
VITE_APP_NAME=Quote of the Day
```

### Project code
**src/App.jsx**
```jsx
import { useEffect, useState } from "react";

const quotes = [
  "Simplicity is prerequisite for reliability.",
  "First, solve the problem. Then, write the code.",
  "Make it work, make it right, make it fast.",
];

export default function App() {
  const [index, setIndex] = useState(() => new Date().getDate() % quotes.length);

  useEffect(() => {
    document.title = import.meta.env.VITE_APP_NAME;
  }, []);

  return (
    <main style={{ maxWidth: 520, margin: "80px auto", fontFamily: "system-ui", textAlign: "center" }}>
      <h1>{import.meta.env.VITE_APP_NAME}</h1>
      <blockquote style={{ fontSize: 24 }}>“{quotes[index]}”</blockquote>
      <button onClick={() => setIndex((i) => (i + 1) % quotes.length)}>Another one</button>
      <p><small>Mode: {import.meta.env.MODE}</small></p>
    </main>
  );
}
```

**.github/workflows/ci.yml**
```yaml
name: CI
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npx prettier --check .
      - run: npm run build
        env:
          VITE_APP_NAME: Quote of the Day
```

### Ship it, step by step
1. Run `npm run format`, then `npm run lint` and fix anything it reports.
2. Create an empty repo on GitHub, then `git remote add origin <url>` and `git push -u origin main`. Open the **Actions** tab and watch the CI run go green.
3. Make a branch: `git switch -c more-quotes`, add two quotes, commit, push, and open a **pull request**. CI runs on it before you merge.
4. On vercel.com (or netlify.com), import the repo. Add `VITE_APP_NAME` under **Environment Variables**, deploy, and open your live URL.
5. Merge the pull request. The site redeploys by itself.

### How the project works
- ESLint catches bugs (like a missing effect dependency); Prettier only fixes formatting; `eslint-config-prettier` stops them arguing.
- Only variables starting with `VITE_` reach the browser, and they're **visible to anyone**, so never put secret keys there.
- The CI workflow is your safety net: a broken build can't sneak into `main` unnoticed.

:::try Stretch goals
- Add a Husky pre-commit hook that runs `npm run lint`.
- Add the Vitest tests from the Testing station to the CI workflow.
- Add a custom domain or a status badge for the workflow to your README.
:::

:::quiz
Q: A deployed React Router app shows 404 when you refresh on /cabins. Why?
- React Router is broken
- *The server doesn't know /cabins; add a rewrite so every path serves index.html
- The build failed
> SPAs need the host to send index.html for every route.

Q: Which ESLint rule warns about missing useEffect dependencies?
- no-unused-vars
- *react-hooks/exhaustive-deps
- jsx-a11y/alt-text
> Treat its warnings as real bugs.

Q: What does CI (e.g. GitHub Actions) do?
- Deploys only
- *Runs lint, tests and build automatically on every push/PR
- Writes tests for you
> It stops broken code reaching main.

Q: Which file should never be committed?
- package-lock.json
- *.env.local
- README.md
> It holds your machine's secrets. Commit the lock file, ignore local env files.
:::

:::remember
- Vite for SPAs, Next.js for SEO/full-stack. Commit the lock file.
- ESLint (with react-hooks and jsx-a11y) + Prettier + format on save. Never silence exhaustive-deps.
- Debug in order: error message → console → React DevTools → Network tab → breakpoints.
- Git: feature branches, small clear commits, pull requests with review.
- Husky for local checks, GitHub Actions for CI.
- Deploy on Vercel/Netlify; add SPA rewrites; set env vars; write a great README.
:::
