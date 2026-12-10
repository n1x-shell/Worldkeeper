/**
 * How far a session's prep has got (UX review campaign-7): not how many note boxes have words in them, but the few
 * things a session needs before it is run. The session page shows this line; anything else that says how far prep
 * has got (the campaign's "Next session" band) counts the same way.
 */

export interface PrepSession {
  id: number;
  planned_for?: string | null;
  prep: { goals?: unknown; adventureIds?: unknown };
}

export interface PrepItem {
  key: 'date' | 'adventure' | 'encounters' | 'goals';
  /** What it says, done or not ("Date set", "No date set"). */
  label: string;
  done: boolean;
}

/** The checklist: a date, an adventure in play, an encounter ready, the goals written. */
export function prepChecklist(s: PrepSession, encounters: { session_id: number | null }[]): PrepItem[] {
  const adventures = Array.isArray(s.prep.adventureIds) ? s.prep.adventureIds.length : 0;
  const fights = encounters.filter((e) => e.session_id === s.id).length;
  const goals = typeof s.prep.goals === 'string' && s.prep.goals.trim() !== '';
  return [
    { key: 'date', label: s.planned_for ? 'Date set' : 'No date set', done: !!s.planned_for },
    { key: 'adventure', label: adventures ? (adventures === 1 ? 'Adventure in play' : `${adventures} adventures in play`) : 'No adventure in play', done: adventures > 0 },
    { key: 'encounters', label: fights ? `${fights} encounter${fights === 1 ? '' : 's'}` : 'No encounter', done: fights > 0 },
    { key: 'goals', label: goals ? 'Goals written' : 'Goals not written', done: goals },
  ];
}

/** "2 of 4 ready". */
export function prepProgress(items: PrepItem[]): { done: number; total: number } {
  return { done: items.filter((i) => i.done).length, total: items.length };
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * A real-world day (YYYY-MM-DD) in words: "Fri 11 Dec" (short) or "Friday 11 December" (long), with the year only when
 * it is not this year. Anything that is not such a day comes back as written.
 */
export function formatDay(iso: string, style: 'short' | 'long' = 'short', today: Date = new Date()): string {
  const m = ISO_DAY.exec(iso.trim());
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime()) || d.getMonth() !== Number(m[2]) - 1) return iso;
  const long = style === 'long';
  const words = d.toLocaleDateString('en-GB', { weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short' }).replace(',', '');
  return d.getFullYear() === today.getFullYear() ? words : `${words} ${d.getFullYear()}`;
}
