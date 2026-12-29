# Technical stack

Every app checked by MyCi uses this stack, and the rules name its libraries. The UI library, the ORM and database, authentication and hosting are each app's choice: the app's CLAUDE.md names them, and its own rules hold what is specific to them.

- TypeScript, strict, ESM only, in pnpm workspaces with Turborepo.
- Frontend: React with Vite, TanStack Router (file-based routes), TanStack Query, react-hook-form with zod.
- API: Hono. The frontend calls it with the Hono RPC client (`hc<AppType>`), and input is checked with `@hono/zod-validator`.
- Contracts: zod schemas and plain types in `packages/shared`.
- Checks: Biome, dependency-cruiser (`check-structure`), Vitest.
