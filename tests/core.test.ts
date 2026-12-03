import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/core/game.js";
import { Entity } from "../src/core/entity.js";
import { Vec2 } from "../src/core/vec.js";

class Counter extends Entity {
  ticks = 0;
  override update(_game: Game, _dt: number): void {
    this.ticks += 1;
  }
}

test("entity is updated each frame and ages", () => {
  const game = new Game();
  const e = game.add(new Counter());
  game.update(1 / 60);
  game.update(1 / 60);
  assert.equal(e.ticks, 2);
  assert.ok(e.age > 0);
});

test("destroyed entities are removed after update", () => {
  const game = new Game();
  const e = game.add(new Counter());
  e.destroy();
  game.update(1 / 60);
  assert.equal(game.entityCount, 0);
  assert.equal(e.ticks, 0);
});

test("vec math", () => {
  const v = new Vec2(3, 4);
  assert.equal(v.length, 5);
  v.add(new Vec2(1, 1)).scale(2);
  assert.deepEqual([v.x, v.y], [8, 10]);
});

test("overlap detection", () => {
  const game = new Game();
  const a = game.add(new Counter());
  const b = game.add(new Counter());
  a.pos.set(0, 0);
  a.size.set(8, 8);
  b.pos.set(4, 4);
  b.size.set(8, 8);
  assert.ok(a.overlaps(b));
  b.pos.set(100, 100);
  assert.ok(!a.overlaps(b));
});
