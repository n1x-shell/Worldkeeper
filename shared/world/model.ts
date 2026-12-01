/**
 * A world map (1.1.0): a sheet in the manner of an old engraving, made from a number and a few choices. This file is
 * what a map is, as plain facts: where the land is, its heights and woods, its cities and realms, and what is written
 * on it. Making one is in make.ts, drawing one in draw.ts. Nothing here is a picture.
 */
import type { NameManner } from '../placenames/index.js';

export type Pt = [number, number];

/** The sheet, in its own units: a map is always this size, and is drawn larger or smaller. */
export const SHEET = { w: 2000, h: 1126 } as const;
/** The land is worked out on squares of this many units. */
export const CELL = 8;
/** Squares kept beyond the sheet on every side, so that a coast runs off the edge and does not stop at it. */
export const MARGIN = 6;

export const LAYOUTS = ['two', 'one', 'isles', 'inner', 'shore'] as const;
export type Layout = (typeof LAYOUTS)[number];
export const LAYOUT_LABELS: Record<Layout, { label: string; hint: string }> = {
  two: { label: 'Two lands and a sea between', hint: 'A channel down the middle of the sheet, a land on each side.' },
  one: { label: 'One great land', hint: 'A continent with the sea all round it.' },
  isles: { label: 'Islands', hint: 'Many lands, none of them large.' },
  inner: { label: 'An inner sea', hint: 'Land round the edges, and a sea in the middle of it.' },
  shore: { label: 'A coast', hint: 'Land to the west and open sea to the east.' },
};
export const AMOUNTS = ['few', 'some', 'many'] as const;
export type Amount = (typeof AMOUNTS)[number];

/** What a GM chooses. The same choices and number always give the same map. */
export interface WorldSettings {
  seed: number;
  layout: Layout;
  /** How much of the sheet is sea. */
  sea: Amount;
  mountains: Amount;
  woods: Amount;
  /** How many realms the land is divided among (each with its chief city), 1 to 10. */
  realms: number;
  /** How many lesser towns, 0 to 14. */
  towns: number;
  /** What the GM calls its parts (1.1.1). Where one is left empty, the map makes a name up. */
  names?: WorldNames;
  /**
   * What the names the map makes up are like (1.1.5): taken from the lists of place names, each to suit the ground the
   * thing stands on, and a manner besides if one is chosen. Without it they are made of sounds, as they were before,
   * so that a map kept by an earlier version keeps its names.
   */
  manner?: NameManner;
  /**
   * Drawn fine (1.1.5): mountains smaller and closer together, and lettering smaller, as on a sheet that shows a great
   * deal of country with much on it. It moves nothing.
   */
  fine?: boolean;
  /**
   * What the GM has changed by hand (1.1.2). Once this is here, every city and every piece of lettering is where it is
   * put, and the land, the heights, the woods and the realms are as the choices make them and then as they are painted.
   */
  changes?: WorldChanges;
}
/**
 * What a brush paints: land or sea; high ground or low; what grows or lies on the ground (broad woods, pines, marsh,
 * barrens, or open ground, each of which takes the place of the others); a chasm in the earth; or a region's ground.
 */
export const BRUSHES = ['land', 'sea', 'high', 'low', 'wood', 'pine', 'marsh', 'waste', 'clear', 'chasm', 'realm'] as const;
export type Brush = (typeof BRUSHES)[number];
/** One touch of a brush: where, how wide, and what it paints. Later touches are over earlier ones. */
export interface Stroke {
  x: number;
  y: number;
  r: number;
  what: Brush;
  /** For a realm's brush: which realm, by number. */
  realm?: number;
}
export interface WorldChanges {
  /** Every city, where it stands: the chief cities first, in the order of their realms. Their names are in `names`. */
  towns: { x: number; y: number; capital: boolean; quiet?: boolean; look?: number }[];
  /** Every piece of lettering, where it is written. */
  labels: { kind: Label['kind']; slot: number; x: number; y: number }[];
  strokes: Stroke[];
  /** The landmarks put on the map (1.1.3), each where it stands and by its name. */
  landmarks?: Landmark[];
  /**
   * The land swept bare (1.1.5): no heights and no woods but those painted. Without it the heights and woods are as the
   * choices make them, and then as they are painted.
   */
  bare?: boolean;
}
export const MOST_STROKES = 6000;
/** The single places a map is remembered by, each drawn as itself. */
export const LANDMARKS = [
  'tree',
  'arena',
  'isle',
  'ruins',
  'tower',
  'port',
  'castle',
  'stones',
  'lighthouse',
  'volcano',
  'battlefield',
  'rift',
  'gate',
  'tomb',
  'vault',
  'skeleton',
  'temple',
  'sunken',
  'stacks',
  'deadwood',
  'forge',
  'house',
  // The country itself, a piece at a time (1.1.5): put where it is wanted, beside what the brushes grow and raise.
  'mountain',
  'range',
  'hill',
  'wood',
  'pinewood',
  'grove',
  'onetree',
  'ship',
  // A name alone is lettering with nothing drawn: for what is painted, as a range, a wood, a waste or a chasm is.
  'name',
] as const;
export type LandmarkKind = (typeof LANDMARKS)[number];
export const LANDMARK_LABELS: Record<LandmarkKind, string> = {
  tree: 'A great tree',
  arena: 'An arena',
  isle: 'A floating isle',
  ruins: 'Ruins',
  tower: 'A tower',
  port: 'A port',
  castle: 'A castle',
  stones: 'Standing stones',
  lighthouse: 'A lighthouse',
  volcano: 'A burning mountain',
  battlefield: 'A battlefield',
  rift: 'A rift',
  gate: 'A great gate',
  tomb: 'A tomb',
  vault: 'A vault door',
  skeleton: 'A great skeleton',
  temple: 'A cathedral',
  sunken: 'A sunken city',
  stacks: 'Sea stacks',
  deadwood: 'A dead wood',
  forge: 'A forge',
  house: 'A lone house',
  mountain: 'A mountain',
  range: 'A range of mountains',
  hill: 'A hill',
  wood: 'A wood',
  pinewood: 'A pine wood',
  grove: 'A grove',
  onetree: 'A single tree',
  ship: 'A ship',
  name: 'A name alone',
};
/**
 * The room some landmarks take on the sheet at their middle size: across, and up from where they stand. A great tree is
 * great, and the country put down a piece at a time is as large as it is drawn; whatever is not named here takes a
 * castle's room, some hundred across.
 */
export const LANDMARK_ROOM: Partial<Record<LandmarkKind, [number, number]>> = {
  tree: [236, 176],
  mountain: [96, 78],
  range: [170, 80],
  hill: [72, 34],
  wood: [86, 60],
  pinewood: [86, 60],
  grove: [84, 60],
  onetree: [34, 36],
  ship: [84, 84],
};
/** The landmarks sorted by what they are, for choosing among them: every kind is in one group, and one only. */
export const LANDMARK_GROUPS: { label: string; kinds: LandmarkKind[] }[] = [
  { label: 'The land', kinds: ['mountain', 'range', 'hill', 'volcano', 'rift', 'stones'] },
  { label: 'Woods and trees', kinds: ['wood', 'pinewood', 'grove', 'onetree', 'deadwood', 'tree'] },
  { label: 'Dwellings', kinds: ['house', 'forge', 'port'] },
  { label: 'Strongholds', kinds: ['castle', 'tower', 'gate', 'arena'] },
  { label: 'Sacred and old places', kinds: ['temple', 'tomb', 'ruins', 'vault', 'battlefield', 'skeleton'] },
  { label: 'Wonders', kinds: ['isle'] },
  { label: 'The sea', kinds: ['ship', 'lighthouse', 'stacks', 'sunken'] },
  { label: 'Lettering', kinds: ['name'] },
];
export interface Landmark {
  kind: LandmarkKind;
  x: number;
  y: number;
  /** Written under it; empty for none. */
  name: string;
  /** How large it is drawn; middling if it does not say. */
  size?: LandmarkSize;
  /** Drawn without its name (1.1.5). */
  quiet?: boolean;
  /** For a name alone: how far its lettering is turned, in degrees, to run along what it names (1.1.5). */
  turn?: number;
  /** Which of the engravings of its kind it is drawn with (1.1.5), by number; by its place, if it does not say. */
  look?: number;
}
/** No kind of thing has more engravings than this to choose among. */
export const MOST_LOOKS = 99;
/** How large a landmark is drawn, as a part of its full drawing. */
export const LANDMARK_SIZES = { small: 0.55, medium: 1, large: 1.45 } as const;
export type LandmarkSize = keyof typeof LANDMARK_SIZES;
/** How large a landmark is, as a number. */
export const landmarkScale = (l: { size?: LandmarkSize }) => LANDMARK_SIZES[l.size ?? 'medium'];
export const MOST_LANDMARKS = 200;
/** The names of a map's parts, each list in the map's own order: lands largest first, realms and towns as they are numbered. */
export interface WorldNames {
  lands: string[];
  realms: string[];
  towns: string[];
  sea: string;
}
/** The record each part is, if it is one: the same lists, of record ids. */
export interface WorldLinks {
  lands: (string | null)[];
  realms: (string | null)[];
  towns: (string | null)[];
  sea: string | null;
  /** The record each landmark is, in the landmarks' own order (1.1.3). */
  landmarks?: (string | null)[];
}
/** A map as it is kept: its choices and names, how it is shown, and the records its parts are. */
export interface KeptWorld {
  settings: WorldSettings;
  title: string;
  borders: boolean;
  roads: boolean;
  links: WorldLinks;
}
export const MOST_REALMS = 10;
export const MOST_TOWNS = 14;
/** How many lesser towns a map changed by hand takes: more than the choices make, since each is put where it is wanted. */
export const MOST_HAND_TOWNS = 40;
export const NAME_LENGTH = 40;
export const NEW_WORLD: WorldSettings = { seed: 12, layout: 'two', sea: 'some', mountains: 'some', woods: 'some', realms: 7, towns: 7 };

export interface Town {
  x: number;
  y: number;
  name: string;
  /** The chief city of a realm. */
  capital: boolean;
  /** Which realm it stands in, by the realm's number; -1 if the map has none. */
  realm: number;
  /** Which named land it stands on, by the land's number; -1 if its land is too small to be named. */
  land: number;
  /** Drawn without its name (1.1.5): it is on the map, and the sheet does not letter it. */
  quiet?: true;
  /** Which of the engravings of a city, or of a town, it is drawn with (1.1.5); by its place, if it does not say. */
  look?: number;
}
export interface Label {
  x: number;
  y: number;
  /** Its lines, top to bottom. */
  lines: string[];
  kind: 'realm' | 'land' | 'sea';
  /** Which realm or land it names, by number (a realm's is its chief city's). */
  slot: number;
  /** The room it takes on the sheet, which nothing else is drawn in. */
  w: number;
  h: number;
}
export interface Peak {
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}
export interface Tree {
  x: number;
  y: number;
  size: number;
  fir: boolean;
}
export interface Road {
  from: Pt;
  by: Pt;
  to: Pt;
  /** A way over water: drawn pale, on the dark of the sea. */
  sea: boolean;
}

export interface WorldMap {
  seed: number;
  /** The shores, each a closed ring: the land is inside an odd number of them. */
  coast: Pt[][];
  rivers: Pt[][];
  /** The lines between realms. */
  borders: Pt[][];
  towns: Town[];
  labels: Label[];
  /** The landmarks put on it by hand. */
  landmarks: Landmark[];
  peaks: Peak[];
  hills: { x: number; y: number; w: number }[];
  trees: Tree[];
  /** Tufts of grass on open ground. */
  tufts: Pt[];
  /** Reeds and standing water, where marsh is painted (1.1.5). */
  reeds: Pt[];
  /** The stipple of barren ground, where it is painted (1.1.5). */
  dots: Pt[];
  /** Chasms in the earth, each a closed ring, where they are painted (1.1.5). */
  chasms: Pt[][];
  /** Whether it is drawn fine (1.1.5). */
  fine?: true;
  roads: Road[];
  ships: Pt[];
  /** Short strokes of swell on the open sea. */
  swell: { x: number; y: number; len: number }[];
}
