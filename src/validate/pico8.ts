import { Issue } from "./validate.js";
import { PICO8 } from "../backends/pico8/emitter.js";
import { getPattern } from "../patterns/pattern.js";
import type { GameSpec } from "../description/spec.js";

export function validatePico8(spec: GameSpec, tokenEstimate = 0): Issue[] {
  const issues: Issue[] = [];
  const sprites = (spec.entities ?? []).filter((e) => e.kind === "drifter");

  if (sprites.length > PICO8.SPRITES) {
    issues.push({
      level: "error",
      code: "pico8.sprite-limit",
      message: `${sprites.length} sprites exceeds the ${PICO8.SPRITES}-sprite limit`,
    });
  }
  if (tokenEstimate > PICO8.TOKEN_BUDGET) {
    issues.push({
      level: "error",
      code: "pico8.token-budget",
      message: `token estimate ${tokenEstimate} exceeds ${PICO8.TOKEN_BUDGET}`,
    });
  }
  for (const id of spec.patterns ?? []) {
    const def = getPattern(id);
    if (def && !def.implemented) {
      issues.push({
        level: "error",
        code: "pico8.pattern-unimplemented",
        message: `pattern '${id}' has no Pico-8 brick yet`,
      });
    }
  }
  return issues;
}
