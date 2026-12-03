import { Game } from "../core/game.js";
import { PatternDef, registerPattern } from "./pattern.js";

export interface FixedLoopParams extends Record<string, unknown> {
  step?: number;
  maxSteps?: number;
}

export const DEFAULT_STEP = 1 / 60;
export const DEFAULT_MAX_STEPS = 5;

export class FixedLoop {
  readonly step: number;
  private readonly maxSteps: number;
  private accumulator = 0;

  constructor(params: FixedLoopParams = {}) {
    this.step = params.step ?? DEFAULT_STEP;
    this.maxSteps = params.maxSteps ?? DEFAULT_MAX_STEPS;
    if (this.step <= 0) throw new Error("fixed-loop: step must be positive");
    if (this.maxSteps < 1) throw new Error("fixed-loop: maxSteps must be >= 1");
  }

  advance(game: Game, frameDt: number): number {
    this.accumulator += frameDt;
    let steps = 0;
    while (this.accumulator >= this.step && steps < this.maxSteps) {
      game.update(this.step);
      this.accumulator -= this.step;
      steps += 1;
    }
    if (steps === this.maxSteps) this.accumulator = 0;
    return steps;
  }
}

export const fixedLoopPattern: PatternDef<FixedLoopParams> = {
  id: "fixed-loop",
  description: "Fixed-timestep update loop with an accumulator and a max-steps clamp.",
  implemented: true,
  validate(params) {
    const issues: string[] = [];
    if (params.step !== undefined && (typeof params.step !== "number" || params.step <= 0)) {
      issues.push("fixed-loop: step must be a positive number");
    }
    if (params.maxSteps !== undefined && (typeof params.maxSteps !== "number" || params.maxSteps < 1)) {
      issues.push("fixed-loop: maxSteps must be a number >= 1");
    }
    return issues;
  },
};

registerPattern(fixedLoopPattern);
