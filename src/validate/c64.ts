import { Issue } from "./validate.js";
import { MEM, spriteDataFitsProgram } from "../backends/c64/memory.js";
import { ML_MAX_SIZE } from "../backends/c64/ml.js";
import { getPattern } from "../patterns/pattern.js";
import type { GameSpec } from "../description/spec.js";

const MAX_BASIC_SCROLL_SPEED = 4;

export function validateC64(spec: GameSpec, prgLength = 0, mlBytes = 0): Issue[] {
  const issues: Issue[] = [];
  const sprites = (spec.entities ?? []).filter((e) => e.kind === "drifter");

  if (sprites.length > MEM.MAX_SPRITES) {
    issues.push({
      level: "error",
      code: "c64.sprite-limit",
      message: `${sprites.length} sprites exceeds the ${MEM.MAX_SPRITES}-sprite hardware limit; use the sprite-pool pattern (multiplexing)`,
      citation: "knowledge/c64/sprites.md",
    });
  }

  if (prgLength > 0 && !spriteDataFitsProgram(prgLength)) {
    issues.push({
      level: "error",
      code: "c64.memory-overlap",
      message: `BASIC program (${prgLength} bytes) overlaps sprite data at $${MEM.SPRITE_DATA_BASE.toString(16)}; move hot code to the ML path`,
      citation: "knowledge/c64/memory.md",
    });
  }

  for (const id of spec.patterns ?? []) {
    const def = getPattern(id);
    if (def && !def.implemented) {
      issues.push({
        level: "error",
        code: "c64.pattern-unimplemented",
        message: `pattern '${id}' has a contract but no C64 brick yet; it cannot be emitted`,
      });
    }
  }

  if (mlBytes > ML_MAX_SIZE) {
    issues.push({
      level: "error",
      code: "c64.ml-overflow",
      message: `ML blob ${mlBytes} bytes exceeds $C000-$CFFF (${ML_MAX_SIZE} bytes)`,
      citation: "knowledge/c64/memory.md",
    });
  }

  const scrollSpeed = spec.patternParams?.["side-scroller"]?.speed;
  if (typeof scrollSpeed === "number" && scrollSpeed > MAX_BASIC_SCROLL_SPEED) {
    issues.push({
      level: "warning",
      code: "c64.scroll-cost",
      message: `scroll speed ${scrollSpeed}px/frame is heavy for a BASIC scroller; the ML path (M4) is recommended`,
      citation: "knowledge/c64/scrolling.md",
    });
  }

  return issues;
}
