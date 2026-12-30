---

paths:

- "apps/web*/**"
- "packages/ui/**"

---

# React app (`apps/web`)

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

<!-- extensions:web -->

| Extension          | Role                                                           | Folder                                 | Can import                                            |
| ------------------ | -------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| files in `routes/` | URL, access check, data preloading, page to show               | `routes/`                              | view, layout, query, schema                           |
| `.component`       | UI element                                                     | `components/`                          | component, hook, context, helper                      |
| `.view`            | Assembles a page                                               | the group's `views/`                   | component, hook, query, mutation, context             |
| `.layout`          | Page frame, keeps the app consistent                           | `shared/layouts/`                      | component, hook, context                              |
| `.context`         | State shared through React Context, exports named `XxxContext` | `state/`                               | hook, store, helper                                   |
| `.hook`            | React logic, no direct API call                                | `hooks/`, or its component's folder    | hook, query, mutation, store, context, schema, helper |
| `.query`           | Reads server data with TanStack Query                          | `shared/queries/<resource>/queries/`   | query, service, helper                                |
| `.mutation`        | Changes server data with TanStack Query                        | `shared/queries/<resource>/mutations/` | query, service, helper                                |
| `.store`           | Global UI state                                                | `state/`                               | helper                                                |
| `.service`         | Calls the API                                                  | `shared/services/`                     | service, schema, config, helper                       |
| `.schema`          | Validates forms and search params                              | `schemas/`                             | schema                                                |
| `.config`          | Environment variables                                          | `shared/config/`                       | helper                                                |
| `.helper`          | Pure functions                                                 | `helpers/`, or its component's folder  | helper                                                |

<!-- /extensions -->

**Pages**

- A page goes: route → (layout) → view → component → sub-components.
- Only a view calls queries and mutations. It passes the results down as props.

**Features**

- A feature never imports another feature, and a group never imports another group.
- What several features of one group use goes in the group's `shared/`. What several groups use goes in `src/shared/`.
- A group's views can use all its features.

**Components**

- A component with companion files (sub-components, hook, helper, type) gets its own folder. In `src/shared/components/` it always has one.
- Outside its folder, only its `.component`, `.type`, `.constant` and `.error` can be imported.
- `src/shared/components/` has `app/`, `composite/` and `ui/`. Imports go downward only: app → composite → ui.
- Only `ui/` imports the UI library. It redeclares the primitives (`export const Box = LibraryBox`), never re-exports them: that counts as a barrel.

**Routes**

- Files in `routes/` follow TanStack Router names, not the suffix rule.
- A route stays thin: URL, access check, search params validation, loader, and the view or layout to show. No JSX and no logic. For a loading or error screen, use a view.
- A route can combine several groups.
- No file or folder in `routes/` starts with `-`.
- A view never imports a route. It reads params with `getRouteApi()`.

**Rules no tool checks**

- A route has no logic.
- A store holds only UI state.
- A hook that calls a query or a mutation is used only by a view.
