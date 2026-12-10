/** What of a handbook map this reads (the shape of PMap's pins and exploration; kept here so tests can load it alone). */
interface MapSpots {
  markers: { x: number; y: number; entity_id: string | null }[];
  exploration?: { discovered: string[]; trail: { x: number; y: number; label?: string }[] } | null;
}

/**
 * Where a handbook map opens, as [x, y] on it (players-8): where the party is (the last point of its trail) during a
 * live session; else the middle of the places the player can see (under the fog, those discovered); else nothing, and
 * the map opens on its middle as before. On an upright phone the map shows only a fifth of its width, so this puts the
 * places the player knows on the first screen, not the open sea.
 */
export function mapStart(m: MapSpots): [number, number] | null {
  const trail = m.exploration?.trail ?? [];
  if (trail.length) {
    const at = trail[trail.length - 1];
    return [at.x, at.y];
  }
  const found = m.exploration ? new Set(m.exploration.discovered) : null;
  const pins = m.markers.filter((mk) => (found ? !!mk.entity_id && found.has(mk.entity_id) : true));
  if (!pins.length) return null;
  const xs = pins.map((p) => p.x);
  const ys = pins.map((p) => p.y);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}
