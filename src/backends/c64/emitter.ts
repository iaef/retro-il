import { BasicLine, buildPrg, formatListing } from "./basic.js";
import { MEM, REG, isSafeDataRam, spriteDataAddress, spritePointerValue, spriteDataFitsProgram } from "./memory.js";
import { BASIC_START } from "./basic.js";
import type { GameSpec, EntitySpec } from "../../description/spec.js";
import { sideScrollerBrick } from "./bricks/side-scroller.js";

export interface C64Options {
  border?: number;
  background?: number;
  sprite?: number[];
}

export interface C64Output {
  listing: string;
  prg: Uint8Array;
  spriteCount: number;
  warnings: string[];
}

export function defaultSprite(): number[] {
  const rows: number[] = [
    0x00, 0x00, 0x00,
    0x00, 0x7e, 0x00,
    0x00, 0x7e, 0x00,
    0x07, 0xff, 0xe0,
    0x1f, 0xff, 0xf8,
    0x3f, 0xff, 0xfc,
    0x7f, 0xff, 0xfe,
    0x7f, 0xff, 0xfe,
    0x7f, 0xff, 0xfe,
    0xff, 0xff, 0xff,
    0xff, 0xff, 0xff,
    0xff, 0xff, 0xff,
    0x7f, 0xff, 0xfe,
    0x7f, 0xff, 0xfe,
    0x3f, 0xff, 0xfc,
    0x1f, 0xff, 0xf8,
    0x07, 0xff, 0xe0,
    0x00, 0x7e, 0x00,
    0x00, 0x7e, 0x00,
    0x00, 0x00, 0x00,
  ];
  const bytes = new Array<number>(MEM.SPRITE_SIZE).fill(0);
  for (let i = 0; i < rows.length && i < MEM.SPRITE_SIZE; i++) bytes[i] = rows[i]!;
  return bytes;
}

function drifterSpecs(spec: GameSpec): EntitySpec[] {
  return (spec.entities ?? []).filter((e) => e.kind === "drifter");
}

export function emitC64(spec: GameSpec, opts: C64Options = {}): C64Output {
  const warnings: string[] = [];
  const sprites = drifterSpecs(spec);
  if (sprites.length > MEM.MAX_SPRITES) {
    throw new Error(
      `c64: ${sprites.length} sprites exceeds the ${MEM.MAX_SPRITES}-sprite hardware limit; ` +
        `use the sprite-pool pattern (multiplexing) once implemented`,
    );
  }
  const border = opts.border ?? 0;
  const background = opts.background ?? 1;
  const spriteBytes = opts.sprite ?? defaultSprite();
  if (spriteBytes.length !== MEM.SPRITE_SIZE) {
    throw new Error(`c64: sprite data must be exactly ${MEM.SPRITE_SIZE} bytes`);
  }
  for (let i = 0; i < sprites.length; i++) {
    if (!isSafeDataRam(spriteDataAddress(i))) throw new Error(`c64: sprite data address unsafe for sprite ${i}`);
  }

  const lines: BasicLine[] = [];
  let n = 0;
  const next = (step = 10) => (n += step);
  lines.push({ n: next(), text: "REM RETRO-IL C64" });
  lines.push({ n: next(), text: `POKE ${REG.BORDER},${border}: POKE ${REG.BACKGROUND},${background}` });
  lines.push({ n: next(), text: `POKE ${REG.SPRITE_ENABLE},${(1 << sprites.length) - 1 || 0}` });

  const updateLines: number[] = [];
  const spriteUpdateLines: number[] = [];
  let brickUpdateLine = -1;
  let brickUpdateText: string | undefined;
  let brickSubLines: { n: number; text: string }[] = [];
  const usesScroller = (spec.patterns ?? []).includes("side-scroller");
  if (usesScroller) {
    const brick = sideScrollerBrick(spec.patternParams?.["side-scroller"] ?? {});
    for (const t of brick.setupLines) lines.push({ n: next(), text: t });
    brickUpdateText = brick.updateLine;
    brickSubLines = brick.subroutineLines;
    brickUpdateLine = next();
    updateLines.push(brickUpdateLine);
  }
  sprites.forEach((s, i) => {
    const base = spriteDataAddress(i);
    lines.push({ n: next(), text: `POKE ${MEM.SPRITE_PTR_BASE + i},${spritePointerValue(i)}` });
    lines.push({ n: next(), text: `POKE ${REG.SPRITE_COLOR_BASE + i},14` });
    lines.push({ n: next(), text: `FOR I=0 TO ${MEM.SPRITE_SIZE - 1}: READ B: POKE ${base + i},B: NEXT I` });
    lines.push({ n: next(), text: `X${i}=${s.x ?? 0}: Y${i}=${s.y ?? 0}` });
    spriteUpdateLines.push(next());
    updateLines.push(spriteUpdateLines[i]!);
  });

  const dataChunks: number[][] = [];
  for (let i = 0; i < sprites.length; i++) {
    for (let c = 0; c < MEM.SPRITE_SIZE; c += 16) {
      dataChunks.push(spriteBytes.slice(c, c + 16));
    }
  }
  for (const chunk of dataChunks) {
    lines.push({ n: next(), text: `DATA ${chunk.join(",")}` });
  }
  lines.push({ n: next(), text: "RESTORE" });

  const firstUpdate = updateLines[0] ?? next();
  sprites.forEach((s, i) => {
    const vx = (s.vx ?? 0) / 60;
    const vy = (s.vy ?? 0) / 60;
    const ln = spriteUpdateLines[i]!;
    lines.push({
      n: ln,
      text:
        `X${i}=X${i}+(${vx}): Y${i}=Y${i}+(${vy}): ` +
        `IF X${i}<24 THEN X${i}=24: IF X${i}>300 THEN X${i}=300: ` +
        `IF Y${i}<50 THEN Y${i}=50: IF Y${i}>229 THEN Y${i}=229: ` +
        `POKE ${REG.SPRITE_X_BASE + 2 * i},X${i}: POKE ${REG.SPRITE_Y_BASE + 2 * i},Y${i}`,
    });
  });
  if (brickUpdateText !== undefined) {
    lines.push({ n: brickUpdateLine, text: brickUpdateText });
  }
  lines.push({ n: next(), text: `GOTO ${firstUpdate}` });
  for (const sub of brickSubLines) {
    if (lines.some((l) => l.n === sub.n)) throw new Error(`c64: line number collision at ${sub.n}`);
    lines.push(sub);
  }
  if (sprites.length === 0) warnings.push("c64: no drifter entities; emitted an empty shell");

  const prg = buildPrg(lines);
  if (!spriteDataFitsProgram(prg.length)) {
    throw new Error(
      `c64: BASIC program (${prg.length} bytes) would overlap sprite data at $${MEM.SPRITE_DATA_BASE.toString(16)}; ` +
        `shrink the program or move to the ML path (M4)`,
    );
  }

  return {
    listing: formatListing(lines),
    prg,
    spriteCount: sprites.length,
    warnings,
  };
}
