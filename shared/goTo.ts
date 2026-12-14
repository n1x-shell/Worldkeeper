/**
 * "Go to" in the search panel (Ctrl+K; 1.1.15, UX review nav-1, jobs-7, atlas-2, plans-1): the app's own pages, found
 * by their names in the sidebar and the Library menu and by the everyday words a GM types for them. The pages and
 * their names come from the sidebar itself (client/src/components/navigation.ts); this is only the extra words, kept
 * by address so a page can be renamed or moved without losing them.
 */

export interface GoToWords {
  /** The name to show when the sidebar has no item for the address. */
  label?: string;
  /** One line under the name, said when the page holds what was asked for under another name. */
  hint?: string;
  /** Other words a GM might type for it. */
  words: string[];
  /** Listed first whenever it fits: a way to make something, above the pages that only show it (homebrew-1). */
  first?: boolean;
}

/** The extra words, by address. An address with a query string (`/atlas?new=1`) is its own entry. */
export const GO_TO_WORDS: Record<string, GoToWords> = {
  '/atlas/battle-map': {
    label: 'Battle maps',
    hint: 'Make a battle map of a dungeon, a building, a tavern or a town',
    words: ['battle map', 'make a battle map', 'plan', 'floor plan', 'dungeon map', 'tavern map', 'grid', 'map of a place', 'dungeon'],
  },
  '/atlas/world-map': { label: 'Draw a world map', words: ['world map', 'draw a map', 'make a map', 'draw', 'map maker'] },
  '/atlas?new=1': { label: 'Add a map picture', hint: 'Put in a map you already have, as a picture', words: ['map picture', 'upload map', 'add map', 'add a map', 'map image', 'picture'] },
  '/atlas': { words: ['manage maps', 'maps', 'pins', 'regions'] },
  '/settings': { words: ['version', 'update', 'theme', 'preferences', 'dark mode', 'light mode'] },
  '/campaign': { hint: 'Open the table for the players: the Table box on the campaign overview', words: ['table', 'phone', 'QR', 'players join', 'open the table'] },
  '/campaign/sessions': { words: ['session', 'prepare', 'prep', 'next session'] },
  '/dice': { words: ['dice', 'roll'] },
  '/backups': { words: ['backup', 'restore'] },
  // "Your own" > Creatures > New creature: a Creature record, with its stat block form open on "Its own" (homebrew-1).
  '/books?tab=own&new=creature': {
    label: 'Make a creature with a stat block',
    hint: 'Your own monster: a new Creature record with its stat block form open',
    words: ['monster', 'make a monster', 'new monster', 'own monster', 'homebrew', 'homebrew monster', 'stat block', 'new stat block', 'creature', 'new creature', 'make a creature'],
    first: true,
  },
  '/books': { label: 'Creatures and Items', words: ['monster', 'bestiary', 'stat block', 'items', 'magic items', 'creatures'] },
  '/generators': { words: ['npc generator', 'generator', 'shop', 'people'] },
  '/names': { words: ['names', 'name generator'] },
  '/tables': { words: ['random table', 'roll table'] },
  '/campaign/handouts': { words: ['handout'] },
  '/tracker': { words: ['initiative', 'combat', 'fight', 'encounter tracker'] },
  // The names these pages had before 1.1.34 (one name for one thing), so a GM who learned them still finds them.
  '/dm': { words: ['dm screen', 'gm screen', 'screen'] },
  '/agendas': { words: ['faction agendas', 'agendas', 'plans'] },
  '/world-events': { words: ['world events', 'events', 'world changes', 'changes'] },
  '/publish': { words: ['publish for players', 'publish', 'handbook online'] },
};

/** One page to go to: its address, its name, where it sits (a workspace, or the Library menu), and its extra words. */
export interface GoToEntry {
  to: string;
  label: string;
  where: string;
  hint?: string;
  words?: string[];
  external?: boolean;
  first?: boolean;
}

/** Lower case, "battle-map" and "battlemap" as "battle map", no marks: what is compared. */
export const goToText = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bbattle[-‐–]?(maps?)\b/g, 'battle $1')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** How well a name or a phrase fits what was typed: 0 for not at all. */
function fit(phrase: string, asked: string, askedWords: string[], strong: number): number {
  const p = goToText(phrase);
  if (!p) return 0;
  if (p === asked) return strong;
  const words = p.split(' ');
  // Every word typed begins a word of it ("handout" for "Handouts", "dice" for "Dice Roller").
  if (askedWords.every((a) => words.some((w) => w.startsWith(a)))) return strong * 0.6 + (p.startsWith(asked) ? 5 : 0);
  // The whole of it is in what was typed ("make a battle map for tonight" holds "battle map").
  if (` ${asked} `.includes(` ${p} `) && p.length >= 3) return strong * 0.35;
  return 0;
}

/**
 * The pages that fit what was typed, best first. Each page's own name counts for a little more than its extra words;
 * one page is listed once. `byName` says it was found by its name, not by another word for it.
 */
export function goToMatches(entries: GoToEntry[], query: string, limit = 6): (GoToEntry & { byName: boolean })[] {
  const asked = goToText(query);
  if (asked.length < 2) return [];
  const askedWords = asked.split(' ');
  const best = new Map<string, { e: GoToEntry; score: number; order: number; byName: boolean }>();
  entries.forEach((e, order) => {
    const byName = fit(e.label, asked, askedWords, 100);
    const score = Math.max(byName, ...(e.words ?? []).map((w) => fit(w, asked, askedWords, 90)));
    if (!score) return;
    const was = best.get(e.to);
    if (!was || score > was.score) best.set(e.to, { e, score, order, byName: byName >= score });
  });
  // A "first" entry goes to the top once a whole word or more is typed ("monster", not "ma" for "Maps").
  const lead = (x: { e: GoToEntry }) => Number(!!x.e.first && asked.length >= 4);
  return [...best.values()]
    .sort((a, b) => lead(b) - lead(a) || b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((x) => ({ ...x.e, byName: x.byName }));
}
