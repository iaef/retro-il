export interface Telemetry {
  frames: number;
  dt: number;
  finalEntityCount: number;
  maxEntityCount: number;
  simulatedSeconds: number;
  wallClockMs: number;
  avgFrameWallMs: number;
}
