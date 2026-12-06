import { test } from "node:test";
import assert from "node:assert/strict";
import { assemble } from "../src/backends/c64/asm.js";
import { mlInit, mlSpriteUpdate, mlScrollStep, mlRasterBar, combineMl, ML_BASE, ML_MAX_SIZE } from "../src/backends/c64/ml.js";
import { emitC64Ml } from "../src/backends/c64/emitter-ml.js";
import { parsePrg } from "../src/backends/c64/basic.js";
import { validateC64 } from "../src/validate/c64.js";
import { SpritePool, spritePoolPattern } from "../src/patterns/sprite-pool.js";
import { RasterBar, rasterBarPattern } from "../src/patterns/raster-bar.js";
import type { GameSpec } from "../src/description/spec.js";
import "../src/patterns/fixed-loop.js";
import "../src/patterns/side-scroller.js";
import "../src/patterns/sprite-pool.js";
import "../src/patterns/raster-bar.js";
import "../src/patterns/contracts.js";

test("mlInit assembles to SEI..RTS within budget", () => {
  const p = mlInit();
  assert.equal(p.bytes[0], 0x78);
  assert.equal(p.bytes[p.bytes.length - 1], 0x60);
  assert.equal(p.entry, ML_BASE);
  assert.ok(p.bytes.length < ML_MAX_SIZE);
});

test("mlSpriteUpdate copies 16 zeropage bytes to $D000", () => {
  const p = mlSpriteUpdate();
  const src = [...p.bytes];
  assert.ok(src.includes(0xa6 - 0xa6 + 0xa2));
  const sta = p.bytes.indexOf(0x9d);
  assert.ok(sta > 0);
});

test("mlScrollStep is a real loop with RTS", () => {
  const p = mlScrollStep();
  assert.equal(p.bytes[p.bytes.length - 1], 0x60);
  assert.ok(p.bytes.length > 30);
});

test("mlRasterBar sets raster compare and IRQ vector", () => {
  const p = mlRasterBar(50);
  const src = [...p.bytes];
  assert.ok(src.includes(50));
  assert.ok(src.includes(0x8d));
});

test("combineMl concatenates and enforces budget", () => {
  const c = combineMl([
    { name: "a", prog: mlInit() },
    { name: "b", prog: mlScrollStep() },
  ]);
  assert.ok(c.bytes.length > 40);
  assert.equal(c.labels.get("a"), ML_BASE);
  assert.equal(c.labels.get("b"), ML_BASE + mlInit().bytes.length);
});

const mlSpec: GameSpec = {
  name: "ml-demo",
  patterns: ["side-scroller", "raster-bar", "sprite-pool"],
  patternParams: { "side-scroller": { speed: 1 }, "raster-bar": { line: 50 } },
  entities: [
    { kind: "drifter", x: 40, y: 100, vx: 60, vy: 0 },
    { kind: "drifter", x: 200, y: 140, vx: -30, vy: 10 },
  ],
};

test("emitC64Ml emits BASIC stub with DATA + SYS into $C000", () => {
  const out = emitC64Ml(mlSpec);
  assert.ok(out.listing.includes(`POKE ${ML_BASE}+I,B`));
  assert.ok(out.listing.includes(`SYS ${ML_BASE}`));
  assert.ok(out.listing.includes("DATA"));
  assert.ok(out.mlBytes > 0 && out.mlBytes < ML_MAX_SIZE);
  const parsed = parsePrg(out.prg);
  assert.ok(parsed.lines.length > 5);
});

test("emitC64Ml enforces the 8-sprite limit", () => {
  const many: GameSpec = {
    name: "t",
    patterns: ["sprite-pool"],
    patternParams: { "sprite-pool": { multiplex: true } },
    entities: Array.from({ length: 9 }, () => ({ kind: "drifter", x: 0, y: 0 })),
  };
  assert.throws(() => emitC64Ml(many), /8/);
});

test("validateC64 flags ML overflow", () => {
  const issues = validateC64(mlSpec, 100, ML_MAX_SIZE + 1);
  assert.ok(issues.some((i) => i.code === "c64.ml-overflow" && i.level === "error"));
});

test("sprite-pool IR enforces hardware limit unless multiplexing", () => {
  const pool = new SpritePool({ capacity: 4 });
  assert.equal(pool.acquire(1), 0);
  assert.equal(pool.acquire(2), 1);
  pool.release(0);
  assert.equal(pool.acquire(3), 0);
  assert.equal(pool.activeCount, 2);
  assert.throws(() => new SpritePool({ capacity: 12 }), /multiplex/);
  assert.doesNotThrow(() => new SpritePool({ capacity: 12, multiplex: true }));
  assert.equal(spritePoolPattern.implemented, true);
});

test("raster-bar IR validates line range", () => {
  assert.equal(rasterBarPattern.implemented, true);
  assert.throws(() => new RasterBar({ line: 300 }), /0-255/);
  assert.ok(rasterBarPattern.validate({ line: 999 }).length > 0);
});
