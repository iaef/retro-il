import { Game } from "../core/game.js";
import { PatternDef, registerPattern } from "./pattern.js";

export interface SideScrollerParams extends Record<string, unknown> {
  worldWidth?: number;
  speed?: number;
  wrap?: boolean;
}

export const DEFAULT_WORLD_WIDTH = 320;
export const DEFAULT_SPEED = 60;

export class SideScroller {
  cameraX = 0;
  readonly worldWidth: number;
  readonly speed: number;
  readonly wrap: boolean;

  constructor(params: SideScrollerParams = {}) {
    this.worldWidth = params.worldWidth ?? DEFAULT_WORLD_WIDTH;
    this.speed = params.speed ?? DEFAULT_SPEED;
    this.wrap = params.wrap ?? true;
    if (this.worldWidth <= 0) throw new Error("side-scroller: worldWidth must be positive");
    if (this.speed < 0) throw new Error("side-scroller: speed must be >= 0");
  }

  update(_game: Game, dt: number): void {
    this.cameraX += this.speed * dt;
    if (this.wrap && this.cameraX >= this.worldWidth) this.cameraX -= this.worldWidth;
  }

  worldToScreen(x: number): number {
    return x - this.cameraX;
  }
}

export const sideScrollerPattern: PatternDef<SideScrollerParams> = {
  id: "side-scroller",
  description:
    "Smooth scrolling with camera follow and wrap/clip modes. C64 brick: $D011/$D016 fine scroll + column copy.",
  implemented: true,
  validate(params) {
    const issues: string[] = [];
    if (params.worldWidth !== undefined && (typeof params.worldWidth !== "number" || params.worldWidth <= 0)) {
      issues.push("side-scroller: worldWidth must be a positive number");
    }
    if (params.speed !== undefined && (typeof params.speed !== "number" || params.speed < 0)) {
      issues.push("side-scroller: speed must be a number >= 0");
    }
    return issues;
  },
};

registerPattern(sideScrollerPattern);
