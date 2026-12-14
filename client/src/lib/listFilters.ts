/**
 * A record list's filters and sort, kept in the address (1.1.23, UX review codex-6), so that opening a record and
 * pressing Back finds the list as it was: /browse/npcs?q=hesk&realm=kaelmar&sort=-realm.
 *
 * The sort is by name unless the address says otherwise; `sort=none` is the order the records were filed in.
 */
export type ListSort = { key: string; dir: 'asc' | 'desc' } | null;

/** Which records a list shows (trouble-10): the current ones, only the archived ones, or both. */
export type ArchivedShown = '' | 'only' | 'both';

export interface ListFilters {
  q: string;
  realm: string;
  type: string;
  canon: string;
  archived: ArchivedShown;
  sort: ListSort;
}

export const DEFAULT_SORT: ListSort = { key: 'name', dir: 'asc' };

const sortText = (s: ListSort) => (!s ? 'none' : `${s.dir === 'desc' ? '-' : ''}${s.key}`);

/** "archived=only" or "archived=both"; "archived=1", from before there was a choice, is both. */
const readArchived = (v: string | null): ArchivedShown => (v === 'only' ? 'only' : v === 'both' || v === '1' ? 'both' : '');

export function readListFilters(sp: URLSearchParams): ListFilters {
  const raw = sp.get('sort');
  const sort: ListSort = raw == null || raw === '' ? DEFAULT_SORT : raw === 'none' ? null : raw.startsWith('-') ? { key: raw.slice(1), dir: 'desc' } : { key: raw, dir: 'asc' };
  return { q: sp.get('q') ?? '', realm: sp.get('realm') ?? '', type: sp.get('type') ?? '', canon: sp.get('canon') ?? '', archived: readArchived(sp.get('archived')), sort };
}

/** The address's parameters with `change` applied: empty values and the default sort are left out; other parameters (a peek) are kept. */
export function writeListFilters(sp: URLSearchParams, change: Partial<ListFilters>): URLSearchParams {
  const out = new URLSearchParams(sp);
  const set = (k: string, v: string) => (v ? out.set(k, v) : out.delete(k));
  for (const k of ['q', 'realm', 'type', 'canon'] as const) if (change[k] !== undefined) set(k, change[k]);
  if (change.archived !== undefined) set('archived', change.archived);
  if (change.sort !== undefined) set('sort', sortText(change.sort) === sortText(DEFAULT_SORT) ? '' : sortText(change.sort));
  return out;
}
