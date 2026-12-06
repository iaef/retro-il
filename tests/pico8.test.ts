import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emitPico8, PICO8 } from "../src/backends/pico8/emitter.js";
import { buildPico8 } from "../src/backends/pico8/build.js";
import { validatePico8 } from "../src/validate/pico8.js";
import type { GameSpec } from "../src/description/spec.js";
import "../src/patterns/fixed-loop.js";
import "../src/patterns/side-scroller.js";
import "../src/patterns/sprite-pool.js";
import "../src/patterns/raster-bar.js";
import "../src/patterns/contracts.js";

const spec: GameSpec = {
  name: "p8-demo",
  patterns: ["fixed-loop", "side-scroller"],
  patternParams: { "side-scroller": { speed: 1 } },
  entities: [
    { kind: "drifter", x: 40, y: 100, vx: 60, vy: 0 },
    { kind: "drifter", x: 200, y: 140, vx: -30, vy: 10 },
  ],
};

test("emitPico8 produces a valid p8 cartridge skeleton", () => {
  const out = emitPico8(spec);
  assert.ok(out.p8.startsWith("pico-8 cartridge // http://www.pico-8.com"));
  assert.ok(out.p8.includes(`version ${PICO8.CART_VERSION}`));
  assert.ok(out.p8.includes("__lua__"));
  assert.ok(out.p8.includes("__gfx__"));
  assert.ok(out.p8.includes("__map__"));
  assert.ok(out.lua.includes("function _init()"));
  assert.ok(out.lua.includes("function _update()"));
  assert.ok(out.lua.includes("function _draw()"));
});

test("emitter maps entities and scroller", () => {
  const out = emitPico8(spec);
  assert.ok(out.lua.includes("add(e,{x=40,y=100,vx=60,vy=0})"));
  assert.ok(out.lua.includes("camera(camx,0)"));
  assert.equal(out.spriteCount, 2);
  assert.ok(out.tokenEstimate > 0 && out.tokenEstimate < PICO8.TOKEN_BUDGET);
});

test("sprite limit enforced", () => {
  const many: GameSpec = {
    name: "t",
    entities: Array.from({ length: PICO8.SPRITES + 1 }, () => ({ kind: "drifter", x: 0, y: 0 })),
  };
  assert.throws(() => emitPico8(many), /128-sprite/);
});

test("validatePico8 flags token budget and unimplemented patterns", () => {
  const issues = validatePico8({ name: "t", patterns: ["asset-bank"] }, PICO8.TOKEN_BUDGET + 1);
  assert.ok(issues.some((i) => i.code === "pico8.token-budget"));
  assert.ok(issues.some((i) => i.code === "pico8.pattern-unimplemented"));
  assert.equal(validatePico8(spec, 100).length, 0);
});

test("buildPico8 writes game.p8", () => {
  const dir = mkdtempSync(join(tmpdir(), "retro-il-p8-"));
  const r = buildPico8(spec, dir);
  assert.ok(existsSync(r.p8Path));
  assert.ok(readFileSync(r.p8Path, "utf8").includes("__lua__"));
});
