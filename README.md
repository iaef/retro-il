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
- `games/` — example games used as integration tests
- `tests/` — node:test suites
