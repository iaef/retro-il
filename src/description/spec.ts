import { Game } from "../core/game.js";
import { Entity } from "../core/entity.js";
import { Vec2 } from "../core/vec.js";
import { getPattern, listPatterns } from "../patterns/pattern.js";
import "../patterns/fixed-loop.js";
import "../patterns/side-scroller.js";
import "../patterns/sprite-pool.js";
import "../patterns/raster-bar.js";
import "../patterns/contracts.js";

export interface EntitySpec {
  kind: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface GameSpec {
  name: string;
  patterns?: string[];
  patternParams?: Record<string, Record<string, unknown>>;
  entities?: EntitySpec[];
}

class Drifter extends Entity {
  constructor(spec: EntitySpec) {
    super();
    this.pos.set(spec.x ?? 0, spec.y ?? 0);
    this.vel.set(spec.vx ?? 0, spec.vy ?? 0);
  }

  update(_game: Game, dt: number): void {
    this.pos.add(this.vel.clone().scale(dt));
  }
}

const entityFactories: Record<string, (spec: EntitySpec) => Entity> = {
  drifter: (spec) => new Drifter(spec),
};

export function validateSpec(spec: GameSpec): string[] {
  const issues: string[] = [];
  if (!spec.name || spec.name.trim() === "") issues.push("spec: name is required");
  for (const id of spec.patterns ?? []) {
    const def = getPattern(id);
    if (!def) issues.push(`spec: unknown pattern '${id}'`);
    else if (!def.implemented) issues.push(`spec: pattern '${id}' is not yet implemented`);
  }
  for (const e of spec.entities ?? []) {
    if (!entityFactories[e.kind]) issues.push(`spec: unknown entity kind '${e.kind}'`);
  }
  return issues;
}

export function buildGame(spec: GameSpec): Game {
  const issues = validateSpec(spec);
  if (issues.length > 0) throw new Error(`invalid game spec:\n- ${issues.join("\n- ")}`);
  const game = new Game();
  for (const e of spec.entities ?? []) {
    game.add(entityFactories[e.kind]!(e));
  }
  return game;
}

export function describePatterns(): string {
  return listPatterns()
    .map((p) => `${p.id}${p.implemented ? "" : " (contract only)"}`)
    .join(", ");
}

export { Vec2 };
