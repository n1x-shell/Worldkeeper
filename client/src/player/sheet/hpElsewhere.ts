/**
 * "Changed elsewhere as well" under the hit point bar (1.1.18; UX review trouble-7). The GM's sheet and the player's
 * phone both send "hit points are now N", so when both record damage in the same moment the last save wins. This
 * does not change that; it only says so: when a copy of the sheet comes back from the server, soon after this screen
 * set the hit points, with a different figure, the screen shows "Changed elsewhere as well: now 10." for a few seconds.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

type HpSheet = { hp?: number; maxHp?: number } | null | undefined;

/** How long after this screen set the hit points another figure counts as "as well". */
const SOON_MS = 20000;
/** How long the line shows. */
const SHOW_MS = 8000;

const hpOf = (s: HpSheet) => (s ? (s.hp ?? s.maxHp) : undefined);

export function useHpElsewhere() {
  const mine = useRef<{ hp: number | undefined; at: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** This screen changed the sheet from `before` to `after`. */
  const setHere = useCallback((before: HpSheet, after: HpSheet) => {
    const hp = hpOf(after);
    if (hp !== hpOf(before)) {
      mine.current = { hp, at: Date.now() };
      setNote(null);
    }
  }, []);

  /**
   * A copy of the sheet came from the server. `sent`: the sheet this screen's save sent, when it is that save's answer
   * (a figure typed here since then is not "elsewhere").
   */
  const arrived = useCallback((sheet: HpSheet, sent?: HpSheet) => {
    const m = mine.current;
    if (!m || Date.now() - m.at > SOON_MS) return;
    if (sent !== undefined && hpOf(sent) !== m.hp) return;
    const hp = hpOf(sheet);
    if (hp === undefined || hp === m.hp) return;
    mine.current = null;
    setNote(`Changed elsewhere as well: now ${hp}.`);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), SHOW_MS);
  }, []);

  return { note, setHere, arrived };
}
