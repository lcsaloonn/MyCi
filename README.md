# MyCi

The CI of my apps: the file architecture rules for TypeScript monorepos (React, a Hono API, Workers or lambdas, shared packages), and the checks that enforce them.

- [ARCHITECTURE.md](ARCHITECTURE.md): the rules. Each file has one role, given by its suffix (`name.role.ts`), which decides where it goes and what it may import.
- [biome.json](biome.json): file names, libraries by role, `fetch`, `process.env`, re-exports, cycles. Generated: edit the tables in [scripts/build-biome.mjs](scripts/build-biome.mjs), then run `pnpm build`.
- [dependency-cruiser.cjs](dependency-cruiser.cjs): folders and what each file may import. [check-structure.mjs](check-structure.mjs) runs it once per app, service and package.
- [.github/workflows/check.yml](.github/workflows/check.yml): the CI workflow every app calls.

## Use it in an app

The app follows this layout: `apps/web*` (frontends), `apps/api*` (APIs), `services/<name>`, `packages/<name>`, with code in each one's `src/` and a `tsconfig.json` beside it.

1. Install it, pinned to a tag (it brings dependency-cruiser; the app has `typescript` 7.1+ and `@biomejs/biome`):

   ```sh
   pnpm add -D github:lcsaloonn/MyCi#v1.1.0
   ```

2. Extend the Biome config in `biome.jsonc`:

   ```jsonc
   {
     "extends": ["@lcsaloonn/myci/biome"]
   }
   ```

3. Give the rules to Claude Code, in the app's `CLAUDE.md`:

   ```md
   @node_modules/@lcsaloonn/myci/ARCHITECTURE.md
   ```

4. Call the CI from the app's `.github/workflows/ci.yml`:

   ```yaml
   on: [push, pull_request]
   jobs:
     check:
       uses: lcsaloonn/MyCi/.github/workflows/check.yml@v1.1.0
   ```

   It runs `biome ci .`, `check-structure`, then the app's `typecheck`, `test` and `build` scripts when they exist.

5. To check locally: `pnpm exec biome check . && pnpm exec check-structure`.

## Change a rule

1. Edit `ARCHITECTURE.md`, then the check that enforces it: the tables in `scripts/build-biome.mjs` (then `pnpm build`), or `dependency-cruiser.cjs`.
2. Commit, and tag a new version (`v1.2.0`).
3. In each app, bump the tag in `package.json` and in the workflow.

Tested with Biome 2.6.10, dependency-cruiser 18.9 and TypeScript 7.1.
