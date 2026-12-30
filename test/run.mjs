// MyCi's own test: runs Biome on two sample apps, set up the way an app installs MyCi.
// test/good/ must pass. test/bad/ must fail, each file with its rule.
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

// test/bad/: each file and the rule it breaks
const API = "apps/api/src/modules/user";
const WEB = "apps/web/src/features/user";
const EXPECTED = [
	[`${API}/services/find-users.service.ts`, "lint/style/noRestrictedGlobals"],
	[`${API}/services/delete-users.service.ts`, "lint/style/noRestrictedImports"],
	[`${API}/user.helper.ts`, "lint/style/noProcessEnv"],
	[`${API}/userThing.ts`, "lint/style/useFilenamingConvention"],
	[
		`${WEB}/components/user-card/user-card.component.tsx`,
		"lint/style/noRestrictedImports",
	],
	[`${WEB}/views/user-list.view.tsx`, "lint/style/noRestrictedImports"],
	[
		"packages/shared/src/user-list.view.tsx",
		"lint/style/useFilenamingConvention",
	],
];

// A copy of the sample outside MyCi, with MyCi in its node_modules, as an app has it.
// Its package.json declares the libraries it imports, so only the rules under test fail.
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
	return app;
};

const biome = (app) => {
	const { status, stdout, stderr } = spawnSync(
		process.execPath,
		[BIOME, "ci", "--colors=off", "."],
		{ cwd: app, encoding: "utf8" },
	);
	return {
		ok: status === 0,
		output: `${stdout}${stderr}`.replaceAll("\\", "/"),
	};
};

const failures = [];

const good = install("good");
const goodRun = biome(good);
if (!goodRun.ok) {
	failures.push(`test/good fails:\n${goodRun.output}`);
}

const bad = install("bad");
const lines = biome(bad).output.split("\n");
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
