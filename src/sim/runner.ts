import { Game } from "../core/game.js";
import { Telemetry } from "./telemetry.js";

export function runHeadless(game: Game, frames: number, dt = 1 / 60): Telemetry {
  if (frames < 0) throw new Error("frames must be >= 0");
  let maxEntityCount = 0;
  const start = performance.now();
  for (let i = 0; i < frames; i++) {
    game.update(dt);
    if (game.entityCount > maxEntityCount) maxEntityCount = game.entityCount;
  }
  const wallClockMs = performance.now() - start;
  return {
    frames,
    dt,
    finalEntityCount: game.entityCount,
    maxEntityCount,
    simulatedSeconds: game.time,
    wallClockMs,
    avgFrameWallMs: frames > 0 ? wallClockMs / frames : 0,
  };
}
