#!/usr/bin/env node
// Copies MyCi's Claude Code rules (claude/) into the app's .claude/rules/myci/, where
// Claude Code loads them, each file only for the paths it names.
// Run from the app's root, in its postinstall. The copy is replaced every time, so a
// rule is changed in MyCi, never in the copy.
import { cpSync, rmSync } from "node:fs";

const target = ".claude/rules/myci";
rmSync(target, { recursive: true, force: true });
cpSync(new URL("./claude/", import.meta.url), target, { recursive: true });
