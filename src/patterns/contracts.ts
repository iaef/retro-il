import { PatternDef, registerPattern } from "./pattern.js";

function stub(id: string, description: string): PatternDef {
  return {
    id,
    description,
    implemented: false,
    validate: () => [],
  };
}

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

registerPattern(spritePoolPattern);
registerPattern(rasterBarPattern);
registerPattern(assetBankPattern);
registerPattern(musicPlayerPattern);
