# C64 raster effects (VIC-II)

- Raster compare: $D012 (line lo), $D011 bit 7 (line hi); enable via $D01A bit 0.
- Custom IRQ: point $0314/$0315 at a handler that changes $D020/$D021, acks with
  `LDA #1: STA $D019`, then RTI. Disable KERNAL IRQ first (SEI/CLI discipline).
- Use raster splits for fixed HUD bars (`raster-bar` pattern); keep handler short —
  63 cycles/scanline is the budget.
