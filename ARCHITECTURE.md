# File architecture and extensions

This monorepo contains a React app, an API, backend services (lambdas and microservices) and shared libraries, all in TypeScript.

Each file has one role, and its name says which: `name.role.ts` or `name.role.tsx`. The role decides where the file goes and what it can import.

## Main rules

1. One file, one role. If a file does two things, split it.
2. File names use kebab-case: `user-card.component.tsx`.
3. A file imports only what its row's "Can import" allows. Everything else is forbidden. `import type` ships no code, so it ignores the rows, but not the zone rules below.
4. No circular imports.
5. No `index.ts` that re-exports other files. Import the file directly.
6. Code starts where it is used. It moves up only when a second user needs it: to the group's `shared/`, then the app's `shared/`, then `packages/`.
7. `.component`, `.view`, `.layout` and `.context` files are always `.tsx`: they are the only ones that return JSX. Every other file is `.ts`, route files included.
8. The rules apply to the files in `src/`. Tool configs (`vite.config.ts`), scripts and migrations stay out. `.d.ts` and `.gen.ts` files are exempt.

## Zones

A zone is an app, a service or a package.

- An app imports no other app and no service. One exception: a frontend imports the API's app file with `import type`, for the typed API client.
- A folder of `services/` imports no other folder of `services/` and no app. It calls them over the network with a `.client`.
- A package imports no app and no service.
- An app or service imports only the packages its `package.json` declares.

## Overview

```
apps/
  web/          React app
  api/          API
services/
  <name>/       one lambda or microservice per folder
packages/
  shared/       what any app can use, and every contract between apps
  db/           database used by the API and the services (optional)
  ui/           components used by several frontends (optional)
  <other>/      code for one kind of app, or too specific for shared/
```

## Extensions used everywhere

| Extension   | Role                                                                                                                         | Can be imported in                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `.type`     | Internal types                                                                                                               | its zone, following the isolation rules |
| `.constant` | Fixed values                                                                                                                 | its zone, following the isolation rules |
| `.error`    | Error classes                                                                                                                | its zone, following the isolation rules |
| `.contract` | A request or response exchanged between apps and services, named `XxxRequest` or `XxxResponse`. Only in the `shared` package | everywhere                              |
| `.test`     | Tests                                                                                                                        | nothing                                 |

- These four import only each other.
- `.type` is internal, `.contract` is portable: a type that two apps exchange is a contract.
- An app or service can import the `.type`, `.constant` and `.error` files of the packages it uses.

**Tests**

- A test sits in a `__test__/` folder beside the file it tests, and adds `.test` at the end: `x.helper.ts` → `__test__/x.helper.test.ts`.
- Only business logic is tested: `.helper` in the frontend, `.service` and `.helper` in the backend.
- A backend test mocks every `.repository` and `.client` call: no database, no network.
- A test can import any file of its zone.

**Entry points** have no role suffix. They assemble the app and can import any layer in it:

- React: `main`, `app`, `router`
- API: `main`, `app`, `router`, `server`
- Services: `main`, `server`

## React app (`apps/web`)

```
apps/web/src/
  main.tsx
  app.tsx
  router.tsx
  routeTree.gen.ts            generated, never edit
  routes/                     names set by TanStack Router, all .ts
    __root.ts
    index.ts                  /
    _auth/                    protected group, not in the URL
      route.ts                access check, layout to show
      users/
        index.ts              /users
        $userId.ts            /users/123
  features/
    user/                     a group of features
      views/                  the group's pages: user-list.view.tsx
      features/
        list/                 a feature: one screen or section
          components/
            user-card/        user-card.component.tsx, user-card.helper.ts
            user-list-empty.component.tsx
          hooks/              use-user-filters.hook.ts
          helpers/            format-name.helper.ts
          schemas/            user-search.schema.ts
          state/              user-list.store.ts, user-list.context.tsx
          types/              user-list.type.ts, user-list.constant.ts
        detail/
      shared/                 used by 2+ features of the group, same folders
  shared/
    components/
      app/                    app-wide pieces: app-header/app-header.component.tsx
      composite/              built from ui pieces: user-avatar/user-avatar.component.tsx
      ui/                     wraps the UI library: button/button.component.tsx
    layouts/                  every layout: app.layout.tsx
    services/                 user.service.ts
    queries/
      user/                   one folder per API resource
        queries/              users.query.ts
        mutations/            create-user.mutation.ts
    hooks/  helpers/  schemas/  state/  types/  config/
```

Create a folder only when it has a file.

| Extension          | Role                                                           | Folder                                 | Can import                                            |
| ------------------ | -------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| files in `routes/` | URL, access check, data preloading, page to show               | `routes/`                              | view, layout, query, schema                           |
| `.layout`          | Page frame, keeps the app consistent                           | `shared/layouts/`                      | component, hook, query, mutation, context             |
| `.view`            | Assembles a page                                               | the group's `views/`                   | component, hook, query, mutation, context             |
| `.component`       | UI element                                                     | `components/`                          | component, hook, query, mutation, context, helper     |
| `.context`         | State shared through React Context, exports named `XxxContext` | `state/`                               | hook, store, helper                                   |
| `.hook`            | React logic, no direct API call                                | `hooks/`, or its component's folder    | hook, query, mutation, store, context, schema, helper |
| `.query`           | Reads server data with TanStack Query                          | `shared/queries/<resource>/queries/`   | query, service, helper                                |
| `.mutation`        | Changes server data with TanStack Query                        | `shared/queries/<resource>/mutations/` | query, service, helper                                |
| `.store`           | Global UI state                                                | `state/`                               | helper                                                |
| `.service`         | Calls the API                                                  | `shared/services/`                     | service, schema, config, helper                       |
| `.schema`          | Validates forms and search params                              | `schemas/`                             | schema                                                |
| `.config`          | Environment variables                                          | `shared/config/`                       | helper                                                |
| `.helper`          | Pure functions                                                 | `helpers/`, or its component's folder  | helper                                                |

**Groups and features**

- A group never imports another group. What two groups need goes in `src/shared/`.
- A feature uses only its own files and its group's `shared/`. The group's views can use all its features.
- `src/shared/` never imports a group.
- Every layout is in `src/shared/layouts/`, so the whole app keeps one frame.
- A component gets its own folder when it has companion files (hook, helper, type). In `src/shared/components/` it always has one. Outside its folder, only its `.component`, `.type`, `.constant` and `.error` can be imported.

**Shared components**

- Each shared component sits under `shared/components/app/`, `composite/` or `ui/`, and imports go downward only: app → composite → ui.
- Only `ui/` imports the UI library. Its primitives (`Box`, `Stack`, `Text`…) are redeclared as constants in a `.component` (`export const Box = LibraryBox`), never re-exported with `export { Box } from`, which counts as a barrel.

**Routes**

- Files in `routes/` follow TanStack Router names, not the suffix rule.
- A route stays thin: URL, access check, search params validation, loader, and the view or layout to show. No JSX and no logic. For a loading or error screen, use a view.
- A route can combine several groups.
- No file or folder in `routes/` starts with `-`.
- A view never imports a route. It reads params with `getRouteApi()`.

**Data**

- The whole data layer is in `src/shared/`, by API resource: a mutation often refreshes what several groups show.
- Server data stays in TanStack Query. A store holds only UI state.
- A mutation can import a query to refresh its cache. A query never imports a mutation.

## API (`apps/api`)

```
apps/api/src/
  server.ts
  app.ts                      opens the database connection for each request
  router.ts                   assembles the modules
  modules/
    user/                     flat, no subfolders
      user.route.ts
      user.controller.ts
      create-user.service.ts
      user-find.repository.ts
      user.client.ts
      user.middleware.ts
      user.helper.ts
      user.schema.ts
      user.db-schema.ts
      user.type.ts
  shared/
    middlewares/  clients/  repositories/  db/  config/  helpers/  types/
```

| Extension     | Role                                                             | Folder                         | Can import                                  |
| ------------- | ---------------------------------------------------------------- | ------------------------------ | ------------------------------------------- |
| `.route`      | URL and HTTP method, validates and sanitizes the request         | module                         | controller, middleware, schema              |
| `.controller` | Calls one service, returns the response                          | module                         | service                                     |
| `.middleware` | Authentication, logs, rate limits                                | module, `shared/middlewares/`  | service, client, schema, config, helper     |
| `.service`    | Business logic                                                   | module                         | service, repository, client, config, helper |
| `.repository` | Reads and writes the database, built from the tables             | module, `shared/repositories/` | repository, db-schema, helper               |
| `.client`     | Calls a lambda, microservice or outside service                  | module, `shared/clients/`      | config, helper                              |
| `.db`         | Database connection                                              | `shared/db/`                   | db-schema, config                           |
| `.db-schema`  | Tables and relations                                             | module                         | db-schema                                   |
| `.schema`     | Validates input that no contract covers (webhook, queue message) | module                         | schema                                      |
| `.config`     | Environment variables                                            | `shared/config/`               | helper                                      |
| `.helper`     | Pure functions                                                   | module, `shared/helpers/`      | helper                                      |

- A request goes: route (validates and sanitizes) → controller → service → repository.
- A controller calls one service: the whole action. When an action needs several steps (create a user, then upload their avatar), its service calls the other services.
- Every schema that checks an HTTP request is a `.contract`, so the frontend applies the same rules. It also sanitizes (trims, normalizes).
- The entry point opens the database connection and passes it down: services and repositories receive it as a parameter, typed with `import type`.
- A repository uses no library other than the ORM.
- A module uses another module only through its `.service`, `.type`, `.constant` and `.error` files. One exception: a `.db-schema` can import another module's `.db-schema` for relations.
- `shared/` never imports a module. One exception: `.db` can read the modules' `.db-schema` files.
- `.schema` checks the data that comes in. `.db-schema` describes the tables. They are always two files.

## Lambdas and microservices (`services/<name>`)

```
services/send-email/src/      flat, no subfolders
  main.ts
  send-email.handler.ts
  send-email.schema.ts
  send-email.service.ts
  ses.client.ts
  env.config.ts
```

| Extension     | Role                                                 | Can import                                  |
| ------------- | ---------------------------------------------------- | ------------------------------------------- |
| `.handler`    | Entry of a lambda, cron job or queue                 | service, schema                             |
| `.service`    | Business logic                                       | service, repository, client, config, helper |
| `.repository` | Reads and writes the database, built from the tables | repository, db-schema, helper               |
| `.client`     | Calls another service or a cloud SDK                 | config, helper                              |
| `.db`         | Database connection                                  | db-schema, config                           |
| `.db-schema`  | Tables and relations                                 | db-schema                                   |
| `.schema`     | Validates the event                                  | schema                                      |
| `.config`     | Environment variables                                | helper                                      |
| `.helper`     | Pure functions                                       | helper                                      |

- The handler validates the event, calls one service and formats the response. Nothing else.
- One folder is one deployment.

## Shared libraries (`packages/`)

| Package         | Holds                                                                                                                       | Used by           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `shared`        | What any app can use, now or later, the frontend included: every `.contract`, and `.helper`, `.type`, `.constant`, `.error` | everyone          |
| `db` (optional) | `.db`, `.db-schema`, `.config`                                                                                              | API, services     |
| `ui` (optional) | `.component`, `.hook`, `.helper`                                                                                            | frontends         |
| any other       | Code for one kind of app, or too specific for `shared`, named for who uses it                                               | the apps it names |

- Nothing in `shared` depends on what only one kind of app has: no runtime-specific API, no library that only one side installs.
- `shared` has one folder per kind (`helpers/`, `types/`). Contracts are grouped by subject in `types/contracts/<subject>/`.
- The other packages are flat in `src/`, except `ui`, which uses `components/`, `hooks/`, `helpers/` and `types/`.
- A package is created with its first file.
- The import rules between extensions still apply. For example, a view can't import a helper from `shared`.
- Import the file directly: `@repo/shared/helpers/date.helper`.

## Where specific code goes

| Code                                                                                                                                                                                       | Allowed in                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| Network calls (`fetch`)                                                                                                                                                                    | `.service` in React, `.client` in the backend   |
| Environment variables                                                                                                                                                                      | `.config`                                       |
| ORM and database drivers                                                                                                                                                                   | `.repository`, `.db`, `.db-schema`              |
| Cloud SDK (AWS…)                                                                                                                                                                           | `.client`, `.repository`, `.db`                 |
| TanStack Query (`useQuery`, `useQueries`, `useSuspenseQuery`, `useSuspenseQueries`, `useInfiniteQuery`, `useSuspenseInfiniteQuery`, `useMutation`, `queryOptions`, `infiniteQueryOptions`) | `.query`, `.mutation`                           |
| JSX                                                                                                                                                                                        | `.component`, `.view`, `.layout`, `.context`    |
| UI library                                                                                                                                                                                 | `shared/components/ui/`                         |
| Writing logs                                                                                                                                                                               | the logger, the only `.helper` that is not pure |

## How a request flows

```
React     route → view → query or mutation → service
                                               ↓ HTTP
API       route (validates) → controller → service → repository → database
                                              ↓
                                            client
                                              ↓ network
Service   handler → service → repository or client
```

## Which extension should I use?

Take the first match:

1. Only types, constants or errors → `.type`, `.constant`, `.error`. Exception: a request or response that apps exchange → `.contract`, named `XxxRequest` or `XxxResponse`.
2. Reads an environment variable → `.config`
3. Describes a table → `.db-schema`. Opens the connection → `.db`. Queries the database → `.repository`
4. Validates data → `.schema`. Exception: an HTTP request → its `.contract`
5. Calls the network → `.service` in React, `.client` in the backend
6. Defines a React URL → a file in `routes/`
7. Handles an API request → `.route` for the URL and the validation, `.controller` to call the service, `.middleware` for what runs before
8. Receives a lambda, cron or queue event → `.handler`
9. Returns JSX → `.view` for a page, `.layout` for its frame, `.component` for the rest. Exception: a component that provides a React Context → `.context`, named `XxxContext`.
10. Uses TanStack Query → `.query` to read, `.mutation` to change
11. Holds UI state → `.store`
12. Uses other React hooks → `.hook`
13. Backend business logic → `.service`
14. Pure function → `.helper`

If two answers fit, the file has two roles: split it.

## How it is checked

`biome.json` checks every file in `src/`:

- its name: a role its zone accepts, kebab-case, `.ts` or `.tsx`, and tests only in `__test__/`, only for the tested roles;
- the libraries each role may use: ORM and drivers, cloud SDK, UI library, frontend libraries, TanStack Query;
- `fetch`, `process.env`, re-exports and circular imports;
- that every imported package is declared in `package.json`.

`check-structure` (dependency-cruiser, `dependency-cruiser.cjs`) checks where each file goes and what it imports: the folders, the "Can import" rows, the zones, and the isolation of groups, features, modules and component folders. It runs once per app, service and package, with each one's `tsconfig.json`.

Frontends are the apps named `web*`, APIs the apps named `api*`.

## Rules no tool checks

The checks can't see these. They are for whoever writes the code, and for review:

- One role per file.
- A route has no logic. A controller calls one service. A handler only validates, calls and formats.
- A store holds only UI state.
- Code starts where it is used, and moves up only at its second user.
- A helper is pure, except the logger.
