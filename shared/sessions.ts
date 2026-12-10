/**
 * Which session is next, for the campaign's front page, its sidebar and the World Dashboard (1.1.21, UX review 2.6,
 * campaign-3, campaign-4): one rule, so every place names the same session.
 */

export interface SessionLike {
  id: number;
  number: number;
  status: string;
  title: string;
  /** The real-world day it is planned for, YYYY-MM-DD (null or absent when none). */
  planned_for?: string | null;
}

/** The next session: the live one if a session is running, else the lowest-numbered planned (not played) one. */
export function nextSession<S extends SessionLike>(sessions: readonly S[]): S | null {
  const live = sessions.filter((s) => s.status === 'live').sort((a, b) => b.number - a.number)[0];
  if (live) return live;
  return sessions.filter((s) => s.status === 'planned').sort((a, b) => a.number - b.number)[0] ?? null;
}

/** The last session played: the highest-numbered one that is over. */
export function lastPlayed<S extends SessionLike>(sessions: readonly S[]): S | null {
  return sessions.filter((s) => s.status === 'completed').sort((a, b) => b.number - a.number)[0] ?? null;
}

/** "Session 2 · What the Hum Wants" (or "Session 2" while it has no title). */
export const sessionName = (s: Pick<SessionLike, 'number' | 'title'>) => `Session ${s.number}${s.title.trim() ? ` · ${s.title.trim()}` : ''}`;

/** How many of a session's prep fields have something written in them, counted as the session page counts them. */
export function prepWritten(prep: Record<string, unknown> | null | undefined, keys: readonly string[]): number {
  return keys.filter((k) => {
    const v = prep?.[k];
    return typeof v === 'string' && v.trim() !== '';
  }).length;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * A planned day in words: "Friday 11 December", with the year when it is not this year's ("Friday 7 January 2028").
 * Null for anything that is not a YYYY-MM-DD day.
 */
export function plannedDayWords(iso: string | null | undefined, today: Date = new Date()): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso?.trim() ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return `${DAYS[date.getDay()]} ${d} ${MONTHS[mo - 1]}${y === today.getFullYear() ? '' : ` ${y}`}`;
}
