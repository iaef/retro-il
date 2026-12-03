#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildC64 } from "../backends/c64/build.js";
import type { GameSpec } from "../description/spec.js";

function usage(): never {
  console.error("usage: retro-il build <spec.json> --target c64 --out <dir>");
  process.exit(2);
}

const args = process.argv.slice(2);
if (args[0] !== "build" || args.length < 2) usage();
const specPath = resolve(args[1]!);
const targetIdx = args.indexOf("--target");
const outIdx = args.indexOf("--out");
const target = targetIdx >= 0 ? args[targetIdx + 1] : undefined;
const outDir = outIdx >= 0 ? resolve(args[outIdx + 1]!) : "build";
if (target !== "c64") {
  console.error(`unsupported target: ${target ?? "(none)"} (available: c64)`);
  process.exit(2);
}

const spec = JSON.parse(readFileSync(specPath, "utf8")) as GameSpec;
const result = buildC64(spec, outDir);
console.log(`built ${spec.name ?? specPath}`);
console.log(`  listing: ${result.basPath}`);
console.log(`  prg:     ${result.prgPath} (${result.prg.length} bytes)`);
for (const w of result.warnings) console.log(`  warning: ${w}`);
