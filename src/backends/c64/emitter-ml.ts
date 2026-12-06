import { BasicLine, buildPrg, formatListing } from "./basic.js";
import { ML_BASE } from "./ml.js";
import { MEM as MEMMAP } from "./memory.js";
import { combineMl, mlInit, mlScrollStep, mlSpriteUpdate, mlRasterBar, MlProgram } from "./ml.js";
import { sideScrollerPattern } from "../../patterns/side-scroller.js";
import { rasterBarPattern } from "../../patterns/raster-bar.js";
import type { GameSpec } from "../../description/spec.js";

export interface C64MlOutput {
  listing: string;
  prg: Uint8Array;
  mlBytes: number;
  spriteCount: number;
  warnings: string[];
}

export function emitC64Ml(spec: GameSpec): C64MlOutput {
  const warnings: string[] = [];
  const sprites = (spec.entities ?? []).filter((e) => e.kind === "drifter");
  if (sprites.length > MEMMAP.MAX_SPRITES) {
    throw new Error(
      `c64-ml: ${sprites.length} sprites exceeds the ${MEMMAP.MAX_SPRITES} hardware limit; ` +
        `enable the sprite-pool pattern for multiplexing`,
    );
  }
  const patterns = spec.patterns ?? [];
  const parts: { name: string; prog: MlProgram }[] = [{ name: "init", prog: mlInit() }];
  if (patterns.includes(sideScrollerPattern.id)) parts.push({ name: "scroll", prog: mlScrollStep() });
  if (sprites.length > 0) parts.push({ name: "sprites", prog: mlSpriteUpdate() });
  const barLine = spec.patternParams?.[rasterBarPattern.id]?.line;
  if (patterns.includes(rasterBarPattern.id)) {
    parts.push({ name: "bar", prog: mlRasterBar(typeof barLine === "number" ? barLine : 50) });
  }
  const ml = combineMl(parts);

  const lines: BasicLine[] = [];
  let n = 0;
  const next = (step = 10) => (n += step);
  lines.push({ n: next(), text: "REM RETRO-IL C64 ML" });
  lines.push({ n: next(), text: `FOR I=0 TO ${ml.bytes.length - 1}: READ B: POKE ${ML_BASE}+I,B: NEXT I` });
  for (let i = 0; i < ml.bytes.length; i += 16) {
    lines.push({ n: next(), text: `DATA ${[...ml.bytes.slice(i, i + 16)].join(",")}` });
  }
  lines.push({ n: next(), text: "RESTORE" });
  lines.push({ n: next(), text: `SYS ${ml.labels.get("init")}` });
  if (patterns.includes(sideScrollerPattern.id)) {
    lines.push({ n: next(), text: `SC=0` });
  }

  const scrollEntry = ml.labels.get("scroll");
  const spriteEntry = ml.labels.get("sprites");
  const firstUpdate = next();
  sprites.forEach((s, i) => {
    lines.push({
      n: next(),
      text:
        `X${i}=${s.x ?? 0}: Y${i}=${s.y ?? 0}: POKE ${16 + 2 * i},X${i}: POKE ${17 + 2 * i},Y${i}`,
    });
  });
  lines.push({
    n: firstUpdate,
    text: [
      sprites.length > 0 && spriteEntry !== undefined ? `SYS ${spriteEntry}` : "",
      patterns.includes(sideScrollerPattern.id) && scrollEntry !== undefined
        ? `SC=SC+1: IF SC>=8 THEN SC=0: SYS ${scrollEntry}`
        : "",
    ].filter(Boolean).join(": ") || "NOP",
  });
  lines.push({ n: next(), text: `GOTO ${firstUpdate}` });
  if (sprites.length === 0) warnings.push("c64-ml: no drifter entities; emitted shell only");

  return {
    listing: formatListing(lines),
    prg: buildPrg(lines),
    mlBytes: ml.bytes.length,
    spriteCount: sprites.length,
    warnings,
  };
}
