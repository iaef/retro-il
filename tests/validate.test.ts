import { test } from "node:test";
import assert from "node:assert/strict";
import { validateC64 } from "../src/validate/c64.js";
import { hasErrors, formatIssues } from "../src/validate/validate.js";
import { emitC64 } from "../src/backends/c64/emitter.js";
import { SideScroller, sideScrollerPattern } from "../src/patterns/side-scroller.js";
import { Game } from "../src/core/game.js";
import type { GameSpec } from "../src/description/spec.js";
import "../src/patterns/fixed-loop.js";
import "../src/patterns/side-scroller.js";
import "../src/patterns/contracts.js";

const base: GameSpec = { name: "t", patterns: ["fixed-loop"], entities: [{ kind: "drifter", x: 0, y: 0 }] };

test("clean spec passes validation", () => {
  const issues = validateC64(base, 500);
  assert.equal(issues.length, 0);
  assert.ok(!hasErrors(issues));
});

test("sprite limit is an error with citation", () => {
  const many: GameSpec = {
    name: "t",
    entities: Array.from({ length: 9 }, () => ({ kind: "drifter", x: 0, y: 0 })),
  };
  const issues = validateC64(many);
  const err = issues.find((i) => i.code === "c64.sprite-limit");
  assert.ok(err);
  assert.equal(err.level, "error");
  assert.equal(err.citation, "knowledge/c64/sprites.md");
  assert.ok(hasErrors(issues));
});

test("program/sprite overlap is an error", () => {
  const issues = validateC64(base, 0x2000);
  assert.ok(issues.some((i) => i.code === "c64.memory-overlap" && i.level === "error"));
});

test("unimplemented pattern is an error", () => {
  const issues = validateC64({ name: "t", patterns: ["sprite-pool"] });
  assert.ok(issues.some((i) => i.code === "c64.pattern-unimplemented"));
});

test("fast BASIC scroll produces a warning, not an error", () => {
  const issues = validateC64(
    { name: "t", patterns: ["side-scroller"], patternParams: { "side-scroller": { speed: 9 } } },
    100,
  );
  const w = issues.find((i) => i.code === "c64.scroll-cost");
  assert.ok(w);
  assert.equal(w.level, "warning");
  assert.ok(!hasErrors(issues));
});

test("side-scroller IR: camera advances and wraps", () => {
  const sc = new SideScroller({ worldWidth: 100, speed: 60 });
  const game = new Game();
  sc.update(game, 1);
  assert.ok(Math.abs(sc.cameraX - 60) < 1e-9);
  sc.update(game, 1);
  assert.ok(Math.abs(sc.cameraX - 20) < 1e-9);
  assert.ok(Math.abs(sc.worldToScreen(50) - 30) < 1e-9);
});

test("side-scroller pattern is implemented and validates params", () => {
  assert.equal(sideScrollerPattern.implemented, true);
  assert.ok(sideScrollerPattern.validate({ worldWidth: 0 }).length > 0);
  assert.equal(sideScrollerPattern.validate({ speed: 2, worldWidth: 320 }).length, 0);
});

test("emitter includes scroller brick when pattern is requested", () => {
  const spec: GameSpec = {
    name: "t",
    patterns: ["side-scroller"],
    patternParams: { "side-scroller": { speed: 2 } },
    entities: [{ kind: "drifter", x: 10, y: 10 }],
  };
  const out = emitC64(spec);
  assert.ok(out.listing.includes("SC=SC+(2)"));
  assert.ok(out.listing.includes("GOSUB 900"));
  assert.ok(out.listing.includes("POKE 53270"));
});

test("formatIssues renders levels and citations", () => {
  const s = formatIssues([{ level: "error", code: "x", message: "boom", citation: "knowledge/c64/sprites.md" }]);
  assert.ok(s.includes("[error] x: boom (see knowledge/c64/sprites.md)"));
});
