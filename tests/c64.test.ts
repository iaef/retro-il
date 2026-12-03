import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tokenizeLine, buildPrg, parsePrg, formatListing, BASIC_START } from "../src/backends/c64/basic.js";
import { MEM, REG, isSafeDataRam, spriteDataAddress, spritePointerValue } from "../src/backends/c64/memory.js";

import { emitC64, defaultSprite } from "../src/backends/c64/emitter.js";
import { buildC64 } from "../src/backends/c64/build.js";
import type { GameSpec } from "../src/description/spec.js";

const spec: GameSpec & { c64?: object } = {
  name: "t",
  entities: [
    { kind: "drifter", x: 40, y: 100, vx: 60, vy: 0 },
    { kind: "drifter", x: 200, y: 140, vx: -30, vy: 10 },
  ],
};

test("tokenizer maps keywords to BASIC V2 tokens", () => {
  const t = tokenizeLine("POKE 53280,0: GOTO 10");
  assert.equal(t[0], 151);
  assert.ok(t.includes(137));
  const rem = tokenizeLine("REM HELLO WORLD");
  assert.equal(rem[0], 143);
  assert.deepEqual(rem.slice(1), [..." HELLO WORLD"].map((c) => c.charCodeAt(0)));
});

test("buildPrg produces a valid load address and line chain", () => {
  const lines = [
    { n: 10, text: "REM HI" },
    { n: 20, text: "POKE 53280,0" },
    { n: 30, text: "END" },
  ];
  const prg = buildPrg(lines);
  assert.equal(prg[0]! | (prg[1]! << 8), BASIC_START);
  const parsed = parsePrg(prg);
  assert.deepEqual(parsed.lines.map((l) => l.n), [10, 20, 30]);
  assert.equal(parsed.lines[1]!.tokens[0], 151);
  assert.equal(prg[prg.length - 2], 0);
  assert.equal(prg[prg.length - 1], 0);
});

test("buildPrg rejects duplicate line numbers", () => {
  assert.throws(() => buildPrg([{ n: 10, text: "END" }, { n: 10, text: "END" }]), /duplicate/);
});

test("memory map: safe data RAM excludes ROM/IO/screen/BASIC", () => {
  assert.ok(!isSafeDataRam(0xa000));
  assert.ok(!isSafeDataRam(0xd020));
  assert.ok(!isSafeDataRam(0xe000));
  assert.ok(!isSafeDataRam(0x0400));
  assert.ok(!isSafeDataRam(0x0801));
  assert.ok(isSafeDataRam(0xc000));
  assert.ok(isSafeDataRam(0x2000));
  assert.equal(spriteDataAddress(0), MEM.SPRITE_DATA_BASE);
  assert.equal(spritePointerValue(0), 128);
  assert.ok(spritePointerValue(MEM.MAX_SPRITES - 1) <= 255);
});

test("emitC64 emits sprite setup and drift loop", () => {
  const out = emitC64(spec);
  assert.ok(out.listing.includes(`POKE ${REG.SPRITE_ENABLE},3`));
  assert.ok(out.listing.includes(`POKE ${MEM.SPRITE_PTR_BASE},128`));
  assert.ok(out.listing.includes(`POKE ${REG.SPRITE_X_BASE},X0`));
  assert.ok(out.listing.includes("DATA"));
  assert.ok(out.prg.length > 100);
  assert.equal(out.spriteCount, 2);
  const parsed = parsePrg(out.prg);
  assert.ok(parsed.lines.length >= 10);
});

test("emitC64 enforces the 8-sprite hardware limit", () => {
  const many: GameSpec = {
    name: "t",
    entities: Array.from({ length: 9 }, (_, i) => ({ kind: "drifter", x: i, y: i })),
  };
  assert.throws(() => emitC64(many), /8-sprite/);
});

test("emitC64 rejects wrong sprite data size", () => {
  assert.throws(() => emitC64(spec, { sprite: [1, 2, 3] }), /64 bytes/);
});

test("defaultSprite is 64 bytes", () => {
  assert.equal(defaultSprite().length, MEM.SPRITE_SIZE);
});

test("buildC64 writes listing and prg files", () => {
  const dir = mkdtempSync(join(tmpdir(), "retro-il-"));
  const res = buildC64(spec, dir);
  assert.ok(existsSync(res.basPath));
  assert.ok(existsSync(res.prgPath));
  const prg = readFileSync(res.prgPath);
  assert.equal(prg[0]! | (prg[1]! << 8), BASIC_START);
  assert.equal(readFileSync(res.basPath, "utf8"), res.listing);
});

test("formatListing sorts by line number", () => {
  const s = formatListing([{ n: 20, text: "END" }, { n: 10, text: "REM X" }]);
  assert.ok(s.indexOf("10 ") < s.indexOf("20 "));
});
