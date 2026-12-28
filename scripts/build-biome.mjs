// Builds biome.json from the tables below: edit the tables, then run `pnpm build`.
// What Biome checks here: file names, libraries by role, fetch, process.env,
// barrels and cycles. ARCHITECTURE.md is the reference for every rule.
import { writeFileSync } from "node:fs";

const NAME = "[a-z0-9]+(?:-[a-z0-9]+)*"; // kebab-case
const SRC = ["apps/*/src/**", "services/*/src/**", "packages/*/src/**"];
const TESTS = "**/__test__/**";
const JSX_ROLES = ["component", "view", "layout", "context"];

// ------------------------------------------------------------- File names
// Later zones win over earlier ones, so the catch-all for packages comes first.
const ZONES = [
	{
		where: ["packages/*/src/**"],
		roles: [
			"component",
			"context",
			"hook",
			"query",
			"mutation",
			"store",
			"service",
			"schema",
			"middleware",
			"client",
			"repository",
			"db",
			"db-schema",
			"config",
			"helper",
			"type",
			"constant",
			"error",
		],
		tested: ["service", "helper"],
	},
	{
		where: ["apps/web*/src/**"],
		skip: ["apps/web*/src/routes/**"],
		entries: "(?:main|app|router)[.]tsx?",
		roles: [
			...JSX_ROLES,
			"hook",
			"query",
			"mutation",
			"store",
			"service",
			"schema",
			"config",
			"helper",
			"type",
			"constant",
			"error",
		],
		tested: ["helper"],
	},
	{
		where: ["apps/api*/src/**"],
		entries: "(?:main|app|router|server)[.]ts",
		roles: [
			"route",
			"controller",
			"middleware",
			"service",
			"repository",
			"client",
			"db",
			"db-schema",
			"schema",
			"config",
			"helper",
			"type",
			"constant",
			"error",
		],
		tested: ["service", "helper"],
	},
	{
		where: ["services/*/src/**"],
		entries: "(?:main|server)[.]ts",
		roles: [
			"handler",
			"service",
			"repository",
			"client",
			"db",
			"db-schema",
			"schema",
			"config",
			"helper",
			"type",
			"constant",
			"error",
		],
		tested: ["service", "helper"],
	},
	{
		where: ["packages/shared/src/**"],
		contracts: true,
		roles: ["helper", "type", "constant", "error"],
		tested: ["helper"],
	},
	{
		where: ["packages/db/src/**"],
		roles: ["db", "db-schema", "config", "type", "constant", "error"],
		tested: [],
	},
	{
		where: ["packages/ui/src/**"],
		roles: ["component", "hook", "helper", "type", "constant", "error"],
		tested: ["helper"],
	},
];

const oneOf = (parts) => `(?:${parts.filter(Boolean).join("|")})`;
const named = (roles, ext) =>
	roles.length > 0 ? `${NAME}[.]${oneOf(roles)}[.]${ext}` : null;

const fileNameRule = (includes, match) => ({
	includes,
	linter: {
		rules: {
			style: {
				useFilenamingConvention: { level: "error", options: { match } },
			},
		},
	},
});

const zoneFileNames = ({
	where,
	skip = [],
	entries,
	contracts,
	roles,
	tested,
}) => {
	const match = oneOf([
		entries,
		named(
			roles.filter((role) => JSX_ROLES.includes(role)),
			"tsx",
		),
		named(
			roles.filter((role) => !JSX_ROLES.includes(role)),
			"ts",
		),
		contracts && `${NAME}-(?:request|response)[.]contract[.]ts`,
	]);
	const excluded = skip.map((path) => `!${path}`);
	if (tested.length === 0) {
		return [fileNameRule([...where, ...excluded], match)]; // a test fails the zone's names
	}
	return [
		fileNameRule([...where, ...excluded, `!${TESTS}`], match),
		fileNameRule(
			where.map((path) => path.replace(/[*][*]$/, TESTS)),
			`${NAME}[.]${oneOf(tested)}[.]test[.]ts`,
		),
	];
};

const FILE_NAMES = [
	...ZONES.flatMap(zoneFileNames),
	// TanStack Router names, always .ts, never starting with "-"
	fileNameRule(["apps/web*/src/routes/**"], "[a-zA-Z0-9_$].*[.]ts"),
];

// ------------------------------------------------------------- Libraries by role
const LIBRARIES = {
	orm: {
		group: [
			"pg",
			"mysql2",
			"mysql2/**",
			"mongodb",
			"mongoose",
			"knex",
			"typeorm",
			"drizzle-orm",
			"drizzle-orm/**",
			"@prisma/client",
		],
		message:
			"ORM and database drivers: only in .repository, .db and .db-schema",
	},
	sdk: {
		group: ["@aws-sdk/**"],
		message: "Cloud SDK: only in .client, .repository and .db",
	},
	ui: {
		group: ["@chakra-ui/**"],
		message: "The UI library: only in shared/components/ui/ and packages/ui",
	},
	frontend: {
		group: ["react", "react/**", "react-dom", "react-dom/**", "@tanstack/**"],
		message: "Frontend library: not in the backend nor in the shared package",
	},
};

const TANSTACK_QUERY = {
	"@tanstack/react-query": {
		importNames: [
			"useQuery",
			"useQueries",
			"useSuspenseQuery",
			"useSuspenseQueries",
			"useInfiniteQuery",
			"useSuspenseInfiniteQuery",
			"useMutation",
			"queryOptions",
			"infiniteQueryOptions",
		],
		message: "TanStack Query: only in .query and .mutation",
	},
};

const BACKEND = ["apps/api*/src", "services/*/src", "packages/db/src"];
const backendRole = (role) => BACKEND.map((root) => `${root}/**/*.${role}.ts`);

// Later rules win, so each one lists everything its files may not import.
const LIBRARY_RULES = [
	{
		includes: ["apps/web*/src/**", "packages/ui/src/**"],
		forbid: ["orm", "sdk", "ui"],
		tanstackQuery: true,
	},
	{
		includes: ["apps/web*/src/**/*.query.ts", "apps/web*/src/**/*.mutation.ts"],
		forbid: ["orm", "sdk", "ui"],
	},
	{
		includes: ["apps/web*/src/shared/components/ui/**", "packages/ui/src/**"],
		forbid: ["orm", "sdk"],
		tanstackQuery: true,
	},
	{
		includes: [
			...BACKEND.map((root) => `${root}/**`),
			"packages/shared/src/**",
		],
		forbid: ["frontend", "ui", "orm", "sdk"],
	},
	{ includes: backendRole("repository"), forbid: ["frontend", "ui"] },
	{ includes: backendRole("db"), forbid: ["frontend", "ui"] },
	{ includes: backendRole("db-schema"), forbid: ["frontend", "ui", "sdk"] },
	{ includes: backendRole("client"), forbid: ["frontend", "ui", "orm"] },
];

const libraryRule = ({ includes, forbid, tanstackQuery }) => ({
	includes,
	linter: {
		rules: {
			style: {
				noRestrictedImports: {
					level: "error",
					options: {
						patterns: forbid.map((name) => LIBRARIES[name]),
						...(tanstackQuery ? { paths: TANSTACK_QUERY } : {}),
					},
				},
			},
		},
	},
});

// ------------------------------------------------------------- Code inside files
const IN_SRC = {
	includes: SRC,
	linter: {
		rules: {
			style: {
				noProcessEnv: "error",
				noRestrictedGlobals: {
					level: "error",
					options: {
						deniedGlobals: {
							fetch:
								"Network calls: only in a .service (frontend) or a .client (backend)",
						},
					},
				},
			},
			performance: { noBarrelFile: "error", noReExportAll: "error" },
			suspicious: { noImportCycles: "error" },
		},
	},
};

const ALLOWED = [
	{
		includes: ["**/src/**/*.config.ts"],
		linter: { rules: { style: { noProcessEnv: "off" } } },
	},
	{
		includes: [
			"apps/web*/src/**/*.service.ts",
			...["apps/api*/src", "services/*/src", "packages/*/src"].map(
				(root) => `${root}/**/*.client.ts`,
			),
			TESTS,
		],
		linter: { rules: { style: { noRestrictedGlobals: "off" } } },
	},
];

const EXEMPT = [
	{
		includes: ["**/*.d.ts"],
		linter: { rules: { style: { useFilenamingConvention: "off" } } },
	},
	{
		includes: ["**/*.gen.ts"],
		linter: { enabled: false },
		formatter: { enabled: false },
		assist: { enabled: false },
	},
];

// ------------------------------------------------------------- Style (every file)
const STYLE = {
	formatter: { enabled: true },
	linter: {
		enabled: true,
		rules: {
			preset: "recommended",
			complexity: {
				noExcessiveCognitiveComplexity: "error",
				noExcessiveLinesPerFunction: {
					level: "error",
					options: { maxLines: 100, skipBlankLines: true },
				},
			},
			style: { useBlockStatements: "error" },
			correctness: { noUndeclaredDependencies: "error" },
		},
	},
	assist: { actions: { source: { organizeImports: "on" } } },
};

const TSX_LENGTH = {
	includes: ["**/*.tsx"],
	linter: {
		rules: {
			complexity: {
				noExcessiveLinesPerFunction: {
					level: "error",
					options: { maxLines: 300, skipBlankLines: true },
				},
			},
		},
	},
};

const config = {
	$schema: "https://biomejs.dev/schemas/2.6.10/schema.json",
	...STYLE,
	overrides: [
		TSX_LENGTH,
		IN_SRC,
		...ALLOWED,
		...FILE_NAMES,
		...LIBRARY_RULES.map(libraryRule),
		...EXEMPT,
	],
};

writeFileSync(
	new URL("../biome.json", import.meta.url),
	`${JSON.stringify(config, null, "\t")}\n`,
);
