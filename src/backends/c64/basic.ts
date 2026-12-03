export interface BasicLine {
  n: number;
  text: string;
}

const KEYWORDS = [
  ["END", 128], ["FOR", 129], ["NEXT", 130], ["DATA", 131], ["INPUT#", 132],
  ["INPUT", 133], ["DIM", 134], ["READ", 135], ["LET", 136], ["GOTO", 137],
  ["RUN", 138], ["IF", 139], ["RESTORE", 140], ["GOSUB", 141], ["RETURN", 142],
  ["REM", 143], ["STOP", 144], ["ON", 145], ["WAIT", 146], ["LOAD", 147],
  ["SAVE", 148], ["VERIFY", 149], ["DEF", 150], ["POKE", 151], ["PRINT#", 152],
  ["PRINT", 153], ["CONT", 154], ["LIST", 155], ["CLR", 156], ["CMD", 157],
  ["SYS", 158], ["OPEN", 159], ["CLOSE", 160], ["GET", 161], ["NEW", 162],
  ["TAB(", 163], ["TO", 164], ["FN", 165], ["SPC(", 166], ["THEN", 167],
  ["NOT", 168], ["STEP", 169], ["+", 170], ["-", 171], ["*", 172], ["/", 173],
  ["^", 174], ["AND", 175], ["OR", 176], [">", 177], ["=", 178], ["<", 179],
] as [string, number][];

const SORTED_KEYWORDS = [...KEYWORDS].sort((a, b) => b[0].length - a[0].length);

export const BASIC_START = 0x0801;

export function tokenizeLine(text: string): number[] {
  const upper = text.toUpperCase();
  const out: number[] = [];
  let i = 0;
  while (i < upper.length) {
    const prev = i > 0 ? upper[i - 1]! : " ";
    const prevIsWord = /[A-Z0-9]/.test(prev);
    let matched = false;
    if (!prevIsWord) {
      for (const [word, token] of SORTED_KEYWORDS) {
        if (upper.startsWith(word, i)) {
          out.push(token);
          i += word.length;
          if (word === "REM") {
            while (i < upper.length) out.push(upper.charCodeAt(i++));
          }
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      out.push(text.charCodeAt(i));
      i += 1;
    }
  }
  return out;
}

export function buildPrg(lines: BasicLine[]): Uint8Array {
  const sorted = [...lines].sort((a, b) => a.n - b.n);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i]!.n === sorted[i - 1]!.n) throw new Error(`duplicate line number ${sorted[i]!.n}`);
  }
  const body: number[] = [];
  const lineOffsets: number[] = [];
  for (const line of sorted) {
    lineOffsets.push(body.length);
    const tokens = tokenizeLine(line.text);
    body.push(0, 0, line.n & 0xff, (line.n >> 8) & 0xff, ...tokens, 0);
  }
  const total = 2 + body.length + 2;
  const prg = new Uint8Array(total);
  prg[0] = BASIC_START & 0xff;
  prg[1] = (BASIC_START >> 8) & 0xff;
  prg.set(body, 2);
  for (let i = 0; i < sorted.length; i++) {
    const recStart = 2 + lineOffsets[i]!;
    const recLen = 2 + 2 + tokenizeLine(sorted[i]!.text).length + 1;
    const next = i + 1 < sorted.length ? recStart + recLen : 2 + body.length;
    prg[recStart] = next & 0xff;
    prg[recStart + 1] = (next >> 8) & 0xff;
  }
  return prg;
}

export function parsePrg(prg: Uint8Array): { loadAddress: number; lines: { n: number; tokens: number[] }[] } {
  if (prg.length < 4) throw new Error("prg too small");
  const loadAddress = prg[0]! | (prg[1]! << 8);
  const lines: { n: number; tokens: number[] }[] = [];
  let p = 2;
  while (p + 4 <= prg.length) {
    const next = prg[p]! | (prg[p + 1]! << 8);
    if (next === 0) break;
    const n = prg[p + 2]! | (prg[p + 3]! << 8);
    const tokens: number[] = [];
    let q = p + 4;
    while (q < prg.length && prg[q] !== 0) tokens.push(prg[q++]!);
    lines.push({ n, tokens });
    p = next;
  }
  return { loadAddress, lines };
}

export function formatListing(lines: BasicLine[]): string {
  return [...lines]
    .sort((a, b) => a.n - b.n)
    .map((l) => `${l.n} ${l.text}`)
    .join("\n") + "\n";
}
