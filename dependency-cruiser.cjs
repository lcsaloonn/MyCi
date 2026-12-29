// Where each file goes and which project files it may import: see claude/architecture/.
// biome.json checks the rest: file names, libraries, and the code inside files.
// The extensions (where they go, what they import) come from extensions.cjs.
// Run it with check-structure.mjs, once per app, service and package.

const { existsSync, readdirSync, readFileSync } = require("node:fs");
const {
	LIBRARIES,
	ROUTE_FILES,
	ZONES: EXTENSIONS,
	NEUTRAL,
} = require("./extensions.cjs");

// ---------------------------------------------------------------- Tools
const suffix = (names) => `[.](${names.join("|")})[.]tsx?$`;
const CODE = "[.][cm]?[jt]sx?$"; // CSS, images and JSON stay importable
const TESTS = "(^|/)__test__/";
const EXEMPT = "[.](d|gen)[.]ts$";

// The one type-only import across zones: a frontend gets the API's AppType.
const APP_TYPE = "^apps/api[^/]*/src/app[.]ts$";
const ROUTES = "^apps/web[^/]*/src/routes/";
const ROUTE_TREE = "^apps/web[^/]*/src/routeTree[.]gen[.]ts$";
const ROUTE_IMPORTS = ROUTE_FILES.canImport;
const ORM = [
	...new Set(LIBRARIES.orm.packages.map((name) => name.replace("/**", ""))),
];

// ---------------------------------------------------------------- Can import
// Each zone's extensions and what they may import (.type and co. have their own rule).
const layersOf = (zone) =>
	Object.fromEntries(
		Object.entries(EXTENSIONS[zone])
			.filter(([, entry]) => !entry.neutral)
			.map(([role, entry]) => [role, entry.canImport]),
	);

// ---------------------------------------------------------------- Where each file goes
// folder → the extensions it holds, for the extensions that pass `keep`
const byFolder = (zone, keep = () => true) => {
	const map = {};
	for (const [role, entry] of Object.entries(EXTENSIONS[zone])) {
		for (const folder of entry.folders ?? []) {
			if (keep(entry, folder)) {
				map[folder] = [...(map[folder] ?? []), role];
			}
		}
	}
	return map;
};
const pattern = (folder) => folder.replace(/<[^>]+>/g, "[^/]+");
const folders = (map, rename = (folder) => folder) =>
	Object.entries(map).map(
		([folder, roles]) => `${pattern(rename(folder))}/.*${suffix(roles)}`,
	);
const flat = (zone) =>
	`[^/]+${suffix(Object.keys(EXTENSIONS[zone]).filter((role) => role !== "contract"))}`;

const GROUP = "features/[^/]+/";
const inScope = (scope) => (entry) => entry.scope === scope;
// In the app's shared/, a component folder sits in app/, composite/ or ui/.
const sharedFolder = (folder) =>
	folder === "components" ? "components/(app|composite|ui)/[^/]+" : folder;
const apiShared = (_entry, folder) => folder.startsWith("shared/");
const TYPES = NEUTRAL.filter((role) => role !== "contract");

const PLACES = {
	web: [
		"(main|app|router)[.]tsx?$",
		"routeTree[.]gen[.]ts$",
		"routes/.*[.]tsx?$",
		...folders(byFolder("web", inScope("group"))).map((p) => GROUP + p),
		...folders(byFolder("web", inScope("feature"))).map(
			(p) => `${GROUP}(features/[^/]+|shared)/${p}`,
		),
		...folders(byFolder("web", inScope("feature")), sharedFolder).map(
			(p) => `shared/${p}`,
		),
		...folders(byFolder("web", inScope("app"))).map((p) => `shared/${p}`),
	],
	api: [
		"(main|app|router|server)[.]ts$",
		`modules/[^/]+/[^/]+${suffix(byFolder("api").module)}`,
		...folders(byFolder("api", apiShared)),
	],
	services: ["(main|server)[.]ts$", flat("services")],
	ui: folders(byFolder("ui")),
	shared: [
		`helpers/.*${suffix(["helper"])}`,
		`types/.*${suffix(TYPES)}`,
		`types/contracts/[^/]+/.*${suffix(["contract", ...TYPES])}`,
	],
	db: [flat("db")],
	other: [flat("other")],
};

// ---------------------------------------------------------------- Zones
// deny: the packages the zone may not use (null: any its package.json declares)
const ZONES = {
	web: { root: "^apps/web[^/]*/src/", deny: "^packages/db/" },
	api: { root: "^apps/api[^/]*/src/", deny: "^packages/ui/" },
	services: { root: "^services/[^/]+/src/", deny: "^packages/ui/" },
	ui: { root: "^packages/ui/src/", deny: "^packages/(?!ui/|shared/)" },
	db: { root: "^packages/db/src/", deny: "^packages/(?!db/|shared/)" },
	shared: { root: "^packages/shared/src/", deny: "^packages/(?!shared/)" },
	other: { root: "^packages/(?!(shared|db|ui)/)[^/]+/src/", deny: null },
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

const zoneRules = Object.entries(ZONES).flatMap(([zone, { root, deny }]) => {
	const layers = layersOf(zone);
	const misplaced = {
		path: `${root}.*${CODE}`,
		pathNot: [...PLACES[zone].map((p) => root + p), TESTS, EXEMPT],
	};
	const where =
		"Wrong folder or unknown role: see .claude/rules/myci/architecture/";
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
});

// A component folder: everything in it but its .component and neutral files is private.
const COMPONENT_DIR =
	"(?:apps/web[^/]*/src/(?:shared/components/(?:app|composite|ui)|features/[^/]+/(?:features/[^/]+|shared)/components)|packages/ui/src/components)/[^/]+";
const PRIVATE = {
	path: `^${COMPONENT_DIR}/.*${CODE}`,
	pathNot: suffix(["component", ...NEUTRAL]),
};
const NEUTRAL_FROM = { path: suffix(NEUTRAL), pathNot: ROUTES };

// ---------------------------------------------------------------- Ignores
// A file skips one rule with a comment that names it and says why:
//   // myci-ignore web-component: shown on every page, it loads its own count
// ponytail: the whole file skips that rule; per-import ignores if a file ever needs them.
const IGNORE = /\/\/[ \t]*myci-ignore[ \t]+([\w-]+):[ \t]*\S/g; // the reason is on the same line
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// rule name → the files that skip it (paths from the app's root, as dependency-cruiser sees them)
const findIgnores = () => {
	const ignores = {};
	const sources = ["apps", "services", "packages"]
		.filter((top) => existsSync(top))
		.flatMap((top) => readdirSync(top).map((name) => `${top}/${name}/src`))
		.filter((src) => existsSync(src));
	for (const src of sources) {
		for (const name of readdirSync(src, { recursive: true })) {
			const file = `${src}/${name.replaceAll("\\", "/")}`;
			if (!new RegExp(CODE).test(file)) {
				continue;
			}
			for (const [, rule] of readFileSync(file, "utf8").matchAll(IGNORE)) {
				ignores[rule] = [...(ignores[rule] ?? []), `^${escape(file)}$`];
			}
		}
	}
	return ignores;
};

const IGNORES = findIgnores();
const withIgnores = (rule) =>
	IGNORES[rule.name]
		? {
				...rule,
				from: {
					...rule.from,
					pathNot: [rule.from.pathNot ?? [], IGNORES[rule.name]].flat(),
				},
			}
		: rule;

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
	].map(withIgnores),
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
