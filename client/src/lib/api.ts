import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeaveGuard } from './leaveGuard';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, headers: {} };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    init.body = JSON.stringify(body);
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
  }
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    // The request never arrived (the app closed or restarting, the network down): plain words, and a status of 0 that
    // a save can tell from a refusal and try again (1.1.18).
    throw new ApiError(0, "Can't reach the app.");
  }
  const text = await res.text();
  let data: unknown = undefined;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  if (!res.ok) {
    // From another device (v0.9.14): the session has run out, so the app shows its sign-in page again.
    if (res.status === 401 && (data as { signIn?: boolean })?.signIn) window.dispatchEvent(new Event('wk-sign-in'));
    const msg = (data as { error?: string })?.error ?? `Request failed (${res.status})`;
    const details = (data as { details?: { path?: string[]; message?: string }[] })?.details;
    const extra = Array.isArray(details) ? ': ' + details.map((d) => `${d.path?.join('.') ?? ''} ${d.message ?? ''}`.trim()).join('; ') : '';
    throw new ApiError(res.status, msg + extra, data);
  }
  return data as T;
}

/** Did this request fail because the app could not be reached (worth trying again), rather than being refused? */
export const unreachable = (e: unknown) => e instanceof ApiError && (e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504);

/** Was this save refused because the thing was changed elsewhere since it was loaded? */
export const changedElsewhere = (e: unknown) => e instanceof ApiError && e.status === 409 && !!(e.body as { current?: unknown } | undefined)?.current;

export const api = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  patch: <T>(url: string, body?: unknown) => request<T>('PATCH', url, body ?? {}),
  del: <T>(url: string) => request<T>('DELETE', url),
  upload: <T>(url: string, field: string, file: File) => {
    const fd = new FormData();
    fd.append(field, file);
    return request<T>('POST', url, fd);
  },
};

export const qs = (params: Record<string, string | number | boolean | undefined | null | string[]>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
};

/** Minimal data hook: fetches on mount / when url changes; `reload()` refetches; `setData` for optimistic updates. */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState<boolean>(!!url);
  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!url) return;
    const n = ++seq.current;
    setLoading(true);
    try {
      const d = await api.get<T>(url);
      if (n === seq.current) {
        setData(d);
        setError(null);
      }
    } catch (e) {
      if (n === seq.current) setError(e as Error);
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, loading, reload: load, setData };
}

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error' | 'offline' | 'conflict';

/** How often a save that could not reach the app is tried again. */
const RETRY_MS = 3000;

/**
 * Debounced autosave. Call `schedule(value)` on every change; the latest value is saved after `delay` ms.
 * `flush()` saves immediately (used on blur / navigation). Status is exposed for a visible indicator.
 *
 * Since 1.1.18 (UX review 2.15): a save that cannot reach the app is kept and tried again every few seconds and when
 * the browser is back online ('offline'); one refused because another window changed the same thing meanwhile is
 * kept and waits for the GM's choice ('conflict', with what the server holds in `problem`); and leaving the page in
 * the app while a change is not saved asks first.
 */
export function useAutosave<T>(save: (v: T) => Promise<unknown>, delay = 900) {
  const [state, setStateRaw] = useState<SaveState>('idle');
  const stateRef = useRef<SaveState>('idle');
  const setState = (s: SaveState) => {
    stateRef.current = s;
    setStateRaw(s);
  };
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<unknown>(null);
  const pending = useRef<{ v: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;
  const running = useRef<Promise<void> | null>(null);
  // The save itself, for a retry and the browser's "online" to call (set below, once flush exists).
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (retry.current) clearTimeout(retry.current);
    retry.current = null;
    if (running.current) await running.current;
    const p = pending.current;
    if (!p) return;
    // Held for the GM's choice: only `schedule` (Keep mine) or `settle` (Take theirs) moves it on.
    if (stateRef.current === 'conflict') return;
    pending.current = null;
    setState('saving');
    running.current = (async () => {
      try {
        await saveRef.current(p.v);
        setState(pending.current ? 'dirty' : 'saved');
        setError(null);
        setProblem(null);
      } catch (e) {
        if (!pending.current) pending.current = p;
        if (unreachable(e)) {
          setState('offline');
          setError("Not saved: can't reach the app. Trying again…");
          retry.current = setTimeout(() => void flushRef.current(), RETRY_MS);
        } else if (changedElsewhere(e)) {
          setState('conflict');
          setError((e as Error).message);
          setProblem((e as ApiError).body);
        } else {
          setState('error');
          setError((e as Error).message);
        }
      }
    })();
    await running.current;
    running.current = null;
  }, []);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const schedule = useCallback(
    (v: T) => {
      pending.current = { v };
      setState('dirty');
      setProblem(null);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    [delay, flush],
  );

  /** Nothing is waiting any more (the GM took the other window's version): forget the held change. */
  const settle = useCallback(() => {
    pending.current = null;
    if (timer.current) clearTimeout(timer.current);
    if (retry.current) clearTimeout(retry.current);
    setState('saved');
    setError(null);
    setProblem(null);
  }, []);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault();
      }
    };
    const online = () => {
      if (stateRef.current === 'offline') void flushRef.current();
    };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('online', online);
      if (retry.current) clearTimeout(retry.current);
      void flush();
    };
  }, [flush]);

  useLeaveGuard({ dirty: state === 'offline' || state === 'conflict' || state === 'error', what: 'a change that isn’t saved yet' });

  return { state, error, problem, schedule, flush, settle };
}
