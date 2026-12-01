/**
 * Names of places (1.1.5): towns and regions for a map or a plan to draw on when it must make a name up. The names
 * are data, in towns.json and regions.json beside this file, sorted into lists by what they suit. This file chooses
 * among them: a name that fits what it is for, and that is not like another already on the same sheet.
 *
 * To add names, put them in a list in one of the two files. To add a list, give it a key, a label, what it `fits`
 * and its names. A list fits a tag by a weight (1 a little, 3 well): `open`, `coast`, `mountain`, `forest`, `marsh`,
 * `waste`, `north`, `isles` and `sea` are the lie of the land; the manners below are what a world's names are like;
 * and the rest are kinds of place a plan is of (`dungeon`, `cave`, `mine`, `temple`, `fortress`, `tavern`, `ship`,
 * `town`, `farm`, `fields`, `river`, `walled`, `tower`, `smithy`, `house`, `ruin`, `unearthly`). The test in
 * tests/placeNames.test.ts reads whatever is there and says which names are the same or too near the same.
 */
import TOWNS from './towns.json';
import REGIONS from './regions.json';

export interface NameList {
  label: string;
  /** What it suits, each by how well. */
  fits: Record<string, number>;
  names: string[];
}
export const TOWN_NAMES: Record<string, NameList> = TOWNS;
export const REGION_NAMES: Record<string, NameList> = REGIONS;

/** What a world's made-up names are like: by the land each thing stands on alone, or that and a manner besides. */
export const NAME_MANNERS = ['land', 'grim', 'gothic', 'elven', 'dwarven', 'orcish', 'desert', 'ancient', 'arcane', 'holy', 'deep', 'otherworldly', 'strange'] as const;
export type NameManner = (typeof NAME_MANNERS)[number];
export const MANNER_LABELS: Record<NameManner, string> = {
  land: 'By the lie of the land',
  grim: 'Grim',
  gothic: 'Gothic',
  elven: 'Elven',
  dwarven: 'Dwarven',
  orcish: 'Orcish',
  desert: 'Of the desert',
  ancient: 'Ancient',
  arcane: 'Arcane',
  holy: 'Holy',
  deep: 'Of the deep places',
  otherworldly: 'Otherworldly',
  strange: 'Strange',
};
/** What a name is asked to suit, each tag by how much it matters. */
export type NameAsk = Record<string, number>;

const bare = (s: string) =>
  s
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^a-z]/g, '');
/** The plain words that names are put together from: a name that ends in one is two words joined, not a made-up word. */
const ELEMENTS = (
  'haven brook cross watch well wick mere fall bourne chester minster ford field hollow deep spire water fen hold guard rest bury cliff crest grave vault ' +
  'grove light reach stead wood mark peak anvil barrow bough crag fort frost gate helm forge harbor mantle mire pass root shade shore bastion break delve ' +
  'depth hammer port tide tusk ward warden weave winter hurst bridge thorne vein beard hall bark glade glen leaf wind bay glass shield wall dune sand scar ' +
  'ice fjord moor wallow lament fang jaw chasm void star rift lost shroud bloom weather bone wilds lands land vale veil borne morrow spine swamp marsh ' +
  'rock stone cove fold bell gallows wold weald fell hearth crown'
).split(' ');
/** A made-up word, as Thalvoria is, and not plain words put together, as Stonebrook is. */
function coined(name: string): boolean {
  if (/[ '-]/.test(name)) return false;
  const b = name.toLowerCase();
  return !ELEMENTS.some((e) => b.endsWith(e) && b.length - e.length >= 2);
}
/** How many letters must be changed, added, dropped or swapped to make one word of another; no more than `most` is counted. */
function apart(a: string, b: string, most = 3): number {
  if (Math.abs(a.length - b.length) >= most) return most;
  let [before, row]: [number[], number[]] = [[], Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      let least = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) least = Math.min(least, before[j - 2] + 1);
      next.push(least);
    }
    [before, row] = [row, next];
  }
  return row[b.length];
}
/**
 * Why two names should not both be in a list, or null if they may: they are the same but for "The", spaces and marks;
 * or a letter apart; or two letters apart and both made-up words, as Darathis and Karathis are.
 */
export function tooClose(a: string, b: string): string | null {
  const [x, y] = [bare(a), bare(b)];
  if (x === y) return 'the same';
  const far = apart(x, y);
  if (far <= 1) return 'a letter apart';
  if (far === 2 && coined(a) && coined(b)) return 'two letters apart, and both made-up words';
  return null;
}
/**
 * How alike two names would look on one sheet: 10 if they would be taken for one another or begin alike (Frostford and
 * Frostgate, Frostford and the Frostbound Territories), 1 if they only end alike (Pilgrim's Rest and Martyr's Rest), 0 if not.
 */
export function alike(a: string, b: string): number {
  const [x, y] = [bare(a), bare(b)];
  if (x === y || apart(x, y) <= (Math.min(x.length, y.length) >= 6 ? 2 : 1)) return 10;
  const words = (s: string) =>
    s
      .toLowerCase()
      .replace(/^the\s+/, '')
      .replace(/[^a-z ]/g, '')
      .split(' ')
      .filter(Boolean);
  const [p, q] = [words(a), words(b)];
  const head = (w: string[]) => (w[0] ?? '').slice(0, 5);
  if (head(p).length >= 4 && head(p) === head(q)) return 10;
  const tail = (w: string[]) => (w.length > 1 ? w[w.length - 1] : (w[0] ?? '').slice(-5));
  return tail(p) === tail(q) ? 1 : 0;
}

/** A region's name that says what the region is: it is given only to a region that is that. */
const SAYS: [RegExp, string][] = [
  [/\b(Coast|Coastlands|Shores|Shoals)\b/, 'coast'],
  [/\b(Mountains?|Peaks|Range|Highlands|Crags|Summits)\b/, 'mountain'],
  [/\b(Forest|Canopy|Weald|Groves?|Boughs)\b|groves\b|wood\b/i, 'forest'],
  [/\b(Desert|Dunes|Sands|Oasis|Badlands)\b/, 'waste'],
  [/\b(Marsh|Marshes|Fens|Mire|Bog|Wetlands)\b/, 'marsh'],
  [/\b(Tundra|Glaciers|Glacial|Frost|Frozen|Winter)\b/, 'north'],
  [/\b(Isles|Islands|Archipelago)\b/, 'isles'],
  [/\bSea\b/, 'sea'],
];
const suits = (name: string, ask: NameAsk) => SAYS.every(([says, tag]) => !says.test(name) || (ask[tag] ?? 0) > 0);

/** Chances that a number always gives: for choosing the same name for the same thing every time. */
function chances(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A maker of names for one sheet. Each name fits what it is asked to suit, and is as unlike as can be found those the
 * sheet already has: given first by `keep` (the GM's own names) or made before it. The same number, asks and order
 * always give the same names.
 */
export function placeNamer(seed: number) {
  const taken: string[] = [];
  const choose = (lists: Record<string, NameList>, ask: NameAsk, key: number, ok: (name: string) => boolean): string => {
    const rnd = chances(Math.imul(seed | 0, 2654435761) ^ Math.imul(key + 1, 40503));
    const weigh = (asked: NameAsk) =>
      Object.values(lists)
        .map((list) => ({ names: list.names.filter(ok), weight: Object.entries(asked).reduce((sum, [tag, much]) => sum + much * (list.fits[tag] ?? 0), 0) }))
        .filter((l) => l.weight > 0 && l.names.length);
    // What fits; or, if nothing does, whatever suits open country; or anything at all.
    let from = weigh(ask);
    if (!from.length) from = weigh({ open: 1 });
    if (!from.length) from = Object.values(lists).map((list) => ({ names: list.names.filter(ok), weight: 1 }));
    from = from.filter((l) => l.names.length);
    if (!from.length) return '';
    const all = from.reduce((sum, l) => sum + l.weight, 0);
    let [best, least] = ['', Infinity];
    for (let tries = 0; tries < 30 && least > 0; tries++) {
      let at = rnd() * all;
      const list = from.find((l) => (at -= l.weight) < 0) ?? from[from.length - 1];
      const name = list.names[Math.floor(rnd() * list.names.length)];
      let like = 0;
      for (const t of taken) if ((like += alike(name, t)) >= least) break;
      if (like < least) [best, least] = [name, like];
    }
    taken.push(best);
    return best;
  };
  return {
    /** A name the sheet already has: nothing made after it is like it. */
    keep(name: string | undefined) {
      const text = (name ?? '').trim();
      if (text) taken.push(text);
    },
    /** A town's name. */
    town: (ask: NameAsk, key: number) => choose(TOWN_NAMES, ask, key, () => true),
    /** A region's name: if it says the region is a coast, a range or a marsh, the region is one. */
    region: (ask: NameAsk, key: number) => choose(REGION_NAMES, ask, key, (name) => suits(name, ask) && !/\bSea\b/.test(name)),
    /** The name of a whole land: one word, short enough to be written large across it. */
    land: (ask: NameAsk, key: number) => choose(REGION_NAMES, ask, key, (name) => !/[ ]/.test(name) && name.length <= 11),
    /** A name of two words or more: what a sign over a door, or a ship, is called. */
    sign: (ask: NameAsk, key: number) => choose(TOWN_NAMES, ask, key, (name) => name.includes(' ')),
    /** A sea's name: a frozen sea is in the north. */
    sea: (ask: NameAsk, key: number) => choose(REGION_NAMES, { ...ask, sea: 1 }, key, (name) => /\bSea\b/.test(name) && suits(name, { ...ask, sea: 1 })),
  };
}

/** What a plan of a place is of, as the lists know it: for suggesting what to call it. */
export interface PlanAsk {
  kind: 'dungeon' | 'cave' | 'building' | 'settlement' | 'ship';
  /** What a building is for. */
  use?: string;
  /** A dungeon cut roughly, as a mine is. */
  rough?: boolean;
  water?: 'none' | 'river' | 'coast';
  around?: string;
  walled?: boolean;
  /** The ground it lies on, if it is no ordinary ground. */
  land?: string;
}
const BUILDINGS: Record<string, NameAsk> = {
  tavern: { tavern: 1 },
  temple: { temple: 1 },
  keep: { fortress: 1 },
  tower: { tower: 2, fortress: 1 },
  smithy: { smithy: 1, house: 1 },
  stable: { farm: 1 },
  cottage: { farm: 1, house: 1 },
};
/**
 * A name to suggest for a plan: a town's name for a settlement, by its water, its country and its walls; for a dungeon,
 * a cave or a building, the name of the kind of place it is. An inn and a ship are called as a sign is: "The Blind Raven".
 */
export function suggestPlaceName(plan: PlanAsk, seed: number, besides: string[] = []): string {
  const namer = placeNamer(seed);
  // What has been suggested already is not suggested again, nor anything like it.
  for (const name of besides) namer.keep(name);
  // A place aloft, adrift, in the void or on unearthly ground is named as no place of this world is.
  if (plan.kind !== 'ship' && plan.kind !== 'building' && ['aloft', 'adrift', 'unearthly', 'void'].includes(plan.land ?? '')) return namer.town({ unearthly: 1 }, 0);
  if (plan.kind === 'settlement') {
    // By its water and its country, and its walls; a town with none of these has the common run of towns' names.
    const ask: NameAsk = {};
    if (plan.water === 'coast') ask.coast = 3;
    if (plan.water === 'river') ask.river = 2;
    if (plan.around === 'woods') ask.forest = 3;
    if (plan.around === 'fields') ask.fields = 2;
    if (plan.walled) ask.walled = 1;
    return namer.town(Object.keys(ask).length ? ask : { town: 1 }, 0);
  }
  if (plan.kind === 'cave') return namer.town({ cave: 1 }, 0);
  // Overgrown, a ruin is a place of the forest as much as of the dark.
  if (plan.kind === 'dungeon') return namer.town(plan.rough ? { mine: 1 } : plan.land === 'overgrown' ? { dungeon: 1, forest: 1 } : { dungeon: 1, ruin: 1 }, 0);
  // An inn and a ship are called as a sign is: two words or more, with "The" before them.
  if (plan.kind === 'ship' || plan.use === 'tavern') {
    const sign = namer.sign(plan.kind === 'ship' ? { ship: 1 } : { tavern: 1 }, 0);
    return !sign || sign.startsWith('The ') ? sign : `The ${sign}`;
  }
  return namer.town(BUILDINGS[plan.use ?? ''] ?? { house: 1 }, 0);
}
