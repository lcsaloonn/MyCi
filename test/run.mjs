// MyCi's own test: runs Biome and check-structure on two sample apps, set up the way an
// app installs MyCi. test/good/ must pass. test/bad/ must fail, each file with its rule.
import { spawnSync } from "node:child_process";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const MYCI = fileURLToPath(new URL("..", import.meta.url));
const BIOME = join(MYCI, "node_modules/@biomejs/biome/bin/biome");
const CHECK_STRUCTURE = join(MYCI, "check-structure.mjs");

// test/bad/: each file and the rule it breaks
const API = "apps/api/src";
const WEB = "apps/web/src/features";
const EXPECTED = [
	[`${API}/modules/user/user.route.ts`, "error api-route:"],
	[`${API}/modules/user/user.client.ts`, "error api-place:"],
	[`${API}/lib/mail.client.ts`, "error app-shared-independent:"],
	[
		`${API}/modules/post/services/find-posts.service.ts`,
		"error api-modules-isolated:",
	],
	[
		`${API}/modules/user/services/find-users.service.ts`,
		"lint/style/noRestrictedGlobals",
	],
	[`${API}/modules/user/userThing.ts`, "lint/style/useFilenamingConvention"],
	[
		`${WEB}/user/features/list/components/user-card/user-card.component.tsx`,
		"error features-isolated:",
	],
	[`${WEB}/user/views/user-list.view.tsx`, "error groups-isolated:"],
];

// A copy of the sample outside MyCi, with MyCi in its node_modules, as an app has it.
const install = (sample) => {
	const app = mkdtempSync(join(tmpdir(), `myci-${sample}-`));
	cpSync(fileURLToPath(new URL(sample, import.meta.url)), app, {
		recursive: true,
	});
	mkdirSync(join(app, "node_modules/@lcsaloonn"), { recursive: true });
	symlinkSync(MYCI, join(app, "node_modules/@lcsaloonn/myci"), "junction");
	writeFileSync(
		join(app, "biome.json"),
		'{ "extends": ["@lcsaloonn/myci/biome"] }\n',
	);
	writeFileSync(
		join(app, "package.json"),
		`${JSON.stringify({ name: `myci-${sample}`, private: true }, null, "\t")}\n`,
	);
	return app;
};

const run = (app, script, args = []) => {
	const { status, stdout, stderr } = spawnSync(
		process.execPath,
		[script, ...args],
		{ cwd: app, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } },
	);
	return {
		ok: status === 0,
		output: `${stdout}${stderr}`.replaceAll("\\", "/"),
	};
};

const checks = [
	[BIOME, ["ci", "--colors=off", "."]],
	[CHECK_STRUCTURE, []],
];
const failures = [];

const good = install("good");
for (const [script, args] of checks) {
	const { ok, output } = run(good, script, args);
	if (!ok) {
		failures.push(`test/good fails:\n${output}`);
	}
}

const bad = install("bad");
const lines = checks
	.map(([script, args]) => run(bad, script, args).output)
	.join("\n")
	.split("\n");
for (const [file, rule] of EXPECTED) {
	if (!lines.some((line) => line.includes(file) && line.includes(rule))) {
		failures.push(`test/bad: ${file} should fail ${rule}`);
	}
}

for (const app of [good, bad]) {
	rmSync(app, { recursive: true, force: true });
}
if (failures.length > 0) {
	console.error(failures.join("\n\n"));
	process.exit(1);
}
console.log(
	`MyCi test: test/good passes, test/bad fails ${EXPECTED.length} rules`,
);
