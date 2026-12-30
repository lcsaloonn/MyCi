---
paths:
  - "apps/api*/**"
---

# API code

## Modules

- One module per resource. One service function per `.service` file, and the `to<Thing>Response` mappers in the module's `.helper`.
- A sub-resource lives in its own module, declares `/:id/<sub>`, and is mounted on its parent's path.
- No repository interfaces and no DI container: repositories use the ORM directly.
- Ports only for outside services (AI, the auth provider's user data, object storage…): a plain function type in `shared/types/`. The real adapter is a `.client`, plus a fake for tests and dev. A `.middleware` builds it from the environment and sets it on the context, and the controller passes it to the service.

## Routes and controllers

- A route file chains every URL on one `new Hono<AppEnv>()` expression and exports it as `<module>Routes`. A handler added as a separate statement is missing from `AppType`, so the frontend can't call it.
- A controller builds each handler with `createFactory<AppEnv>().createHandlers(zValidator(…), handler)`, and the route spreads it, so `AppType` keeps the validated input and every response type.
- A handler reads its input only with `c.req.valid(…)`, never `c.req.json()`, `c.req.query()` or `c.req.param()`, calls one service and turns its result into a response.
- Each outcome gets its own status (`c.json(found, 200)`, `c.json(notFound, 404)`), so the client gets a typed union.

## Services

- A service takes the database (or the transaction) first, then the user id, then the rest. No classes, and no Hono context.
- It orchestrates repositories and returns Responses. Writes that must succeed together run in one transaction, and the repositories receive it.

## Repositories

A repository's functions take their names from this table. Build only the ones a service needs.

| Category | Function | What it does |
| --- | --- | --- |
| Find | `findById(id)` | Returns one row by its id, or `null` |
| | `findOne(filter)` | Returns the first row that matches, or `null` |
| | `findMany(filter, { sort, limit, cursor })` | Returns the matching rows, sorted, one page at a time |
| | `count(filter)` | Returns the number of matching rows |
| | `exists(filter)` | Returns `true` if at least one row matches |
| Create | `createOne(data)` | Inserts one row and returns it |
| | `createMany([data])` | Inserts several rows and returns them |
| | `findOrCreate(filter, data)` | Returns the matching row, or creates it if there is none |
| | `upsert(uniqueKey, data)` | Inserts the row, or updates it if the key already exists, and returns it |
| Update | `updateById(id, data)` | Updates one row by id and returns the new version, or `null` |
| | `updateOne(filter, data)` | Updates only one matching row and returns the new version, or `null` |
| | `updateMany(filter, data)` | Updates all matching rows and returns how many changed |
| Delete | `deleteById(id)` | Deletes one row by id and returns it, or `null` |
| | `deleteOne(filter)` | Deletes only one matching row and returns it, or `null` |
| | `deleteMany(filter)` | Deletes all matching rows and returns how many were deleted |

- A filter only says "this column equals this value". A read it can't express (a join, a count from another table, a search) gets its own name, `find<What it finds>`: `findPostSummaries(…)`.
- `findMany` pages with a cursor, never an offset: the next page starts after the last row seen.
- `updateMany` and `deleteMany` refuse an empty filter, so they never change the whole table.
- `findOrCreate` and `upsert` rely on a unique key in the database, so two requests at the same time never create two rows.

## Database

- One table per `.db-schema` file. Columns several tables share (the id, timestamps) come from one common file: a table lists them by name, never retypes them.
- The schema changes through generated migrations: edit the `.db-schema` files, generate, read the SQL it wrote, commit the schema and the migration together, then migrate. Never edit a generated migration. SQL the ORM can't express (extensions, functions, triggers) goes in a custom migration.
- Enum values come from the contracts' value lists, so the schemas and the column agree. Changing them needs a new migration.
- Child rows reference their parent with a cascade on delete.
- A list of plain strings always read and written whole is a column of its parent row, not a child table. A child table is for items that have their own id or fields, or are written one by one.
- A total read with every list (an average, a count) is a column of the parent, kept by the database (a trigger), never written by the API.
- A query uses an expression index only when it repeats the exact same expression.

## Ownership (security)

- Every read or write of a user's resource, or of a row under one, is scoped to the user id: filter by it, or check ownership first for child rows.
- "Doesn't exist" and "not yours" are the same answer: the service returns `undefined`, and the controller returns 404. Never 403, which tells that the id exists.
- Authentication runs before the database connection opens, so an anonymous request never opens one.

## Logging

- Log through the shared logger, never `console.*`. One line is one JSON object.
- `log.info(event, fields)`: `event` is `<entity>.<past tense>` (`thing.created`), and the fields are ids and counts. The request id, user id, method and route are added automatically.
- Each service function logs its outcome: `info` on success, `warn` for `<thing>.not_found`. The request log and the error handler log the rest, so routes and controllers don't log.
