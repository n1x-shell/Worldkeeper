/**
 * World maps drawn by the app, kept (1.1.1). A map made on the Draw a world map page is an Atlas map like any other,
 * with what it was made from kept beside it: its choices and names, how it is shown, and which record each part is.
 * So it can be opened again, changed and drawn again, and each part that is a record has a pin that leads to it.
 */
import fs from 'node:fs';
import { writeFileSafely } from '../lib/safeWrite.js';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { notFound } from '../lib/errors.js';
import { maps, markers, shapes } from './maps.js';
import { NAME_MANNERS } from '../../../shared/placenames/index.js';
import {
  AMOUNTS,
  BRUSHES,
  CLOSER,
  LANDMARKS,
  LAYOUTS,
  LINES,
  MOST_LINES,
  MOST_LINE_POINTS,
  MOST_LANDMARKS,
  MOST_LOOKS,
  MOST_REALMS,
  MOST_STROKES,
  SHEET,
  MOST_HAND_TOWNS,
  NAME_LENGTH,
  makeWorld,
  worldPins,
  type KeptWorld,
} from '../../../shared/world/index.js';

const name = z.string().max(NAME_LENGTH);
const link = z.string().max(60).nullable();
const [across, down] = [z.number().min(0).max(SHEET.w), z.number().min(0).max(SHEET.h)];
const changesSchema = z
  .object({
    towns: z
      .array(
        z.object({
          x: across,
          y: down,
          capital: z.boolean(),
          quiet: z.boolean().optional(),
          look: z.number().int().min(0).max(MOST_LOOKS).optional(),
          size: z.enum(['small', 'medium', 'large']).optional(),
          great: z.number().int().min(0).max(MOST_LOOKS).optional(),
        }),
      )
      .max(MOST_REALMS + MOST_HAND_TOWNS),
    labels: z
      .array(
        z.object({
          kind: z.enum(['realm', 'land', 'sea']),
          slot: z
            .number()
            .int()
            .min(0)
            .max(MOST_REALMS - 1),
          x: across,
          y: down,
        }),
      )
      .max(MOST_REALMS + 4),
    strokes: z
      .array(
        z.object({
          x: across,
          y: down,
          r: z.number().min(10).max(200),
          what: z.enum(BRUSHES),
          realm: z
            .number()
            .int()
            .min(0)
            .max(MOST_REALMS - 1)
            .optional(),
        }),
      )
      .max(MOST_STROKES),
    landmarks: z
      .array(
        z.object({
          kind: z.enum(LANDMARKS),
          x: across,
          y: down,
          name,
          size: z.enum(['small', 'medium', 'large']).optional(),
          quiet: z.boolean().optional(),
          turn: z.number().min(-90).max(90).optional(),
          look: z.number().int().min(0).max(MOST_LOOKS).optional(),
        }),
      )
      .max(MOST_LANDMARKS)
      .optional(),
    bare: z.boolean().optional(),
    // Lines laid on the map as they are to be drawn (1.1.7), and what the map is to find none of for itself.
    lines: z
      .array(
        z.object({
          kind: z.enum(LINES),
          pts: z
            .array(
              z.tuple([
                z
                  .number()
                  .min(-2 * SHEET.w)
                  .max(2 * SHEET.w),
                z
                  .number()
                  .min(-2 * SHEET.w)
                  .max(2 * SHEET.w),
              ]),
            )
            .min(2)
            .max(MOST_LINE_POINTS),
        }),
      )
      .max(MOST_LINES)
      .optional(),
    only: z
      .array(z.enum(['rivers', 'roads']))
      .max(2)
      .optional(),
  })
  .refine((c) => {
    const chief = c.towns.filter((t) => t.capital).length;
    return chief <= MOST_REALMS && c.towns.length - chief <= MOST_HAND_TOWNS;
  }, 'A map changed by hand has no more chief cities and lesser towns than a sheet takes.');
/** The window of a part drawn closer (1.1.7), with the larger world's brushwork that reaches it. */
const viewSchema = z.object({
  x: across,
  y: down,
  k: z
    .number()
    .min(1)
    .max(CLOSER.most + 1e-6),
  strokes: z
    .array(
      z.object({
        x: z
          .number()
          .min(-200)
          .max(SHEET.w + 200),
        y: z
          .number()
          .min(-200)
          .max(SHEET.h + 200),
        r: z.number().min(1).max(200),
        what: z.enum(BRUSHES),
      }),
    )
    .max(MOST_STROKES)
    .optional(),
});
const keptSchema = z.object({
  under: z.number().int().positive().optional(),
  of: z.string().max(60).optional(),
  settings: z.object({
    seed: z.number().int().min(1).max(2147483647),
    layout: z.enum(LAYOUTS),
    sea: z.enum(AMOUNTS),
    mountains: z.enum(AMOUNTS),
    woods: z.enum(AMOUNTS),
    fine: z.boolean().optional(),
    manner: z.enum(NAME_MANNERS).optional(),
    realms: z.number().int().min(0).max(MOST_REALMS),
    towns: z.number().int().min(0).max(MOST_HAND_TOWNS),
    names: z.object({ lands: z.array(name).max(3), realms: z.array(name).max(MOST_REALMS), towns: z.array(name).max(MOST_REALMS + MOST_HAND_TOWNS), sea: name }).optional(),
    view: viewSchema.optional(),
    changes: changesSchema.optional(),
  }),
  title: z.string().max(40),
  borders: z.boolean(),
  roads: z.boolean(),
  links: z.object({
    lands: z.array(link).max(3),
    realms: z.array(link).max(MOST_REALMS),
    towns: z.array(link).max(MOST_REALMS + MOST_HAND_TOWNS),
    sea: link,
    landmarks: z.array(link).max(MOST_LANDMARKS).optional(),
  }),
});

/** What a drawn map was made from, or null for a map that was brought in. */
export function keptWorld(db: DB, mapId: number): KeptWorld | null {
  const row = db.prepare('SELECT kept FROM world_maps WHERE map_id = ?').get(mapId) as { kept: string } | undefined;
  if (!row) return null;
  const parsed = keptSchema.safeParse(JSON.parse(row.kept));
  return parsed.success ? parsed.data : null;
}

/** A drawn map's pins, made afresh: one for each part that is a record there still is. Pins the GM put on the map are not these. */
function pinWorld(db: DB, mid: number, kept: KeptWorld, width: number, height: number) {
  db.prepare(`DELETE FROM map_markers WHERE map_id = ? AND category = 'world'`).run(mid);
  const there = db.prepare('SELECT 1 FROM entities WHERE id = ? AND archived = 0');
  // The Atlas measures up from the bottom of a map; a sheet, down from its top.
  for (const pin of worldPins(makeWorld(kept.settings), kept.links)) {
    if (!there.get(pin.record)) continue;
    markers.create(db, {
      map_id: mid,
      entity_id: pin.record,
      label: pin.label,
      x: Math.round(pin.x * width),
      y: Math.round((1 - pin.y) * height),
      category: 'world',
      layer: 'Locations',
      hidden: true,
    });
  }
}

/** The layer the routes made from a drawn map's own roads are on: made afresh each time the map is kept, and no others touched. */
const WAYS = 'Ways of the map';
/**
 * The roads, tracks and sea ways drawn on a map by hand (1.1.8) are routes on its Atlas map, hidden like its pins until
 * they are shown: so that each has its length and its days of travel there. A wall is not a way, nor is a river.
 */
function routeWorld(db: DB, mid: number, kept: KeptWorld, width: number, height: number) {
  db.prepare('DELETE FROM map_shapes WHERE map_id = ? AND layer = ?').run(mid, WAYS);
  const called = { road: 'Road', track: 'Track', seaway: 'Sea way' } as const;
  for (const line of kept.settings.changes?.lines ?? []) {
    if (line.kind !== 'road' && line.kind !== 'track' && line.kind !== 'seaway') continue;
    shapes.create(db, {
      map_id: mid,
      kind: 'route',
      label: called[line.kind],
      // The Atlas measures up from the bottom of a map; a sheet, down from its top.
      points: line.pts.map(([x, y]): [number, number] => [Math.round((x / SHEET.w) * width * 10) / 10, Math.round((1 - y / SHEET.h) * height * 10) / 10]),
      layer: WAYS,
      hidden: true,
    });
  }
}

/**
 * Which records a kept map's parts are, changed without drawing it again (1.1.7): for when records are made from the
 * map. Its pins are made afresh to suit, on the picture it has.
 */
export function relinkWorld(db: DB, mapId: number, input: unknown): { pins: number } {
  const row = db.prepare('SELECT w.kept, m.width, m.height FROM world_maps w JOIN maps m ON m.id = w.map_id WHERE w.map_id = ?').get(mapId) as
    | { kept: string; width: number | null; height: number | null }
    | undefined;
  const was = row ? keptSchema.safeParse(JSON.parse(row.kept)) : null;
  if (!row || !was?.success) throw notFound('Map');
  const kept = { ...was.data, links: keptSchema.shape.links.parse(input) };
  db.transaction(() => {
    pinWorld(db, mapId, kept, row.width ?? 2000, row.height ?? 1126);
    db.prepare(`UPDATE world_maps SET kept = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE map_id = ?`).run(JSON.stringify(kept), mapId);
    wayDown(db, mapId);
    const over = db.prepare('SELECT parent_map_id AS id FROM maps WHERE id = ?').get(mapId) as { id: number | null } | undefined;
    if (over?.id) wayDown(db, over.id);
  })();
  return { pins: (db.prepare(`SELECT COUNT(*) AS n FROM map_markers WHERE map_id = ? AND category = 'world'`).get(mapId) as { n: number }).n };
}

/**
 * On a drawn map, the pins that lead down: each map filed under it that was drawn here is a sheet of a region or of the
 * country about a city, and the pin of that region's record (or that city's) on this map opens it.
 */
function wayDown(db: DB, mapId: number) {
  const parts = db.prepare('SELECT m.id, w.kept FROM maps m JOIN world_maps w ON w.map_id = m.id WHERE m.parent_map_id = ?').all(mapId) as { id: number; kept: string }[];
  const lead = db.prepare(`UPDATE map_markers SET child_map_id = ? WHERE map_id = ? AND category = 'world' AND entity_id = ? AND child_map_id IS NULL`);
  for (const part of parts) {
    const parsed = keptSchema.safeParse(JSON.parse(part.kept));
    if (!parsed.success) continue;
    const of = parsed.data.of ?? parsed.data.links.realms[0] ?? parsed.data.links.towns[0];
    if (of) lead.run(part.id, mapId, of);
  }
}

/**
 * Keep a drawn map: make its Atlas map (or draw an earlier one again), with its picture, and pin each part that is a
 * record. Where the pins go is worked out here from the choices, not taken from the page. Pins the GM has put on the
 * map by hand are left alone; a part whose record is gone gets no pin.
 */
export function saveWorld(db: DB, uploadsDir: string, image: { buffer: Buffer; ext: string; width: number; height: number }, input: unknown, mapId: number | null) {
  const kept = keptSchema.parse(input);
  const existing =
    mapId == null
      ? undefined
      : (db.prepare('SELECT m.id, m.image_file FROM maps m JOIN world_maps w ON w.map_id = m.id WHERE m.id = ?').get(mapId) as { id: number; image_file: string | null } | undefined);
  if (mapId != null && !existing) throw notFound('Map');
  const file = `map-world-${randomBytes(6).toString('hex')}${image.ext}`;
  writeFileSafely(path.join(uploadsDir, file), image.buffer);
  const title = kept.title.trim() || 'World map';
  let id: number;
  try {
    id = db.transaction(() => {
      const data = { name: title, image_file: file, kind: 'image' as const, width: image.width, height: image.height };
      const map = existing ? maps.update(db, existing.id, data) : maps.create(db, data);
      const mid = Number((map as { id: number }).id);
      // A part drawn closer is filed under the map it is a part of (1.1.7), and when it is first kept takes its scale
      // from that map's: as many times fewer miles across as it is drawn closer.
      const over =
        kept.under != null && kept.under !== mid
          ? (db.prepare('SELECT m.id, m.scale_miles, w.kept FROM maps m LEFT JOIN world_maps w ON w.map_id = m.id WHERE m.id = ?').get(kept.under) as
              | { id: number; scale_miles: number | null; kept: string | null }
              | undefined)
          : undefined;
      if (over) {
        const was = over.kept ? ((JSON.parse(over.kept) as KeptWorld).settings.view?.k ?? 1) : 1;
        const closer = (kept.settings.view?.k ?? 1) / was;
        maps.update(db, mid, { parent_map_id: over.id, ...(!existing && over.scale_miles && closer > 1 ? { scale_miles: Math.round((over.scale_miles / closer) * 10) / 10 } : {}) });
      }
      pinWorld(db, mid, kept, image.width, image.height);
      routeWorld(db, mid, kept, image.width, image.height);
      db.prepare(`INSERT INTO world_maps (map_id, kept) VALUES (?, ?) ON CONFLICT(map_id) DO UPDATE SET kept = excluded.kept, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`).run(
        mid,
        JSON.stringify(kept),
      );
      // The way down (1.1.7): on a map that has parts drawn closer, the pin of what each part is a sheet of opens that part.
      wayDown(db, mid);
      if (over) wayDown(db, over.id);
      return mid;
    })();
  } catch (err) {
    fs.rmSync(path.join(uploadsDir, file), { force: true });
    throw err;
  }
  if (existing?.image_file && existing.image_file !== file) fs.rmSync(path.join(uploadsDir, path.basename(existing.image_file)), { force: true });
  const pins = (db.prepare(`SELECT COUNT(*) AS n FROM map_markers WHERE map_id = ? AND category = 'world'`).get(id) as { n: number }).n;
  return { map: { id, name: title }, updated: !!existing, pins };
}
