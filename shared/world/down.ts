/**
 * The way down from a world map (1.1.7): what a record made from a part of the map says of its terrain, how a town's
 * plan is laid out to suit where the town stands, and which parts of a map have no record yet.
 */
import type { Ground, WorldLinks, WorldMap } from './model.js';

/** What each kind of ground is called in a record's Terrain: words the encounter tables read. A river is not a terrain. */
const TERRAIN_WORDS: Record<Ground, string> = { coast: 'coast', river: '', mountain: 'mountains', forest: 'forest', marsh: 'marsh', waste: 'barrens', north: 'frozen', open: 'plains' };
export const terrainOf = (grounds: Ground[]): string =>
  grounds
    .map((g) => TERRAIN_WORDS[g])
    .filter(Boolean)
    .join(', ');

/** What a plan of a town is asked for, so far as the map decides it. */
export interface TownPlanAsk {
  kind: 'settlement';
  town: 'village' | 'town' | 'city';
  water: 'none' | 'river' | 'coast';
  walled: boolean;
  around: 'fields' | 'woods' | 'open';
  districts: boolean;
}
/**
 * A town's plan, to suit the town on the map: a chief city (or a town drawn large) is a city in districts, a town
 * drawn small a village; it has a harbour on a shore, and a river where one runs by; it is walled if it is a chief
 * city, large, or among mountains; and beyond its houses are woods in a wood, fields on open ground, and bare country
 * anywhere else.
 */
export function planOfTown(map: WorldMap, i: number): TownPlanAsk | null {
  const t = map.towns[i];
  if (!t) return null;
  const g = map.ground.towns[i] ?? [];
  const town = t.capital || t.size === 'large' ? 'city' : t.size === 'small' ? 'village' : 'town';
  return {
    kind: 'settlement',
    town,
    water: g.includes('coast') ? 'coast' : g.includes('river') ? 'river' : 'none',
    walled: t.capital || t.size === 'large' || g.includes('mountain'),
    around: g.includes('forest') ? 'woods' : g.includes('open') ? 'fields' : 'open',
    districts: town === 'city',
  };
}

/** A part of a map that has no record: what it is, its number on the map, what it is called and the terrain it has. */
export interface Unrecorded {
  what: 'region' | 'town' | 'landmark';
  i: number;
  name: string;
  terrain: string;
  /** For a town: the number of the region it stands in, or -1. */
  region: number;
}
/**
 * Every region, city and named landmark on the map that is not yet one of the records: regions first, so that a city can
 * be kept under its region's. Every region is one, whether or not its name is lettered on the sheet (1.1.38: a region
 * too small for its lettering was left without a record), called as the GM named it or as the map made it up.
 */
export function unrecorded(map: WorldMap, links: WorldLinks): Unrecorded[] {
  const out: Unrecorded[] = [];
  map.regionNames.forEach((called, k) => {
    const name = called.replace(/\s+/g, ' ').trim();
    if (name && !links.realms[k]) out.push({ what: 'region', i: k, name, terrain: terrainOf(map.ground.realms[k] ?? []), region: k });
  });
  map.towns.forEach((t, i) => {
    if (t.name.trim() && !links.towns[i]) out.push({ what: 'town', i, name: t.name.trim(), terrain: terrainOf(map.ground.towns[i] ?? []), region: t.realm });
  });
  map.landmarks.forEach((l, i) => {
    // A name alone names what is painted, or (on a part drawn closer) the region next door: neither is a place of its own here.
    if (l.kind !== 'name' && l.name.trim() && !links.landmarks?.[i]) out.push({ what: 'landmark', i, name: l.name.trim(), terrain: '', region: -1 });
  });
  return out;
}
