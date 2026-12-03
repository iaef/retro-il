import { buildGame } from "../src/description/spec.js";
import { runHeadless } from "../src/sim/runner.js";

const spec = {
  name: "m1-example",
  patterns: ["fixed-loop"],
  entities: [
    { kind: "drifter", x: 0, y: 0, vx: 30, vy: 10 },
    { kind: "drifter", x: 10, y: 20, vx: -5, vy: 2 },
  ],
};

const game = buildGame(spec);
const telemetry = runHeadless(game, 120);

console.log(`game: ${spec.name}`);
console.log(`frames: ${telemetry.frames}`);
console.log(`entities: ${telemetry.finalEntityCount} (max ${telemetry.maxEntityCount})`);
console.log(`simulated: ${telemetry.simulatedSeconds.toFixed(3)}s`);
