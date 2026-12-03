import { Vec2 } from "./vec.js";
import type { Game } from "./game.js";

export abstract class Entity {
  readonly pos = new Vec2();
  readonly vel = new Vec2();
  readonly size = new Vec2(8, 8);
  alive = true;
  age = 0;

  abstract update(game: Game, dt: number): void;

  destroy(): void {
    this.alive = false;
  }

  get bounds(): { minX: number; minY: number; maxX: number; maxY: number } {
    return {
      minX: this.pos.x,
      minY: this.pos.y,
      maxX: this.pos.x + this.size.x,
      maxY: this.pos.y + this.size.y,
    };
  }

  overlaps(other: Entity): boolean {
    const a = this.bounds;
    const b = other.bounds;
    return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
  }
}
