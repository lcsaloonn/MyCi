# File architecture

This monorepo contains a React app, an API, backend services (lambdas and microservices) and shared libraries, all in TypeScript.

Each file has one role, and its name says which: `name.role.ts` or `name.role.tsx`. The role decides where the file goes and what it can import.

This file holds what every zone shares. Each zone has its own file beside it: `web.md`, `api.md`, `services.md`, `packages.md`.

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

<!-- extensions:everywhere -->

| Extension | Role |
| --- | --- |
| `.type` | Internal types |
| `.constant` | Fixed values |
| `.error` | Error classes |
| `.contract` | A request or response exchanged between apps and services, named `XxxRequest` or `XxxResponse`. Only in the `shared` package |

<!-- /extensions -->

- `.type`, `.constant` and `.error` can be imported in their zone, following the isolation rules. `.contract` can be imported everywhere.
- These four import only each other. A `.test` is imported by nothing.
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

Every extension is defined once, in `extensions.cjs`: what it is for, where it goes, what it may import, and the libraries it may use. `biome.json` is built from it, and `dependency-cruiser.cjs` reads it.

`biome.json` checks every file in `src/`:

- its name: a role its zone accepts, kebab-case, `.ts` or `.tsx`, and tests only in `__test__/`, only for the tested roles;
- the libraries each role may use: ORM and drivers, cloud SDK, UI library, frontend libraries, TanStack Query;
- `fetch`, `process.env`, re-exports and circular imports;
- that every imported package is declared in `package.json`.

`check-structure` (dependency-cruiser, `dependency-cruiser.cjs`) checks where each file goes and what it imports: the folders, the "Can import" rows, the zones, and the isolation of groups, features, modules and component folders. It runs once per app, service and package, with each one's `tsconfig.json`.

Frontends are the apps named `web*`, APIs the apps named `api*`.

A file can skip one rule, with a comment that names the rule (as the error shows it) and says why, on one line:

- `check-structure`: `// myci-ignore web-component: shown on every page, it loads its own count`. The whole file skips that rule.
- Biome: `// biome-ignore lint/<group>/<rule>: <why>`, on the line above the code.

## Rules no tool checks

The checks can't see these. They are for whoever writes the code, and for review. Each zone's file adds its own.

- One role per file.
- Code starts where it is used, and moves up only at its second user.
- A helper is pure, except the logger.
