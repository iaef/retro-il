import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { emitC64, C64Options } from "./emitter.js";
import type { GameSpec } from "../../description/spec.js";

export interface BuildResult {
  basPath: string;
  prgPath: string;
  listing: string;
  prg: Uint8Array;
  warnings: string[];
}

export function buildC64(spec: GameSpec, outDir: string): BuildResult {
  const c64 = (spec as GameSpec & { c64?: C64Options }).c64 ?? {};
  const out = emitC64(spec, c64);
  mkdirSync(outDir, { recursive: true });
  const basPath = join(outDir, "game.bas");
  const prgPath = join(outDir, "game.prg");
  writeFileSync(basPath, out.listing, "utf8");
  writeFileSync(prgPath, Buffer.from(out.prg));
  return { basPath, prgPath, listing: out.listing, prg: out.prg, warnings: out.warnings };
}
