# React Router: Pages Without Page Reloads

:::learn
- What a single-page application (SPA) is
- How to create pages, links and nested layouts with React Router
- How to keep state in the URL with params and query strings
- How the modern "data router" loads data before a page shows
- Build a mini project from scratch: Recipe Book
:::

## What's a single-page app?

A normal website loads a **new HTML page** for every link you click: the screen goes white, then the new page appears. A **single-page application** loads **one** page. When you click a link, JavaScript swaps the content and changes the URL. No reload, so it feels instant, like a mobile app.

:::analogy Think of a TV with channels
A normal website is like walking to a different room for every TV show. An SPA is one TV: you press a button, the channel changes, and you never leave the sofa.
:::

```bash
npm install react-router-dom
```

## Your first routes

```jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="product" element={<Product />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="*" element={<PageNotFound />} />   {/* anything else */}
      </Routes>
    </BrowserRouter>
  );
}
```

Each `Route` says: **"when the URL is this path, show this component."**

## Linking between pages

```jsx
import { Link, NavLink } from "react-router-dom";

<Link to="/pricing">See pricing</Link>

// NavLink adds class="active" to the link of the current page — perfect for menus
<nav>
  <NavLink to="/">Home</NavLink>
  <NavLink to="/product">Product</NavLink>
  <NavLink to="/pricing">Pricing</NavLink>
</nav>
```

:::warn Don't use <a href> for your own pages
A plain `<a href="/pricing">` reloads the whole website and wipes all your state. Use `<Link>` for pages inside your app.
:::

## Nested routes and Outlet

Our example for this station is a **recipe book**. Its `/app` page has a sidebar that always shows, and inside it the content changes: the list of recipes, the list of cuisines, or a form to add a recipe.

[[fig:router|How the URL maps to nested components, params and query strings.]]

```jsx
<Routes>
  <Route index element={<Homepage />} />
  <Route path="app" element={<AppLayout />}>
    <Route index element={<Navigate replace to="recipes" />} />
    <Route path="recipes" element={<RecipeList />} />
    <Route path="recipes/:id" element={<Recipe />} />
    <Route path="cuisines" element={<CuisineList />} />
    <Route path="new" element={<NewRecipeForm />} />
  </Route>
</Routes>
```

The parent decides **where** the child appears using `<Outlet />`:

```jsx
function Sidebar() {
  return (
    <aside>
      <Logo />
      <AppNav />
      <Outlet />     {/* RecipeList, CuisineList or NewRecipeForm appears here */}
      <footer>© Recipe Book</footer>
    </aside>
  );
}
```

:::analogy Think of a photo frame on a wall
The layout is the wall and frame (always there). `<Outlet />` is the empty space inside the frame. The URL decides which photo goes in.
:::

## Putting state in the URL

The URL is a great place for state that should be **shareable**: send someone the link, and they see exactly what you see.

### URL params: `/recipes/:id`

```jsx
<Link to={`/app/recipes/${recipe.id}`}>{recipe.name}</Link>

import { useParams } from "react-router-dom";
function Recipe() {
  const { id } = useParams();   // "/app/recipes/42" → id = "42"
}
```

### Query strings: `?servings=4&unit=metric`

```jsx
<Link to={`${recipe.id}?servings=4&unit=metric`}>...</Link>

import { useSearchParams } from "react-router-dom";
function Ingredients() {
  const [searchParams, setSearchParams] = useSearchParams();
  const servings = Number(searchParams.get("servings") ?? 2);
  const unit = searchParams.get("unit") ?? "metric";

  // change the URL (and re-render)
  setSearchParams({ servings: 6, unit: "imperial" });
}
```

`useSearchParams` works like `useState`, but the value lives in the URL.

## Moving to another page from code

```jsx
import { useNavigate, Navigate } from "react-router-dom";

const navigate = useNavigate();
navigate("/app/new");                     // go to a page
navigate(-1);                             // go back, like the browser's back button
navigate("/app", { replace: true });      // replace the history entry (e.g. after login)

// Redirect inside JSX
<Navigate replace to="recipes" />
```

## The modern data router

In newer React Router (6.4+), a route can **load its data itself**, before the component even renders. No more "show the page, then fetch in a useEffect, then show a spinner".

:::analogy Think of a waiter who brings the menu with the water
Old way: you sit, then wait, then the waiter goes to fetch the menu. Data router: the menu is already in the waiter's hand when you sit down.
:::

```jsx
import { createBrowserRouter, RouterProvider } from "react-router-dom";

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <Error />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/recipes", element: <RecipeList />, loader: recipesLoader },
      { path: "/shopping-list", element: <ShoppingList /> },
      { path: "/recipes/new", element: <NewRecipe />, action: createRecipeAction },
      { path: "/recipes/:recipeId", element: <Recipe />, loader: recipeLoader },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
```

### Loaders: read data

```jsx
// RecipeList.jsx
import { useLoaderData } from "react-router-dom";
import { getRecipes } from "../../services/apiRecipes";

export async function recipesLoader() {
  return getRecipes();              // runs BEFORE <RecipeList /> renders
}

export default function RecipeList() {
  const recipes = useLoaderData();  // the data is already here
  return <ul>{recipes.map((recipe) => <RecipeItem recipe={recipe} key={recipe.id} />)}</ul>;
}

// Recipe.jsx — loaders get the URL params
export async function recipeLoader({ params }) {
  return getRecipe(params.recipeId);
}
```

### Actions: send data (forms)

```jsx
import { Form, redirect, useActionData, useNavigation } from "react-router-dom";

export async function createRecipeAction({ request }) {
  const formData = await request.formData();
  const data = Object.fromEntries(formData);

  const errors = {};
  if (!(Number(data.minutes) > 0)) errors.minutes = "Please give a cooking time in minutes.";
  if (Object.keys(errors).length > 0) return errors;     // shown with useActionData()

  const newRecipe = await createRecipe({ ...data, steps: data.steps.split("\n"), vegetarian: data.vegetarian === "on" });
  return redirect(`/recipes/${newRecipe.id}`);
}

function NewRecipe() {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const formErrors = useActionData();

  return (
    <Form method="POST">
      <input name="name" required />
      <input name="minutes" type="number" required />
      {formErrors?.minutes && <p>{formErrors.minutes}</p>}
      <textarea name="steps" placeholder="One step per line" />
      <label><input type="checkbox" name="vegetarian" /> Vegetarian</label>
      <button disabled={isSubmitting}>{isSubmitting ? "Saving recipe..." : "Save recipe"}</button>
    </Form>
  );
}
```

`useNavigation().state` is `"idle"`, `"loading"` or `"submitting"`. Use it to show a global loading bar:

```jsx
function AppLayout() {
  const navigation = useNavigation();
  return (
    <div>
      {navigation.state === "loading" && <Loader />}
      <Header />
      <main><Outlet /></main>
      <ShoppingListBar />
    </div>
  );
}
```

## Mini project: Recipe Book
A small multi-page recipe site: a home page, a recipe list with a search filter in the URL, a detail page for each recipe and a 404 page. It starts from an empty Vite project and uses local data, so no backend is needed.

:::tip What you'll practise
- `createBrowserRouter` with a shared layout and nested routes
- `NavLink`, `Link` and `useNavigate`
- URL parameters with `useParams` and query strings with `useSearchParams`
- A `loader` to get data before the page shows, and an error page
:::

### Project setup
```bash
npm create vite@latest recipe-book -- --template react
cd recipe-book && npm install react-router-dom && npm run dev
```

### Project code
**src/data.js**
```js
const recipes = [
  { id: "1", name: "Masala Chai", time: 10, tags: ["drink"], steps: ["Boil water with spices", "Add tea and milk", "Strain and serve"] },
  { id: "2", name: "Poha", time: 20, tags: ["breakfast"], steps: ["Rinse poha", "Fry onions and peanuts", "Mix, add lemon"] },
  { id: "3", name: "Dal Tadka", time: 40, tags: ["lunch"], steps: ["Cook dal", "Make tadka", "Combine and simmer"] },
];

export async function getRecipes() {
  return recipes;
}
export async function getRecipe(id) {
  const recipe = recipes.find((r) => r.id === id);
  if (!recipe) throw new Response("Recipe not found", { status: 404 });
  return recipe;
}
```

**src/App.jsx**
```jsx
import { createBrowserRouter, RouterProvider, Outlet, NavLink, Link,
  useLoaderData, useSearchParams, useNavigate, useRouteError } from "react-router-dom";
import { getRecipe, getRecipes } from "./data";

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/recipes", element: <RecipeList />, loader: getRecipes },
      { path: "/recipes/:id", element: <RecipeDetail />, loader: ({ params }) => getRecipe(params.id) },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}

function Layout() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", fontFamily: "system-ui" }}>
      <nav style={{ display: "flex", gap: 16, padding: "16px 0" }}>
        <NavLink to="/">Home</NavLink>
        <NavLink to="/recipes">Recipes</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}

function Home() {
  return (
    <>
      <h1>Recipe Book</h1>
      <Link to="/recipes?q=chai">Find something to drink →</Link>
    </>
  );
}

function RecipeList() {
  const recipes = useLoaderData();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const visible = recipes.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <h1>Recipes</h1>
      <input value={q} placeholder="Search…" onChange={(e) => setSearchParams(e.target.value ? { q: e.target.value } : {})} />
      <ul>
        {visible.map((r) => (
          <li key={r.id}><Link to={`/recipes/${r.id}`}>{r.name}</Link> ({r.time} min)</li>
        ))}
      </ul>
    </>
  );
}

function RecipeDetail() {
  const recipe = useLoaderData();
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate(-1)}>← Back</button>
      <h1>{recipe.name}</h1>
      <p>⏱ {recipe.time} minutes · {recipe.tags.join(", ")}</p>
      <ol>{recipe.steps.map((s) => <li key={s}>{s}</li>)}</ol>
    </>
  );
}

function ErrorPage() {
  const error = useRouteError();
  return (
    <div style={{ padding: 40, fontFamily: "system-ui" }}>
      <h1>Oops 😕</h1>
      <p>{error.data ?? error.statusText ?? error.message ?? "Page not found"}</p>
      <Link to="/">Go home</Link>
    </div>
  );
}
```

### How the project works
- `Layout` is shared by every page; `<Outlet />` is where the current child page appears.
- `/recipes/:id` matches any ID, and the `loader` gets `params.id` to load the right recipe **before** the page renders.
- The search box writes to the URL (`?q=chai`), so you can bookmark or share a filtered list, and the Back button works.
- Throwing a `Response` with status 404 in a loader sends the user to `errorElement`. Try `/recipes/99` or `/nope`.

:::try Stretch goals
- Add a `/recipes/new` page with a `<Form method="post">` and an `action` that adds a recipe.
- Add tag filters (`?tag=breakfast`) next to the search box.
- Lazy-load the detail page with `lazy: () => import("./RecipeDetail")`.
:::

:::quiz
Q: Why use `<Link>` instead of `<a href>` for your own pages?
- Link is faster to type
- *Link changes the page without reloading, so state is kept
- a tags don't work in React
> A normal link reloads the whole app.

Q: Where does a nested route's component appear?
- At the bottom of the page
- *Wherever the parent renders `<Outlet />`
- In a new browser tab
> Outlet is the placeholder for the matching child route.

Q: In `/app/recipes/42?servings=4`, how do you read `42` and `4`?
- *`useParams()` for 42, `useSearchParams()` for 4
- `useSearchParams()` for both
- `useLocation()` only
> Params are parts of the path; search params are after the `?`.
:::

:::remember
- SPA = one page; React Router swaps components when the URL changes.
- `Route path` + `element`; use `Link`/`NavLink`, never `<a>` for internal pages.
- Nested routes render inside the parent's `<Outlet />`.
- URL state: `useParams` for `/:id`, `useSearchParams` for `?key=value`.
- Data routers: `loader` reads data before render, `action` handles form submits.
:::
