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

/**
 * The maps as one list in the order of the tree: each map, then the maps that are parts of it, with how deep each is.
 * A map whose parent is missing is listed at the top level, so that every map is in the list once.
 */
export function mapTree<T extends { id: number; parent_map_id: number | null }>(maps: T[]): { map: T; depth: number }[] {
  const ids = new Set(maps.map((m) => m.id));
  const out: { map: T; depth: number }[] = [];
  const seen = new Set<number>();
  const walk = (parent: number | null, depth: number) => {
    for (const m of maps) {
      const under = m.parent_map_id != null && ids.has(m.parent_map_id) ? m.parent_map_id : null;
      if (under !== parent || seen.has(m.id)) continue;
      seen.add(m.id);
      out.push({ map: m, depth });
      walk(m.id, depth + 1);
    }
  };
  walk(null, 0);
  // A loop of parents (one map under another under the first) has no top: list what is left at the top level.
  for (const m of maps) if (!seen.has(m.id)) out.push({ map: m, depth: 0 });
  return out;
}
