export interface AsmResult {
  bytes: Uint8Array;
  labels: Map<string, number>;
  origin: number;
}

const OPCODES: Record<string, Record<string, number>> = {
  LDA: { imm: 0xa9, zp: 0xa5, zpx: 0xb5, abs: 0xad, absx: 0xbd, absy: 0xb9, indx: 0xa1, indy: 0xb1 },
  LDX: { imm: 0xa2, zp: 0xa6, zpy: 0xb6, abs: 0xae, absy: 0xbe },
  LDY: { imm: 0xa0, zp: 0xa4, zpx: 0xb4, abs: 0xac, absx: 0xbc },
  STA: { zp: 0x85, zpx: 0x95, abs: 0x8d, absx: 0x9d, absy: 0x99, indx: 0x81, indy: 0x91 },
  STX: { zp: 0x86, zpy: 0x96, abs: 0x8e },
  STY: { zp: 0x84, zpx: 0x94, abs: 0x8c },
  ADC: { imm: 0x69, zp: 0x65, zpx: 0x75, abs: 0x6d, absx: 0x7d, absy: 0x79, indx: 0x61, indy: 0x71 },
  SBC: { imm: 0xe9, zp: 0xe5, zpx: 0xf5, abs: 0xed, absx: 0xfd, absy: 0xf9, indx: 0xe1, indy: 0xf1 },
  AND: { imm: 0x29, zp: 0x25, zpx: 0x35, abs: 0x2d, absx: 0x3d, absy: 0x39, indx: 0x21, indy: 0x31 },
  ORA: { imm: 0x09, zp: 0x05, zpx: 0x15, abs: 0x0d, absx: 0x1d, absy: 0x19, indx: 0x01, indy: 0x11 },
  EOR: { imm: 0x49, zp: 0x45, zpx: 0x55, abs: 0x4d, absx: 0x5d, absy: 0x59, indx: 0x41, indy: 0x51 },
  CMP: { imm: 0xc9, zp: 0xc5, zpx: 0xd5, abs: 0xcd, absx: 0xdd, absy: 0xd9, indx: 0xc1, indy: 0xd1 },
  CPX: { imm: 0xe0, zp: 0xe4, abs: 0xec },
  CPY: { imm: 0xc0, zp: 0xc4, abs: 0xcc },
  INC: { zp: 0xe6, zpx: 0xf6, abs: 0xee, absx: 0xfe },
  DEC: { zp: 0xc6, zpx: 0xd6, abs: 0xce, absx: 0xde },
  ASL: { acc: 0x0a, zp: 0x06, zpx: 0x16, abs: 0x0e, absx: 0x1e },
  LSR: { acc: 0x4a, zp: 0x46, zpx: 0x56, abs: 0x4e, absx: 0x5e },
  ROL: { acc: 0x2a, zp: 0x26, zpx: 0x36, abs: 0x2e, absx: 0x3e },
  ROR: { acc: 0x6a, zp: 0x66, zpx: 0x76, abs: 0x6e, absx: 0x7e },
  JMP: { abs: 0x4c, ind: 0x6c },
  JSR: { abs: 0x20 },
  RTS: { imp: 0x60 },
  RTI: { imp: 0x40 },
  BPL: { rel: 0x10 }, BMI: { rel: 0x30 }, BVC: { rel: 0x50 }, BVS: { rel: 0x70 },
  BCC: { rel: 0x90 }, BCS: { rel: 0xb0 }, BNE: { rel: 0xd0 }, BEQ: { rel: 0xf0 },
  CLC: { imp: 0x18 }, SEC: { imp: 0x38 }, CLI: { imp: 0x58 }, SEI: { imp: 0x78 },
  CLV: { imp: 0xb8 }, CLD: { imp: 0xd8 }, SED: { imp: 0xf8 },
  TAX: { imp: 0xaa }, TAY: { imp: 0xa8 }, TSX: { imp: 0xba }, TXA: { imp: 0x8a },
  TYA: { imp: 0x98 }, TXS: { imp: 0x9a },
  PHA: { imp: 0x48 }, PLA: { imp: 0x68 }, PHP: { imp: 0x08 }, PLP: { imp: 0x28 },
  NOP: { imp: 0xea },
  INX: { imp: 0xe8 }, INY: { imp: 0xc8 }, DEX: { imp: 0xca }, DEY: { imp: 0x88 },
  BIT: { zp: 0x24, abs: 0x2c },
};

const BRANCHES = new Set(["BPL", "BMI", "BVC", "BVS", "BCC", "BCS", "BNE", "BEQ"]);

interface ParsedLine {
  label?: string;
  op?: string;
  mode?: string;
  arg?: number | string;
  directive?: { kind: "byte" | "word"; values: (number | string)[] };
}

function parseOperand(text: string): { mode: string; arg: number | string } | undefined {
  const t = text.trim();
  if (t === "") return { mode: "imp", arg: 0 };
  if (t.startsWith("#")) return { mode: "imm", arg: parseValue(t.slice(1)) };
  if (t === "A" || t === "a") return { mode: "acc", arg: 0 };
  if (t.startsWith("(") && t.endsWith(",X)")) return { mode: "indx", arg: parseValue(t.slice(1, -3)) };
  if (t.startsWith("(") && t.endsWith("),Y")) return { mode: "indy", arg: parseValue(t.slice(1, -3)) };
  if (t.startsWith("(") && t.endsWith(")")) return { mode: "ind", arg: parseValue(t.slice(1, -1)) };
  if (t.endsWith(",X")) return { mode: endsWithZp(t.slice(0, -2)) ? "zpx" : "absx", arg: parseValue(t.slice(0, -2)) };
  if (t.endsWith(",Y")) return { mode: endsWithZp(t.slice(0, -2)) ? "zpy" : "absy", arg: parseValue(t.slice(0, -2)) };
  return { mode: endsWithZp(t) ? "zp" : "abs", arg: parseValue(t) };
}

function endsWithZp(text: string): boolean {
  const v = text.trim();
  if (/^\$?[0-9a-f]+$/i.test(v)) return parseInt(v.replace("$", ""), 16) <= 0xff;
  return false;
}

function parseValue(text: string): number | string {
  const t = text.trim();
  if (t.startsWith("$")) return parseInt(t.slice(1), 16);
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  if (/^' viens$/.test(t)) return t.charCodeAt(1);
  if (t.startsWith("'") && t.endsWith("'")) return t.charCodeAt(1);
  return t;
}

function parseLine(raw: string): ParsedLine {
  let line = raw.split(";")[0]!.trim();
  const out: ParsedLine = {};
  const labelMatch = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
  if (labelMatch) {
    out.label = labelMatch[1];
    line = labelMatch[2]!.trim();
  }
  if (line === "") return out;
  if (line.startsWith(".")) {
    const [dir, rest] = line.slice(1).split(/\s+/, 2);
    const values = (rest ?? "").split(",").map((v) => parseValue(v)).filter((v) => v !== "");
    out.directive = { kind: dir as "byte" | "word", values };
    return out;
  }
  const parts = line.split(/\s+/, 2);
  out.op = parts[0]!.toUpperCase();
  const operand = parts[1] ? parseOperand(parts[1]) : { mode: "imp", arg: 0 };
  out.mode = BRANCHES.has(out.op) ? "rel" : operand?.mode;
  out.arg = operand?.arg;
  return out;
}

function lineSize(p: ParsedLine): number {
  if (p.directive) return p.directive.kind === "word" ? 2 * p.directive.values.length : p.directive.values.length;
  if (!p.op) return 0;
  const mode = p.mode ?? "imp";
  if (mode === "imp" || mode === "acc") return 1;
  if (mode === "imm" || mode === "zp" || mode === "zpx" || mode === "zpy" || mode === "indx" || mode === "indy" || mode === "rel") return 2;
  return 3;
}

export function assemble(source: string, origin = 0xc000): AsmResult {
  const parsed = source.split("\n").map(parseLine).filter((p) => p.label || p.op || p.directive);
  const labels = new Map<string, number>();
  let pc = origin;
  for (const p of parsed) {
    if (p.label) {
      if (labels.has(p.label)) throw new Error(`duplicate label: ${p.label}`);
      labels.set(p.label, pc);
    }
    pc += lineSize(p);
  }
  const bytes: number[] = [];
  pc = origin;
  const emit = (b: number) => bytes.push(b & 0xff);
  const emitWord = (w: number) => {
    emit(w & 0xff);
    emit((w >> 8) & 0xff);
  };
  const resolve = (v: number | string): number => {
    if (typeof v === "number") return v;
    if (v.startsWith("<") || v.startsWith(">")) {
      const a = labels.get(v.slice(1));
      if (a === undefined) throw new Error(`undefined label: ${v}`);
      return v.startsWith("<") ? a & 0xff : (a >> 8) & 0xff;
    }
    const a = labels.get(v);
    if (a === undefined) throw new Error(`undefined label: ${v}`);
    return a;
  };
  for (const p of parsed) {
    if (p.label) pc += 0;
    if (p.directive) {
      for (const v of p.directive.values) {
        if (p.directive.kind === "word") emitWord(resolve(v));
        else emit(resolve(v) & 0xff);
      }
      pc += lineSize(p);
      continue;
    }
    if (!p.op) continue;
    const table = OPCODES[p.op];
    if (!table) throw new Error(`unknown opcode: ${p.op}`);
    const mode = p.mode ?? "imp";
    const op = table[mode];
    if (op === undefined) throw new Error(`bad addressing mode ${mode} for ${p.op}`);
    emit(op);
    if (mode === "imm" || mode === "zp" || mode === "zpx" || mode === "zpy" || mode === "indx" || mode === "indy") {
      emit(resolve(p.arg ?? 0) & 0xff);
    } else if (mode === "rel") {
      const target = resolve(p.arg ?? 0);
      const offset = target - (pc + 2);
      if (offset < -128 || offset > 127) throw new Error(`branch out of range at ${p.label ?? p.op}`);
      emit(offset & 0xff);
    } else if (mode === "abs" || mode === "absx" || mode === "absy" || mode === "ind") {
      emitWord(resolve(p.arg ?? 0));
    }
    pc += lineSize(p);
  }
  return { bytes: new Uint8Array(bytes), labels, origin };
}
