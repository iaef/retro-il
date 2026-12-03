import { PatternDef, registerPattern } from "./pattern.js";

function stub(id: string, description: string): PatternDef {
  return {
    id,
    description,
    implemented: false,
    validate: () => [],
  };
}

export const sideScrollerPattern = stub(
  "side-scroller",
  "Smooth hardware scrolling with camera follow and wrap/clip modes. C64 brick: $D011/$D016 fine scroll + VIC banking.",
);

export const spritePoolPattern = stub(
  "sprite-pool",
  "Hardware sprite pool with automatic multiplexing beyond 8 concurrent sprites.",
);

export const rasterBarPattern = stub(
  "raster-bar",
  "Stable raster-IRQ screen split for fixed HUD/status bars.",
);

export const assetBankPattern = stub(
  "asset-bank",
  "Loads and places sprite/charset/music assets in safe RAM regions with optional crunching.",
);

export const musicPlayerPattern = stub(
  "music-player",
  "Three-voice SID sequencer with SFX priority handling.",
);

registerPattern(sideScrollerPattern);
registerPattern(spritePoolPattern);
registerPattern(rasterBarPattern);
registerPattern(assetBankPattern);
registerPattern(musicPlayerPattern);
