---
paths:
  - "packages/**"
---

# Package code

## Database

- One table per `.db-schema` file. Columns several tables share (the id, timestamps) come from one common file: a table lists them by name, never retypes them.
- The schema changes through generated migrations: edit the `.db-schema` files, generate, read the SQL it wrote, commit the schema and the migration together, then migrate. Never edit a generated migration. SQL the ORM can't express (extensions, functions, triggers) goes in a custom migration.
- Enum values come from the contracts' value lists, so the schemas and the column agree. Changing them needs a new migration.
- Child rows reference their parent with a cascade on delete.
- A list of plain strings always read and written whole is a column of its parent row, not a child table. A child table is for items that have their own id or fields, or are written one by one.
- A total read with every list (an average, a count) is a column of the parent, kept by the database (a trigger), never written by the API.
- A query uses an expression index only when it repeats the exact same expression.

## Contracts

- A sub-resource's contracts sit in its parent's folder. Path params are Requests too, in their subject's request file.
- Value lists and their types are a `.constant` in their subject's folder. Their display labels belong to the frontend.
