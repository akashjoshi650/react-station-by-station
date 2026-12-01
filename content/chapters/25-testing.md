# Testing React Apps

:::learn
- Why developers write tests, and the three kinds of tests
- Setting up Vitest and React Testing Library
- Finding elements the way users do, and simulating clicks and typing
- Testing forms, async data (with mocked APIs), custom hooks, reducers and Redux
- End-to-end tests with Playwright, and what's actually worth testing
- Build a mini project from scratch: Test a Todo App
:::

## Why test?

Every time you change code, something else might break. Clicking through the whole app by hand after every change is slow and you'll miss things. **Automated tests** click through it for you, in seconds, every time.

:::analogy Think of a car's quality checks
A car factory doesn't wait until a customer drives off to see if the brakes work. It tests each bolt (unit tests), then checks that the brake system works as a whole (integration tests), then a test driver takes the finished car around the track (end-to-end tests).
:::

Tests also give you **confidence to refactor**, act as **documentation** of how things should behave, and are expected in most professional teams. Interviewers often ask "how would you test this?".

## The three kinds of tests

| Kind | Tests | Tools | Speed | How many |
|---|---|---|---|---|
| **Unit** | One function or hook alone (a reducer, `formatCurrency`) | Vitest | Very fast | Many |
| **Integration / component** | A component with its children, as a user uses it | Vitest + React Testing Library | Fast | Most of your effort |
| **End-to-end (E2E)** | The real app in a real browser, full user journeys | Playwright or Cypress | Slow | A few key flows |

:::key The golden rule of React Testing Library
**Test what the user sees and does, not how the code works inside.** Don't check state variables or which hook was called. Check "when I click Add, the item appears in the list". Then you can refactor freely, and the tests still pass.
:::

## Setup: Vitest + React Testing Library

```bash
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

```js
// vite.config.js
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",            // a fake browser DOM inside Node
    globals: true,                    // use describe/it/expect without importing
    setupFiles: "./src/test/setup.js",
  },
});
```

```js
// src/test/setup.js
import "@testing-library/jest-dom/vitest";   // adds matchers like toBeInTheDocument()
```

```json
// package.json
"scripts": { "test": "vitest", "test:run": "vitest run", "coverage": "vitest run --coverage" }
```

Test files live next to the code: `Counter.jsx` → `Counter.test.jsx`. Run `npm test` and Vitest re-runs tests whenever you save.

## Your first test

```jsx
// Counter.jsx
export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount((c) => c + 1)}>Increase</button>
    </div>
  );
}
```

```jsx
// Counter.test.jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Counter from "./Counter";

describe("Counter", () => {
  it("starts at 0", () => {
    render(<Counter />);
    expect(screen.getByText("Count: 0")).toBeInTheDocument();
  });

  it("increases when the button is clicked", async () => {
    const user = userEvent.setup();
    render(<Counter />);

    await user.click(screen.getByRole("button", { name: /increase/i }));

    expect(screen.getByText("Count: 1")).toBeInTheDocument();
  });
});
```

Every test has the same three steps, often called **Arrange, Act, Assert**:

1. **Arrange**: render the component (and set up data).
2. **Act**: do what a user would do (click, type).
3. **Assert**: check what's on the screen.

## Finding elements like a user

`screen` has many ways to find elements. Use them in **this order of preference**:

| Query | Finds by | Example |
|---|---|---|
| `getByRole` | Accessible role + name (best!) | `getByRole("button", { name: /save/i })` |
| `getByLabelText` | The label of a form field | `getByLabelText(/email/i)` |
| `getByPlaceholderText` | Placeholder | `getByPlaceholderText("Search...")` |
| `getByText` | Visible text | `getByText(/no items yet/i)` |
| `getByDisplayValue` | Current value of an input | `getByDisplayValue("Pune")` |
| `getByAltText` | Image alt text | `getByAltText("Cabin 001")` |
| `getByTestId` | `data-testid` attribute (last resort) | `getByTestId("chart")` |

Common roles: `button`, `link`, `heading`, `textbox`, `checkbox`, `combobox` (select), `listitem`, `dialog`, `alert`, `img`.

:::tip getByRole doubles as an accessibility check
If `getByRole("button", { name: "Delete" })` can't find your delete button, a screen reader user probably can't either (maybe it's a `<div>` or an icon without a label). Good tests push you towards accessible code.
:::

### getBy vs queryBy vs findBy

| Prefix | If not found | Use for |
|---|---|---|
| `getBy…` | throws an error | things that **should** be there now |
| `queryBy…` | returns `null` | checking something is **not** there: `expect(screen.queryByText("Error")).not.toBeInTheDocument()` |
| `findBy…` | waits (async), then throws | things that **appear later** (after fetching) |

Add `All` for several matches: `getAllByRole("listitem")`.

### Useful matchers (from jest-dom)

```js
expect(el).toBeInTheDocument();
expect(el).toBeVisible();
expect(button).toBeDisabled();
expect(input).toHaveValue("Asha");
expect(checkbox).toBeChecked();
expect(el).toHaveTextContent(/total: \$32/i);
expect(el).toHaveClass("sold-out");
expect(input).toHaveFocus();
expect(list.children).toHaveLength(3);
```

## Testing a form

```jsx
// PackingForm.test.jsx
it("adds an item and clears the input", async () => {
  const user = userEvent.setup();
  const onAddItem = vi.fn();                          // a fake function that records its calls
  render(<Form onAddItem={onAddItem} />);

  await user.selectOptions(screen.getByRole("combobox"), "3");
  await user.type(screen.getByPlaceholderText(/item/i), "Socks");
  await user.click(screen.getByRole("button", { name: /add/i }));

  expect(onAddItem).toHaveBeenCalledTimes(1);
  expect(onAddItem).toHaveBeenCalledWith(expect.objectContaining({ description: "Socks", quantity: 3, packed: false }));
  expect(screen.getByPlaceholderText(/item/i)).toHaveValue("");
});

it("does not add an empty item", async () => {
  const user = userEvent.setup();
  const onAddItem = vi.fn();
  render(<Form onAddItem={onAddItem} />);

  await user.click(screen.getByRole("button", { name: /add/i }));
  expect(onAddItem).not.toHaveBeenCalled();
});
```

`vi.fn()` creates a **mock function**: a pretend function that remembers how it was called. Perfect for testing callback props.

### A validation error appears

```jsx
it("shows an error for an invalid email", async () => {
  const user = userEvent.setup();
  render(<SignupForm />);

  await user.type(screen.getByLabelText(/email/i), "not-an-email");
  await user.tab();                                   // leave the field → onBlur validation

  expect(await screen.findByRole("alert")).toHaveTextContent(/valid email/i);
});
```

## Testing async data with a mocked API

Tests shouldn't call real servers (slow, flaky, and they might change real data). **MSW (Mock Service Worker)** intercepts network requests in tests and returns fake responses.

```bash
npm install -D msw
```

```js
// src/test/server.js
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const handlers = [
  http.get("https://api.example.com/cabins", () =>
    HttpResponse.json([{ id: 1, name: "001", maxCapacity: 2, regularPrice: 250 }])
  ),
];
export const server = setupServer(...handlers);

// src/test/setup.js
import { server } from "./server";
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

```jsx
it("shows cabins after loading", async () => {
  render(<CabinTable />, { wrapper: AllProviders });

  expect(screen.getByRole("status")).toBeInTheDocument();          // spinner first (if it has role="status")
  expect(await screen.findByText("001")).toBeInTheDocument();      // then the data
});

it("shows an error when the request fails", async () => {
  server.use(http.get("https://api.example.com/cabins", () => new HttpResponse(null, { status: 500 })));
  render(<CabinTable />, { wrapper: AllProviders });
  expect(await screen.findByText(/could not be loaded/i)).toBeInTheDocument();
});
```

## Components that need providers

Components that use React Query, Redux, the Router or Context need those providers in tests too. Make one wrapper and reuse it:

```jsx
// src/test/utils.jsx
export function AllProviders({ children }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });  // no retries in tests
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={makeStore()}>
        <MemoryRouter>{children}</MemoryRouter>
      </Provider>
    </QueryClientProvider>
  );
}

export function renderWithProviders(ui) {
  return render(ui, { wrapper: AllProviders });
}
```

`MemoryRouter` is a router that keeps its history in memory, made for tests. Use `initialEntries={["/cabins/1"]}` to start on a specific URL.

## Testing reducers and Redux slices

Reducers are **pure functions**, the easiest thing in the world to test:

```js
import cartReducer, { addItem, deleteItem, getTotalCartPrice } from "./cartSlice";

const pizza = { pizzaId: 1, name: "Margherita", quantity: 1, unitPrice: 10, totalPrice: 10 };

it("adds an item", () => {
  const state = cartReducer({ cart: [] }, addItem(pizza));
  expect(state.cart).toEqual([pizza]);
});

it("deletes an item", () => {
  const state = cartReducer({ cart: [pizza] }, deleteItem(1));
  expect(state.cart).toHaveLength(0);
});

it("calculates the total price", () => {
  expect(getTotalCartPrice({ cart: { cart: [pizza, { ...pizza, pizzaId: 2, totalPrice: 24 }] } })).toBe(34);
});
```

## Testing custom hooks

```jsx
import { renderHook, act } from "@testing-library/react";
import { useToggle } from "./useToggle";

it("toggles", () => {
  const { result } = renderHook(() => useToggle(false));
  expect(result.current[0]).toBe(false);

  act(() => result.current[1]());          // act = "let React finish updating"
  expect(result.current[0]).toBe(true);
});
```

## Mocking timers and modules

```js
// fake timers: test debounces and intervals without waiting
vi.useFakeTimers();
act(() => vi.advanceTimersByTime(1000));
vi.useRealTimers();

// replace a whole module
vi.mock("../services/apiCabins", () => ({ getCabins: vi.fn().mockResolvedValue([{ id: 1, name: "001" }]) }));
```

## End-to-end tests with Playwright

E2E tests drive a **real browser** through your **real app**. Use them for the few flows that must never break: sign up, log in, checkout.

```bash
npm init playwright@latest
```

```js
// e2e/order.spec.js
import { test, expect } from "@playwright/test";

test("a user can order a pizza", async ({ page }) => {
  await page.goto("http://localhost:5173/");
  await page.getByPlaceholder("Your full name").fill("Asha");
  await page.getByRole("button", { name: /start ordering/i }).click();

  await page.getByRole("button", { name: /add to cart/i }).first().click();
  await page.getByRole("link", { name: /open cart/i }).click();
  await page.getByRole("link", { name: /order pizzas/i }).click();

  await page.getByLabel(/phone/i).fill("9876543210");
  await page.getByLabel(/address/i).fill("MG Road, Pune");
  await page.getByRole("button", { name: /order now/i }).click();

  await expect(page.getByText(/order #/i)).toBeVisible();
});
```

Run with `npx playwright test`, or `npx playwright test --ui` to watch it click through your app.

## What to test (and what not to)

**Test:**

- Things users do: add, delete, filter, submit, log in.
- Different states: loading, empty, error, success.
- Edge cases: empty input, very long text, zero items, a failing API.
- Business logic: reducers, selectors, price calculations, validation schemas.
- Bugs you fixed: write a test that fails without the fix, so the bug never returns.

**Don't test:**

- React itself ("does useState work?") or third-party libraries.
- Implementation details: state variable names, how many times a function was called internally.
- Styles and exact markup (snapshot tests break on every small change and are rarely read).

:::tip Coverage is a guide, not a goal
`npm run coverage` shows which lines your tests run. Aim to cover important logic and user flows. 100% coverage of trivial code isn't the goal; confidence is.
:::

:::try Try it yourself
1. Write tests for the Far Away app: adding an item, packing it (checkbox), deleting it, and the stats text at 0%, 50% and 100%.
2. Write a small counter reducer (`increment`, `decrement`, `reset`, never below 0) and test every action.
3. Build a tiny search box that fetches from any free API, mock it with MSW, and test loading, results and "Nothing found".
4. Write one Playwright test for a full flow in one of your projects.
:::

## Mini project: Test a Todo App
A tiny todo app plus a full test file for it: a unit test for the pure logic, component tests that click and type like a user, and a test for data loading with a mocked API. It starts from an empty Vite project.

:::tip What you'll practise
- Setting up Vitest and React Testing Library
- Unit-testing a pure function
- Finding elements by role and label, and simulating a user with `user-event`
- Testing loading and error states by mocking `fetch`
:::

### Project setup
```bash
npm create vite@latest tested-todos -- --template react
cd tested-todos
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```
In **vite.config.js** add a `test` block, and in **package.json** add `"test": "vitest"` to `scripts`:
```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: { environment: "jsdom", globals: true, setupFiles: "./src/setupTests.js" },
});
```
**src/setupTests.js**
```js
import "@testing-library/jest-dom/vitest";
```

### Project code
**src/todos.js**
```js
export function addTodo(todos, text) {
  const clean = text.trim();
  if (!clean) return todos;
  return [...todos, { id: Date.now(), text: clean, done: false }];
}

export function remaining(todos) {
  return todos.filter((t) => !t.done).length;
}
```

**src/TodoApp.jsx**
```jsx
import { useEffect, useState } from "react";
import { addTodo, remaining } from "./todos";

export default function TodoApp() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    fetch("https://jsonplaceholder.typicode.com/todos?_limit=2")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setTodos(data.map((t) => ({ id: t.id, text: t.title, done: t.completed })));
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  if (status === "loading") return <p>Loading…</p>;
  if (status === "error") return <p role="alert">Could not load todos</p>;

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); setTodos((t) => addTodo(t, text)); setText(""); }}>
        <label>New todo <input value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button>Add</button>
      </form>
      <ul>
        {todos.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done}
                onChange={() => setTodos((all) => all.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))} />
              {t.text}
            </label>
          </li>
        ))}
      </ul>
      <p>{remaining(todos)} left</p>
    </div>
  );
}
```

**src/TodoApp.test.jsx**
```jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import TodoApp from "./TodoApp";
import { addTodo, remaining } from "./todos";

// 1. Unit tests: pure functions, no React
describe("todo logic", () => {
  it("adds a trimmed todo", () => {
    const result = addTodo([], "  Buy milk ");
    expect(result).toHaveLength(1);
    expect(result[0].text).toBe("Buy milk");
  });
  it("ignores empty text", () => {
    expect(addTodo([], "   ")).toEqual([]);
  });
  it("counts remaining todos", () => {
    expect(remaining([{ done: true }, { done: false }])).toBe(1);
  });
});

// 2. Component tests with a mocked fetch
function mockFetch(ok, data = []) {
  vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok, json: async () => data });
}

describe("<TodoApp />", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows todos from the API", async () => {
    mockFetch(true, [{ id: 1, title: "Learn testing", completed: false }]);
    render(<TodoApp />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(await screen.findByText("Learn testing")).toBeInTheDocument();
    expect(screen.getByText("1 left")).toBeInTheDocument();
  });

  it("adds and completes a todo like a user would", async () => {
    mockFetch(true, []);
    const user = userEvent.setup();
    render(<TodoApp />);

    await user.type(await screen.findByLabelText("New todo"), "Write tests");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("1 left")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Write tests" }));
    expect(screen.getByText("0 left")).toBeInTheDocument();
  });

  it("shows an error when the API fails", async () => {
    mockFetch(false);
    render(<TodoApp />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load todos");
  });
});
```
Run `npm test`. Vitest watches your files and re-runs the tests on every save.

### How the project works
- The logic lives in `todos.js`, so it can be tested with plain function calls, which are the fastest and simplest tests.
- Component tests find things the way a user does: by visible text, by **role** and by **label**. They don't care about class names or state.
- `findBy...` waits for something to appear, which is how you test async loading.
- Mocking `fetch` keeps tests fast, offline and predictable, including the error case that's hard to trigger for real.

:::try Stretch goals
- Replace the `fetch` spy with MSW (Mock Service Worker) handlers.
- Add a "Delete" button and a test for it, writing the test **first**.
- Run `npx vitest --coverage` and find a line that no test covers.
:::

:::quiz
Q: Which query should you prefer to find a button?
- getByTestId
- *getByRole("button", { name: ... })
- querySelector(".btn")
> getByRole finds elements the way users and screen readers do.

Q: The data appears after a fetch. Which query do you use?
- getByText
- queryByText
- *findByText (it waits)
> findBy queries return a Promise that resolves when the element appears.

Q: How do you check that an error message is NOT on screen?
- `expect(screen.getByText("Error")).toBeNull()`
- *`expect(screen.queryByText("Error")).not.toBeInTheDocument()`
> getBy throws when nothing is found; queryBy returns null.

Q: Why mock the API with MSW in tests?
- To make the app faster in production
- *So tests are fast, reliable and don't depend on or change a real server
> Real network calls make tests slow and flaky.
:::

:::remember
- Unit (functions, reducers) → integration (components with RTL) → a few E2E (Playwright).
- Test what users see and do, not internal state.
- Arrange → Act → Assert. Use `userEvent` for clicks and typing.
- Prefer `getByRole` and `getByLabelText`; `queryBy` for "not there"; `findBy` for "appears later".
- Mock the network with MSW; wrap components in the providers they need.
- Reducers and selectors are pure functions: test them directly.
:::
