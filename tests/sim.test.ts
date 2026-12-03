import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGame, validateSpec } from "../src/description/spec.js";
import { runHeadless } from "../src/sim/runner.js";

test("buildGame spawns spec entities", () => {
  const game = buildGame({
    name: "t",
    patterns: ["fixed-loop"],
    entities: [
      { kind: "drifter", x: 1, y: 2, vx: 60, vy: 0 },
      { kind: "drifter", x: 0, y: 0 },
    ],
  });
  assert.equal(game.entityCount, 2);
});

test("validateSpec flags unknown patterns and entity kinds", () => {
  const issues = validateSpec({
    name: "t",
    patterns: ["warp-drive"],
    entities: [{ kind: "phantom" }],
  });
  assert.equal(issues.length, 2);
});

test("runHeadless simulates frames and reports telemetry", () => {
  const game = buildGame({
    name: "t",
    entities: [{ kind: "drifter", x: 0, y: 0, vx: 60, vy: 0 }],
  });
  const t = runHeadless(game, 60, 1 / 60);
  assert.equal(t.frames, 60);
  assert.equal(t.finalEntityCount, 1);
  assert.equal(t.maxEntityCount, 1);
  assert.ok(Math.abs(t.simulatedSeconds - 1) < 1e-9);
  const e = game.entities[0]!;
  assert.ok(Math.abs(e.pos.x - 60) < 1e-9);
});
