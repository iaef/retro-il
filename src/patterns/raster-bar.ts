import { PatternDef, registerPattern } from "./pattern.js";

export interface RasterBarParams extends Record<string, unknown> {
  line?: number;
  borderColor?: number;
  backgroundColor?: number;
}

export const DEFAULT_BAR_LINE = 50;

export class RasterBar {
  readonly line: number;
  readonly borderColor: number;
  readonly backgroundColor: number;

  constructor(params: RasterBarParams = {}) {
    this.line = params.line ?? DEFAULT_BAR_LINE;
    this.borderColor = params.borderColor ?? 0;
    this.backgroundColor = params.backgroundColor ?? 1;
    if (this.line < 0 || this.line > 255) throw new Error("raster-bar: line must be 0-255");
  }
}

export const rasterBarPattern: PatternDef<RasterBarParams> = {
  id: "raster-bar",
  description:
    "Stable raster-IRQ screen split for a fixed HUD/status bar. C64 brick: $D012 raster compare + custom IRQ handler.",
  implemented: true,
  validate(params) {
    const issues: string[] = [];
    if (params.line !== undefined && (typeof params.line !== "number" || params.line < 0 || params.line > 255)) {
      issues.push("raster-bar: line must be a number in 0-255");
    }
    return issues;
  },
};

registerPattern(rasterBarPattern);
