import { PatternDef, registerPattern } from "./pattern.js";

export interface SpritePoolParams extends Record<string, unknown> {
  capacity?: number;
  multiplex?: boolean;
}

export const HARDWARE_SPRITE_LIMIT = 8;

export class SpritePool {
  readonly capacity: number;
  readonly multiplex: boolean;
  private slots: (number | null)[] = [];

  constructor(params: SpritePoolParams = {}) {
    this.capacity = params.capacity ?? HARDWARE_SPRITE_LIMIT;
    this.multiplex = params.multiplex ?? false;
    if (this.capacity < 1) throw new Error("sprite-pool: capacity must be >= 1");
    if (this.capacity > HARDWARE_SPRITE_LIMIT && !this.multiplex) {
      throw new Error(
        `sprite-pool: capacity ${this.capacity} exceeds ${HARDWARE_SPRITE_LIMIT} hardware sprites; enable multiplex`,
      );
    }
  }

  acquire(id: number): number {
    const free = this.slots.indexOf(null);
    const slot = free >= 0 ? free : this.slots.length;
    if (slot >= this.capacity) return -1;
    if (this.slots.length <= slot) this.slots.push(id);
    else this.slots[slot] = id;
    return slot;
  }

  release(slot: number): void {
    if (slot >= 0 && slot < this.slots.length) this.slots[slot] = null;
  }

  get activeCount(): number {
    return this.slots.filter((s) => s !== null).length;
  }
}

export const spritePoolPattern: PatternDef<SpritePoolParams> = {
  id: "sprite-pool",
  description:
    "Hardware sprite pool; capacity <= 8 direct, above that requires multiplexing (C64 brick uses per-frame table copy + raster repositioning).",
  implemented: true,
  validate(params) {
    const issues: string[] = [];
    const cap = params.capacity;
    if (cap !== undefined && (typeof cap !== "number" || cap < 1)) {
      issues.push("sprite-pool: capacity must be a number >= 1");
    }
    if (typeof cap === "number" && cap > HARDWARE_SPRITE_LIMIT && params.multiplex !== true) {
      issues.push(`sprite-pool: capacity ${cap} > ${HARDWARE_SPRITE_LIMIT}; set multiplex: true`);
    }
    return issues;
  },
};

registerPattern(spritePoolPattern);
