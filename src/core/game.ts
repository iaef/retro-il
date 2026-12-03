import { Entity } from "./entity.js";

export class Game {
  readonly entities: Entity[] = [];
  time = 0;
  frame = 0;

  add<T extends Entity>(entity: T): T {
    this.entities.push(entity);
    return entity;
  }

  remove(entity: Entity): void {
    entity.destroy();
  }

  update(dt: number): void {
    this.time += dt;
    this.frame += 1;
    for (const entity of this.entities) {
      if (!entity.alive) continue;
      entity.age += dt;
      entity.update(this, dt);
    }
    for (let i = this.entities.length - 1; i >= 0; i--) {
      if (!this.entities[i]!.alive) this.entities.splice(i, 1);
    }
  }

  get entityCount(): number {
    return this.entities.length;
  }
}
