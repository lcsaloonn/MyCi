#!/usr/bin/env node
// Checks where files go and what they import (claude/architecture/), with dependency-cruiser.
// One run per app, service and package: each has its own "@/" alias in its tsconfig.json.
// Each run follows no other zone, so one zone's alias never resolves another zone's imports.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const depcruise = fileURLToPath(
	new URL(
		"../../bin/dependency-cruiser.mjs",
		import.meta.resolve("dependency-cruiser"),
	),
);
const config = fileURLToPath(
	new URL("./dependency-cruiser.cjs", import.meta.url),
);

const zones = ["apps", "services", "packages"]
	.filter((top) => existsSync(top))
	.flatMap((top) => readdirSync(top).map((name) => `${top}/${name}`))
	.filter((zone) => existsSync(`${zone}/src`));

const check = (zone) => {
	const tsConfig = existsSync(`${zone}/tsconfig.json`)
		? ["--ts-config", `${zone}/tsconfig.json`]
		: [];
	const otherZones = `node_modules|^(?!${zone}/)(apps|services|packages)/`;
	try {
		execFileSync(
			process.execPath,
			[depcruise, "-c", config, ...tsConfig, "-X", otherZones, `${zone}/src`],
			{ stdio: "inherit" },
		);
		return true;
	} catch {
		return false;
	}
};

const failed = zones.filter((zone) => !check(zone));
if (failed.length > 0) {
	console.error(`check-structure: errors in ${failed.join(", ")}`);
	process.exit(1);
}
