/**
 * The maps as one list in the order of the tree: each map, then the maps that are parts of it, with how deep each is.
 * A map whose parent is missing is listed at the top level, so that every map is in the list once. Shared by the GM's
 * Atlas and the map view the handbook uses too.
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
