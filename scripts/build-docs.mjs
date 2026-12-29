// Writes the extension tables of claude/architecture/*.md from extensions.cjs, between
// <!-- extensions:<name> --> and <!-- /extensions -->. Run by `pnpm build`.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import extensions from "../extensions.cjs";

const { FAMILIES, ROUTE_FILES, ZONES } = extensions;
const DIR = new URL("../claude/architecture/", import.meta.url);

const code = (text) => `\`${text}\``;
const row = (cells) => `| ${cells.join(" | ")} |`;
const table = (header, rows) =>
	[row(header), row(header.map(() => "---")), ...rows.map(row)].join("\n");

const own = (family) =>
	Object.entries(family).filter(([, entry]) => !entry.neutral);

// Where a web file goes, in words: `hooks/`, or its component's folder.
const webFolder = (role, { folders, scope }) =>
	folders
		.map((folder) => {
			if (folder === "components" && role !== "component") {
				return "its component's folder";
			}
			if (scope === "group") {
				return `the group's ${code(`${folder}/`)}`;
			}
			return code(scope === "app" ? `shared/${folder}/` : `${folder}/`);
		})
		.join(", or ");

// Where an API file goes, in words: module, the module's `services/`, or `shared/clients/`.
const apiFolder = ({ folders }) =>
	folders
		.map((folder) => {
			if (folder === "module") {
				return "module";
			}
			if (folder.startsWith("module/")) {
				return `the module's ${code(`${folder.slice("module/".length)}/`)}`;
			}
			return code(`${folder}/`);
		})
		.join(", ");

const TABLES = {
	everywhere: () =>
		table(
			["Extension", "Role"],
			Object.entries(ZONES.shared)
				.filter(([, entry]) => entry.neutral)
				.map(([role, entry]) => [code(`.${role}`), entry.role]),
		),
	web: () =>
		table(
			["Extension", "Role", "Folder", "Can import"],
			[
				[
					`files in ${code("routes/")}`,
					ROUTE_FILES.role,
					code("routes/"),
					ROUTE_FILES.canImport.join(", "),
				],
				...own(FAMILIES.web).map(([role, entry]) => [
					code(`.${role}`),
					entry.role,
					webFolder(role, entry),
					entry.canImport.join(", "),
				]),
			],
		),
	api: () =>
		table(
			["Extension", "Role", "Folder", "Can import"],
			own(ZONES.api).map(([role, entry]) => [
				code(`.${role}`),
				entry.role,
				apiFolder(entry),
				entry.canImport.join(", "),
			]),
		),
	services: () =>
		table(
			["Extension", "Role", "Can import"],
			own(ZONES.services).map(([role, entry]) => [
				code(`.${role}`),
				entry.role,
				entry.canImport.join(", "),
			]),
		),
};

const MARKER = /<!-- extensions:(\w+) -->[\s\S]*?<!-- \/extensions -->/g;

for (const name of readdirSync(DIR).filter((file) => file.endsWith(".md"))) {
	const file = new URL(name, DIR);
	const text = readFileSync(file, "utf8").replace(
		MARKER,
		(_, table) =>
			`<!-- extensions:${table} -->\n\n${TABLES[table]()}\n\n<!-- /extensions -->`,
	);
	writeFileSync(file, text);
}
