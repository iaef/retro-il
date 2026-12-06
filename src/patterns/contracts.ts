import { PatternDef, registerPattern } from "./pattern.js";

function stub(id: string, description: string): PatternDef {
  return {
    id,
    description,
    implemented: false,
    validate: () => [],
  };
}

export const assetBankPattern = stub(
  "asset-bank",
  "Loads and places sprite/charset/music assets in safe RAM regions with optional crunching.",
);

export const musicPlayerPattern = stub(
  "music-player",
  "Three-voice SID sequencer with SFX priority handling.",
);

registerPattern(assetBankPattern);
registerPattern(musicPlayerPattern);
