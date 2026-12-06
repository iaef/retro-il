#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildC64 } from "../backends/c64/build.js";
import { emitC64Ml } from "../backends/c64/emitter-ml.js";
import { buildPico8 } from "../backends/pico8/build.js";
import { validatePico8 } from "../validate/pico8.js";
import { validateC64 } from "../validate/c64.js";
import { PICO8 as PICO8_TOKEN_BUDGET_OBJ } from "../backends/pico8/emitter.js";
const PICO8_TOKEN_BUDGET = PICO8_TOKEN_BUDGET_OBJ.TOKEN_BUDGET;
import { formatIssues, hasErrors } from "../validate/validate.js";
import "../patterns/fixed-loop.js";
import "../patterns/side-scroller.js";
import "../patterns/sprite-pool.js";
import "../patterns/raster-bar.js";
import "../patterns/contracts.js";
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
if (target !== "c64" && target !== "pico8") {
  console.error(`unsupported target: ${target ?? "(none)"} (available: c64, pico8)`);
  process.exit(2);
}

const spec = JSON.parse(readFileSync(specPath, "utf8")) as GameSpec & { c64?: { ml?: boolean } };
if (target === "pico8") {
  const r = buildPico8(spec, outDir);
  console.log(`built ${spec.name ?? specPath} (pico8)`);
  console.log(`  cart:    ${r.p8Path}`);
  console.log(`  tokens:  ~${r.tokenEstimate}/${PICO8_TOKEN_BUDGET}`);
  for (const w of r.warnings) console.log(`  warning: ${w}`);
  const issues = validatePico8(spec, r.tokenEstimate);
  if (issues.length > 0) {
    console.log("validation:");
    console.log(formatIssues(issues).replace(/^/gm, "  "));
    if (hasErrors(issues)) process.exit(1);
  } else {
    console.log("validation: ok");
  }
  process.exit(0);
}
const useMl = spec.c64?.ml === true;
const result = useMl
  ? (() => { const o = emitC64Ml(spec); return { ...o, basPath: "", prgPath: "" }; })()
  : buildC64(spec, outDir);
if (useMl) {
  const { mkdirSync, writeFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  mkdirSync(outDir, { recursive: true });
  result.basPath = join(outDir, "game-ml.bas");
  result.prgPath = join(outDir, "game-ml.prg");
  writeFileSync(result.basPath, result.listing, "utf8");
  writeFileSync(result.prgPath, Buffer.from(result.prg));
}
console.log(`built ${spec.name ?? specPath}`);
console.log(`  listing: ${result.basPath}`);
console.log(`  prg:     ${result.prgPath} (${result.prg.length} bytes)`);
for (const w of result.warnings) console.log(`  warning: ${w}`);
const issues = validateC64(spec, result.prg.length, useMl ? (result as { mlBytes?: number }).mlBytes ?? 0 : 0);
if (issues.length > 0) {
  console.log("validation:");
  console.log(formatIssues(issues).replace(/^/gm, "  "));
  if (hasErrors(issues)) process.exit(1);
} else {
  console.log("validation: ok");
}
