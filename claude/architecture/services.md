---
paths:
  - "services/**"
---

# Lambdas and microservices (`services/<name>`)

```
services/send-email/src/      flat, no subfolders
  main.ts
  send-email.handler.ts
  send-email.schema.ts
  send-email.service.ts
  ses.client.ts
  env.config.ts
```

<!-- extensions:services -->

| Extension | Role | Can import |
| --- | --- | --- |
| `.handler` | Entry of a lambda, cron job or queue | service, schema |
| `.service` | Business logic | service, repository, client, config, helper |
| `.repository` | Reads and writes the database, built from the tables | repository, db-schema, helper |
| `.client` | Calls a lambda, a microservice, an outside service or a cloud SDK | config, helper |
| `.db` | Database connection | db-schema, config |
| `.db-schema` | Tables and relations | db-schema |
| `.schema` | Validates input that no contract covers (webhook, queue message, event) | schema |
| `.config` | Environment variables | helper |
| `.helper` | Pure functions | helper |

<!-- /extensions -->

- The handler validates the event, calls one service and formats the response. Nothing else.
- One folder is one deployment.
- A service that needs data calls the API, or has its own database: never the API's tables.
