import { test } from "node:test";
import assert from "node:assert/strict";
import { assemble } from "../src/backends/c64/asm.js";

test("immediate and absolute opcodes", () => {
  const r = assemble("LDA #$00\nSTA $D020\nLDX #16\nSTX $0400", 0xc000);
  assert.deepEqual([...r.bytes], [0xa9, 0x00, 0x8d, 0x20, 0xd0, 0xa2, 0x10, 0x8e, 0x00, 0x04]);
});

test("labels resolve to absolute addresses", () => {
  const r = assemble("JSR target\nNOP\ntarget:\nRTS", 0xc000);
  assert.deepEqual([...r.bytes], [0x20, 0x04, 0xc0, 0xea, 0x60]);
  assert.equal(r.labels.get("target"), 0xc004);
});

test("branches compute relative offsets", () => {
  const r = assemble("loop:\nINX\nCPX #16\nBNE loop\nRTS", 0xc000);
  assert.deepEqual([...r.bytes], [0xe8, 0xe0, 0x10, 0xd0, 0xfb, 0x60]);
});

test("zeropage vs absolute selection", () => {
  const r = assemble("LDA $10\nLDA $1000", 0);
  assert.deepEqual([...r.bytes], [0xa5, 0x10, 0xad, 0x00, 0x10]);
});

test("directives emit bytes and words", () => {
  const r = assemble(".byte 1,2,3\n.word $1234\nend:\n.byte 9", 0);
  assert.deepEqual([...r.bytes], [1, 2, 3, 0x34, 0x12, 9]);
  assert.equal(r.labels.get("end"), 5);
});

test("unknown opcode and undefined label throw", () => {
  assert.throws(() => assemble("FOO #1"), /unknown opcode/);
  assert.throws(() => assemble("JMP nowhere"), /undefined label/);
});

test("branch out of range throws", () => {
  const filler = Array.from({ length: 200 }, () => "NOP").join("\n");
  assert.throws(() => assemble(`BNE far\n${filler}\nfar:\nRTS`), /out of range/);
});
