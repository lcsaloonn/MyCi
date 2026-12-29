---
paths:
  - "apps/web*/**"
  - "packages/ui/**"
---

# React code

## Components

- **The view holds the logic.** Only a view calls queries, mutations, a feature's state hook and navigation (`useNavigate`), and passes the results down as props.
- Every other component is pure: props in, markup out, plus the logic it owns: its open or closed state, its form draft (`useForm`, `useController`), its own compound context. A hardcoded `<Link to>` is markup.
- One exported component per file. Its name is its feature plus its role (`<Feature><Role>`), so it is unique in search and in React DevTools.
- Pass the fields a component uses (`name`, `onAdd`), not a whole object when it reads one field of it.
- Hooks can't be conditional: when some logic exists only in one branch, the view file holds a small local component for it.
- A new screen is a new feature folder, not more files in an existing one.

## No logic in the markup

The returned JSX only lays things out. Values are worked out above `return`, in a `.helper`, or in a sub-component that takes the raw value and decides.

Allowed in JSX:

- a one-line `&&`, `||` or `??` condition;
- one short ternary in a prop, on one line: `variant={active ? "solid" : "ghost"}`;
- a `.map()` whose callback only returns the item's JSX;
- a one-statement arrow handler: `onClick={() => onSelect(id)}`.

Everything else moves out: logic over several lines, a nested or long ternary, several ternary props on one element, a `.map()` chained to `.filter()` or `.sort()`, a handler of several statements (named above `return`: `handleSubmit`).

- Markup whose look depends on a value becomes a sub-component that works out its look above its own `return`. A list item that computes something becomes an `<X>Item` sub-component.
- A label built from counts or states is a `.helper` function, called by the component that shows it or by the view's hook, never by the view.

## Component folders

- A component's sub-components sit in its folder, named after it plus their role: `x-lines.component.tsx` → `XLines`.
- A form made of several components is one folder holding the form and its sections.
- A sub-component that a second component starts to use moves up beside them.

## Data

- One read or one write per file. A hook's name is `use` + action + entity (`useFind<Thing>`, `useUpdate<Thing>`), never UI words.
- A query file exports its query options (the key, and a `.service` function as fetcher) and a `load<Thing>(queryClient, …)` for the route loader. Mutations invalidate through those exported keys, never a retyped key array.
- URL state (search, filters, sort, ids) goes through the route's params and their schema.
- A form schema maps the form fields to the API input and ends with `.pipe(<request contract>)`, so the form shows the API's own messages. A component reaches it through a hook (`use<Thing>Form`).
- The typed API client and `parseResponse` come from the data layer's API service file. An API error check imports `DetailedError` from `hono/client`.
- A fake back for a missing endpoint is the resource's `.service`, returning sample data from a `.constant` with 200–500 ms of latency, and `// TODO(api): METHOD /path` above each function. It exports the same functions the real one will, so switching to the API changes that one file.

## Styling and markup

- Features use the `ui/` components and primitives (`Box`, `Stack`, `Text`…), never a raw HTML element.
- A custom variant is written once in `ui/`, and features pass variant props. In `ui/`, props that switch on one value become a variant.
- Colours, spacing and type come from theme tokens, never hard-coded values.
- An icon-only button gets an `aria-label`. A toggle exposes its state (`aria-pressed`).

## Adding a screen

1. Its queries and mutations, with `load<Thing>` for the route loader.
2. The feature folder: components, and a hook if it has state or logic.
3. A view in the group's `views/` that lays it out.
4. A route that validates its params, prefetches in its loader and shows the view.
5. Run the typecheck and the lint before calling it done.
