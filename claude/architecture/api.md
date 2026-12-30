---
paths:
  - "apps/api*/**"
---

# API (`apps/api`)

```
apps/api/src/
  server.ts
  app.ts                      authentication, then the database connection, then the router
  router.ts                   assembles the modules
  db/
    connection.db.ts
    user.db-schema.ts         one file per table
    relations.db-schema.ts
  lib/
    s3.client.ts              one file per outside service
  modules/
    user/
      user.route.ts
      user.controller.ts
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
    middlewares/  repositories/  config/  helpers/  types/
```

<!-- extensions:api -->

| Extension     | Role                                                                         | Folder                                               | Can import                                  |
| ------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------- |
| `.route`      | URL and HTTP method                                                          | module                                               | controller, middleware                      |
| `.controller` | Validates and sanitizes the request, calls one service, returns the response | module                                               | service, schema                             |
| `.middleware` | Authentication, logs, rate limits                                            | module, `shared/middlewares/`                        | service, client, schema, config, helper     |
| `.service`    | Business logic                                                               | the module's `services/`                             | service, repository, client, config, helper |
| `.repository` | Reads and writes the database, built from the tables                         | the module's `repositories/`, `shared/repositories/` | repository, db-schema, helper               |
| `.client`     | Calls a lambda, a microservice, an outside service or a cloud SDK            | `lib/`                                               | config, helper                              |
| `.db`         | Database connection                                                          | `db/`                                                | db-schema, config                           |
| `.db-schema`  | Tables and relations                                                         | `db/`                                                | db-schema                                   |
| `.schema`     | Validates input that no contract covers (webhook, queue message, event)      | module                                               | schema                                      |
| `.config`     | Environment variables                                                        | `shared/config/`                                     | helper                                      |
| `.helper`     | Pure functions                                                               | module, `shared/helpers/`                            | helper                                      |

<!-- /extensions -->

Biome checks each file's name and the libraries, `fetch` and `process.env` it uses. Nothing checks the folders, the "Can import" column or the rules below: follow them.

**Layers**

- A route can only call controllers and middlewares, and has no logic.
- A controller can only call services, one per request, and import the zod schemas that validate it (`.contract`, `.schema`).
- A service can call repositories, clients and other services, its own module's or another's.
- Services never call each other in a circle.
- A repository can only use the ORM.
- Only a client can call an outside service. Every client is in `lib/`.

**Modules**

- One module per resource, sub-resources included.
- A module can only use another module's `.service`, `.type`, `.constant` and `.error` files.
- `shared/` and `lib/` never import a module.

**Names**

- Service: `<verb>-<module>.service.ts`, plural for a list. The verb is `find`, `create`, `update` or `delete`; another one only when none fits.
- Repository: `<table>.repository.ts`.

**Schemas**

- `.contract` checks a request from the frontend. It lives in `packages/`, so the frontend uses it too.
- `.schema` checks any other input.
- `.db-schema` describes a table.
- `.schema` and `.db-schema` are always two files.
