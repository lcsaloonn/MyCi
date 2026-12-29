---
paths:
  - "apps/api*/**"
  - "packages/db/**"
---

# API (`apps/api`)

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

<!-- extensions:api -->

| Extension | Role | Folder | Can import |
| --- | --- | --- | --- |
| `.route` | URL and HTTP method, validates and sanitizes the request | module | controller, middleware, schema |
| `.controller` | Calls one service, returns the response | module | service |
| `.middleware` | Authentication, logs, rate limits | module, `shared/middlewares/` | service, client, schema, config, helper |
| `.service` | Business logic | module | service, repository, client, config, helper |
| `.repository` | Reads and writes the database, built from the tables | module, `shared/repositories/` | repository, db-schema, helper |
| `.client` | Calls a lambda, a microservice, an outside service or a cloud SDK | module, `shared/clients/` | config, helper |
| `.db` | Database connection | `shared/db/` | db-schema, config |
| `.db-schema` | Tables and relations | module | db-schema |
| `.schema` | Validates input that no contract covers (webhook, queue message, event) | module | schema |
| `.config` | Environment variables | `shared/config/` | helper |
| `.helper` | Pure functions | module, `shared/helpers/` | helper |

<!-- /extensions -->

- A request goes: route (validates and sanitizes) → controller → service → repository.
- A controller calls one service: the whole action. When an action needs several steps (create a user, then upload their avatar), its service calls the other services.
- Every schema that checks an HTTP request is a `.contract`, so the frontend applies the same rules. It also sanitizes (trims, normalizes).
- The entry point opens the database connection and passes it down: services and repositories receive it as a parameter, typed with `import type`.
- A repository uses no library other than the ORM.
- A module uses another module only through its `.service`, `.type`, `.constant` and `.error` files. One exception: a `.db-schema` can import another module's `.db-schema` for relations.
- `shared/` never imports a module. One exception: `.db` can read the modules' `.db-schema` files.
- `.schema` checks the data that comes in. `.db-schema` describes the tables. They are always two files.

**Rules no tool checks**

- A route has no logic. A controller calls one service.
