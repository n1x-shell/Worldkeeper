/**
 * Small rules for the record page and its editor (1.1.23, UX review step 10), kept apart so they can be tested
 * without a browser.
 */

/** Tags the app puts on a record by itself: its realm, category, canon status and who sees it, and the tutorial's mark. */
const AUTOMATIC = /^(realm|cat|status|vis)\/|^tutorial$/;

/** The tags the GM gave a record, without the ones the app keeps by itself (codex-15). */
export const ownTags = (tags: string[]) => tags.filter((t) => !AUTOMATIC.test(t));

/** The tags typed in the editor ("visited, haunted"), with the record's automatic ones kept as they were. */
export function withOwnTags(all: string[], typed: string): string[] {
  const mine = typed
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set([...all.filter((t) => AUTOMATIC.test(t)), ...mine])];
}

/** The facts worth showing under "At a glance": a name and a value (a blank one is not a fact yet; codex-3, firstrun-16). */
export const glanceFacts = (fields: [string, string][]) => fields.filter(([k, v]) => k.trim() && v.trim());

/** The facts the editor saves: a row with no name is not saved (codex-10). */
export const savedFields = (fields: [string, string][]) => fields.filter(([k]) => k.trim());

/**
 * A creature's "Stat block" fact, written on the new-record form ("Giant Frog, but it spits acid"), as the start of
 * a real stat block (homebrew-7): the book creature its first words name, if any (the longest that fits), and the
 * rest of the line as the changes. With no match, the whole note is the changes.
 */
export function statBlockFromNote(note: string, bookNames: string[]): { base: string; changes: string } {
  const text = note.trim();
  const lower = text.toLowerCase();
  let base = '';
  for (const n of bookNames) {
    const k = n.trim().toLowerCase();
    if (!k || k.length <= base.length || !lower.startsWith(k)) continue;
    if (/[\p{L}\p{N}]/u.test(lower.charAt(k.length))) continue;
    base = n.trim();
  }
  if (!base) return { base: '', changes: text };
  let rest = text
    .slice(base.length)
    .trim()
    .replace(/^[,;:.–—-]+\s*/, '');
  if (/^\(.*\)$/.test(rest)) rest = rest.slice(1, -1).trim();
  rest = rest.replace(/^but\s+/i, '');
  return { base, changes: rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : '' };
}
