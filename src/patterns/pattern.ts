export interface PatternDef<Params extends Record<string, unknown> = Record<string, unknown>> {
  readonly id: string;
  readonly description: string;
  readonly implemented: boolean;
  validate(params: Params): string[];
}

const registry = new Map<string, PatternDef>();

export function registerPattern(def: PatternDef): void {
  if (registry.has(def.id)) {
    throw new Error(`duplicate pattern id: ${def.id}`);
  }
  registry.set(def.id, def);
}

export function getPattern(id: string): PatternDef | undefined {
  return registry.get(id);
}

export function listPatterns(): PatternDef[] {
  return [...registry.values()];
}

export function requireImplemented(id: string): PatternDef {
  const def = registry.get(id);
  if (!def) throw new Error(`unknown pattern: ${id}`);
  if (!def.implemented) throw new Error(`pattern not yet implemented: ${id}`);
  return def;
}
