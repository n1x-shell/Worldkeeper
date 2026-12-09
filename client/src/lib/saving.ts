/**
 * Saving a thing that may be open in two windows (1.1.18; UX review 2.15, trouble-1 and -2).
 *
 * A page used to save every field it held on every change, so a word typed in an older window put back everything
 * another window had written since: a recap, a fight's initiative. `useFieldSave` sends only the fields this window
 * has changed, each with the value it started from (`_was`). The server refuses a save when another window changed
 * one of those same fields meanwhile; the page then offers "Keep mine" and "Take theirs" (SaveStatus). Changes the
 * other window made to fields this one did not touch are taken in when a save's answer brings them.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { api, useAutosave } from './api';
import { sameValue } from '../../../shared/sameValue';

type Row = { id: number | string };

/** A field ("title") or a part of one ("prep.goals"). */
type Slot = string;

function slotsOf(fields: readonly string[], parts: readonly string[], ...rows: unknown[]): Slot[] {
  const out: Slot[] = [];
  for (const f of fields) {
    if (!parts.includes(f)) {
      out.push(f);
      continue;
    }
    const keys = new Set<string>();
    for (const r of rows) {
      const o = (r as Record<string, unknown>)[f];
      if (o && typeof o === 'object') for (const k of Object.keys(o)) keys.add(k);
    }
    for (const k of keys) out.push(`${f}.${k}`);
  }
  return out;
}

function at(row: unknown, slot: Slot): unknown {
  const i = slot.indexOf('.');
  const r = row as Record<string, unknown>;
  if (i < 0) return r[slot];
  const o = r[slot.slice(0, i)];
  return o && typeof o === 'object' ? (o as Record<string, unknown>)[slot.slice(i + 1)] : undefined;
}

/** `row` with the given slots set. */
function withSlots<T>(row: T, values: [Slot, unknown][]): T {
  const out = { ...(row as Record<string, unknown>) };
  for (const [slot, v] of values) {
    const i = slot.indexOf('.');
    if (i < 0) out[slot] = v;
    else {
      const f = slot.slice(0, i);
      const o = out[f];
      out[f] = { ...(o && typeof o === 'object' ? o : {}), [slot.slice(i + 1)]: v };
    }
  }
  return out as T;
}

export interface FieldSaveOptions<T extends Row> {
  /** Where the thing is saved (PATCH). */
  url: (v: T) => string;
  /** The fields this page edits and may send. */
  fields: readonly (keyof T & string)[];
  /** Of those, the ones holding an object saved part by part (a session's prep), so two windows can each change their own part. */
  parts?: readonly (keyof T & string)[];
  /** The thing as the server last gave it (nothing while it loads). A new one is taken as the starting point when
   * nothing of this window's is waiting to be saved. */
  base: T | null | undefined;
  /** Change the page's own copy (React's setState updater form). */
  adopt: (fn: (cur: T) => T) => void;
  delay?: number;
  /** Told of each saved answer (to update a list beside the page, say). */
  saved?: (row: T) => void;
}

export function useFieldSave<T extends Row>(o: FieldSaveOptions<T>) {
  const opts = useRef(o);
  opts.current = o;
  // What the server holds, as this window last heard; this window's latest copy; the fields this window changed.
  // (Empty only until the thing loads; nothing is saved before then, since the page has nothing to change.)
  const known = useRef<T>(o.base as T);
  const latest = useRef<T>(o.base as T);
  const touched = useRef(new Set<string>());
  const lastId = useRef(o.base?.id);
  useEffect(() => {
    if (!o.base) return;
    // Another thing: start afresh. The same thing loaded again: take it, unless this window has changes on the way.
    if (o.base.id !== lastId.current) touched.current = new Set();
    else if (touched.current.size) return;
    lastId.current = o.base.id;
    known.current = o.base;
    latest.current = o.base;
  }, [o.base]);

  const slots = (...rows: T[]) => slotsOf(opts.current.fields, opts.current.parts ?? [], ...rows);

  const send = useCallback(async (v: T) => {
    const from = known.current;
    if (!from) return;
    const keys = slots(v, from).filter((k) => touched.current.has(k) && !sameValue(at(v, k), at(from, k)));
    if (!keys.length) return;
    const body: Record<string, unknown> = Object.fromEntries(keys.map((k) => [k, at(v, k)]));
    body._was = Object.fromEntries(keys.map((k) => [k, at(from, k) ?? null]));
    const row = await api.patch<T>(opts.current.url(v), body);
    known.current = row;
    // A field is done once what was sent is still what the page holds.
    for (const k of keys) if (sameValue(at(latest.current, k), at(v, k))) touched.current.delete(k);
    // What another window changed, in fields this one has left alone, comes in.
    const theirs = slots(latest.current, row).filter((k) => !touched.current.has(k) && !sameValue(at(latest.current, k), at(row, k)));
    if (theirs.length) {
      const take: [Slot, unknown][] = theirs.map((k) => [k, at(row, k)]);
      latest.current = withSlots(latest.current, take);
      opts.current.adopt((cur) => withSlots(cur, take));
    }
    opts.current.saved?.(row);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const auto = useAutosave(send, o.delay);
  const { schedule: autoSchedule, flush, settle } = auto;

  /** Call on every change, with the page's new copy. */
  const schedule = useCallback(
    (v: T) => {
      if (!latest.current) latest.current = v;
      for (const k of slots(v, latest.current)) if (!sameValue(at(v, k), at(latest.current, k))) touched.current.add(k);
      latest.current = v;
      autoSchedule(v);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [autoSchedule],
  );

  const current = (auto.problem as { current?: T } | null)?.current;
  const disputed = useMemo(() => (auto.problem as { fields?: string[] } | null)?.fields ?? [], [auto.problem]);

  /** Save this window's version over the other: send again, from what the server now holds. */
  const keepMine = useCallback(() => {
    if (!current) return;
    known.current = current;
    for (const k of disputed) touched.current.add(k);
    autoSchedule(latest.current);
    void flush();
  }, [autoSchedule, flush, current, disputed]);

  /** Take the other window's version of the disputed fields; anything else changed here is still saved. */
  const takeTheirs = useCallback(() => {
    if (!current) return;
    known.current = current;
    const take: [Slot, unknown][] = disputed.map((k) => [k, at(current, k)]);
    for (const k of disputed) touched.current.delete(k);
    latest.current = withSlots(latest.current, take);
    opts.current.adopt((cur) => withSlots(cur, take));
    const rest = slots(latest.current, current).filter((k) => touched.current.has(k) && !sameValue(at(latest.current, k), at(current, k)));
    settle();
    if (rest.length) autoSchedule(latest.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSchedule, settle, current, disputed]);

  return { state: auto.state, error: auto.error, schedule, flush, keepMine, takeTheirs, disputed };
}
