/**
 * Session prep from the world: a live briefing on the session's prep tab, built from the campaign's state. A button
 * copies what is not already on the page into the prep boxes that are still empty; it never overwrites anything
 * written there.
 */
export interface Briefing {
  previous: { number: number; title: string; recap: string } | null;
  location: { id: string | null; name: string; type: string } | null;
  chain: { id: string; name: string }[];
  weather?: { summary: string; effects: string[] } | null;
  region: { id: string; name: string } | null;
  nearby: { id: string; name: string; type: string }[];
  locals: { id: string; name: string }[];
  met: { id: string; name: string }[];
  clues: { id: number; kind: string; note: string; entity_id: string | null; entity: string | null; secret: string; mystery: string | null; question: string; state: string }[];
  agendas: { id: number; faction_id: string; faction: string | null; title: string; progress: number; segments: number }[];
  standing: { faction_id: string; name: string; renown: number; rank: string; next: { name: string; at: number } | null; close: boolean }[];
  quests: { id: number; title: string; status: string }[];
  level: number;
  tables: { id: number; name: string }[];
  treasure: { region: string; tier: string; label: string } | null;
  terrain?: string[];
  campaign?: { id: number; title: string };
  coming: { kind: string; title: string; inDays: number }[];
}

const bullets = (xs: string[]) => xs.map((x) => `- ${x}`).join('\n');

/**
 * What the world can write into the prep boxes that are still empty (campaign-7): only what is not already on a card
 * beside the box. The last session's recap, the questions of the mysteries still open, and the people and places for
 * live mode. The party's place, its people, clues, tables and treasure are on the cards themselves: copying them into
 * the notes would only repeat them.
 */
export function briefingFill(b: Briefing): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  if (b.previous?.recap) out.recap = b.previous.recap;
  const qs = [...new Set(b.clues.map((c) => c.question).filter(Boolean))];
  if (qs.length) out.questions = bullets(qs);
  const ids = [b.location?.id, ...b.locals.map((l) => l.id), ...b.met.map((m) => m.id)].filter((x): x is string => !!x);
  if (ids.length) out.relevantIds = [...new Set(ids)].slice(0, 20);
  return out;
}
