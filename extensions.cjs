// Every file extension (role) in one place: what it is for, where it goes, what it may
// import, and the libraries and globals it may use.
// scripts/build-biome.mjs builds biome.json from it, and dependency-cruiser.cjs reads it.
// scripts/build-docs.mjs writes their tables in claude/architecture/; the rest of those
// files says the same in words: change both together.
//
// An entry, by the suffix it gives a file (`name.<suffix>.ts`):
//   role       what the file is for
//   canImport  the project files it may import; .type, .constant, .contract and .error
//              files are always allowed
//   jsx        true: a .tsx file, the only ones that return JSX
//   tested     true: it can have a test in __test__/
//   libraries  the restricted libraries it may use, from LIBRARIES
//   fetch      true: it may call the network
//   env        true: it may read environment variables
//   folders    where it goes:
//              - web: folder names. `scope` says where those folders can be: "feature" (in a
//                feature, its group's shared/ and the app's shared/), "group" (the group only)
//                or "app" (the app's shared/ only). "components" is its component's folder.
//              - api: "module" (the module's root), "module/<folder>" (a folder of the
//                module), or a folder of src/ ("db", "shared/<folder>").
//              - services, and every package but ui and shared, are flat.

// ---------------------------------------------------------------- Libraries
// Libraries only some extensions may use. `packages` are Biome globs.
const LIBRARIES = {
	orm: {
		packages: [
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
		packages: ["@aws-sdk/**"],
		message: "Cloud SDK: only in .client, .repository and .db",
	},
	ui: {
		packages: ["@chakra-ui/**"],
		message: "The UI library: only in shared/components/ui/ and packages/ui",
	},
	frontend: {
		packages: [
			"react",
			"react/**",
			"react-dom",
			"react-dom/**",
			"@tanstack/**",
		],
		message: "Frontend library: not in the backend nor in the shared package",
	},
	"tanstack-query": {
		package: "@tanstack/react-query",
		imports: [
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

// ---------------------------------------------------------------- Everywhere
const NEUTRAL = {
	type: { role: "Internal types" },
	constant: { role: "Fixed values" },
	error: { role: "Error classes" },
};
const neutral = (placement) =>
	Object.fromEntries(
		Object.entries(NEUTRAL).map(([suffix, entry]) => [
			suffix,
			{ ...entry, neutral: true, canImport: [], ...placement },
		]),
	);

const CONTRACT = {
	role: "A request or response exchanged between apps and services, named `XxxRequest` or `XxxResponse`. Only in the `shared` package",
	neutral: true,
	canImport: [],
};

// ---------------------------------------------------------------- React (apps/web*)
const ROUTE_FILES = {
	role: "URL, access check, data preloading, page to show",
	canImport: ["view", "layout", "query", "schema"],
};

const WEB = {
	component: {
		role: "UI element",
		jsx: true,
		folders: ["components"],
		scope: "feature",
		canImport: ["component", "hook", "context", "helper"],
	},
	view: {
		role: "Assembles a page",
		jsx: true,
		folders: ["views"],
		scope: "group",
		canImport: ["component", "hook", "query", "mutation", "context"],
	},
	layout: {
		role: "Page frame, keeps the app consistent",
		jsx: true,
		folders: ["layouts"],
		scope: "app",
		canImport: ["component", "hook", "context"],
	},
	context: {
		role: "State shared through React Context, exports named `XxxContext`",
		jsx: true,
		folders: ["state"],
		scope: "feature",
		canImport: ["hook", "store", "helper"],
	},
	hook: {
		role: "React logic, no direct API call",
		folders: ["hooks", "components"],
		scope: "feature",
		canImport: [
			"hook",
			"query",
			"mutation",
			"store",
			"context",
			"schema",
			"helper",
		],
	},
	query: {
		role: "Reads server data with TanStack Query",
		folders: ["queries/<resource>/queries"],
		scope: "app",
		canImport: ["query", "service", "helper"],
		libraries: ["tanstack-query"],
	},
	mutation: {
		role: "Changes server data with TanStack Query",
		folders: ["queries/<resource>/mutations"],
		scope: "app",
		canImport: ["query", "service", "helper"],
		libraries: ["tanstack-query"],
	},
	store: {
		role: "Global UI state",
		folders: ["state"],
		scope: "feature",
		canImport: ["helper"],
	},
	service: {
		role: "Calls the API",
		folders: ["services"],
		scope: "app",
		canImport: ["service", "schema", "config", "helper"],
		fetch: true,
	},
	schema: {
		role: "Validates forms and search params",
		folders: ["schemas"],
		scope: "feature",
		canImport: ["schema"],
	},
	config: {
		role: "Environment variables",
		folders: ["config"],
		scope: "app",
		canImport: ["helper"],
		env: true,
	},
	helper: {
		role: "Pure functions",
		folders: ["helpers", "components"],
		scope: "feature",
		canImport: ["helper"],
		tested: true,
	},
	...neutral({ folders: ["types", "components"], scope: "feature" }),
};

// ---------------------------------------------------------------- Backend (API and services)
const BACKEND = {
	service: {
		role: "Business logic",
		folders: ["module/services"],
		canImport: ["service", "repository", "client", "config", "helper"],
		tested: true,
	},
	repository: {
		role: "Reads and writes the database, built from the tables",
		folders: ["module/repositories", "shared/repositories"],
		canImport: ["repository", "db-schema", "helper"],
		libraries: ["orm", "sdk"],
	},
	client: {
		role: "Calls a lambda, a microservice, an outside service or a cloud SDK",
		folders: ["module", "shared/clients"],
		canImport: ["config", "helper"],
		libraries: ["sdk"],
		fetch: true,
	},
	db: {
		role: "Database connection",
		folders: ["db"],
		canImport: ["db-schema", "config"],
		libraries: ["orm", "sdk"],
	},
	"db-schema": {
		role: "Tables and relations",
		folders: ["db"],
		canImport: ["db-schema"],
		libraries: ["orm"],
	},
	schema: {
		role: "Validates input that no contract covers (webhook, queue message, event)",
		folders: ["module"],
		canImport: ["schema"],
	},
	config: {
		role: "Environment variables",
		folders: ["shared/config"],
		canImport: ["helper"],
		env: true,
	},
	helper: {
		role: "Pure functions",
		folders: ["module", "shared/helpers"],
		canImport: ["helper"],
		tested: true,
	},
	...neutral({ folders: ["module", "shared/types"] }),
};

const API = {
	route: {
		role: "URL and HTTP method, validates and sanitizes the request",
		folders: ["module"],
		canImport: ["controller", "middleware", "schema"],
	},
	controller: {
		role: "Calls one service, returns the response",
		folders: ["module"],
		canImport: ["service"],
	},
	middleware: {
		role: "Authentication, logs, rate limits",
		folders: ["module", "shared/middlewares"],
		canImport: ["service", "client", "schema", "config", "helper"],
	},
};

const SERVICES = {
	handler: {
		role: "Entry of a lambda, cron job or queue",
		canImport: ["service", "schema"],
	},
};

// ---------------------------------------------------------------- Zones
// The extensions each app, service and package accepts.
const pick = (family, suffixes) =>
	Object.fromEntries(suffixes.map((suffix) => [suffix, family[suffix]]));
const omit = (family, suffixes) =>
	Object.fromEntries(
		Object.entries(family).filter(([suffix]) => !suffixes.includes(suffix)),
	);
const union = (a = [], b = []) => [...new Set([...a, ...b])];

// A suffix both families have (service, schema…) gets the rights of both.
const mergeFamilies = (...families) =>
	families.reduce((merged, family) => {
		for (const [suffix, entry] of Object.entries(family)) {
			const known = merged[suffix];
			merged[suffix] = known
				? {
						...known,
						canImport: union(known.canImport, entry.canImport),
						libraries: union(known.libraries, entry.libraries),
						tested: known.tested || entry.tested,
					}
				: entry;
		}
		return merged;
	}, {});

const ZONES = {
	web: WEB,
	api: { ...API, ...BACKEND },
	services: { ...SERVICES, ...BACKEND },
	ui: pick(WEB, ["component", "hook", "helper", "type", "constant", "error"]),
	shared: {
		...pick(BACKEND, ["helper", "type", "constant", "error"]),
		contract: CONTRACT,
	},
	// a package for one kind of app: no page, no layout, no route, no controller, and
	// no database (it lives in the API or the service that owns it)
	other: mergeFamilies(
		omit(WEB, ["view", "layout"]),
		omit(API, ["route", "controller"]),
		omit(BACKEND, ["db", "db-schema"]),
	),
};

module.exports = {
	LIBRARIES,
	ROUTE_FILES,
	FAMILIES: { web: WEB, backend: BACKEND, api: API, services: SERVICES },
	ZONES,
	NEUTRAL: [...Object.keys(NEUTRAL), "contract"],
};
