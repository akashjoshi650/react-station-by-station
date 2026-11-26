# Forms Done Right: React Hook Form and Zod

:::learn
- Controlled vs uncontrolled inputs, and why big forms need a library
- React Hook Form in depth: register, errors, watch, reset, Controller, dynamic field lists
- Zod: describing what valid data looks like, once, for both validation and TypeScript
- Showing errors accessibly, and handling errors from the server
- Multi-step forms
:::

Forms are in almost every app: login, sign-up, checkout, settings, search. They look simple but hide a lot of work: tracking values, validating, showing errors at the right moment, disabling the button while saving, handling server errors. This chapter gives you a recipe that scales.

## Controlled vs uncontrolled, again

| | Controlled | Uncontrolled |
|---|---|---|
| Who remembers the value | React state | The DOM (the input itself) |
| How you read it | From state | Through a ref, or the form data on submit |
| Re-renders on every key press | Yes | No |
| Good for | Small forms, live features (search-as-you-type) | Big forms, performance |

React Hook Form uses **uncontrolled** inputs under the hood, so a 30-field form doesn't re-render 30 times per keystroke.

## Try it: validation you can see

Type into the fields below. Errors appear after you leave a field, and the button only works when everything is valid. This is exactly how a React Hook Form + Zod form behaves:

[[demo:formval]]

## React Hook Form basics

```bash
npm install react-hook-form
```

```jsx
import { useForm } from "react-hook-form";

function SignupForm() {
  const {
    register,          // connects an input
    handleSubmit,      // validates, then calls your onSubmit
    formState: { errors, isSubmitting },
    reset,             // clear the form
  } = useForm({ mode: "onBlur" });   // validate when a field loses focus

  async function onSubmit(data) {
    await createAccount(data);      // data = { fullName, email, password }
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label htmlFor="fullName">Full name</label>
      <input id="fullName" {...register("fullName", { required: "Please enter your name" })} />
      {errors.fullName && <p role="alert">{errors.fullName.message}</p>}

      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        {...register("email", {
          required: "Email is required",
          pattern: { value: /\S+@\S+\.\S+/, message: "Please enter a valid email" },
        })}
      />
      {errors.email && <p role="alert">{errors.email.message}</p>}

      <label htmlFor="password">Password</label>
      <input
        id="password"
        type="password"
        {...register("password", { required: "Password is required", minLength: { value: 8, message: "At least 8 characters" } })}
      />
      {errors.password && <p role="alert">{errors.password.message}</p>}

      <button disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Create account"}</button>
    </form>
  );
}
```

### Built-in rules

| Rule | Example |
|---|---|
| `required` | `required: "This field is required"` |
| `minLength` / `maxLength` | `minLength: { value: 8, message: "Too short" }` |
| `min` / `max` (numbers) | `min: { value: 1, message: "At least 1" }` |
| `pattern` | `pattern: { value: /^\d{10}$/, message: "10 digits" }` |
| `validate` | `validate: (v) => v === getValues("password") || "Passwords must match"` |
| `valueAsNumber` | turns the input's string into a number |

### Validation modes

| `mode` | Validates… | Feels like |
|---|---|---|
| `"onSubmit"` (default) | only when submitting | quiet, then a list of errors |
| `"onBlur"` | when leaving a field | friendly (recommended) |
| `"onChange"` | on every key press | strict, can feel naggy |
| `"onTouched"` | first on blur, then on every change | a nice mix |

### More tools from useForm

```jsx
const { watch, setValue, getValues, setError, setFocus, reset } = useForm({
  defaultValues: { country: "IN", newsletter: true },
});

const country = watch("country");                 // re-render when "country" changes; show extra fields
setValue("city", "Pune", { shouldValidate: true }); // set a value from code
reset(userFromServer);                             // fill the form with loaded data (edit forms)
setFocus("email");                                 // move focus to a field
```

## Zod: describe valid data once

Writing rules inside every `register` call spreads validation everywhere. **Zod** lets you describe the **shape of valid data** in one place, a **schema**, and reuse it for:

- validating the form in the browser,
- validating the same data again on the server,
- generating the TypeScript type for free.

:::analogy Think of a form at the passport office
The office has one official checklist: "name required, date of birth must be a real date, photo must be 35×45mm". The clerk at the counter checks it, and the officer in the back office checks the *same* list again. A Zod schema is that checklist, shared by your browser and your server.
:::

```bash
npm install zod @hookform/resolvers
```

```ts
import { z } from "zod";

export const signupSchema = z
  .object({
    fullName: z.string().min(2, "Please enter your full name"),
    email: z.string().email("Please enter a valid email"),
    age: z.coerce.number().int().min(18, "You must be 18 or older"),   // coerce: "25" → 25
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string(),
    terms: z.boolean().refine((v) => v === true, "You must accept the terms"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],             // show the error on this field
  });

export type SignupData = z.infer<typeof signupSchema>;   // the TypeScript type, for free
```

### Connecting Zod to React Hook Form

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, type SignupData } from "./schema";

function SignupForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupData>({ resolver: zodResolver(signupSchema), mode: "onTouched" });

  async function onSubmit(data: SignupData) {
    await createAccount(data);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Field label="Full name" error={errors.fullName?.message}>
        <input id="fullName" {...register("fullName")} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <input id="email" type="email" {...register("email")} />
      </Field>
      <Field label="Age" error={errors.age?.message}>
        <input id="age" type="number" {...register("age")} />
      </Field>
      <Field label="Password" error={errors.password?.message}>
        <input id="password" type="password" {...register("password")} />
      </Field>
      <Field label="Confirm password" error={errors.confirmPassword?.message}>
        <input id="confirmPassword" type="password" {...register("confirmPassword")} />
      </Field>
      <label>
        <input type="checkbox" {...register("terms")} /> I accept the terms
      </label>
      {errors.terms && <p role="alert">{errors.terms.message}</p>}
      <button disabled={isSubmitting}>Create account</button>
    </form>
  );
}
```

No rules in the JSX at all: the schema holds them.

### Common Zod building blocks

```ts
z.string().min(1, "Required")              // non-empty string
z.string().email()                         // email
z.string().url()                           // URL
z.string().regex(/^\d{10}$/, "10 digits")  // phone number
z.coerce.number().positive()               // numbers from inputs
z.coerce.date()                            // dates from inputs
z.enum(["small", "medium", "large"])       // one of a list
z.boolean()
z.array(z.string()).min(1, "Pick at least one")
z.object({ street: z.string(), city: z.string() })   // nested objects
z.string().optional()                       // may be undefined
schema.partial()                            // every field optional (e.g. for "edit" forms)
```

## An accessible Field component

```jsx
function Field({ label, error, children }) {
  const id = children.props.id;
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        "aria-invalid": error ? "true" : "false",              // screen readers announce "invalid"
        "aria-describedby": error ? errorId : undefined,       // and read the error text
      })}
      {error && <p id={errorId} className="error" role="alert">{error}</p>}
    </div>
  );
}
```

Every input has a `<label>`, the error is linked to its input, and `role="alert"` makes screen readers announce new errors. More on accessibility in chapter 27.

## Custom inputs: Controller

Some inputs (date pickers, fancy selects, sliders from UI libraries) don't work with `register` because they don't expose a normal `ref`/`onChange`. Wrap them with `Controller`:

```jsx
import { Controller } from "react-hook-form";
import DatePicker from "react-datepicker";

<Controller
  control={control}
  name="startDate"
  rules={{ required: "Pick a date" }}
  render={({ field }) => (
    <DatePicker selected={field.value} onChange={field.onChange} onBlur={field.onBlur} />
  )}
/>
```

## Dynamic lists of fields: useFieldArray

For "add another guest", "add another skill" forms:

```jsx
import { useFieldArray, useForm } from "react-hook-form";

function GuestsForm() {
  const { register, control, handleSubmit } = useForm({ defaultValues: { guests: [{ name: "" }] } });
  const { fields, append, remove } = useFieldArray({ control, name: "guests" });

  return (
    <form onSubmit={handleSubmit(console.log)}>
      {fields.map((field, index) => (
        <div key={field.id}>                 {/* use field.id as key, not index */}
          <input {...register(`guests.${index}.name`)} placeholder={`Guest ${index + 1}`} />
          <button type="button" onClick={() => remove(index)}>Remove</button>
        </div>
      ))}
      <button type="button" onClick={() => append({ name: "" })}>Add guest</button>
      <button>Save</button>
    </form>
  );
}
```

Zod schema for it: `z.object({ guests: z.array(z.object({ name: z.string().min(1, "Name required") })).min(1) })`.

## Errors from the server

Some errors only the server knows ("this email is already registered"). Show them on the right field with `setError`:

```jsx
async function onSubmit(data) {
  try {
    await createAccount(data);
  } catch (err) {
    if (err.code === "email_taken") setError("email", { message: "This email is already registered" });
    else setError("root", { message: "Something went wrong. Please try again." });
  }
}

{errors.root && <p role="alert">{errors.root.message}</p>}
```

And **always validate again on the server** with the same schema. Browser checks can be bypassed:

```ts
// Next.js Server Action or API route
const result = signupSchema.safeParse(Object.fromEntries(formData));
if (!result.success) return { errors: result.error.flatten().fieldErrors };
await createAccount(result.data);       // result.data is fully typed and validated
```

## Multi-step forms

Split a long form into steps, but keep **one** form state:

```jsx
const steps = [
  { title: "Your details", fields: ["fullName", "email"] },
  { title: "Your stay", fields: ["startDate", "numGuests"] },
  { title: "Confirm", fields: [] },
];

function BookingWizard() {
  const [step, setStep] = useState(0);
  const methods = useForm({ resolver: zodResolver(bookingSchema), mode: "onTouched" });

  async function next() {
    const ok = await methods.trigger(steps[step].fields);   // validate only this step's fields
    if (ok) setStep((s) => s + 1);
  }

  return (
    <FormProvider {...methods}>      {/* lets nested step components call useFormContext() */}
      <form onSubmit={methods.handleSubmit(submitBooking)}>
        <h2>Step {step + 1} of {steps.length}: {steps[step].title}</h2>
        {step === 0 && <DetailsStep />}
        {step === 1 && <StayStep />}
        {step === 2 && <ConfirmStep />}
        {step > 0 && <button type="button" onClick={() => setStep((s) => s - 1)}>Back</button>}
        {step < steps.length - 1 ? <button type="button" onClick={next}>Next</button> : <button>Book now</button>}
      </form>
    </FormProvider>
  );
}
```

## Form UX checklist

- Every input has a visible **label** (not just a placeholder).
- Use the right **input type**: `email`, `tel`, `number`, `date`, `password`. Phones show the right keyboard.
- Add **`autoComplete`** (`name`, `email`, `current-password`, `new-password`, `street-address`) so browsers can autofill.
- Validate **on blur**, not on every key press.
- **Disable the submit button** while submitting, and show progress.
- After an error, **move focus** to the first invalid field (React Hook Form does this by default).
- Keep what the user typed if submission fails.
- Show a clear **success** message or redirect afterwards.

:::try Try it yourself
1. Build a checkout form with a Zod schema: name, email, phone (10 digits), address (nested object), delivery date (not in the past), and a "priority" checkbox.
2. Add a dynamic list of "extra toppings" with `useFieldArray`.
3. Split it into a 3-step wizard with `trigger()` per step.
4. Make it pass a keyboard-only test: can you fill and submit it without a mouse?
:::

:::quiz
Q: Why does React Hook Form scale well for big forms?
- It uses Redux
- *It uses uncontrolled inputs, so typing doesn't re-render the whole form
- It skips validation
> Values live in the DOM and are read through refs.

Q: What does `z.infer<typeof schema>` give you?
- A validation function
- *The TypeScript type of valid data, generated from the schema
- A form component
> One schema → runtime validation + static types.

Q: A date picker from a library doesn't work with `register`. What do you use?
- useState
- *Controller
- useFieldArray
> Controller connects inputs that don't expose a normal ref/onChange.

Q: Should you validate again on the server if the browser already validated?
- No, once is enough
- *Yes, browser validation can be bypassed
> Reuse the same Zod schema on the server with safeParse.
:::

:::remember
- Big forms → React Hook Form (`register`, `handleSubmit`, `formState.errors`, `reset`).
- Validation rules live in one **Zod schema**; connect it with `zodResolver`; get types with `z.infer`.
- `Controller` for custom inputs, `useFieldArray` for dynamic lists, `trigger()` for multi-step forms.
- Server errors → `setError`; always re-validate on the server.
- Accessible forms: labels, `aria-invalid`, `aria-describedby`, `role="alert"`, right input types, `autoComplete`.
:::
