# C64 scrolling (VIC-II)

- X fine scroll: $D016 (53270) bits 0-2; bit 3 selects 38/40-column mode. $D011 (53265) for Y.
- Smooth scroll = fine scroll 0-7 plus copying a new column into screen RAM ($0400) each time
  the offset wraps — see the `side-scroller` brick.
- Screen RAM location is set via $D018 (53272); keep screen, charset, and sprite data in the
  same VIC bank ($DD00, 53248... bank select) or account for the 1KB offset per bank.
- In pure BASIC the column copy is the bottleneck (24x39 PEEK/POKE per tile); the ML path (M4)
  moves it to a tight 6502 loop. Keep BASIC scroll speed <= ~4 px/frame.
