/**
 * Encounters as lists show them (1.1.19, UX review 2.5): one list in the Campaign and Live workspaces, the live page's
 * picker with the fights prepared ahead, and the campaign's one "Quick initiative" fight.
 */

/** The title of a campaign's quick fight (the sidebar's "Quick initiative"): one per campaign, found or made by the server. */
export const QUICK_ENCOUNTER_TITLE = 'Quick initiative';

export interface EncounterLike {
  id: number;
  title: string;
  status: string;
  session_id: number | null;
  combatants?: unknown[];
}

/** The quick fight with nobody in it: not an encounter the GM prepared, so lists and counts leave it out. */
export const isIdleQuick = (e: Pick<EncounterLike, 'title' | 'combatants'>) => e.title === QUICK_ENCOUNTER_TITLE && !e.combatants?.length;

/** The encounters a list shows: all but an empty quick fight. */
export const listedEncounters = <E extends EncounterLike>(list: E[]) => list.filter((e) => !isIdleQuick(e));

/**
 * The live page's Encounter picker: this session's encounters, then the campaign's prepared ones with no session that
 * are not finished (an empty quick fight left out).
 */
export function pickerGroups<E extends EncounterLike>(list: E[], sessionId: number) {
  return {
    mine: list.filter((e) => e.session_id === sessionId),
    prepared: list.filter((e) => e.session_id == null && e.status !== 'finished' && !isIdleQuick(e)),
  };
}

/**
 * Where an encounter opens. While a session is live, one of its own or one prepared with no session (and not finished)
 * opens on the live page, chosen there; anything else opens in the tracker.
 */
export function encounterHref(e: Pick<EncounterLike, 'id' | 'status' | 'session_id'>, liveSessionId: number | null | undefined) {
  if (liveSessionId && e.status !== 'finished' && (e.session_id == null || e.session_id === liveSessionId)) return `/campaign/live?encounter=${e.id}`;
  return `/tracker/${e.id}`;
}

/** Where an encounter belongs, for lists ("Encounter 1 · session 2"): "session 2", or "no session yet". */
export function encounterWhere(e: Pick<EncounterLike, 'session_id'>, sessionNumber: (id: number) => number | undefined) {
  if (e.session_id == null) return 'no session yet';
  const n = sessionNumber(e.session_id);
  return n == null ? 'a session' : `session ${n}`;
}

/**
 * The party the encounter builder starts from (homebrew-15): the campaign's player characters and companions, at the
 * level most of them have (on a tie, the average rounded down). Null with nobody in the party.
 */
export function partyForEncounters(characters: { kind: string; level: number | null | undefined }[]): { level: number; size: number } | null {
  const party = characters.filter((c) => c.kind === 'pc' || c.kind === 'companion');
  if (!party.length) return null;
  const levels = party.map((c) => Math.max(1, Math.min(20, Math.round(c.level || 1))));
  const counts = new Map<number, number>();
  for (const l of levels) counts.set(l, (counts.get(l) ?? 0) + 1);
  const most = Math.max(...counts.values());
  const top = [...counts].filter(([, n]) => n === most).map(([l]) => l);
  const level = top.length === 1 ? top[0] : Math.max(1, Math.floor(levels.reduce((a, b) => a + b, 0) / levels.length));
  return { level, size: party.length };
}
