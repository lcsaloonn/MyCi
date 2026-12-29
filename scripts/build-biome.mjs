// Builds biome.json from extensions.cjs (every extension: names, tests, libraries,
// fetch, env) and the zone paths below. Run `pnpm build` after changing either.
// What Biome checks here: file names, libraries by role, fetch, process.env,
// barrels and cycles. claude/architecture/ is the reference for every rule.
import { writeFileSync } from "node:fs";
import extensions from "../extensions.cjs";

const { LIBRARIES, FAMILIES, ZONES: EXTENSIONS } = extensions;

const NAME = "[a-z0-9]+(?:-[a-z0-9]+)*"; // kebab-case
const SRC = ["apps/*/src/**", "services/*/src/**", "packages/*/src/**"];
const TESTS = "**/__test__/**";

// ------------------------------------------------------------- File names
// Later zones win over earlier ones, so the catch-all for packages comes first.
const ZONES = [
	{ zone: "other", where: ["packages/*/src/**"] },
	{
		zone: "web",
		where: ["apps/web*/src/**"],
		skip: ["apps/web*/src/routes/**"],
		entries: "(?:main|app|router)[.]tsx?",
	},
	{
		zone: "api",
		where: ["apps/api*/src/**"],
		entries: "(?:main|app|router|server)[.]ts",
	},
	{
		zone: "services",
		where: ["services/*/src/**"],
		entries: "(?:main|server)[.]ts",
	},
	{ zone: "shared", where: ["packages/shared/src/**"] },
	{ zone: "db", where: ["packages/db/src/**"] },
	{ zone: "ui", where: ["packages/ui/src/**"] },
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

const zoneFileNames = ({ zone, where, skip = [], entries }) => {
	const all = Object.entries(EXTENSIONS[zone]);
	const roles = (keep) =>
		all
			.filter(([role, entry]) => role !== "contract" && keep(entry))
			.map(([role]) => role);
	const match = oneOf([
		entries,
		named(
			roles((entry) => entry.jsx),
			"tsx",
		),
		named(
			roles((entry) => !entry.jsx),
			"ts",
		),
		"contract" in EXTENSIONS[zone] &&
			`${NAME}-(?:request|response)[.]contract[.]ts`,
	]);
	const tested = roles((entry) => entry.tested);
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
const WEB_ROOTS = ["apps/web*/src"];
const BACKEND_ROOTS = ["apps/api*/src", "services/*/src", "packages/db/src"];
const inRoots = (roots, role) => roots.map((root) => `${root}/**/*.${role}.ts`);

// Each extension that may use a restricted library lifts it from its family's base list.
const roleLibraryRules = (family, roots, base) =>
	Object.entries(family)
		.filter(([, entry]) => entry.libraries)
		.map(([role, entry]) => ({
			includes: inRoots(roots, role),
			forbid: base.filter((library) => !entry.libraries.includes(library)),
		}));

const WEB_BASE = ["orm", "sdk", "ui", "tanstack-query"];
const BACKEND_BASE = ["frontend", "ui", "orm", "sdk"];

// Later rules win, so each one lists everything its files may not import.
const LIBRARY_RULES = [
	{ includes: ["apps/web*/src/**", "packages/ui/src/**"], forbid: WEB_BASE },
	...roleLibraryRules(FAMILIES.web, WEB_ROOTS, WEB_BASE),
	{
		includes: ["apps/web*/src/shared/components/ui/**", "packages/ui/src/**"],
		forbid: WEB_BASE.filter((library) => library !== "ui"),
	},
	{
		includes: [
			...BACKEND_ROOTS.map((root) => `${root}/**`),
			"packages/shared/src/**",
		],
		forbid: BACKEND_BASE,
	},
	...roleLibraryRules(FAMILIES.backend, BACKEND_ROOTS, BACKEND_BASE),
];

const libraryRule = ({ includes, forbid }) => {
	const listed = forbid.map((name) => LIBRARIES[name]);
	const patterns = listed
		.filter((library) => library.packages)
		.map(({ packages, message }) => ({ group: packages, message }));
	const paths = Object.fromEntries(
		listed
			.filter((library) => library.imports)
			.map((library) => [
				library.package,
				{ importNames: library.imports, message: library.message },
			]),
	);
	return {
		includes,
		linter: {
			rules: {
				style: {
					noRestrictedImports: {
						level: "error",
						options: {
							patterns,
							...(Object.keys(paths).length > 0 ? { paths } : {}),
						},
					},
				},
			},
		},
	};
};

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

const flagged = (family, flag) =>
	Object.entries(family)
		.filter(([, entry]) => entry[flag])
		.map(([role]) => role);
const envRoles = [
	...new Set(
		Object.values(FAMILIES).flatMap((family) => flagged(family, "env")),
	),
];
const BACKEND_AND_PACKAGES = [
	"apps/api*/src",
	"services/*/src",
	"packages/*/src",
];

const ALLOWED = [
	{
		includes: envRoles.map((role) => `**/src/**/*.${role}.ts`),
		linter: { rules: { style: { noProcessEnv: "off" } } },
	},
	{
		includes: [
			...flagged(FAMILIES.web, "fetch").flatMap((role) =>
				inRoots(WEB_ROOTS, role),
			),
			...flagged(FAMILIES.backend, "fetch").flatMap((role) =>
				inRoots(BACKEND_AND_PACKAGES, role),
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
