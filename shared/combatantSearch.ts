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
  // The GM's own stat blocks are in the books' list too (homebrew-2), by their record's id: listed once, as the record.
  const ids = new Set(records.map((r) => r.id));
  for (const b of books) {
    if (ids.has(b.id)) continue;
    const score = fit(b.name, q);
    if (score) scored.push({ m: { from: 'book', id: b.id, name: b.name, cr: b.cr, source: b.source }, score });
  }
  return scored
    .sort((a, b) => Math.floor(b.score) - Math.floor(a.score) || b.score - a.score || a.m.name.length - b.m.name.length || a.m.name.localeCompare(b.m.name))
    .slice(0, limit)
    .map((x) => x.m);
}

/**
 * The one creature or record a name means when Add is pressed without choosing from the list (homebrew-2): the only
 * match with exactly that name, or none when there is none or more than one.
 */
export function exactCombatant(query: string, matches: CombatantMatch[]): CombatantMatch | null {
  const q = query.trim().toLowerCase();
  const same = matches.filter((m) => m.name.toLowerCase() === q);
  return same.length === 1 ? same[0] : null;
}

/** Edit distance between two short names (letters added, dropped, changed or swapped). */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/**
 * The names nearest a misspelt one ("Gaint Frog" → "Giant Frog"), best first, for "did you mean" buttons (homebrew-8):
 * within about a third of its letters, or a name that holds what was typed.
 */
export function nearestNames(query: string, names: string[], limit = 3): string[] {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return [];
  const most = Math.max(2, Math.floor(q.length / 3));
  return [...new Set(names)]
    .map((n) => {
      const l = n.toLowerCase();
      return { n, d: l.includes(q) ? 0.5 + (l.length - q.length) / 100 : distance(q, l) };
    })
    .filter((x) => x.d <= most)
    .sort((a, b) => a.d - b.d || a.n.localeCompare(b.n))
    .slice(0, limit)
    .map((x) => x.n);
}
