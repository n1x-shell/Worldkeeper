/**
 * "After the session" (1.1.22, UX review 2.16, after-2): the jobs that follow a session played, each with its state, so
 * the session's page can list them in one card. One rule, kept here so it can be tested without a page.
 */

export type AfterJob = 'attendance' | 'date' | 'recap' | 'changes' | 'progress' | 'treasure' | 'calendar' | 'next';

export interface AfterRow {
  job: AfterJob;
  label: string;
  /** What stands now, in words ("not taken yet", "written, not published"). */
  state: string;
  /** Done, not done, or neither (a job that may well have nothing to do: treasure, experience, the calendar). */
  done: boolean | null;
}

export interface AfterInput {
  /** Who was there: null until the GM says; then the ids. */
  present: number[] | null;
  /** How many player characters and companions the party has. */
  party: number;
  inWorldDate: string;
  recap: string;
  published: boolean;
  /** Changes recorded in the session: all of them (not superseded), and those still to decide. */
  changes: number;
  toDecide: number;
  advancement: 'milestone' | 'xp';
  /** Awards given for this session, in words. */
  awards: string[];
  /** Treasure and loot entries in the session's log. */
  treasure: number;
  /** The campaign's date now, in words (null while not known). */
  campaignDate: string | null;
  /** The session planned next, if there is one. */
  next: { number: number; title: string } | null;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The rows of the card, in the order the jobs are usually done. */
export function afterSessionRows(i: AfterInput): AfterRow[] {
  const recap = !i.recap.trim() ? 'not written' : i.published ? 'published' : 'written, not published';
  return [
    { job: 'attendance', label: 'Who was there', state: i.present === null ? 'not taken yet' : `${i.present.length} of ${i.party}`, done: i.present !== null },
    { job: 'date', label: 'In-world date', state: i.inWorldDate.trim() || 'not set', done: !!i.inWorldDate.trim() },
    { job: 'recap', label: 'Recap', state: recap, done: i.published && !!i.recap.trim() },
    {
      job: 'changes',
      label: 'Changes to review',
      state: !i.changes ? 'none recorded' : i.toDecide ? `${i.toDecide} to decide` : `${plural(i.changes, 'change')}, all decided`,
      done: i.toDecide === 0,
    },
    {
      job: 'progress',
      label: i.advancement === 'xp' ? 'Experience' : 'Levels',
      state: i.awards.length ? i.awards.join('; ') : i.advancement === 'xp' ? 'none given for this session' : 'this campaign levels by milestones',
      done: null,
    },
    { job: 'treasure', label: 'Treasure', state: i.treasure ? `${plural(i.treasure, 'entry', 'entries')} in the log` : 'nothing logged', done: null },
    { job: 'calendar', label: 'Campaign date', state: i.campaignDate ? `it is now ${i.campaignDate}` : '…', done: null },
    {
      job: 'next',
      label: 'Next session',
      state: i.next ? `Session ${i.next.number}${i.next.title.trim() ? `, ${i.next.title.trim()}` : ''}, planned` : 'none planned yet',
      done: !!i.next,
    },
  ];
}

/** How many of the jobs that can be done are: "3 of 5 done". */
export function afterSessionProgress(rows: AfterRow[]) {
  const counted = rows.filter((r) => r.done !== null);
  return { done: counted.filter((r) => r.done).length, total: counted.length };
}
