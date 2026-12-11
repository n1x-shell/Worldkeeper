/**
 * The Random Tables list folded under headings (1.1.30, plans-14): the tables for where the party is first, then one
 * heading for each first word of a name ("Encounters: The Ash Barrens…" under Encounters, shown as "The Ash
 * Barrens…"), then the GM's own tables, whose names have no such word. (The first group's tables are in their own heading too.)
 * A filter keeps the tables whose name has it.
 */
export interface TableName {
  id: number;
  name: string;
}
export interface TableGroup {
  key: string;
  title: string;
  rows: { id: number; name: string; short: string }[];
}

export const HERE_GROUP = 'here';
const OWN_GROUP = 'own';

/** A name's heading, and the name without it: "Encounters: The Ash Barrens" is ["Encounters", "The Ash Barrens"]. */
export function splitTableName(name: string): [string | null, string] {
  const m = /^([^:]{1,40}):\s+(.+)$/.exec(name.trim());
  return m ? [m[1].trim(), m[2].trim()] : [null, name.trim()];
}

export function groupTables(tables: TableName[], hereIds: number[], filter = ''): TableGroup[] {
  const needle = filter.trim().toLowerCase();
  const shown = needle ? tables.filter((t) => t.name.toLowerCase().includes(needle)) : tables;
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  const out: TableGroup[] = [];
  const hereRows = hereIds.flatMap((id) => shown.filter((t) => t.id === id)).map((t) => ({ id: t.id, name: t.name, short: t.name }));
  if (hereRows.length) out.push({ key: HERE_GROUP, title: 'For where the party is', rows: hereRows });
  const heads = new Map<string, TableGroup>();
  const own: TableGroup = { key: OWN_GROUP, title: 'Your own tables', rows: [] };
  for (const t of [...shown].sort(byName)) {
    const [head, short] = splitTableName(t.name);
    if (!head) {
      own.rows.push({ id: t.id, name: t.name, short });
      continue;
    }
    const k = head.toLowerCase();
    if (!heads.has(k)) heads.set(k, { key: `head:${k}`, title: head, rows: [] });
    heads.get(k)!.rows.push({ id: t.id, name: t.name, short });
  }
  if (own.rows.length) out.push(own);
  out.push(...[...heads.values()].sort((a, b) => byName({ name: a.title }, { name: b.title })));
  return out;
}
