import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { makeCrud, zId } from './crud.js';
import { parseJson } from '../lib/json.js';
import { TYPE_GROUPS } from '../../../shared/domain.js';
import { REALM_KEY_RE } from '../../../shared/realms.js';

export const maps = makeCrud({
  table: 'maps',
  schema: z.object({
    name: z.string().trim().min(1).max(300),
    kind: z.enum(['image', 'abstract']).default('image'),
    parent_map_id: z.number().int().nullable().optional(),
    entity_id: zId,
    image_file: z.string().regex(/^[\w.-]+$/).max(200).nullable().optional(),
    width: z.number().int().min(1).max(30000).default(2000),
    height: z.number().int().min(1).max(30000).default(1400),
    layers: z.array(z.string().max(100)).max(50).default(['Locations', 'Regions', 'Routes']),
    player_visible: z.boolean().default(false),
    /** How many miles the map's image is across (its width): distances, the ruler and travel times use it. */
    scale_miles: z.number().positive().max(1000000).nullable().optional(),
    /** The realm the map shows (a world, continent or plane). */
    realm_id: z.string().regex(REALM_KEY_RE).nullable().optional(),
  }),
  jsonColumns: ['layers'],
  boolColumns: ['player_visible'],
  orderBy: 'parent_map_id IS NOT NULL, name',
});

export const markers = makeCrud({
  table: 'map_markers',
  schema: z.object({
    map_id: z.number().int(),
    entity_id: zId,
    label: z.string().max(300).default(''),
    x: z.number().min(-100000).max(100000),
    y: z.number().min(-100000).max(100000),
    category: z.string().max(60).default('location'),
    layer: z.string().max(100).default('Locations'),
    hidden: z.boolean().default(true),
    child_map_id: z.number().int().nullable().optional(),
  }),
  boolColumns: ['hidden'],
});

export const shapes = makeCrud({
  table: 'map_shapes',
  schema: z.object({
    map_id: z.number().int(),
    kind: z.enum(['region', 'route']),
    label: z.string().max(300).default(''),
    points: z.array(z.tuple([z.number(), z.number()])).min(2).max(5000),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#c9a24a'),
    entity_id: zId,
    layer: z.string().max(100).default('Regions'),
    hidden: z.boolean().default(true),
  }),
  jsonColumns: ['points'],
  boolColumns: ['hidden'],
});

/**
 * A new picture for a map. When the map had a picture and the new one is the same shape (within 2%), as a larger or
 * smaller export of the same map is, every pin, outline, road and trail stop is moved to the same place on the new
 * picture, all at once. Of another shape, they stay where they were (the GM is asked first). `moved` says which.
 */
export function setMapImage(db: DB, id: number, file: string, size: { width: number; height: number }) {
  return db.transaction(() => {
    const old = maps.get(db, id) as { image_file: string | null; width: number; height: number };
    const sameShape = !!old.image_file && Math.abs(size.width / size.height / (old.width / old.height) - 1) <= 0.02;
    const moved = sameShape && (size.width !== old.width || size.height !== old.height);
    if (moved) {
      const sx = size.width / old.width;
      const sy = size.height / old.height;
      db.prepare('UPDATE map_markers SET x = x * ?, y = y * ? WHERE map_id = ?').run(sx, sy, id);
      db.prepare('UPDATE map_travel SET x = x * ?, y = y * ? WHERE map_id = ?').run(sx, sy, id);
      const rows = db.prepare('SELECT id, points FROM map_shapes WHERE map_id = ?').all(id) as { id: number; points: string }[];
      const put = db.prepare('UPDATE map_shapes SET points = ? WHERE id = ?');
      for (const r of rows) put.run(JSON.stringify(parseJson<[number, number][]>(r.points, []).map(([x, y]) => [x * sx, y * sy])), r.id);
    }
    const map = maps.update(db, id, { image_file: file, kind: 'image', width: size.width, height: size.height });
    return { ...map, moved };
  })();
}

/**
 * The maps made from a place's battle map (1.1.30, planhand-3): a tavern's floor, not a land. No fog of war is drawn
 * on one, and the GM's map offers no ruler in miles and no travel on it.
 */
export function battleMapIds(db: DB): Set<number> {
  return new Set((db.prepare('SELECT map_id FROM place_plans WHERE map_id IS NOT NULL').all() as { map_id: number }[]).map((r) => r.map_id));
}

/** The record whose battle map a map was made from, if it was. */
export const battleMapOf = (db: DB, mapId: number) => (db.prepare('SELECT entity_id FROM place_plans WHERE map_id = ?').get(mapId) as { entity_id: string } | undefined)?.entity_id ?? null;

export function mapDetail(db: DB, id: number) {
  const map = maps.get(db, id);
  const ms = db
    .prepare(`SELECT m.*, e.name AS entity_name, e.type AS entity_type FROM map_markers m LEFT JOIN entities e ON e.id = m.entity_id WHERE m.map_id = ?`)
    .all(id)
    .map((r) => ({ ...(r as Record<string, unknown>), hidden: !!(r as { hidden: number }).hidden }));
  const ss = shapes.list(db, { map_id: id });
  const children = maps.list(db, { parent_map_id: id });
  // Whether the app drew it (1.1.1): then it can be opened on the Draw a world map page and drawn again.
  const drawn = !!db.prepare('SELECT 1 FROM world_maps WHERE map_id = ?').get(id);
  // Made from a place's battle map (1.1.30): the record it is of.
  const battle_map_of = battleMapOf(db, id);
  return { map, markers: ms, shapes: ss, children, drawn, battle_map_of };
}

/** A written placement worth showing: not an empty field, and not the worldbook's own filler ("UNDEFINED unless described above"). */
export const usefulPlacement = (value: string) => value.trim() !== '' && !/^undefined\b/i.test(value.trim());

/**
 * Place-type records to pin. With `mapId`, those with no pin on that map: a place pinned on another map is listed after
 * the rest, with the maps it is on (`elsewhere`), so a town on the world map can be pinned on a regional map too.
 * Without, those with no pin on any map. Scoped to descendants of the map's linked record when `scopeEntityId` is given,
 * else to a realm when `realm` is. Includes the source's written placement fields so the GM can position them by hand.
 * No coordinates are invented.
 */
export function unplacedLocations(db: DB, scopeEntityId?: string | null, opts: { mapId?: number | null; realm?: string | null } = {}) {
  const placeTypes = TYPE_GROUPS.places;
  const mapId = opts.mapId ?? null;
  const rows = db
    .prepare(
      `SELECT id, name, type, realm, parent_id, fields FROM entities WHERE archived = 0 AND type IN (${placeTypes.map(() => '?').join(',')})
       AND id NOT IN (SELECT entity_id FROM map_markers WHERE entity_id IS NOT NULL${mapId != null ? ' AND map_id = ?' : ''}) ORDER BY id`,
    )
    .all(...placeTypes, ...(mapId != null ? [mapId] : [])) as { id: string; name: string; type: string; realm: string; parent_id: string | null; fields: string }[];
  // The other maps each place is pinned on, by name.
  const elsewhere = new Map<string, string[]>();
  if (mapId != null)
    for (const r of db
      .prepare('SELECT DISTINCT mk.entity_id AS id, m.name FROM map_markers mk JOIN maps m ON m.id = mk.map_id WHERE mk.entity_id IS NOT NULL AND mk.map_id != ? ORDER BY m.name')
      .all(mapId) as { id: string; name: string }[]) {
      const list = elsewhere.get(r.id) ?? [];
      list.push(r.name);
      elsewhere.set(r.id, list);
    }
  let allowed: Set<string> | null = null;
  if (scopeEntityId) {
    const scope = db.prepare('SELECT realm, type FROM entities WHERE id = ?').get(scopeEntityId) as { realm: string; type: string } | undefined;
    // Descendants through the parent hierarchy.
    const childrenOf = new Map<string, string[]>();
    for (const r of db.prepare('SELECT id, parent_id FROM entities WHERE parent_id IS NOT NULL').all() as { id: string; parent_id: string }[]) {
      const list = childrenOf.get(r.parent_id) ?? [];
      list.push(r.id);
      childrenOf.set(r.parent_id, list);
    }
    allowed = new Set();
    const stack = [scopeEntityId];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const c of childrenOf.get(cur) ?? []) if (!allowed.has(c)) (allowed.add(c), stack.push(c));
    }
    // Continents/realms: also include everything recorded in that realm.
    if (scope && (scope.type === 'continent' || scope.type === 'realm')) for (const r of rows) if (r.realm === scope.realm) allowed.add(r.id);
  } else if (opts.realm) {
    allowed = new Set(rows.filter((r) => r.realm === opts.realm).map((r) => r.id));
  }
  const out = rows
    .filter((r) => !allowed || allowed.has(r.id))
    .map((r) => {
      const fields = parseJson<[string, string][]>(r.fields, []);
      const placement = fields.filter(([k, v]) => /placement|compass|position|region|travel|location/i.test(k) && usefulPlacement(String(v ?? ''))).map(([k, v]) => `${k}: ${v}`);
      return { id: r.id, name: r.name, type: r.type, realm: r.realm, parent_id: r.parent_id, placement, elsewhere: elsewhere.get(r.id) ?? [] };
    });
  // Places on no map yet first; those already pinned on another map after them.
  return [...out.filter((r) => !r.elsewhere.length), ...out.filter((r) => r.elsewhere.length)];
}

/**
 * A local map joined to its place's pin (ownmap-7): when the map is part of a larger one and stands for a record, and
 * the larger map has a pin for that record with no local map yet, the pin opens this map. Returns the pin's name and
 * the larger map's, or null when nothing was joined.
 */
export function joinToPin(db: DB, mapId: number): { pin: string; map: string } | null {
  const m = db.prepare('SELECT parent_map_id, entity_id FROM maps WHERE id = ?').get(mapId) as { parent_map_id: number | null; entity_id: string | null } | undefined;
  if (!m?.parent_map_id || !m.entity_id) return null;
  const pin = db
    .prepare(
      `SELECT mk.id, COALESCE(NULLIF(mk.label, ''), e.name, '') AS name, p.name AS map FROM map_markers mk JOIN maps p ON p.id = mk.map_id LEFT JOIN entities e ON e.id = mk.entity_id
       WHERE mk.map_id = ? AND mk.entity_id = ? AND mk.child_map_id IS NULL ORDER BY mk.id LIMIT 1`,
    )
    .get(m.parent_map_id, m.entity_id) as { id: number; name: string; map: string } | undefined;
  if (!pin) return null;
  db.prepare('UPDATE map_markers SET child_map_id = ? WHERE id = ?').run(mapId, pin.id);
  return { pin: pin.name, map: pin.map };
}

/** Whether `parentId` may be the larger map of map `id`: not the map itself, and not one of its own local maps (a circle). */
export function parentAllowed(db: DB, id: number, parentId: number | null): boolean {
  let p = parentId;
  const seen = new Set<number>();
  while (p != null) {
    if (p === id || seen.has(p)) return false;
    seen.add(p);
    p = (db.prepare('SELECT parent_map_id FROM maps WHERE id = ?').get(p) as { parent_map_id: number | null } | undefined)?.parent_map_id ?? null;
  }
  return true;
}

/** Show every pin on a map to players (ownmap-2): how many were hidden. */
export function showAllPins(db: DB, mapId: number): { shown: number } {
  maps.get(db, mapId);
  const r = db.prepare('UPDATE map_markers SET hidden = 0 WHERE map_id = ? AND hidden = 1').run(mapId);
  return { shown: r.changes };
}
