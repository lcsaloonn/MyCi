# architecture

File architecture and role suffixes for TypeScript monorepos (React, a Hono API, Workers or lambdas, shared packages), and the Biome config that checks them.

- [ARCHITECTURE.md](ARCHITECTURE.md): the rules. Each file has one role, given by its suffix (`name.role.ts`), which decides where it goes and what it may import.
- [biome.json](biome.json): the checks Biome can run. Generated: edit the tables in [scripts/build-biome.mjs](scripts/build-biome.mjs), then run `pnpm build`.

## Use it in a project

The project follows this layout: `apps/web*` (frontends), `apps/api*` (APIs), `services/<name>`, `packages/<name>`, with code in each one's `src/`.

1. Install it, pinned to a tag:

   ```sh
   pnpm add -D github:lcsaloonn/architecture#v1.0.0
   ```

2. Extend the Biome config in `biome.jsonc`:

   ```jsonc
   {
     "extends": ["@lcsaloonn/architecture/biome"]
   }
   ```

3. Give the rules to Claude Code, in the project's `CLAUDE.md`:

   ```md
   @node_modules/@lcsaloonn/architecture/ARCHITECTURE.md
   ```

4. Run `biome check .` in CI.

## Change a rule

1. Edit `ARCHITECTURE.md`, and the tables in `scripts/build-biome.mjs` if Biome checks it.
2. `pnpm build`, commit, tag a new version (`v1.1.0`).
3. In each project, bump the tag in `package.json`.

Tested with Biome 2.6.10.
