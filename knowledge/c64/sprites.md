# C64 sprites (VIC-II)

- 8 hardware sprites max; sprite 0 X/Y at $D000/$D001, enable mask at $D015 (53269),
  colors at $D027+ (53287), pointers at $07F8+ (2040).
- Sprite data is 64 bytes, must live in the VIC bank (bank 0: $0000-$3FFF); pointer = addr/64.
- More than 8 on screen requires multiplexing (raster IRQ repositioning) — the `sprite-pool` pattern.
- Prefer multicolor sprites (2 bits/px) for chunkier art at half the horizontal resolution.
