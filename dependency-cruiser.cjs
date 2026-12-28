// Where each file goes and which project files it may import: see ARCHITECTURE.md.
// biome.json checks the rest: file names, libraries, and the code inside files.
// Run it with check-structure.mjs, once per app, service and package.

// ---------------------------------------------------------------- Tools
const suffix = (names) => `[.](${names.join("|")})[.]tsx?$`;
const CODE = "[.][cm]?[jt]sx?$"; // CSS, images and JSON stay importable
const TESTS = "(^|/)__test__/";
const EXEMPT = "[.](d|gen)[.]ts$";
const NEUTRAL = ["type", "constant", "contract", "error"];
const TYPES = ["type", "constant", "error"]; // .contract lives in the shared package only

// The one type-only import across zones: a frontend gets the API's AppType.
const APP_TYPE = "^apps/api[^/]*/src/app[.]ts$";
const ROUTES = "^apps/web[^/]*/src/routes/";
const ROUTE_TREE = "^apps/web[^/]*/src/routeTree[.]gen[.]ts$";
const ROUTE_IMPORTS = ["view", "layout", "query", "schema"];
const ORM = [
	"pg",
	"mysql2",
	"mongodb",
	"mongoose",
	"knex",
	"typeorm",
	"drizzle-orm",
	"@prisma/client",
];

// ---------------------------------------------------------------- Can import
const WEB = {
	layout: ["component", "hook", "query", "mutation", "context"],
	view: ["component", "hook", "query", "mutation", "context"],
	component: ["component", "hook", "query", "mutation", "context", "helper"],
	context: ["hook", "store", "helper"],
	hook: ["hook", "query", "mutation", "store", "context", "schema", "helper"],
	query: ["query", "service", "helper"],
	mutation: ["query", "service", "helper"],
	store: ["helper"],
	service: ["service", "schema", "config", "helper"],
	schema: ["schema"],
	config: ["helper"],
	helper: ["helper"],
};

const BACKEND = {
	service: ["service", "repository", "client", "config", "helper"],
	repository: ["repository", "db-schema", "helper"],
	client: ["config", "helper"],
	db: ["db-schema", "config"],
	"db-schema": ["db-schema"],
	schema: ["schema"],
	config: ["helper"],
	helper: ["helper"],
};

const API = {
	route: ["controller", "middleware", "schema"],
	controller: ["service"],
	middleware: ["service", "client", "schema", "config", "helper"],
	...BACKEND,
};

// A package for one kind of app: the frontend and backend rows together.
const merge = (a, b) =>
	Object.fromEntries(
		[...new Set([...Object.keys(a), ...Object.keys(b)])].map((role) => [
			role,
			[...new Set([...(a[role] ?? []), ...(b[role] ?? [])])],
		]),
	);
const OTHER = merge(WEB, API);

// ---------------------------------------------------------------- Where each file goes
const folders = (map) =>
	Object.entries(map).map(([dir, roles]) => `${dir}/.*${suffix(roles)}`);
const flat = (roles) => `[^/]+${suffix([...roles, ...TYPES])}`;

const UI_FOLDERS = {
	components: ["component", "hook", "helper", ...TYPES],
	hooks: ["hook"],
	helpers: ["helper"],
	types: TYPES,
};
const FEATURE_FOLDERS = {
	...UI_FOLDERS,
	state: ["store", "context"],
	schemas: ["schema"],
};
const { components, ...FEATURE_REST } = FEATURE_FOLDERS;
const WEB_SHARED_FOLDERS = {
	"components/(app|composite|ui)/[^/]+": components,
	...FEATURE_REST,
	layouts: ["layout"],
	services: ["service"],
	"queries/[^/]+/queries": ["query"],
	"queries/[^/]+/mutations": ["mutation"],
	config: ["config"],
};
const GROUP = "features/[^/]+/";

const PLACES = {
	web: [
		"(main|app|router)[.]tsx?$",
		"routeTree[.]gen[.]ts$",
		"routes/.*[.]tsx?$",
		...folders({ views: ["view"] }).map((p) => GROUP + p),
		...folders(FEATURE_FOLDERS).map(
			(p) => `${GROUP}(features/[^/]+|shared)/${p}`,
		),
		...folders(WEB_SHARED_FOLDERS).map((p) => `shared/${p}`),
	],
	api: [
		"(main|app|router|server)[.]ts$",
		`modules/[^/]+/${flat(["route", "controller", "middleware", "service", "repository", "client", "schema", "db-schema", "helper"])}`,
		...folders({
			middlewares: ["middleware"],
			clients: ["client"],
			repositories: ["repository"],
			db: ["db"],
			config: ["config"],
			helpers: ["helper"],
			types: TYPES,
		}).map((p) => `shared/${p}`),
	],
	services: [
		"(main|server)[.]ts$",
		flat([
			"handler",
			"service",
			"repository",
			"client",
			"db",
			"db-schema",
			"schema",
			"config",
			"helper",
		]),
	],
	ui: folders(UI_FOLDERS),
	shared: [
		...folders({ helpers: ["helper"], types: TYPES }),
		`types/contracts/[^/]+/.*${suffix(["contract", ...TYPES])}`,
	],
	db: [flat(["db", "db-schema", "config"])],
	other: [flat(Object.keys(OTHER))],
};

// ---------------------------------------------------------------- Zones
// deny: the packages the zone may not use (null: any its package.json declares)
const ZONES = {
	web: { root: "^apps/web[^/]*/src/", layers: WEB, deny: "^packages/db/" },
	api: { root: "^apps/api[^/]*/src/", layers: API, deny: "^packages/ui/" },
	services: {
		root: "^services/[^/]+/src/",
		layers: { handler: ["service", "schema"], ...BACKEND },
		deny: "^packages/ui/",
	},
	ui: {
		root: "^packages/ui/src/",
		layers: WEB,
		deny: "^packages/(?!ui/|shared/)",
	},
	db: {
		root: "^packages/db/src/",
		layers: BACKEND,
		deny: "^packages/(?!db/|shared/)",
	},
	shared: {
		root: "^packages/shared/src/",
		layers: { helper: ["helper"] },
		deny: "^packages/(?!shared/)",
	},
	other: {
		root: "^packages/(?!(shared|db|ui)/)[^/]+/src/",
		layers: OTHER,
		deny: null,
	},
};

const rule = (name, comment, from, to) => ({
	name,
	comment,
	severity: "error",
	from,
	to,
});

// import type ships no code: it ignores the "can import" rows
const layerRules = (zone, root, layers) =>
	Object.entries(layers).map(([layer, allowed]) =>
		rule(
			`${zone}-${layer}`,
			`.${layer} may import: ${[...allowed, ...NEUTRAL].join(", ")}`,
			{ path: `${root}.*${suffix([layer])}`, pathNot: ROUTES },
			{
				path: `(${root}|^packages/).*${CODE}`,
				pathNot: [suffix([...allowed, ...NEUTRAL]), EXEMPT],
				dependencyTypesNot: ["type-only"],
			},
		),
	);

const zoneRules = Object.entries(ZONES).flatMap(
	([zone, { root, layers, deny }]) => {
		const misplaced = {
			path: `${root}.*${CODE}`,
			pathNot: [...PLACES[zone].map((p) => root + p), TESTS, EXEMPT],
		};
		const where = "Wrong folder or unknown role: see ARCHITECTURE.md";
		return [
			...layerRules(zone, root, layers),
			rule(`${zone}-place`, where, misplaced, {}),
			rule(`${zone}-place-imported`, where, {}, misplaced),
			rule(`${zone}-place-orphan`, where, { ...misplaced, orphan: true }, {}),
			...(deny
				? [
						rule(
							`${zone}-packages`,
							"A package this zone may not use: see the packages table",
							{ path: root },
							{ path: deny },
						),
					]
				: []),
		];
	},
);

// A component folder: everything in it but its .component and neutral files is private.
const COMPONENT_DIR =
	"(?:apps/web[^/]*/src/(?:shared/components/(?:app|composite|ui)|features/[^/]+/(?:features/[^/]+|shared)/components)|packages/ui/src/components)/[^/]+";
const PRIVATE = {
	path: `^${COMPONENT_DIR}/.*${CODE}`,
	pathNot: suffix(["component", ...NEUTRAL]),
};
const NEUTRAL_FROM = { path: suffix(NEUTRAL), pathNot: ROUTES };

module.exports = {
	forbidden: [
		...zoneRules,
		rule(
			"neutral",
			"A .type, .constant, .contract or .error imports only those",
			NEUTRAL_FROM,
			{
				path: `^(apps|services|packages)/.*${CODE}`,
				pathNot: [suffix(NEUTRAL), EXEMPT],
				dependencyTypesNot: ["type-only"],
			},
		),
		rule(
			"routes",
			`A route may import: ${[...ROUTE_IMPORTS, ...NEUTRAL].join(", ")}`,
			{ path: ROUTES },
			{
				path: `^(apps/web[^/]*/src|packages)/.*${CODE}`,
				pathNot: suffix([...ROUTE_IMPORTS, ...NEUTRAL]),
				dependencyTypesNot: ["type-only"],
			},
		),
		rule(
			"routes-imported",
			"Only routeTree.gen.ts imports a route: elsewhere, use getRouteApi()",
			{ path: "^apps/web", pathNot: [ROUTE_TREE, TESTS] },
			{ path: ROUTES },
		),
		rule(
			"route-tree-imported",
			"Only router.tsx imports routeTree.gen.ts",
			{ path: "^apps/web", pathNot: ["/src/router[.]tsx?$", TESTS] },
			{ path: ROUTE_TREE },
		),
		rule(
			"routes-no-private",
			"No file or folder starting with - in routes/: that code goes in a feature",
			{ path: `${ROUTES}(-|.*/-)` },
			{},
		),
		rule(
			"apps-isolated",
			"An app imports neither another app nor a service",
			{ path: "^apps/([^/]+)/" },
			{ path: "^(apps|services)/", pathNot: ["^apps/$1/", APP_TYPE] },
		),
		rule(
			"apps-isolated-app-type",
			"The API's app file is imported for its AppType only (import type)",
			{ path: "^apps/", pathNot: "^apps/api[^/]*/" },
			{ path: APP_TYPE, dependencyTypesNot: ["type-only"] },
		),
		rule(
			"services-isolated",
			"A folder of services/ calls another one or an app over the network, never by import",
			{ path: "^services/([^/]+)/" },
			{ path: "^(apps|services)/", pathNot: "^services/$1/" },
		),
		rule(
			"packages-independent",
			"A package never imports an app or a service",
			{ path: "^packages/" },
			{ path: "^(apps|services)/" },
		),
		rule(
			"groups-isolated",
			"A group doesn't import another group: go through src/shared/",
			{ path: "^apps/([^/]+)/src/features/([^/]+)/" },
			{
				path: "^apps/[^/]+/src/features/",
				pathNot: "^apps/$1/src/features/$2/",
			},
		),
		rule(
			"features-isolated",
			"A feature uses only its own files and its group's shared/",
			{ path: "^apps/(web[^/]*)/src/features/([^/]+)/features/([^/]+)/" },
			{
				path: "^apps/$1/src/features/$2/features/",
				pathNot: "^apps/$1/src/features/$2/features/$3/",
			},
		),
		rule(
			"group-shared-independent",
			"A group's shared/ never imports its features",
			{ path: "^apps/(web[^/]*)/src/features/([^/]+)/shared/" },
			{ path: "^apps/$1/src/features/$2/features/" },
		),
		rule(
			"web-shared-independent",
			"src/shared/ never imports a group",
			{ path: "^apps/web[^/]*/src/shared/" },
			{ path: "^apps/web[^/]*/src/features/" },
		),
		rule(
			"shared-components-downward",
			"Shared components import downward only: app → composite → ui",
			{ path: "^(apps/web[^/]*/src/shared/components)/(ui|composite)/" },
			{ path: "^$1/(app|composite)/", pathNot: "^$1/$2/" },
		),
		rule(
			"component-private",
			"Outside its folder, only a component's .component, .type, .constant and .error are importable",
			{ pathNot: `^${COMPONENT_DIR}/` },
			PRIVATE,
		),
		rule(
			"component-private-between",
			"A component doesn't use another component's private files",
			{ path: `^(${COMPONENT_DIR})/` },
			{ ...PRIVATE, pathNot: ["^$1/", PRIVATE.pathNot] },
		),
		rule(
			"api-modules-isolated",
			"A module uses another module only through its .service, .type, .constant and .error",
			{
				path: "^apps/(api[^/]*)/src/modules/([^/]+)/",
				pathNot: suffix(["db-schema"]),
			},
			{
				path: "^apps/api[^/]*/src/modules/",
				pathNot: ["^apps/$1/src/modules/$2/", suffix(["service", ...NEUTRAL])],
			},
		),
		rule(
			"api-shared-independent",
			"shared/ never imports a module (except .db, which reads the .db-schema files)",
			{ path: "^apps/api[^/]*/src/shared/", pathNot: suffix(["db"]) },
			{ path: "^apps/api[^/]*/src/modules/" },
		),
		rule(
			"no-test-in-prod",
			"Production code imports no test",
			{ pathNot: TESTS },
			{ path: TESTS },
		),
		rule(
			"repository-orm-only",
			"A repository uses no library other than the ORM",
			{ path: suffix(["repository"]) },
			{
				path: "node_modules",
				pathNot: `node_modules/(${ORM.join("|")})(/|$)`,
				dependencyTypesNot: ["type-only"],
			},
		),
	],
	options: {
		doNotFollow: { path: "node_modules" },
		// Only src/ is checked: tool configs, scripts and migrations stay out.
		exclude: { path: "^(apps|services|packages)/[^/]+/(?!src(/|$))" },
		tsPreCompilationDeps: true, // so import type is seen, and marked type-only
		enhancedResolveOptions: {
			exportsFields: ["exports"],
			conditionNames: ["import", "require", "node", "default", "types"],
		},
	},
};
