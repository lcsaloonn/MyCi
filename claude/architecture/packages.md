---
paths:
  - "packages/**"
---

# Shared libraries (`packages/`)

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
