# Code rules

How to write code in every zone. Where a file goes and what it may import is in `../architecture/`, and these rules never repeat it.

## Working

- No assumptions: when something is unclear or the choice is the user's, ask.
- SOLID. Clear names. Small files.
- Never commit secrets. Only the `*.example` env files are committed.
- Never add a `myci-ignore` or `biome-ignore` comment without the user's explicit yes. Fix the code instead, or ask.

## Functions: one job each

1. A function does one job, and its name says which. When describing it needs "and", each part is a function of its own.
2. A function that runs several steps only calls them, in order, one named function per step. Reading it gives the whole flow; reading a step gives that step.
3. Split as soon as a function does more than one job, mixes levels (the flow next to a regex, a byte loop, a raw SDK call), or mixes I/O (network, database, an SDK) with pure logic. Biome's length and complexity limits are ceilings, not targets.
4. Pure logic leaves the I/O and becomes a `.helper`, so it is tested without a network, a database or a mock.
5. An expression that needs a comment to be understood (a regex, a condition with several parts, a number) becomes a named function or constant, and the comment becomes its doc comment.
6. Stop at one job. Not: a wrapper that only calls another function, a two-line function used once, a file with one constant.
7. A file holds one step, or a few small functions of the same step. Its name says what it does, never a catch-all (`utils.helper.ts`).
8. Before writing a function of several steps, list the steps: each becomes a function, and the main one calls them in order.

## Types

```
front ──Request──► back ──Entity──► database
front ◄──Response── back
```

- **Request** (`<Thing>Request`): a zod schema in a `.contract`, its type inferred with `z.input`. The front builds it, the API validates with it.
- **Response** (`<Thing>Response`): a plain type in a `.contract`. API services return it, the front uses it as it is.
- **Entity** (`<Thing>Entity`, `New<Thing>Entity`): inferred from the table, used by repositories only.

Names:

- A zod schema is a camelCase value ending in `Schema`, its type beside it without `Schema`: `thingRequestSchema` → `ThingRequest`.
- Named after the resource, not the HTTP method: one `<Thing>Request` for POST and PUT. When they differ, the action leads: `Create<Thing>Request`. A body, a query and path params are all Requests.
- `Summary` is a list item (`<Thing>SummaryResponse`), `Page` a cursor page (`<Thing>PageResponse`).
- Front only: `<Thing>FormValues` (a form), `<View>Search` (URL search, `z.output`), `<Component>Props`, `<Entity>Record` (fake back storage).
- A value list is plural camelCase `as const`, its type singular: `thingCategories` → `ThingCategory`. A type that lists values has no suffix.

Behaviour:

- No type is derived from another layer's: a Response is never `Omit<ThingEntity, …>`, and nothing is generated from the tables. Value lists are the exception: the database takes its enums from the contracts' `.constant` files.
- Zod checks only what comes from outside: Requests, form fields, URL search, an AI model's output. A Response has no schema.
- A Response survives JSON unchanged: dates are ISO strings, an empty value is `null` (never `undefined` or optional), lists are arrays.
- The front uses Responses as they are: no mapper, and no filtering, sorting or computing on server data. It formats for display only. Props may `Pick` from a Response, and a missing field is added by the back. Exception: a list small enough to load whole is filtered and sorted in the browser by a `.helper`, so a filter change never refetches.
- An Entity never leaves the repositories. The `to<Thing>Response` mapper in the module's `.helper` types its input by the fields it reads, so it never imports an Entity. Services return Responses, so the compiler checks the contract where it is produced.
- A gap in the API stays visible: a front type that exists only because the API lacks something lives in the front `.service` that needs it, with a `TODO(api)` comment, until the API catches up.
- Every front `.service` function that returns server data declares its Response (`Promise<ThingResponse>`), so the typecheck fails there when the API drifts. Feature code imports Responses from the contracts, never `Awaited<ReturnType<…>>`.

## Every value from outside is checked and sanitized

- Nothing reaches a service unchecked: every body, query and path param goes through a request contract in the route's validator, and is read only from the validated value.
- Sanitizing happens in the schema, so a service only sees clean values:
  - text uses the shared one-line or multi-line text schema (NFC, no control or bidi characters, trimmed), never a bare `z.string()`;
  - every string and array has a `.max()`, every number a `.min()` and a `.max()`;
  - a closed set is a `z.enum` over a contract value list, an id is a `z.uuid()`, a link is a `z.url()` limited to http(s);
  - objects are `z.object`, which drops unknown keys: never `z.looseObject` or `.passthrough()`.
- Clean text is stored as typed: no HTML escaping on the way in. React escapes on render, and user text never goes through `dangerouslySetInnerHTML`.
- Invisible characters are written as escapes in source (`\u202E`), never pasted raw.
