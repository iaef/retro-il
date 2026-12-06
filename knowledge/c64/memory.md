# C64 memory map

- $0801: BASIC start. $0400-$07E7 screen RAM, $07F8-$07FF sprite pointers.
- $A000-$BFFF BASIC ROM, $D000-$DFFF I/O (VIC/SID/CIA), $E000-$FFFF KERNAL ROM — never POKE these.
- Safe free RAM for data/ML: $C000-$CFFF, and $2000-$3FFF above the end of the BASIC program
  (sprite data lives here; pointer = addr/64 must fit in 8 bits).
- Validation enforces: no POKEs into ROM/IO, sprite data in bank 0, BASIC program must not
  overlap sprite data.
