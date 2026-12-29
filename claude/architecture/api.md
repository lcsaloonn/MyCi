---
paths:
  - "apps/api*/**"
---

# API (`apps/api`)

```
apps/api/src/
  server.ts
  app.ts                      opens the database connection for each request
  router.ts                   assembles the modules
  db/
    connection.db.ts
    user.db-schema.ts         one file per table
    relations.db-schema.ts
  modules/
    user/
      user.route.ts
      user.controller.ts
      user.client.ts
      user.middleware.ts
      user.helper.ts
      user.schema.ts
      user.type.ts
      services/
        create-user.service.ts
        find-users.service.ts
      repositories/
        user.repository.ts    one file per table
  shared/
    middlewares/  clients/  repositories/  config/  helpers/  types/
```

<!-- extensions:api -->

| Extension | Role | Folder | Can import |
| --- | --- | --- | --- |
| `.route` | URL and HTTP method, validates and sanitizes the request | module | controller, middleware, schema |
| `.controller` | Calls one service, returns the response | module | service |
| `.middleware` | Authentication, logs, rate limits | module, `shared/middlewares/` | service, client, schema, config, helper |
| `.service` | Business logic | the module's `services/` | service, repository, client, config, helper |
| `.repository` | Reads and writes the database, built from the tables | the module's `repositories/`, `shared/repositories/` | repository, db-schema, helper |
| `.client` | Calls a lambda, a microservice, an outside service or a cloud SDK | module, `shared/clients/` | config, helper |
| `.db` | Database connection | `db/` | db-schema, config |
| `.db-schema` | Tables and relations | `db/` | db-schema |
| `.schema` | Validates input that no contract covers (webhook, queue message, event) | module | schema |
| `.config` | Environment variables | `shared/config/` | helper |
| `.helper` | Pure functions | module, `shared/helpers/` | helper |

<!-- /extensions -->

- A request goes: route → controller → service → repository.
- A controller calls one service, and that service does the whole action.
- A service can call other services, in its own module or another one. When an action needs several steps (create a user, then upload their avatar), its service calls one service per step. Services never call each other in a circle, directly or through others.
- Another module can use only a module's `.service`, `.type`, `.constant` and `.error` files: never its route, controller or repositories.
- A service is named `<verb>-<module>.service.ts`, with `find`, `create`, `update` or `delete`, and the plural for a list: `create-user.service.ts`, `find-users.service.ts`. Another verb only when none of the four fits: `follow-user.service.ts`.
- A repository is named after its table, `<table>.repository.ts`, and imported whole: `import * as userRepository from "./repositories/user.repository"`, then `userRepository.findMany(…)`.
- Every schema that checks an HTTP request is a `.contract`, so the frontend applies the same rules. It also sanitizes (trims, normalizes).
- The entry point opens the database connection and passes it down: services and repositories receive it as a parameter, typed with `import type`.
- A repository uses no library other than the ORM.
- `.schema` checks the data that comes in. `.db-schema` describes the tables. They are always two files.

**Rules no tool checks**

- A route has no logic. A controller calls one service.
- A service and a repository follow the names above.
