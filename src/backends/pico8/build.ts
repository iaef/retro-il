import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { emitPico8, Pico8Output } from "./emitter.js";
import type { GameSpec } from "../../description/spec.js";

export interface Pico8BuildResult extends Pico8Output {
  p8Path: string;
}

export function buildPico8(spec: GameSpec, outDir: string): Pico8BuildResult {
  const out = emitPico8(spec);
  mkdirSync(outDir, { recursive: true });
  const p8Path = join(outDir, "game.p8");
  writeFileSync(p8Path, out.p8, "utf8");
  return { ...out, p8Path };
}
