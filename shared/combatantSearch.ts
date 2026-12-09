/**
 * The tracker's one "Add a creature or person" box (1.1.19, UX review jobs-9): what fits the typed name, from the
 * creatures in the GM's books and from the GM's own records (people and creatures) together, best first.
 */

export interface BookCreatureLite {
  id: string;
  name: string;
  cr: string | null;
  source: string;
}

export interface RecordLite {
  id: string;
  name: string;
  type: string;
}

export type CombatantMatch = { from: 'book'; id: string; name: string; cr: string | null; source: string } | { from: 'record'; id: string; name: string; type: string };

/** How well a name fits: whole name, start of the name, start of a word in it, anywhere in it; 0 for not at all. */
function fit(name: string, q: string): number {
  const n = name.toLowerCase();
  if (n === q) return 4;
  if (n.startsWith(q)) return 3;
  if (n.split(/[\s,()'-]+/).some((w) => w.startsWith(q))) return 2;
  return n.includes(q) ? 1 : 0;
}

/**
 * Up to `limit` creatures and records whose names fit `query` (at least two letters). On an equal fit the GM's own
 * record comes before a book's creature, then the shorter name ("Goblin Boss" before "Goblin Boss, Elite").
 */
export function findCombatants(query: string, books: BookCreatureLite[], records: RecordLite[], limit = 8): CombatantMatch[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const scored: { m: CombatantMatch; score: number }[] = [];
  for (const r of records) {
    const score = fit(r.name, q);
    if (score) scored.push({ m: { from: 'record', id: r.id, name: r.name, type: r.type }, score: score + 0.5 });
  }
  for (const b of books) {
    const score = fit(b.name, q);
    if (score) scored.push({ m: { from: 'book', id: b.id, name: b.name, cr: b.cr, source: b.source }, score });
  }
  return scored
    .sort((a, b) => Math.floor(b.score) - Math.floor(a.score) || b.score - a.score || a.m.name.length - b.m.name.length || a.m.name.localeCompare(b.m.name))
    .slice(0, limit)
    .map((x) => x.m);
}
