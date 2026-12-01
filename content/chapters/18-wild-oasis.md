# Styled Components, Supabase and Auth

:::learn
- styled-components from zero: props, variations, the `as` prop, global styles and dark mode
- Supabase from zero: tables, relationships, security rules, CRUD, file uploads
- React Hook Form: inputs, validation and error messages with very little code
- Login, sign-up, logout and protected routes, end to end
- Build a mini project from scratch: Pet Adoption Board with Login
:::

This station teaches three tools that show up in almost every real React job: **styled-components** for styling, **Supabase** as a ready-made backend (database, file storage and login), and **React Hook Form**. Each one is explained from zero with small examples from one theme, a small animal shelter, so you don't need any earlier project. At the end you'll build a pet adoption board with login that uses all three.

## styled-components

### The idea

styled-components lets you write **real CSS inside your JavaScript files**, and turns it into a React component with its own unique class name.

:::analogy Think of tailor-made clothes
A global CSS file is like one-size-fits-all clothing everyone shares: change it for one person and it changes for everyone. A styled component is **tailor-made** for one component. Its styles can never accidentally change another component.
:::

```bash
npm install styled-components
```

### Your first styled component

```jsx
import styled from "styled-components";

const H1 = styled.h1`
  font-size: 30px;
  font-weight: 600;
  background-color: yellow;
`;

const Button = styled.button`
  font-size: 1.4rem;
  padding: 1.2rem 1.6rem;
  font-weight: 500;
  border: none;
  border-radius: 7px;
  background-color: purple;
  color: white;
  cursor: pointer;

  &:hover {                      /* & means "this element", like in Sass */
    background-color: darkviolet;
  }
`;

function App() {
  return (
    <div>
      <H1>Happy Paws Shelter</H1>
      <Button onClick={() => alert("Adopt me")}>Adopt me</Button>
    </div>
  );
}
```

`styled.h1` creates an `h1` element; `styled.button` a `button`. They accept all normal props (`onClick`, `type`, `disabled`…).

:::tip Install the VS Code extension
"vscode-styled-components" adds syntax highlighting and autocomplete for the CSS inside the backticks.
:::

### Global styles and CSS variables

Some styles apply to the whole app: fonts, resets and your colour palette. Put them in a `GlobalStyles` component:

```jsx
// styles/GlobalStyles.js
import { createGlobalStyle } from "styled-components";

const GlobalStyles = createGlobalStyle`
  :root {
    --color-brand-600: #4f46e5;
    --color-brand-700: #4338ca;
    --color-grey-0: #fff;
    --color-grey-50: #f9fafb;
    --color-grey-700: #374151;
    --border-radius-sm: 5px;
    --shadow-md: 0px 0.6rem 2.4rem rgba(0, 0, 0, 0.06);
  }

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: "Poppins", sans-serif;
    color: var(--color-grey-700);
    background-color: var(--color-grey-50);
  }
`;
export default GlobalStyles;

// App.jsx
<>
  <GlobalStyles />
  <BrowserRouter>...</BrowserRouter>
</>
```

### Props: one component, many looks

Inside the backticks you can write a function that receives the component's **props**:

```jsx
import styled, { css } from "styled-components";

const Heading = styled.h1`
  line-height: 1.4;

  ${(props) => props.as === "h1" && css`
    font-size: 3rem;
    font-weight: 600;
  `}
  ${(props) => props.as === "h2" && css`
    font-size: 2rem;
    font-weight: 600;
  `}
`;

<Heading as="h1">Happy Paws Shelter</Heading>
<Heading as="h2">Meet our pets</Heading>
```

The special **`as`** prop changes the HTML element that's rendered: `<Heading as="h2">` renders a real `<h2>`, which is good for accessibility and SEO.

### Variations with objects (the Button)

```jsx
const sizes = {
  small: css`
    font-size: 1.2rem;
    padding: 0.4rem 0.8rem;
    text-transform: uppercase;
    font-weight: 600;
    text-align: center;
  `,
  medium: css`
    font-size: 1.4rem;
    padding: 1.2rem 1.6rem;
    font-weight: 500;
  `,
  large: css`
    font-size: 1.6rem;
    padding: 1.2rem 2.4rem;
    font-weight: 500;
  `,
};

const variations = {
  primary: css`
    color: var(--color-brand-50);
    background-color: var(--color-brand-600);
    &:hover { background-color: var(--color-brand-700); }
  `,
  secondary: css`
    color: var(--color-grey-600);
    background: var(--color-grey-0);
    border: 1px solid var(--color-grey-200);
    &:hover { background-color: var(--color-grey-50); }
  `,
  danger: css`
    color: var(--color-red-100);
    background-color: var(--color-red-700);
    &:hover { background-color: var(--color-red-800); }
  `,
};

const Button = styled.button`
  border: none;
  border-radius: var(--border-radius-sm);
  box-shadow: var(--shadow-sm);

  ${(props) => sizes[props.$size ?? "medium"]}
  ${(props) => variations[props.$variation ?? "primary"]}
`;

<Button $variation="danger" $size="small" onClick={handleDelete}>Delete</Button>
```

:::key Why the `$` in `$variation`?
Props starting with `$` are **transient props**: styled-components uses them for styling and does **not** pass them on to the real HTML element. Without the `$`, React warns "unknown prop `variation` on button". Older tutorials use `variation`; `$variation` is the modern, warning-free version. (Older code also used `Button.defaultProps`, which React 19 no longer supports on function components, so default inside the CSS like above.)
:::

### Styling other components and layout

```jsx
// Style a React Router NavLink — styled() wraps ANY component that accepts className
const StyledNavLink = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 1.2rem;
  padding: 1.2rem 2.4rem;
  color: var(--color-grey-600);

  &:hover, &.active {          /* NavLink adds the "active" class */
    color: var(--color-grey-800);
    background-color: var(--color-grey-50);
  }
`;

// A page layout with CSS grid
const StyledAppLayout = styled.div`
  display: grid;
  grid-template-columns: 26rem 1fr;
  grid-template-rows: auto 1fr;
  height: 100vh;
`;

const Main = styled.main`
  background-color: var(--color-grey-50);
  padding: 4rem 4.8rem 6.4rem;
  overflow: scroll;
`;

function AppLayout() {
  return (
    <StyledAppLayout>
      <Header />
      <Sidebar />
      <Main><Outlet /></Main>
    </StyledAppLayout>
  );
}
```

### Dark mode with Context + CSS variables

Dark mode is just **a second set of values for the same CSS variables**:

```js
// GlobalStyles.js
:root {
  &.light-mode { --color-grey-0: #fff;    --color-grey-900: #111827; /* ... */ }
  &.dark-mode  { --color-grey-0: #18212f; --color-grey-900: #f3f4f6; /* ... */ }
}
```

```jsx
// context/DarkModeContext.jsx
const DarkModeContext = createContext();

function DarkModeProvider({ children }) {
  const [isDarkMode, setIsDarkMode] = useLocalStorageState(
    window.matchMedia("(prefers-color-scheme: dark)").matches,   // start with the system setting
    "isDarkMode"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark-mode", isDarkMode);
    document.documentElement.classList.toggle("light-mode", !isDarkMode);
  }, [isDarkMode]);

  function toggleDarkMode() {
    setIsDarkMode((isDark) => !isDark);
  }

  return <DarkModeContext.Provider value={{ isDarkMode, toggleDarkMode }}>{children}</DarkModeContext.Provider>;
}

function useDarkMode() {
  const context = useContext(DarkModeContext);
  if (context === undefined) throw new Error("DarkModeContext was used outside of DarkModeProvider");
  return context;
}

// A toggle button anywhere
function DarkModeToggle() {
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  return <ButtonIcon onClick={toggleDarkMode}>{isDarkMode ? <HiOutlineSun /> : <HiOutlineMoon />}</ButtonIcon>;
}
```

Every component that uses the variables updates automatically. No component needs to know about dark mode.

## Supabase: a backend without writing a backend

### What is Supabase?

A real app needs a **backend**: a database to store data, an API to read and change it, a login system, and file storage. Building that yourself takes weeks. **Supabase** gives you all of it, ready to use, with a free tier.

:::analogy Think of renting a fully equipped kitchen
Building your own backend is like building a restaurant kitchen from bare walls. Supabase is a kitchen you rent with the stoves, fridges and gas already installed. You just cook (write your React app).
:::

What you get:

- A **Postgres database** (a real SQL database) with a spreadsheet-like editor.
- An **automatic API**: every table can be queried from JavaScript straight away.
- **Authentication**: sign-up, login, sessions.
- **Storage**: upload images and files.
- **Row Level Security (RLS)**: rules that decide who may read or change each row.

### Tables and how they connect

| Table | Important columns |
|---|---|
| `pets` | id, name, species, age, adoptionFee, discount, description, photo |
| `adopters` | id, fullName, email, phone, city, hasGarden |
| `adoptions` | id, visitDate, status, notes, **petId**, **adopterId** |
| `settings` | standardFee, minAdopterAge, maxRequestsPerAdopter |

`petId` and `adopterId` are **foreign keys**: they point to a row in another table. One adoption request belongs to one pet and one adopter. This lets you fetch a request **together with** its pet and adopter in one query.

### Connecting from React

```bash
npm install @supabase/supabase-js
```

```js
// services/supabase.js
import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
```

```bash
# .env.local   (add .env.local to .gitignore!)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=your-anon-public-key
```

:::warn Security: the two rules you must never break
1. The **anon (public) key** is safe in the browser **only if Row Level Security is ON** with sensible policies. Without RLS, anyone with your key can read and delete everything.
2. **Never** put the `service_role` key in front-end code. It bypasses all security. Anything with the `VITE_` prefix ends up in the browser and is visible to anyone.
:::

### CRUD: Create, Read, Update, Delete

```js
// services/apiPets.js
import supabase, { supabaseUrl } from "./supabase";

// READ
export async function getPets() {
  const { data, error } = await supabase.from("pets").select("*");
  if (error) {
    console.error(error);
    throw new Error("Pets could not be loaded");
  }
  return data;
}

// DELETE
export async function deletePet(id) {
  const { error } = await supabase.from("pets").delete().eq("id", id);
  if (error) throw new Error("Pet could not be deleted");
}

// CREATE or UPDATE (with an image upload)
export async function createEditPet(newPet, id) {
  const hasImagePath = typeof newPet.photo === "string" && newPet.photo.startsWith(supabaseUrl);
  const imageName = `${Math.random()}-${newPet.photo.name}`.replaceAll("/", "");
  const imagePath = hasImagePath
    ? newPet.photo
    : `${supabaseUrl}/storage/v1/object/public/pet-photos/${imageName}`;

  // 1. create or update the row
  let query = supabase.from("pets");
  if (!id) query = query.insert([{ ...newPet, photo: imagePath }]);        // create
  if (id) query = query.update({ ...newPet, photo: imagePath }).eq("id", id);   // update
  const { data, error } = await query.select().single();
  if (error) throw new Error("Pet could not be saved");

  // 2. upload the image (only if it's a new file)
  if (hasImagePath) return data;
  const { error: storageError } = await supabase.storage.from("pet-photos").upload(imageName, newPet.photo);

  // 3. if the upload failed, remove the pet we just created
  if (storageError) {
    await supabase.from("pets").delete().eq("id", data.id);
    throw new Error("Pet photo could not be uploaded, so the pet was not added");
  }
  return data;
}
```

### Queries with joins, filters, sorting and pagination

```js
export async function getAdoptions({ filter, sortBy, page }) {
  let query = supabase
    .from("adoptions")
    .select("id, visitDate, status, notes, pets(name, species), adopters(fullName, email)",
      { count: "exact" });                        // also return how many rows match

  if (filter) query = query[filter.method || "eq"](filter.field, filter.value);   // e.g. .eq("status", "pending")
  if (sortBy) query = query.order(sortBy.field, { ascending: sortBy.direction === "asc" });
  if (page) {
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    query = query.range(from, to);                 // only rows 0–9, 10–19, …
  }

  const { data, error, count } = await query;
  if (error) throw new Error("Adoption requests could not be loaded");
  return { data, count };
}
```

`pets(name, species)` inside `select` is a **join**: Supabase follows the `petId` foreign key and adds the pet's name and species to each request. One request instead of two.

## Forms with React Hook Form

Building forms with one `useState` per field gets long fast. **React Hook Form** handles values, validation, errors and submission for you.

```bash
npm install react-hook-form
```

```jsx
import { useForm } from "react-hook-form";

function CreatePetForm({ petToEdit = {}, onCloseModal }) {
  const { id: editId, ...editValues } = petToEdit;
  const isEditSession = Boolean(editId);

  const { register, handleSubmit, reset, getValues, formState } = useForm({
    defaultValues: isEditSession ? editValues : {},
  });
  const { errors } = formState;

  function onSubmit(data) {
    const photo = typeof data.photo === "string" ? data.photo : data.photo[0];
    // ...call the create or edit mutation (React Query, next chapter)
  }

  function onError(errors) {
    console.log(errors);        // e.g. log which fields failed
  }

  return (
    <Form onSubmit={handleSubmit(onSubmit, onError)}>
      <FormRow label="Pet name" error={errors?.name?.message}>
        <Input id="name" {...register("name", { required: "This field is required" })} />
      </FormRow>

      <FormRow label="Age (years)" error={errors?.age?.message}>
        <Input
          type="number"
          id="age"
          {...register("age", {
            required: "This field is required",
            min: { value: 0, message: "Age can't be negative" },
          })}
        />
      </FormRow>

      <FormRow label="Discount" error={errors?.discount?.message}>
        <Input
          type="number"
          id="discount"
          defaultValue={0}
          {...register("discount", {
            required: "This field is required",
            validate: (value) => Number(value) <= Number(getValues().adoptionFee) || "Discount should be less than the adoption fee",
          })}
        />
      </FormRow>

      <FormRow label="Pet photo">
        <FileInput id="photo" accept="image/*" {...register("photo", { required: isEditSession ? false : "This field is required" })} />
      </FormRow>

      <FormRow>
        <Button $variation="secondary" type="reset" onClick={() => onCloseModal?.()}>Cancel</Button>
        <Button>{isEditSession ? "Edit pet" : "Add new pet"}</Button>
      </FormRow>
    </Form>
  );
}
```

What's happening:

- **`register("name", rules)`** connects an input to the form and returns the props it needs (`name`, `onChange`, `onBlur`, `ref`). That's why we spread it: `{...register("name")}`.
- **`handleSubmit(onSubmit)`** validates first, and only calls `onSubmit(data)` if everything is valid.
- **`formState.errors`** holds the error message for each invalid field.
- **`getValues()`** reads other fields, useful for rules like "discount < fee".
- **`reset()`** clears the form after a successful save.

A small reusable `FormRow` keeps every field consistent:

```jsx
function FormRow({ label, error, children }) {
  return (
    <StyledFormRow>
      {label && <Label htmlFor={children.props.id}>{label}</Label>}
      {children}
      {error && <Error>{error}</Error>}
    </StyledFormRow>
  );
}
```

:::tip Why is React Hook Form fast?
It uses **uncontrolled inputs** (the DOM remembers the value; React Hook Form reads it through refs). Typing doesn't re-render your whole form on every key press. Chapter 24 adds Zod schemas for even cleaner validation.
:::

## Authentication

### How login works, end to end

[[fig:auth-flow|Login with Supabase, React Query and a protected route.]]

1. The user submits email and password.
2. Supabase checks them and returns a **session** (a token proving who you are). Supabase saves it in localStorage.
3. We put the user in the React Query cache under the key `["user"]`.
4. Every protected page asks: "is there an authenticated user?" If not, it redirects to `/login`.

### The API functions

```js
// services/apiAuth.js
export async function signup({ fullName, email, password }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { fullName, avatar: "" } },     // extra user info
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function login({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function getCurrentUser() {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) return null;                 // nobody logged in

  const { data, error } = await supabase.auth.getUser();   // re-check with the server
  if (error) throw new Error(error.message);
  return data?.user;
}

export async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function updateCurrentUser({ password, fullName, avatar }) {
  // 1. update the password OR the name
  const updateData = password ? { password } : { data: { fullName } };
  const { data, error } = await supabase.auth.updateUser(updateData);
  if (error) throw new Error(error.message);
  if (!avatar) return data;

  // 2. upload the avatar image, then 3. save its URL on the user
  const fileName = `avatar-${data.user.id}-${Math.random()}`;
  const { error: storageError } = await supabase.storage.from("avatars").upload(fileName, avatar);
  if (storageError) throw new Error(storageError.message);

  const { data: updatedUser, error: error2 } = await supabase.auth.updateUser({
    data: { avatar: `${supabaseUrl}/storage/v1/object/public/avatars/${fileName}` },
  });
  if (error2) throw new Error(error2.message);
  return updatedUser;
}
```

### Custom hooks around them (with React Query)

```jsx
// features/authentication/useLogin.js
export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { mutate: login, isPending } = useMutation({
    mutationFn: ({ email, password }) => loginApi({ email, password }),
    onSuccess: (user) => {
      queryClient.setQueryData(["user"], user.user);   // put the user in the cache right away
      navigate("/dashboard", { replace: true });
    },
    onError: () => toast.error("Provided email or password are incorrect"),
  });

  return { login, isPending };
}

// features/authentication/useUser.js
export function useUser() {
  const { isPending, data: user } = useQuery({ queryKey: ["user"], queryFn: getCurrentUser });
  return { isPending, user, isAuthenticated: user?.role === "authenticated" };
}

// features/authentication/useLogout.js
export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutate: logout, isPending } = useMutation({
    mutationFn: logoutApi,
    onSuccess: () => {
      queryClient.removeQueries();                  // forget ALL cached data from this user
      navigate("/login", { replace: true });
    },
  });
  return { logout, isPending };
}
```

### The login form

```jsx
function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, isPending } = useLogin();

  function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) return;
    login({ email, password }, { onSettled: () => { setEmail(""); setPassword(""); } });
  }

  return (
    <Form onSubmit={handleSubmit}>
      <FormRowVertical label="Email address">
        <Input type="email" id="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isPending} />
      </FormRowVertical>
      <FormRowVertical label="Password">
        <Input type="password" id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={isPending} />
      </FormRowVertical>
      <Button $size="large" disabled={isPending}>{isPending ? <SpinnerMini /> : "Log in"}</Button>
    </Form>
  );
}
```

### Protecting routes

```jsx
function ProtectedRoute({ children }) {
  const navigate = useNavigate();
  const { isPending, isAuthenticated } = useUser();

  // 1. if there's no authenticated user, go to /login
  useEffect(() => {
    if (!isAuthenticated && !isPending) navigate("/login");
  }, [isAuthenticated, isPending, navigate]);

  // 2. while checking, show a spinner
  if (isPending) return <FullPage><Spinner /></FullPage>;

  // 3. if there IS a user, render the app
  if (isAuthenticated) return children;
}

// App.jsx — wrap the whole app layout
<Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
  <Route index element={<Navigate replace to="dashboard" />} />
  <Route path="dashboard" element={<Dashboard />} />
  {/* ... */}
</Route>
<Route path="login" element={<Login />} />
```

:::key Front-end protection is only for user experience
A `ProtectedRoute` stops honest users from seeing pages they can't use. It does **not** protect data: anyone can open DevTools and call your API. Real protection is **on the server**: Supabase RLS policies like "only staff can read adoption requests".
:::

## Admin-panel features worth copying into your portfolio

- **URL-based filters and sorting**: `?status=pending&sortBy=visitDate-desc`, so views can be shared and bookmarked (the React Query station shows the code).
- **Server-side pagination** with `.range()` and the page number in the URL.
- **Charts** with Recharts: an area chart of adoptions per week, a pie chart of pets by species.
- **Dates** with date-fns: `format(new Date(visitDate), "MMM dd yyyy")`, `formatDistance`, `subDays`, `isToday`.
- **Toasts** with react-hot-toast: `toast.success("Pet added")`, `toast.error(err.message)`.
- **Icons** with react-icons: `import { HiOutlineHome } from "react-icons/hi2";`.
- **Deploy** to Netlify or Vercel, and add a redirect rule so every URL serves `index.html` (chapter 28).

:::try Try it yourself
1. Create a free Supabase project with a `products` table (name, price, image). Turn on RLS with a policy that lets anyone read.
2. Build a page that lists products using `getProducts()`, and a React Hook Form that creates a product with an image upload.
3. Style everything with styled-components, including a `Button` with `$variation` and `$size`, and add a dark mode toggle with CSS variables.
:::

## Mini project: Pet Adoption Board with Login
A small animal shelter's board: anyone can see the pets waiting for a home, but only logged-in staff can add a pet or remove one they added. It uses styled-components for the UI, Supabase for the database and login, and React Hook Form for the form. It starts from an empty Vite project and a free Supabase account.

:::tip What you'll practise
- styled-components with props and a variation
- A Supabase table, row-level security and CRUD from React
- Email/password sign-up, login and logout with Supabase Auth
- React Hook Form `register`, validation and errors
:::

### Project setup
```bash
npm create vite@latest pet-board -- --template react
cd pet-board
npm install styled-components @supabase/supabase-js react-hook-form
```
1. Create a free project on supabase.com. In **Authentication → Providers**, keep Email on (turn off "Confirm email" while you practise).
2. In the **SQL editor**, run:
```sql
create table pets (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  name text not null,
  species text not null,
  age int not null check (age >= 0),
  added_by uuid not null default auth.uid()
);
alter table pets enable row level security;
create policy "read all" on pets for select using (true);
create policy "insert own" on pets for insert with check (auth.uid() = added_by);
create policy "delete own" on pets for delete using (auth.uid() = added_by);
```
3. Create **.env.local** with your project URL and anon key (from **Project Settings → API**):
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Project code
**src/supabase.js**
```js
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
```

**src/ui.js**
```js
import styled, { css } from "styled-components";

export const Page = styled.div`
  max-width: 640px;
  margin: 40px auto;
  font-family: system-ui;
`;

export const Button = styled.button`
  border: none;
  border-radius: 6px;
  padding: 8px 14px;
  cursor: pointer;
  color: white;
  background: #4f46e5;
  ${(props) =>
    props.$variation === "danger" &&
    css`
      background: #e6261f;
    `}
  &:disabled { opacity: 0.5; }
`;

export const Grid = styled.ul`
  list-style: none;
  padding: 0;
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
`;

export const Card = styled.li`
  padding: 16px;
  border-radius: 10px;
  background: #f1f3f5;
`;

export const Error = styled.p`
  color: #e6261f;
  font-size: 14px;
`;
```

**src/App.jsx**
```jsx
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { supabase } from "./supabase";
import { Button, Card, Error, Grid, Page } from "./ui";

const EMOJI = { dog: "🐶", cat: "🐱", rabbit: "🐰", bird: "🐦" };

export default function App() {
  const [session, setSession] = useState(null);
  const [pets, setPets] = useState([]);

  async function loadPets() {
    const { data, error } = await supabase.from("pets").select("*").order("created_at", { ascending: false });
    if (!error) setPets(data);
  }

  useEffect(() => {
    loadPets();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleDelete(id) {
    await supabase.from("pets").delete().eq("id", id);
    loadPets();
  }

  return (
    <Page>
      <h1>🐾 Happy Paws: pets looking for a home</h1>
      {session ? (
        <>
          <p>Staff: {session.user.email} <Button onClick={() => supabase.auth.signOut()}>Log out</Button></p>
          <PetForm onAdded={loadPets} />
        </>
      ) : (
        <AuthForm />
      )}
      <Grid>
        {pets.map((pet) => (
          <Card key={pet.id}>
            <h3>{EMOJI[pet.species] ?? "🐾"} {pet.name}</h3>
            <p>{pet.species}, {pet.age} {pet.age === 1 ? "year" : "years"} old</p>
            {session?.user.id === pet.added_by && (
              <Button $variation="danger" onClick={() => handleDelete(pet.id)}>Adopted, remove</Button>
            )}
          </Card>
        ))}
      </Grid>
    </Page>
  );
}

function AuthForm() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [message, setMessage] = useState("");

  async function onSubmit({ email, password }, event) {
    const isSignUp = event.nativeEvent.submitter.name === "signup";
    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : isSignUp ? "Account created!" : "");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input placeholder="Email" {...register("email", { required: "Email is required" })} />
      <input type="password" placeholder="Password"
        {...register("password", { required: "Password is required", minLength: { value: 6, message: "At least 6 characters" } })} />
      <Button name="login" disabled={isSubmitting}>Staff log in</Button>{" "}
      <Button name="signup" disabled={isSubmitting}>Sign up</Button>
      {errors.email && <Error>{errors.email.message}</Error>}
      {errors.password && <Error>{errors.password.message}</Error>}
      {message && <Error>{message}</Error>}
    </form>
  );
}

function PetForm({ onAdded }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { species: "dog" } });

  async function onSubmit(pet) {
    const { error } = await supabase.from("pets").insert({ ...pet, age: Number(pet.age) });
    if (!error) {
      reset();
      onAdded();
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
      <input placeholder="Name" {...register("name", { required: "Give the pet a name" })} />
      <select {...register("species")}>
        {Object.keys(EMOJI).map((s) => <option key={s}>{s}</option>)}
      </select>
      <input type="number" placeholder="Age" style={{ width: 70 }}
        {...register("age", { required: "Age is required", min: { value: 0, message: "Age can't be negative" } })} />
      <Button disabled={isSubmitting}>Add pet</Button>
      {errors.name && <Error>{errors.name.message}</Error>}
      {errors.age && <Error>{errors.age.message}</Error>}
    </form>
  );
}
```

### How the project works
- **styled-components:** `Button` is a real component with its CSS inside. The `$variation="danger"` prop switches to a red version with the `css` helper.
- **Supabase:** the browser talks straight to the database. The **row-level security policies** keep it safe: anyone can read, but you can only add or remove pets where `added_by` is you.
- **Auth:** `onAuthStateChange` keeps `session` in sync, so logging in or out instantly swaps the login form for the "add pet" form.
- **React Hook Form:** `register` connects each input; the rules give you ready-made `errors` and an `isSubmitting` flag without any `useState` per field.

:::try Stretch goals
- Add a `photo` column and let staff upload a picture to a Supabase Storage bucket.
- Add a `ThemeProvider` from styled-components with light and dark themes.
- Add a species filter that reads from the URL (`?species=cat`).
:::

:::quiz
Q: What does `<Heading as="h2">` do?
- Changes the styles to h2 styles only
- *Renders a real h2 element while using the Heading component's styles
- Nothing, `as` is ignored
> The `as` prop swaps the underlying HTML element.

Q: Why write `$variation` instead of `variation`?
- It's faster
- *Transient `$` props are used for styling but not passed to the HTML element, avoiding React warnings
- Supabase requires it
> Transient props stay inside styled-components.

Q: Is the Supabase anon key safe in your front-end code?
- Always
- Never
- *Yes, but only if Row Level Security is enabled with proper policies
> RLS decides what that public key can do. The service_role key must never be in the browser.

Q: What does `{...register("email", { required: "Required" })}` give the input?
- Only a value
- *The name, onChange, onBlur and ref React Hook Form needs to track and validate it
- A styled-component
> register returns the props that connect the input to the form.
:::

:::remember
- styled-components = real CSS scoped to a component; use props/`css` for variations and `$transient` props.
- Global styles + CSS variables make themes and dark mode simple.
- Supabase = database + API + auth + storage. Always enable Row Level Security; never expose `service_role`.
- Keep API code in `services/`; use joins, filters, `order()` and `range()` for real data screens.
- React Hook Form: `register`, `handleSubmit`, `formState.errors`, `reset`.
- Auth: session from Supabase, user in React Query, `ProtectedRoute` for UX, RLS for real security.
:::
