/**
 * A world map's parts named from a world's records (1.1.1): which record each land, realm and city is, worked out
 * from the records a GM has, and where each one's pin goes on the sheet. A city goes in the realm its record is kept
 * under, where there is room for it there.
 */
import { LANDMARK_LABELS, landmarkScale, MOST_REALMS, MOST_TOWNS, SHEET, type WorldLinks, type WorldMap, type WorldNames } from './model.js';

/**
 * A record that could name a part. `id` is the record's (empty for a land that has no record of its own). `under` is
 * what it belongs to: for a city, the record it is kept under (its realm, if that is one); for a realm, the `key` of
 * the land it is in.
 */
export interface Named {
  id: string;
  name: string;
  under?: string | null;
  key?: string;
  /** For a city: the `key` of the land it is in, so that it is not put on another. */
  land?: string;
}
export interface WorldRecords {
  lands: Named[];
  realms: Named[];
  towns: Named[];
}

export const NO_LINKS: WorldLinks = { lands: [], realms: [], towns: [], sea: null };
export const NO_NAMES: WorldNames = { lands: [], realms: [], towns: [], sea: '' };

/** How many realms and lesser towns a map should have to hold these records: as many as there are, within what a sheet takes. */
export function roomFor(records: WorldRecords): { realms: number; towns: number } {
  const realms = Math.max(1, Math.min(MOST_REALMS, records.realms.length || 1));
  return { realms, towns: Math.max(0, Math.min(MOST_TOWNS, records.towns.length - realms)) };
}

/**
 * Give the map's parts to the records. Lands in the order given; a realm goes on the land it belongs to, where that
 * land has a place for it, and otherwise wherever one is left. Each realm's chief city is the first city kept under
 * that realm's record; then each lesser town's place goes to a city of the realm it stands in; then to a city of
 * the land it stands on; then what places are left go to what cities are left, chief cities first, but a city that
 * belongs to one named land is never put on another.
 */
export function fillNames(map: WorldMap, records: WorldRecords): { names: WorldNames; links: WorldLinks } {
  const lands = map.labels.filter((l) => l.kind === 'land').length;
  const realms = map.towns.filter((t) => t.capital).length;
  const landOf = records.lands.slice(0, lands);
  // Realms: first those whose land is on the map, each onto a realm that lies on that land; then the rest, in order.
  const realmOf: (Named | undefined)[] = Array.from({ length: realms }, () => undefined);
  const waiting = [...records.realms];
  landOf.forEach((land, j) => {
    for (let k = 0; k < realms; k++) {
      if (realmOf[k] || map.towns[k].land !== j) continue;
      const at = waiting.findIndex((r) => r.under != null && r.under === (land.key ?? land.id));
      if (at >= 0) realmOf[k] = waiting.splice(at, 1)[0];
    }
  });
  for (let k = 0; k < realms; k++) if (!realmOf[k]) realmOf[k] = waiting.shift();
  const towns: (Named | null)[] = map.towns.map(() => null);
  const left = [...records.towns];
  const take = (fits: (n: Named) => boolean) => {
    const at = left.findIndex(fits);
    return at < 0 ? null : left.splice(at, 1)[0];
  };
  const recordOf = (realm: number) => realmOf[realm]?.id;
  // A realm's chief city stands in it, and is the one the realm is numbered by.
  map.towns.forEach((t, i) => {
    if (t.capital && recordOf(i)) towns[i] = take((n) => n.under === recordOf(i));
  });
  map.towns.forEach((t, i) => {
    if (!towns[i] && recordOf(t.realm)) towns[i] = take((n) => n.under === recordOf(t.realm));
  });
  // Then by land: a city of one land is not put on another while its own has a place for it.
  const landKey = (slot: number) => (slot < 0 ? undefined : (landOf[slot]?.key ?? landOf[slot]?.id));
  for (const capital of [true, false])
    map.towns.forEach((t, i) => {
      if (!towns[i] && t.capital === capital && landKey(t.land)) towns[i] = take((n) => n.land === landKey(t.land));
    });
  // What is left goes where there is room, but never onto a land that is another's by name.
  for (const capital of [true, false])
    map.towns.forEach((t, i) => {
      if (!towns[i] && t.capital === capital) towns[i] = take((n) => !n.land || !landKey(t.land) || n.land === landKey(t.land));
    });
  const named = (list: (Named | null | undefined)[]) => ({ names: list.map((n) => n?.name ?? ''), links: list.map((n) => n?.id || null) });
  const [l, r, t] = [named(landOf), named(realmOf), named(towns)];
  return { names: { lands: l.names, realms: r.names, towns: t.names, sea: '' }, links: { lands: l.links, realms: r.links, towns: t.links, sea: null } };
}

export interface WorldPin {
  record: string;
  label: string;
  /** Where it is on the sheet, as parts of its width and of its height from the top. */
  x: number;
  y: number;
  kind: 'town' | 'realm' | 'land' | 'sea' | 'landmark';
}
/** A pin for every part of the map that is a record: a city where it stands, a realm, a land or the sea where it is named. */
export function worldPins(map: WorldMap, links: WorldLinks): WorldPin[] {
  const pins: WorldPin[] = [];
  const at = (x: number, y: number) => ({ x: x / SHEET.w, y: y / SHEET.h });
  map.towns.forEach((t, i) => {
    const record = links.towns[i];
    if (record) pins.push({ record, label: t.name, kind: 'town', ...at(t.x, t.y) });
  });
  for (const l of map.labels) {
    const record = l.kind === 'sea' ? links.sea : (l.kind === 'realm' ? links.realms : links.lands)[l.slot];
    if (record) pins.push({ record, label: l.lines.join(' '), kind: l.kind, ...at(l.x, l.y) });
  }
  // A region whose name is not lettered (1.1.38) is pinned in the middle of its ground, or else by its chief city.
  map.regionNames.forEach((name, k) => {
    const record = links.realms[k];
    if (!record || map.labels.some((l) => l.kind === 'realm' && l.slot === k)) return;
    const room = map.rooms[k];
    const chief = map.towns.filter((t) => t.capital)[k];
    const [x, y] = room ? [(room[0] + room[2]) / 2, (room[1] + room[3]) / 2] : chief ? [chief.x, chief.y - 60] : [SHEET.w / 2, SHEET.h / 2];
    pins.push({ record, label: name.toUpperCase(), kind: 'realm', ...at(Math.min(SHEET.w, Math.max(0, x)), Math.min(SHEET.h, Math.max(0, y))) });
  });
  map.landmarks.forEach((l, i) => {
    const record = links.landmarks?.[i];
    if (record) pins.push({ record, label: l.name || LANDMARK_LABELS[l.kind], kind: 'landmark', ...at(l.x, l.y - 30 * landmarkScale(l)) });
  });
  return pins;
}
