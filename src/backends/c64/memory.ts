export const MEM = {
  BASIC_START: 0x0801,
  SCREEN_RAM: 0x0400,
  SPRITE_PTR_BASE: 0x07f8,
  SPRITE_DATA_BASE: 0x2000,
  SPRITE_SIZE: 64,
  VIC_BASE: 0xd000,
  MAX_SPRITES: 8,
} as const;

export const REG = {
  SPRITE_X_BASE: 53248,
  SPRITE_Y_BASE: 53249,
  SPRITE_ENABLE: 53269,
  SPRITE_COLOR_BASE: 53287,
  SCROLL_X: 53270,
  SCROLL_Y_CTRL: 53265,
  BORDER: 53280,
  BACKGROUND: 53281,
} as const;

export function isRomOrIo(addr: number): boolean {
  return (
    (addr >= 0xa000 && addr <= 0xbfff) ||
    (addr >= 0xd000 && addr <= 0xdfff) ||
    (addr >= 0xe000 && addr <= 0xffff)
  );
}

export function isSafeDataRam(addr: number): boolean {
  if (isRomOrIo(addr)) return false;
  if (addr >= MEM.SCREEN_RAM && addr < MEM.SCREEN_RAM + 0x400) return false;
  if (addr >= MEM.SPRITE_PTR_BASE && addr < MEM.SPRITE_PTR_BASE + 8) return false;
  if (addr >= MEM.BASIC_START && addr < MEM.SPRITE_DATA_BASE) return false;
  return addr >= MEM.SPRITE_DATA_BASE && addr < 0xd000;
}

export function spriteDataFitsProgram(prgLength: number): boolean {
  return MEM.BASIC_START + prgLength <= MEM.SPRITE_DATA_BASE;
}

export function spriteDataAddress(index: number): number {
  if (index < 0 || index >= MEM.MAX_SPRITES) throw new Error(`sprite index out of range: ${index}`);
  return MEM.SPRITE_DATA_BASE + index * MEM.SPRITE_SIZE;
}

export function spritePointerValue(index: number): number {
  return spriteDataAddress(index) / MEM.SPRITE_SIZE;
}
