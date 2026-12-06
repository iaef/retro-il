import type { GameSpec, EntitySpec } from "../../description/spec.js";

export const PICO8 = {
  SCREEN_W: 128,
  SCREEN_H: 128,
  COLORS: 16,
  SPRITES: 128,
  TOKEN_BUDGET: 8192,
  CART_VERSION: 42,
} as const;

export interface Pico8Output {
  lua: string;
  p8: string;
  spriteCount: number;
  tokenEstimate: number;
  warnings: string[];
}

function drifters(spec: GameSpec): EntitySpec[] {
  return (spec.entities ?? []).filter((e) => e.kind === "drifter");
}

export function emitPico8(spec: GameSpec): Pico8Output {
  const warnings: string[] = [];
  const sprites = drifters(spec);
  if (sprites.length > PICO8.SPRITES) {
    throw new Error(`pico8: ${sprites.length} sprites exceeds the ${PICO8.SPRITES}-sprite limit`);
  }
  const patterns = spec.patterns ?? [];
  const usesScroller = patterns.includes("side-scroller");
  const speed = spec.patternParams?.["side-scroller"]?.speed ?? 1;

  const entityInit = sprites
    .map((s, i) => `add(e,{x=${s.x ?? 0},y=${s.y ?? 0},vx=${s.vx ?? 0},vy=${s.vy ?? 0}})`)
    .join("\n  ");

  const lua = `function _init()
  cls()
  e={}
  ${entityInit || "-- no entities"}
  camx=0
end
function _update()
  for i=1,#e do
    local o=e[i]
    o.x+=o.vx/60
    o.y+=o.vy/60
    o.x=clamp(o.x,0,${PICO8.SCREEN_W - 8})
    o.y=clamp(o.y,0,${PICO8.SCREEN_H - 8})
  end
  ${usesScroller ? `camx=(camx+${speed})%${PICO8.SCREEN_W}` : ""}
end
function _draw()
  cls()
  ${usesScroller ? "camera(camx,0)" : ""}
  for i=1,#e do
    spr(0,e[i].x,e[i].y)
  end
end
`;

  const gfxRows = [
    "0000000000000000",
    "0077777777777700",
    "0777777777777770",
    "7777733333777777",
    "7777733333777777",
    "7777777777777777",
    "0777777777777770",
    "0077777777777700",
  ];

  const p8 =
    `pico-8 cartridge // http://www.pico-8.com\n` +
    `version ${PICO8.CART_VERSION}\n` +
    `__lua__\n${lua}__gfx__\n` +
    gfxRows.map((r) => r + "00000000000000000000000000000000").join("\n") +
    "\n__map__\n" +
    Array.from({ length: 64 }, () => "0".repeat(128)).join("\n") +
    "\n";

  const tokenEstimate = lua.replace(/\s+/g, " ").trim().length;
  if (tokenEstimate > PICO8.TOKEN_BUDGET) {
    warnings.push(`pico8: token estimate ${tokenEstimate} exceeds budget ${PICO8.TOKEN_BUDGET}`);
  }
  if (sprites.length === 0) warnings.push("pico8: no drifter entities; emitted shell only");

  return { lua, p8, spriteCount: sprites.length, tokenEstimate, warnings };
}
