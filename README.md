# retro-il

A thin, constraint-aware intermediate layer between AI coding agents and severely
constrained retro platforms (Pico-8, Commodore 64). Agents compose games from a
small catalog of typed patterns; the layer validates hard platform limits and
lowers the result into valid Pico-8 cartridges or C64 programs.

## Development

```sh
npm install
npm test          # build + run tests
node dist/games/example.js   # run the headless example game
```

## Layout

- `src/core/` — entity model, game loop primitives
- `src/patterns/` — pattern contracts (registry) and implemented patterns
- `src/sim/` — headless runner and telemetry
- `src/description/` — minimal structured game descriptions
- `src/backends/c64/` — C64 backend: BASIC V2 tokenizer/PRG builder, memory map, emitter
- `src/validate/` — target validation (sprite limits, memory overlap, pattern readiness)
- `src/cli/` — `retro-il build <spec.json> --target c64 --out <dir>` (runs validation, exits 1 on errors)
- `src/backends/c64/asm.ts` + `ml.ts` — 6502 assembler and ML bricks (fast scroller, sprite updater, raster bar)
- `src/backends/pico8/` — Pico-8 backend: `.p8` cartridge emitter + validation
- `knowledge/c64/` — per-brick C64 best-practice notes cited by validation
- `docs/api.md` — agent-facing API and pattern contracts
- `games/` — example games and specs used as integration tests
- `tests/` — node:test suites

## Building for C64

```sh
npm run build:c64     # C64 BASIC: build/game.bas + build/game.prg
npm run build:pico8   # Pico-8:  build-p8/game.p8
```

The emitted `.prg` loads at $0801, keeps sprite data in VIC bank 0 ($2000+),
and enforces the 8-hardware-sprite limit (see the `sprite-pool` pattern).

With `"c64": { "ml": true }` the CLI instead emits a BASIC stub that loads assembled
6502 ML at $C000 and SYSes into it (`build/game-ml.prg`), using the ML bricks for
scrolling, sprite updates, and raster bars.
