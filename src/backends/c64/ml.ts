import { assemble, AsmResult } from "./asm.js";

export const ML_BASE = 0xc000;
export const ML_MAX_SIZE = 0x1000;

export interface MlProgram {
  bytes: Uint8Array;
  labels: Map<string, number>;
  entry: number;
}

function build(source: string): MlProgram {
  const res: AsmResult = assemble(source, ML_BASE);
  const entry = res.labels.get("init") ?? ML_BASE;
  if (res.bytes.length > ML_MAX_SIZE) {
    throw new Error(`ml: program too large (${res.bytes.length} > ${ML_MAX_SIZE})`);
  }
  return { bytes: res.bytes, labels: res.labels, entry };
}

export function mlInit(): MlProgram {
  return build(`
init:
  SEI
  LDA #0
  STA $D020
  STA $D021
  LDA #1
  STA $D015
  CLI
  RTS
`);
}

export function mlSpriteUpdate(): MlProgram {
  return build(`
init:
  LDX #0
loop:
  LDA $10,X
  STA $D000,X
  INX
  CPX #16
  BNE loop
  RTS
`);
}

export function mlScrollStep(): MlProgram {
  return build(`
init:
  LDA #$00
  STA $FB
  LDA #$04
  STA $FC
  LDX #0
rowLoop:
  LDY #0
colLoop:
  INY
  LDA ($FB),Y
  DEY
  STA ($FB),Y
  INY
  CPY #39
  BNE colLoop
  CLC
  LDA $FB
  ADC #40
  STA $FB
  LDA $FC
  ADC #0
  STA $FC
  INX
  CPX #25
  BNE rowLoop
  RTS
`);
}

export function mlRasterBar(rasterLine: number): MlProgram {
  if (rasterLine < 0 || rasterLine > 255) throw new Error("raster-bar: line out of range");
  return build(`
init:
  SEI
  LDA #${rasterLine}
  STA $D012
  LDA #$01
  STA $D01A
  LDA #<irqHandler
  STA $0314
  LDA #>irqHandler
  STA $0315
  CLI
  RTS
irqHandler:
  LDA #6
  STA $D020
  LDA #1
  STA $D021
  LDA #$01
  STA $D019
  RTI
`);
}

export function combineMl(parts: { name: string; prog: MlProgram }[]): MlProgram {
  const labels = new Map<string, number>();
  let origin = ML_BASE;
  const chunks: Uint8Array[] = [];
  for (const part of parts) {
    for (const [k, v] of part.prog.labels) labels.set(`${part.name}_${k}`, v);
    labels.set(part.name, origin);
    chunks.push(part.prog.bytes);
    origin += part.prog.bytes.length;
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  if (total > ML_MAX_SIZE) throw new Error(`ml: combined program too large (${total} > ${ML_MAX_SIZE})`);
  const bytes = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    bytes.set(c, off);
    off += c.length;
  }
  return { bytes, labels, entry: ML_BASE };
}
