import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { notFound } from '../lib/errors.js';
import { now, parseJson } from '../lib/json.js';
import { sameValue } from '../../../shared/sameValue.js';

/**
 * A save made from an older copy (1.1.18; UX review 2.15). The page sent, with each field it changed, the value it
 * started from (`_was`); another window has changed one of those fields since. `current` is the row as stored, `fields`
 * the fields in dispute. Nothing was written.
 */
export class StaleSaveError extends Error {
  constructor(
    public current: Record<string, unknown>,
    public fields: string[],
  ) {
    super('Also changed in another window since this page opened it.');
  }
}

/**
 * Small, explicit CRUD helper for simple tables. Every write is validated by a zod schema;
 * JSON columns are serialised/deserialised in one place. Column names come from the schema
 * (never from user input), so the generated SQL is safe.
 */
export interface CrudOptions<S extends z.ZodObject<z.ZodRawShape>> {
  table: string;
  schema: S;
  jsonColumns?: string[];
  boolColumns?: string[];
  orderBy?: string;
  touchUpdatedAt?: boolean;
  onChange?: (db: DB, row: Record<string, unknown>) => void;
  onDelete?: (db: DB, id: number) => void;
}

/** "prep.strong_start" → ["prep", "strong_start"]; "title" → ["title", null]. */
function splitKey(k: string): [string, string | null] {
  const i = k.indexOf('.');
  return i < 0 ? [k, null] : [k.slice(0, i), k.slice(i + 1)];
}

export function makeCrud<S extends z.ZodObject<z.ZodRawShape>>(opts: CrudOptions<S>) {
  const jsonCols = new Set(opts.jsonColumns ?? []);
  const boolCols = new Set(opts.boolColumns ?? []);
  const columns = Object.keys(opts.schema.shape);
  const order = opts.orderBy ?? 'id';

  const decode = (row: Record<string, unknown> | undefined) => {
    if (!row) return row;
    const out: Record<string, unknown> = { ...row };
    for (const c of jsonCols) if (typeof out[c] === 'string') out[c] = parseJson(out[c], null);
    for (const c of boolCols) if (c in out) out[c] = !!out[c];
    return out;
  };
  const encode = (data: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      if (jsonCols.has(k)) out[k] = JSON.stringify(v);
      else if (boolCols.has(k)) out[k] = v ? 1 : 0;
      else out[k] = v;
    }
    return out;
  };

  const api = {
    list(db: DB, where: Record<string, string | number | null> = {}) {
      const keys = Object.keys(where).filter((k) => columns.includes(k) || k === 'id');
      const clause = keys.length ? 'WHERE ' + keys.map((k) => (where[k] === null ? `${k} IS NULL` : `${k} = @${k}`)).join(' AND ') : '';
      return (db.prepare(`SELECT * FROM ${opts.table} ${clause} ORDER BY ${order}`).all(where) as Record<string, unknown>[]).map((r) => decode(r)!);
    },
    get(db: DB, id: number) {
      const row = decode(db.prepare(`SELECT * FROM ${opts.table} WHERE id = ?`).get(id) as Record<string, unknown> | undefined);
      if (!row) throw notFound(opts.table.replace(/_/g, ' '));
      return row;
    },
    create(db: DB, input: unknown) {
      const data = encode(opts.schema.parse(input));
      const keys = Object.keys(data);
      const res = db.prepare(`INSERT INTO ${opts.table} (${keys.join(', ')}) VALUES (${keys.map((k) => '@' + k).join(', ')})`).run(data);
      const row = api.get(db, Number(res.lastInsertRowid));
      if (!opts.onChange) return row;
      // The hook may change the row (a campaign's dates): give back what was saved.
      opts.onChange(db, row);
      return api.get(db, Number(res.lastInsertRowid));
    },
    update(db: DB, id: number, input: unknown) {
      const before = api.get(db, id);
      // "_was": the values the page started from, for the fields it changed. A field changed meanwhile by someone else
      // (and not to the very value this save brings) refuses the save, so neither change is lost without a word.
      const { _was: was, ...rest } = (input ?? {}) as Record<string, unknown> & { _was?: unknown };
      // A part of a JSON field ("prep.strong_start") is laid into what is stored, so two windows can each change their
      // own part of a session's prep.
      const valueAt = (row: Record<string, unknown>, k: string) => {
        const [head, sub] = splitKey(k);
        if (sub === null) return row[head];
        const obj = row[head];
        return obj && typeof obj === 'object' ? (obj as Record<string, unknown>)[sub] : undefined;
      };
      if (was && typeof was === 'object') {
        const fields = Object.keys(was).filter(
          (k) => columns.includes(splitKey(k)[0]) && !sameValue(valueAt(before, k), (was as Record<string, unknown>)[k]) && !(k in rest && sameValue(valueAt(before, k), rest[k])),
        );
        if (fields.length) throw new StaleSaveError(before, fields);
      }
      for (const k of Object.keys(rest)) {
        const [head, sub] = splitKey(k);
        if (sub === null || !jsonCols.has(head) || head in rest) continue;
        const into = (rest[head] ?? before[head]) as Record<string, unknown> | null;
        rest[head] = { ...(into && typeof into === 'object' ? into : {}), [sub]: rest[k] };
        delete rest[k];
      }
      for (const k of Object.keys(rest)) if (k.includes('.')) delete rest[k];
      input = rest;
      const parsed = opts.schema.partial().parse(input) as Record<string, unknown>;
      // Only write keys the caller actually sent (zod defaults must never overwrite stored values).
      const provided = new Set(Object.keys(input ?? {}));
      for (const k of Object.keys(parsed)) if (!provided.has(k)) delete parsed[k];
      const data = encode(parsed);
      const keys = Object.keys(data);
      const sets = keys.map((k) => `${k} = @${k}`);
      const hasUpdated = db.prepare(`SELECT 1 FROM pragma_table_info('${opts.table}') WHERE name = 'updated_at'`).get() != null;
      if (hasUpdated && opts.touchUpdatedAt !== false) {
        sets.push('updated_at = @__ts');
        data.__ts = now();
      }
      if (sets.length) db.prepare(`UPDATE ${opts.table} SET ${sets.join(', ')} WHERE id = @__id`).run({ ...data, __id: id });
      const row = api.get(db, id);
      if (!opts.onChange) return row;
      opts.onChange(db, row);
      return api.get(db, id);
    },
    remove(db: DB, id: number) {
      api.get(db, id);
      db.prepare(`DELETE FROM ${opts.table} WHERE id = ?`).run(id);
      opts.onDelete?.(db, id);
    },
  };
  return api;
}

export const zId = z.string().max(40).nullable().optional();
export const zText = (max = 200_000) => z.string().max(max);
