/**
 * Which map the Atlas opens on, and the maps as one list (1.1.28, atlas-10, layout-11, nav-15, atlas-15). Pure, so that
 * the rules can be tested; the pages read and write the remembered map through `lastMap` and `rememberMap`.
 */

const LAST = 'wk.atlas.lastMap';

/** The map last opened on this device, if one was. */
export function lastMap(): number | null {
  try {
    const n = Number(localStorage.getItem(LAST));
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/** Remember the map opened, so that the Atlas opens on it next time. */
export function rememberMap(id: number) {
  try {
    localStorage.setItem(LAST, String(id));
  } catch {
    /* not remembered on this device */
  }
}

interface MapLike {
  id: number;
  parent_map_id: number | null;
  realm_id?: string | null;
}

/**
 * The map to open when none is named: the one last opened on this device, if it is still there; else a map of the
 * active campaign's world (a top-level one first); else the first top-level map in the list (the list comes by name).
 */
export function startMap(maps: MapLike[], last: number | null, world: string | null): number | undefined {
  if (last != null && maps.some((m) => m.id === last)) return last;
  const top = maps.filter((m) => m.parent_map_id == null);
  if (world) {
    const of = top.find((m) => m.realm_id === world) ?? maps.find((m) => m.realm_id === world);
    if (of) return of.id;
  }
  return top[0]?.id ?? maps[0]?.id;
}

export { mapTree } from '../../../shared/mapTree';

/**
 * What players get of a map (1.1.29, ownmap-2), in one sentence for the GM: whether they see the map, and how many of
 * its pins. `some` when the map is shown to some campaigns only (two or more campaigns in the library).
 */
export function playersSee(o: { visible: boolean; some?: boolean; shown: number; total: number }): string {
  if (!o.visible && !o.some) return 'Players cannot see this map yet.';
  const who = o.visible ? 'Players see this map' : 'Players in some campaigns see this map';
  if (!o.total) return `${who}. It has no pins yet.`;
  if (o.shown === o.total) return `${who} with ${o.total === 1 ? 'its one pin' : `all ${o.total} pins`}.`;
  return `${who} with ${o.shown} of ${o.total} ${o.total === 1 ? 'pin' : 'pins'}.`;
}

/** The maps a map may be made part of: not itself, and none of its own local maps (that would make a circle). */
export function possibleParents<T extends { id: number; parent_map_id: number | null }>(maps: T[], id: number): T[] {
  const below = new Set<number>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const m of maps) if (m.parent_map_id != null && below.has(m.parent_map_id) && !below.has(m.id)) (below.add(m.id), (grew = true));
  }
  return maps.filter((m) => !below.has(m.id));
}
