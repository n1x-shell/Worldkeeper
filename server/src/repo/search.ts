import type { DB } from '../db/connection.js';
import { parseJson } from '../lib/json.js';
import { types as typeRegistry } from './recordTypes.js';

/**
 * Full-text search index (SQLite FTS5). Rows:
 *   kind 'entity'  ref = stable ID
 *   kind 'doc'     ref = source document path
 *   kind 'session' ref = session id, 'quest' ref = quest id, 'note' ref = note id, 'adventure' ref = adventure id
 */

/**
 * Where each thing's entry in the index is (v0.9.20). The index can't be asked "which entry is this record's?" without
 * reading every entry, so replacing one record's entry on each save read the whole index: the bigger the library, the
 * slower every save. This keeps a small table of (kind, ref) to entry for the connection. It is a temporary table of
 * the database itself, so a rolled-back transaction rolls it back too, and it is rebuilt (one read of the index) at
 * the first use, after a change through another connection, or if it is ever found missing.
 */
const mapped = new WeakMap<DB, number>();
function entries(db: DB) {
  const dataVersion = db.pragma('data_version', { simple: true }) as number;
  if (mapped.get(db) === dataVersion) {
    // Made in a transaction that was rolled back? Then it isn't there, and is made again.
    if (db.prepare(`SELECT 1 FROM temp.sqlite_master WHERE type = 'table' AND name = 'wk_search_entries'`).get()) return;
  }
  db.exec(`
    DROP TABLE IF EXISTS temp.wk_search_entries;
    CREATE TEMP TABLE wk_search_entries (kind TEXT NOT NULL, ref TEXT NOT NULL, entry INTEGER NOT NULL, PRIMARY KEY (kind, ref)) WITHOUT ROWID;
    INSERT OR REPLACE INTO temp.wk_search_entries SELECT kind, ref, rowid FROM search_index ORDER BY rowid;
  `);
  // Two entries for one thing (left by an older version): only the newest is kept.
  const { n } = db.prepare('SELECT (SELECT COUNT(*) FROM search_index) - (SELECT COUNT(*) FROM temp.wk_search_entries) n').get() as { n: number };
  if (n > 0) db.exec('DELETE FROM search_index WHERE rowid NOT IN (SELECT entry FROM temp.wk_search_entries)');
  mapped.set(db, dataVersion);
}

/** Take a thing's entry out of the index. */
function drop(db: DB, kind: string, ref: string) {
  entries(db);
  const hit = db.prepare('SELECT entry FROM temp.wk_search_entries WHERE kind = ? AND ref = ?').get(kind, ref) as { entry: number } | undefined;
  if (!hit) return;
  db.prepare('DELETE FROM search_index WHERE rowid = ?').run(hit.entry);
  db.prepare('DELETE FROM temp.wk_search_entries WHERE kind = ? AND ref = ?').run(kind, ref);
}

/** Put a thing's entry in, in place of the one it had. */
function put(db: DB, kind: string, ref: string, title: string, aliases: string, tags: string, body: string) {
  drop(db, kind, ref);
  const made = db.prepare('INSERT INTO search_index (ref, kind, title, aliases, tags, body) VALUES (?, ?, ?, ?, ?, ?)').run(ref, kind, title, aliases, tags, body);
  db.prepare('INSERT OR REPLACE INTO temp.wk_search_entries VALUES (?, ?, ?)').run(kind, ref, made.lastInsertRowid);
}

export function reindexEntity(db: DB, id: string) {
  const e = db.prepare('SELECT id, name, aliases, tags, body, notes, fields, type FROM entities WHERE id = ?').get(id) as
    | { id: string; name: string; aliases: string; tags: string; body: string; notes: string; fields: string; type: string }
    | undefined;
  if (!e || e.type === 'redirect') return drop(db, 'entity', id);
  const fields = parseJson<[string, string][]>(e.fields, [])
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
  put(db, 'entity', e.id, e.name, `${e.id} ${parseJson<string[]>(e.aliases, []).join(' ; ')}`, parseJson<string[]>(e.tags, []).join(' '), `${fields}\n${e.body}\n${e.notes}`);
}

/** Records that are gone: their entries go too. */
export function unindexEntities(db: DB, ids: string[]) {
  for (const id of ids) drop(db, 'entity', id);
}

export function indexAux(db: DB, kind: string, ref: string | number, title: string, body: string) {
  put(db, kind, String(ref), title, '', '', body);
}

/**
 * The words of a stored set of fields (an adventure's data, a session's prep, a profile): each piece of text on a line
 * of its own, so search shows sentences, not the stored braces and quotes. Takes the object or its stored JSON text.
 */
export function plainText(data: unknown): string {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      if (v.trim()) out.push(v.trim());
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(typeof data === 'string' ? parseJson<unknown>(data, data) : data);
  return out.join('\n');
}

/** Libraries indexed before 1.1.14 hold adventures, session prep and profiles as stored JSON: indexed again once, as text. */
export function adoptPlainSearchText(db: DB) {
  if (db.prepare(`SELECT 1 FROM settings WHERE key = 'search_plain_text'`).get()) return;
  db.transaction(() => {
    reindexStructured(db);
    db.prepare(`INSERT INTO settings (key, value) VALUES ('search_plain_text', '1') ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run();
  })();
}

function reindexStructured(db: DB) {
  for (const s of db.prepare('SELECT id, title, number, recap, prep FROM sessions').all() as {
    id: number;
    title: string;
    number: number;
    recap: string;
    prep: string;
  }[])
    indexAux(db, 'session', s.id, `Session ${s.number}: ${s.title}`, `${s.recap}\n${plainText(s.prep)}`);
  for (const a of db.prepare('SELECT id, title, data FROM adventures').all() as { id: number; title: string; data: string }[]) indexAux(db, 'adventure', a.id, a.title, plainText(a.data));
  for (const p of db.prepare('SELECT p.entity_id, p.campaign_id, p.data, e.name FROM profiles p JOIN entities e ON e.id = p.entity_id').all() as {
    entity_id: string;
    campaign_id: number;
    data: string;
    name: string;
  }[])
    indexAux(db, 'profile', `${p.entity_id}:${p.campaign_id}`, `${p.name} (profile)`, plainText(p.data));
}

export function removeAux(db: DB, kind: string, ref: string | number) {
  drop(db, kind, String(ref));
}

export function reindexAll(db: DB) {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM search_index').run();
    entries(db);
    db.exec('DELETE FROM temp.wk_search_entries');
    for (const { id } of db.prepare('SELECT id FROM entities').all() as { id: string }[]) reindexEntity(db, id);
    for (const d of db.prepare(`SELECT path, title, content, kind FROM source_documents`).all() as {
      path: string;
      title: string;
      content: string;
      kind: string;
    }[]) {
      put(db, 'doc', d.path, d.title, d.path, d.kind, d.content);
    }
    for (const q of db.prepare('SELECT id, title, description, notes FROM quests').all() as {
      id: number;
      title: string;
      description: string;
      notes: string;
    }[])
      indexAux(db, 'quest', q.id, q.title, `${q.description}\n${q.notes}`);
    for (const n of db.prepare('SELECT id, title, body FROM notes').all() as { id: number; title: string; body: string }[])
      indexAux(db, 'note', n.id, n.title, n.body);
    reindexStructured(db);
  });
  tx();
}

/** Turn user text into a safe FTS5 query: every term is quoted and prefix-matched. */
export function toFtsQuery(q: string): string | null {
  const terms = q
    .replace(/["*^():]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
  if (!terms.length) return null;
  return terms.map((t) => `"${t}"*`).join(' AND ');
}

export interface SearchHit {
  kind: string;
  ref: string;
  title: string;
  snippet: string;
  type?: string;
  realm?: string;
  canon_status?: string;
  revealed?: boolean;
  score: number;
}

export interface SearchOptions {
  kinds?: string[];
  types?: string[];
  realms?: string[];
  canon?: string[];
  limit?: number;
}

export function search(db: DB, q: string, opts: SearchOptions = {}): SearchHit[] {
  const limit = Math.min(opts.limit ?? 50, 200);
  const results: SearchHit[] = [];
  // Exact stable-ID hit first.
  const idHit = db.prepare('SELECT id, name, type, realm, canon_status, revealed, redirect_to FROM entities WHERE upper(id) = upper(?)').get(q.trim()) as
    | { id: string; name: string; type: string; realm: string; canon_status: string; revealed: number; redirect_to: string | null }
    | undefined;
  if (idHit) {
    results.push({
      kind: 'entity',
      ref: idHit.redirect_to ?? idHit.id,
      title: idHit.redirect_to ? `${idHit.name} → ${idHit.redirect_to}` : idHit.name,
      snippet: `Stable ID ${idHit.id}`,
      type: idHit.type,
      realm: idHit.realm,
      canon_status: idHit.canon_status,
      revealed: !!idHit.revealed,
      score: -1000,
    });
  }
  const fts = toFtsQuery(q);
  if (!fts) return results;
  const rows = db
    .prepare(
      `SELECT s.ref, s.kind, s.title, snippet(search_index, 5, '[[', ']]', ' … ', 18) AS snip,
              bm25(search_index, 0, 0, 12.0, 6.0, 3.0, 1.0) AS score,
              e.type, e.realm, e.canon_status, e.revealed
       FROM search_index s LEFT JOIN entities e ON s.kind = 'entity' AND e.id = s.ref
       WHERE search_index MATCH ? ORDER BY score LIMIT ?`,
    )
    .all(fts, limit * 3) as {
    ref: string;
    kind: string;
    title: string;
    snip: string;
    score: number;
    type: string | null;
    realm: string | null;
    canon_status: string | null;
    revealed: number | null;
  }[];
  for (const r of rows) {
    if (opts.kinds?.length && !opts.kinds.includes(r.kind)) continue;
    if (r.kind === 'entity') {
      if (opts.types?.length && !opts.types.includes(r.type!)) continue;
      if (opts.realms?.length && !opts.realms.includes(r.realm!)) continue;
      if (opts.canon?.length && !opts.canon.includes(r.canon_status!)) continue;
    } else if (opts.types?.length || opts.realms?.length || opts.canon?.length) {
      continue;
    }
    if (idHit && r.kind === 'entity' && r.ref === (idHit.redirect_to ?? idHit.id)) continue;
    results.push({
      kind: r.kind,
      ref: r.ref,
      title: r.title,
      snippet: r.snip,
      type: r.type ?? undefined,
      realm: r.realm ?? undefined,
      canon_status: r.canon_status ?? undefined,
      revealed: r.revealed == null ? undefined : !!r.revealed,
      score: r.score,
    });
    if (results.length >= limit) break;
  }
  // A thing called exactly what was typed comes first ("Kaelholm" is the town, not "Standing with Kaelholm"); then
  // records (they are the primary targets), then sessions and notes, then documents.
  const same = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const asked = same(q);
  const rank = (h: SearchHit) => (h.score === -1000 ? -2 : same(h.title) === asked ? (h.kind === 'entity' ? -1.5 : -1) : h.kind === 'entity' ? 0 : h.kind === 'doc' ? 2 : 1);
  // Among records, a place or a person comes before a rule that matches as well (a GM looking up a name wants the thing
  // itself): its score counts a quarter more, a rule's a fifth less. bm25 scores are negative, lower being better.
  const reg = typeRegistry(db);
  const placesAndPeople = new Set([...reg.of('place'), ...reg.of('person')]);
  const rules = new Set(reg.of('rule'));
  const weight = (h: SearchHit) => (h.kind !== 'entity' || !h.type ? 1 : placesAndPeople.has(h.type) ? 1.25 : rules.has(h.type) ? 0.8 : 1);
  return results
    .map((h, i) => ({ h, i, s: h.score * weight(h) }))
    .sort((a, b) => rank(a.h) - rank(b.h) || (a.h.kind === 'entity' && b.h.kind === 'entity' ? a.s - b.s : 0) || a.i - b.i)
    .map((x) => x.h);
}
