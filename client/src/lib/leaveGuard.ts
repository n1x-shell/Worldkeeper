/**
 * Ask before leaving a page that holds work not yet kept (1.1.16; UX review 2.2 and 2.15). The app's router cannot
 * hold a page back by itself, so this asks on the two ways out a GM takes most: following a link in the app (caught
 * before the router sees it) and closing or reloading the window (the browser's own question). Back and Forward are
 * not caught; a page that must not lose work also keeps a copy on the device.
 */
import { useEffect, useRef } from 'react';
import { askChoice } from '../components/ui/overlays';

export interface LeaveGuard {
  /** Is there work not yet kept? */
  dirty: boolean;
  /** What it is, for the question ("the changes to Oros"). */
  what: string;
  /** Keep it, then leave; throw or return false to stay. Without it the question has no Keep button. */
  keep?: () => Promise<boolean | void>;
  /** Told when the GM chose "Leave without keeping", so a copy held on the device is let go too. */
  leave?: () => void;
}

/** The choice a GM makes on leaving with work not kept. */
export type LeaveChoice = 'keep' | 'leave' | 'stay';

export async function askToLeave(what: string, canKeep: boolean): Promise<LeaveChoice> {
  return askChoice<LeaveChoice>({
    title: 'Leave without keeping?',
    body: `You have not kept ${what}.`,
    choices: [{ key: 'stay', label: 'Stay' }, { key: 'leave', label: 'Leave without keeping', danger: true }, ...(canKeep ? [{ key: 'keep' as const, label: 'Keep, then leave', primary: true }] : [])],
    cancel: 'stay',
  });
}

/** Is this click one that the app's router would follow to another page of the app? */
function appLinkOf(e: MouseEvent): HTMLAnchorElement | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return a;
}

export function useLeaveGuard(g: LeaveGuard) {
  const cur = useRef(g);
  cur.current = g;
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (cur.current.dirty) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (!cur.current.dirty) return;
      const a = appLinkOf(e);
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      void (async () => {
        const { what, keep } = cur.current;
        const choice = await askToLeave(what, !!keep);
        if (choice === 'stay') return;
        if (choice === 'keep') {
          try {
            if ((await keep!()) === false) return;
          } catch {
            return;
          }
        }
        if (choice === 'leave') cur.current.leave?.();
        cur.current = { ...cur.current, dirty: false };
        a.click();
      })();
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, []);
}
