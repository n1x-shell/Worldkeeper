/**
 * Are two stored values the same? (1.1.18; UX review 2.15.) Used by both sides of a save: the app sends, with each field
 * it changed, the value it started from, and the server compares that with what it holds. Objects compare by content
 * whatever the order of their keys; a missing value, undefined and null are the same; true/false match 1/0.
 */
export function sameValue(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b);
}

function canonical(v: unknown): string {
  return JSON.stringify(norm(v)) ?? 'null';
}

function norm(v: unknown): unknown {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (Array.isArray(v)) return v.map(norm);
  if (typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v).sort()) {
      const x = (v as Record<string, unknown>)[k];
      if (x !== undefined) out[k] = norm(x);
    }
    return out;
  }
  return v;
}
