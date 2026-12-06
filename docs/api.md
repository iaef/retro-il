# retro-il API (agent-facing)

Games are described as a JSON spec and built per target:

```sh
retro-il build games/example-pico8.spec.json --target pico8 --out build-p8
retro-il build games/example-ml.spec.json   --target c64    --out build-ml
```

## Spec shape

```json
{
  "name": "my-game",
  "patterns": ["fixed-loop", "side-scroller", "sprite-pool", "raster-bar"],
  "patternParams": { "side-scroller": { "speed": 1 }, "raster-bar": { "line": 50 } },
  "entities": [{ "kind": "drifter", "x": 10, "y": 60, "vx": 60, "vy": 0 }],
  "c64": { "border": 0, "background": 6, "ml": true }
}
```

## Pattern contracts

| Pattern | Params | Status |
|---|---|---|
| `fixed-loop` | `step`, `maxSteps` | implemented (all targets) |
| `side-scroller` | `speed`, `worldWidth`, `wrap` | implemented (C64 BASIC + ML, Pico-8 camera) |
| `sprite-pool` | `capacity`, `multiplex` | implemented (C64 limit 8; Pico-8 limit 128) |
| `raster-bar` | `line`, `borderColor`, `backgroundColor` | implemented (C64 ML raster IRQ) |
| `asset-bank` | — | contract only |
| `music-player` | — | contract only |

## Validation

Every build runs target validation and exits non-zero on errors: sprite limits,
memory overlap / ML overflow (C64), token budget (Pico-8), and unimplemented
patterns. Warnings cite the relevant note in `knowledge/c64/`.
