import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/core/game.js";
import { Entity } from "../src/core/entity.js";
import { listPatterns, getPattern, requireImplemented } from "../src/patterns/pattern.js";
import { FixedLoop, DEFAULT_STEP } from "../src/patterns/fixed-loop.js";
import "../src/patterns/fixed-loop.js";
import "../src/patterns/side-scroller.js";
import "../src/patterns/sprite-pool.js";
import "../src/patterns/raster-bar.js";
import "../src/patterns/contracts.js";

const EXPECTED_PATTERN_IDS = [
  "fixed-loop",
  "side-scroller",
  "sprite-pool",
  "raster-bar",
  "asset-bank",
  "music-player",
];

test("full pattern catalog is registered with contracts from day one", () => {
  const ids = listPatterns().map((p) => p.id).sort();
  assert.deepEqual(ids, [...EXPECTED_PATTERN_IDS].sort());
  for (const def of listPatterns()) {
    assert.equal(typeof def.validate, "function");
    assert.doesNotThrow(() => def.validate({}));
  }
});

test("implemented patterns are fixed-loop, side-scroller, sprite-pool, raster-bar", () => {
  const implemented = listPatterns().filter((p) => p.implemented).map((p) => p.id).sort();
  assert.deepEqual(implemented, ["fixed-loop", "raster-bar", "side-scroller", "sprite-pool"]);
});

test("requireImplemented rejects contract-only patterns", () => {
  assert.throws(() => requireImplemented("asset-bank"), /not yet implemented/);
  assert.equal(requireImplemented("fixed-loop").id, "fixed-loop");
});

test("fixed-loop advances in fixed steps", () => {
  const game = new Game();
  let updates = 0;
  class Tick extends Entity {
    override update(): void {
      updates += 1;
    }
  }
  game.add(new Tick());
  const loop = new FixedLoop({ step: DEFAULT_STEP });
  const steps = loop.advance(game, DEFAULT_STEP * 2.5);
  assert.equal(steps, 2);
  assert.equal(updates, 2);
  assert.equal(game.frame, 2);
});

test("fixed-loop clamps to maxSteps and drops remainder", () => {
  const game = new Game();
  const loop = new FixedLoop({ step: 1 / 60, maxSteps: 2 });
  const steps = loop.advance(game, 10);
  assert.equal(steps, 2);
});

test("fixed-loop validation reports bad params", () => {
  const def = getPattern("fixed-loop")!;
  assert.ok(def.validate({ step: 0 }).length > 0);
  assert.ok(def.validate({ maxSteps: 0 }).length > 0);
  assert.equal(def.validate({}).length, 0);
});
