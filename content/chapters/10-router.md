# React Router: Pages Without Page Reloads

:::learn
- What a single-page application (SPA) is
- How to create pages, links and nested layouts with React Router
- How to keep state in the URL with params and query strings
- How the modern "data router" loads data before a page shows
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

In WorldWise, the `/app` page has a sidebar that always shows, and inside it the content changes: list of cities, list of countries, or a form.

[[fig:router|How the URL maps to nested components, params and query strings.]]

```jsx
<Routes>
  <Route index element={<Homepage />} />
  <Route path="app" element={<AppLayout />}>
    <Route index element={<Navigate replace to="cities" />} />
    <Route path="cities" element={<CityList />} />
    <Route path="cities/:id" element={<City />} />
    <Route path="countries" element={<CountryList />} />
    <Route path="form" element={<Form />} />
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
      <Outlet />     {/* CityList, CountryList or Form appears here */}
      <footer>© WorldWise</footer>
    </aside>
  );
}
```

:::analogy Think of a photo frame on a wall
The layout is the wall and frame (always there). `<Outlet />` is the empty space inside the frame. The URL decides which photo goes in.
:::

## Putting state in the URL

The URL is a great place for state that should be **shareable**: send someone the link, and they see exactly what you see.

### URL params: `/cities/:id`

```jsx
<Link to={`/app/cities/${city.id}`}>{city.cityName}</Link>

import { useParams } from "react-router-dom";
function City() {
  const { id } = useParams();   // "/app/cities/42" → id = "42"
}
```

### Query strings: `?lat=38.7&lng=-9.1`

```jsx
<Link to={`${city.id}?lat=${city.position.lat}&lng=${city.position.lng}`}>...</Link>

import { useSearchParams } from "react-router-dom";
function Map() {
  const [searchParams, setSearchParams] = useSearchParams();
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  // change the URL (and re-render)
  setSearchParams({ lat: 23, lng: 50 });
}
```

`useSearchParams` works like `useState`, but the value lives in the URL.

## Moving to another page from code

```jsx
import { useNavigate, Navigate } from "react-router-dom";

const navigate = useNavigate();
navigate("/app/form");                    // go to a page
navigate(-1);                             // go back, like the browser's back button
navigate("/app", { replace: true });      // replace the history entry (e.g. after login)

// Redirect inside JSX
<Navigate replace to="cities" />
```

## The modern data router (Fast React Pizza)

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
      { path: "/menu", element: <Menu />, loader: menuLoader },
      { path: "/cart", element: <Cart /> },
      { path: "/order/new", element: <CreateOrder />, action: createOrderAction },
      { path: "/order/:orderId", element: <Order />, loader: orderLoader },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
```

### Loaders: read data

```jsx
// Menu.jsx
import { useLoaderData } from "react-router-dom";
import { getMenu } from "../../services/apiRestaurant";

export async function menuLoader() {
  return getMenu();                 // runs BEFORE <Menu /> renders
}

export default function Menu() {
  const menu = useLoaderData();     // the data is already here
  return <ul>{menu.map((pizza) => <MenuItem pizza={pizza} key={pizza.id} />)}</ul>;
}

// Order.jsx — loaders get the URL params
export async function orderLoader({ params }) {
  return getOrder(params.orderId);
}
```

### Actions: send data (forms)

```jsx
import { Form, redirect, useActionData, useNavigation } from "react-router-dom";

export async function createOrderAction({ request }) {
  const formData = await request.formData();
  const data = Object.fromEntries(formData);

  const errors = {};
  if (!isValidPhone(data.phone)) errors.phone = "Please give us a correct phone number.";
  if (Object.keys(errors).length > 0) return errors;     // shown with useActionData()

  const newOrder = await createOrder({ ...data, cart: JSON.parse(data.cart), priority: data.priority === "on" });
  return redirect(`/order/${newOrder.id}`);
}

function CreateOrder() {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const formErrors = useActionData();

  return (
    <Form method="POST">
      <input name="customer" required />
      <input name="phone" type="tel" required />
      {formErrors?.phone && <p>{formErrors.phone}</p>}
      <button disabled={isSubmitting}>{isSubmitting ? "Placing order..." : "Order now"}</button>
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
      <CartOverview />
    </div>
  );
}
```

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

Q: In `/app/cities/42?lat=10`, how do you read `42` and `10`?
- *`useParams()` for 42, `useSearchParams()` for 10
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
