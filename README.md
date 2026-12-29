# MyCi

The CI of my apps: the file architecture rules for TypeScript monorepos (React, a Hono API, Workers or lambdas, shared packages), the checks that enforce them, and the rules Claude Code follows.

- [claude/](claude/): what Claude Code loads in every app, copied into its `.claude/rules/myci/`:
  - [architecture/](claude/architecture/): the file architecture, one file per zone (`common.md` for all). Each file has one role, given by its suffix (`name.role.ts`), which decides where it goes and what it may import.
  - [rules/](claude/rules/): how to write the code, one file per zone, never repeating the architecture.
  - [stack.md](claude/stack.md): the libraries every app uses, which the rules may name.

  Each file other than `common.md` and `stack.md` names the paths it applies to, so Claude loads it only there.
- [extensions.cjs](extensions.cjs): every extension, defined once: what it is for, where it goes, what it may import, the libraries it may use.
- [biome.json](biome.json): file names, libraries by role, `fetch`, `process.env`, re-exports, cycles. Generated from `extensions.cjs` by [scripts/build-biome.mjs](scripts/build-biome.mjs): run `pnpm build`, which also writes the extension tables of `claude/architecture/` ([scripts/build-docs.mjs](scripts/build-docs.mjs)).
- [dependency-cruiser.cjs](dependency-cruiser.cjs): folders and what each file may import. [check-structure.mjs](check-structure.mjs) runs it once per app, service and package.
- [.github/workflows/check.yml](.github/workflows/check.yml): the CI workflow every app calls.

## Use it in an app

The app follows this layout: `apps/web*` (frontends), `apps/api*` (APIs), `services/<name>`, `packages/<name>`, with code in each one's `src/` and a `tsconfig.json` beside it.

1. Install it, pinned to a tag (it brings dependency-cruiser; the app has `typescript` 7.1+ and `@biomejs/biome`):

   ```sh
   pnpm add -D github:lcsaloonn/MyCi#v1.2.0
   ```

2. Extend the Biome config in `biome.jsonc`:

   ```jsonc
   {
     "extends": ["@lcsaloonn/myci/biome"]
   }
   ```

3. Give the rules to Claude Code: copy them on every install, and keep the copy out of git.

   ```jsonc
   // package.json
   "scripts": { "postinstall": "copy-claude-rules" }
   ```

   ```gitignore
   # .gitignore
   .claude/rules/myci/
   ```

   The app's own `CLAUDE.md` and `.claude/rules/` add what is specific to it: its UI library, database, auth and hosting.

4. Call the CI from the app's `.github/workflows/ci.yml`:

   ```yaml
   on: [push, pull_request]
   jobs:
     check:
       uses: lcsaloonn/MyCi/.github/workflows/check.yml@v1.2.0
   ```

   It runs `biome ci .`, `check-structure`, then the app's `typecheck`, `test` and `build` scripts when they exist.

5. To check locally: `pnpm exec biome check . && pnpm exec check-structure`.

A file that must break a rule says so in a comment that names the rule and why: `// myci-ignore <rule>: <why>` for `check-structure` (the whole file skips that rule), `// biome-ignore lint/<group>/<rule>: <why>` for Biome.

## Change a rule

1. Edit the rule in `claude/`, then the check that enforces it: the extension in `extensions.cjs` (then `pnpm build`), the zone paths in `scripts/build-biome.mjs`, or the folder and isolation rules in `dependency-cruiser.cjs`.
2. Commit, and tag a new version (`v1.3.0`).
3. In each app, bump the tag in `package.json` and in the workflow, then `pnpm install` (it refreshes the Claude rules).

Tested with Biome 2.6.10, dependency-cruiser 18.9 and TypeScript 7.1.
