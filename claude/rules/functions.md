# Writing functions

Apply these rules to code you write or change. Do not rewrite untouched code just to match them.

## Names

- Start with a verb that says what the function does: `getUser`, `createOrder`, `sendEmail`, `calculateTotal`.
- Start with `is`, `has`, `can` or `should` when it returns a boolean: `isExpired`, `hasAccess`.
- Avoid vague names such as `doStuff`, `handleData` or `process`. Say what is done, and to what.
- Use the same verb for the same action across the project. Do not mix `get`, `fetch` and `retrieve`.
- The name must tell the whole truth: a `get` function never changes anything.
- Follow the framework where it has its own naming, such as React components (`UserCard`) and hooks (`useUser`).

## One thing only

- A function does one thing. If describing it needs "and", split it.
- Keep one level of abstraction per function: either coordinate steps or do the detailed work, not both.
- Either change something or return an answer, not both, unless returning the result of the change (`createUser` returns the user).
- Do not use a boolean parameter to switch between two behaviours. Write two functions.
- Do not split code into tiny functions that force the reader to jump around. Extract only when the new name makes the code clearer.

## Readable

- Return early instead of nesting conditions.
- Keep to three parameters or fewer. Beyond that, pass an object.
- Replace unexplained numbers and strings with named constants.
- Comment on why, not what. If the what is unclear, improve the name or the code.

## SOLID

- **Single responsibility**: a module or class has one reason to change.
- **Open/closed**: when variants already exist, add a new one without editing the others.
- **Liskov substitution**: a subtype works anywhere its parent type is expected.
- **Interface segregation**: ask only for the data and methods you use.
- **Dependency inversion**: keep business logic separate from the database, network and framework, and pass those in.

Use SOLID to solve a problem the code has today. Never add an interface, class or layer only to satisfy a principle.
