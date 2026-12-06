import { REG } from "../memory.js";

export interface SideScrollerBrickParams {
  speed?: number;
}

export interface SideScrollerBrick {
  setupLines: string[];
  updateLine: string;
  subroutineLines: { n: number; text: string }[];
}

export const SCROLLER_SUBROUTINE_LINE = 900;

export function sideScrollerBrick(params: SideScrollerBrickParams = {}): SideScrollerBrick {
  const speed = params.speed ?? 1;
  if (speed <= 0) throw new Error("side-scroller brick: speed must be positive");
  return {
    setupLines: ["SC=0"],
    updateLine:
      `SC=SC+(${speed}): IF SC>=8 THEN SC=SC-8: GOSUB ${SCROLLER_SUBROUTINE_LINE}: ` +
      `POKE ${REG.SCROLL_X},(PEEK(${REG.SCROLL_X}) AND 248)+SC`,
    subroutineLines: [
      {
        n: SCROLLER_SUBROUTINE_LINE,
        text:
          "FOR R=0 TO 24: FOR C=0 TO 38: POKE 1024+R*40+C,PEEK(1024+R*40+C+1): NEXT C,R: " +
          `POKE ${REG.SCROLL_X},PEEK(${REG.SCROLL_X}) AND 248: RETURN`,
      },
    ],
  };
}
