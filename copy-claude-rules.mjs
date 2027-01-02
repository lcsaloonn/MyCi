#!/usr/bin/env node
// Copies MyCi's Claude Code files (claude/) into the app, where Claude Code loads them:
// architecture/ and rules/ into .claude/rules/myci/ (each file only for the paths it
// names, or everywhere if it names none), commands/ into .claude/commands/myci/.
// Run from the app's root, in its postinstall. The copies are replaced every time, so a
// rule or command is changed in MyCi, never in the copy.
import { cpSync, rmSync } from "node:fs";

const claude = (dir) => new URL(`./claude/${dir}/`, import.meta.url);
const rules = ".claude/rules/myci";
const commands = ".claude/commands/myci";

for (const target of [rules, commands]) {
	rmSync(target, { recursive: true, force: true });
}
cpSync(claude("rules"), rules, { recursive: true });
cpSync(claude("architecture"), `${rules}/architecture`, { recursive: true });
cpSync(claude("commands"), commands, { recursive: true });
