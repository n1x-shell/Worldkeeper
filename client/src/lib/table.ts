/**
 * The table: the players' handbook on this computer's network (docs/LIBRARIES_PLAN.md §2.3). One place that opens and
 * closes it and says whether it is open, so every control in the app (the top bar, the Live page, handouts, a
 * character's link) agrees (1.1.17; UX review 2.3).
 */
import { useEffect, useState } from 'react';
import { api } from './api';
import { ask, toast } from '../components/ui';

const EVENT = 'wk:table';

/** Open or close the table, and tell every control in the app. */
export async function setTableOpen(open: boolean) {
  const r = await api.post<{ open: boolean; port: number }>('/api/table', { open });
  toast(r.open ? 'The table is open. Players on your network can open the address or scan the QR code.' : 'The table is closed', 'ok');
  window.dispatchEvent(new CustomEvent(EVENT, { detail: r.open }));
  return r;
}

/** Close the table, asking first: players' phones stop working at once (trouble-8). False if the GM stayed. */
export async function closeTableAsked(): Promise<boolean> {
  if (!(await ask({ title: 'Close the table?', body: 'Players’ phones stop working until you open it again.', confirmLabel: 'Close the table', danger: true }))) return false;
  await setTableOpen(false);
  return true;
}

/** Open it, or close it after asking; a fault is told. Returns whether it is open afterwards (null if unchanged by a fault). */
export async function toggleTable(open: boolean): Promise<boolean | null> {
  try {
    if (open) return (await setTableOpen(true)).open;
    return !(await closeTableAsked());
  } catch (x) {
    toast((x as Error).message, 'danger');
    return null;
  }
}

/** Is the table open? null until known. Follows every change made anywhere in the app. */
export function useTableOpen(): boolean | null {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    api
      .get<{ open: boolean }>('/api/table')
      .then((t) => live && setOpen(t.open))
      .catch(() => undefined);
    const on = (e: Event) => setOpen(!!(e as CustomEvent<boolean>).detail);
    window.addEventListener(EVENT, on);
    return () => {
      live = false;
      window.removeEventListener(EVENT, on);
    };
  }, []);
  return open;
}

const LIVE_EVENT = 'wk:live';

/** Say a session has just started or ended, so the top bar's live dot looks again at once (nav-8). */
export function sayLiveChanged() {
  window.dispatchEvent(new Event(LIVE_EVENT));
}

/** Call `listener` when a session starts or ends in this app. Returns how to stop. */
export function onLiveChanged(listener: () => void): () => void {
  window.addEventListener(LIVE_EVENT, listener);
  return () => window.removeEventListener(LIVE_EVENT, listener);
}
