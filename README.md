# MyCi

The CI of my apps: the file architecture rules for TypeScript monorepos (React, a Hono API, Workers or lambdas, shared packages), the checks that enforce them, and the rules Claude Code follows.

- [claude/](claude/): what Claude Code loads in every app, copied into its `.claude/rules/myci/`:
  - [architecture/](claude/architecture/): the file architecture of the API (`api.md`) and the React app (`web.md`). Each file has one role, given by its suffix (`name.role.ts`), which decides where it goes and what it may import.

  Each one names the paths it applies to, so Claude loads it only there.
- [extensions.cjs](extensions.cjs): every extension, defined once: what it is for, where it goes, what it may import, the libraries it may use.
- [biome.json](biome.json): file names, libraries by role, `fetch`, `process.env`, re-exports, cycles. Generated from `extensions.cjs` by [scripts/build-biome.mjs](scripts/build-biome.mjs): run `npm run build`, which also writes the extension tables of `claude/architecture/` ([scripts/build-docs.mjs](scripts/build-docs.mjs)).
- [dependency-cruiser.cjs](dependency-cruiser.cjs): folders and what each file may import. [check-structure.mjs](check-structure.mjs) runs it once per app, service and package.
- [.github/workflows/check.yml](.github/workflows/check.yml): the CI workflow every app calls.
- [test/](test/): two sample apps. `npm test` runs Biome and `check-structure` on them: `good/` must pass, and each file of `bad/` must fail the rule listed in [test/run.mjs](test/run.mjs).

## Use it in an app

The app follows this layout: `apps/web*` (frontends), `apps/api*` (APIs), `services/<name>`, `packages/<name>`, with code in each one's `src/` and a `tsconfig.json` beside it.

1. Install it, pinned to a tag (it brings dependency-cruiser; the app has `typescript` 7.1+ and `@biomejs/biome` 2.6):

   ```sh
   pnpm add -D github:lcsaloonn/MyCi#v1.0.0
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
   on:
     push:
       branches: [main]
     pull_request:
   jobs:
     check:
       uses: lcsaloonn/MyCi/.github/workflows/check.yml@v1.0.0
   ```

   It checks that the workflow and `package.json` pin the same MyCi version, then runs `biome ci .`, `check-structure` and the app's `typecheck` script, then its `test` and `build` scripts when they exist. The app needs a `.nvmrc`, a `packageManager` field and a `typecheck` script.

5. To check locally: `pnpm exec biome check . && pnpm exec check-structure`.

A file that must break a rule says so in a comment that names the rule and why: `// myci-ignore <rule>: <why>` for `check-structure` (the whole file skips that rule), `// biome-ignore lint/<group>/<rule>: <why>` for Biome.

## Change a rule

1. Edit the rule in `claude/`, then the check that enforces it: the extension in `extensions.cjs` (then `npm run build`), the zone paths in `scripts/build-biome.mjs`, or the folder and isolation rules in `dependency-cruiser.cjs`.
2. Add a case to `test/good/` or `test/bad/`, and run `npm test`.
3. Commit, bump `version` in `package.json`, and tag it (`v1.1.0` for `1.1.0`): CI fails when they differ.
4. In each app, bump the tag in `package.json` and in the workflow, then `pnpm install` (it refreshes the Claude rules).

Tested with Biome 2.6.10, dependency-cruiser 18.9 and TypeScript 7.1.
