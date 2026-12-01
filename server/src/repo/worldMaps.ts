/**
 * World maps drawn by the app, kept (1.1.1). A map made on the Draw a world map page is an Atlas map like any other,
 * with what it was made from kept beside it: its choices and names, how it is shown, and which record each part is.
 * So it can be opened again, changed and drawn again, and each part that is a record has a pin that leads to it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { notFound } from '../lib/errors.js';
import { maps, markers } from './maps.js';
import { NAME_MANNERS } from '../../../shared/placenames/index.js';
import {
  AMOUNTS,
  BRUSHES,
  LANDMARKS,
  LAYOUTS,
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
  })
  .refine((c) => {
    const chief = c.towns.filter((t) => t.capital).length;
    return chief <= MOST_REALMS && c.towns.length - chief <= MOST_HAND_TOWNS;
  }, 'A map changed by hand has no more chief cities and lesser towns than a sheet takes.');
const keptSchema = z.object({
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
  fs.writeFileSync(path.join(uploadsDir, file), image.buffer);
  const title = kept.title.trim() || 'World map';
  let id: number;
  try {
    id = db.transaction(() => {
      const data = { name: title, image_file: file, kind: 'image' as const, width: image.width, height: image.height };
      const map = existing ? maps.update(db, existing.id, data) : maps.create(db, data);
      const mid = Number((map as { id: number }).id);
      db.prepare(`DELETE FROM map_markers WHERE map_id = ? AND category = 'world'`).run(mid);
      const there = db.prepare('SELECT 1 FROM entities WHERE id = ? AND archived = 0');
      // The Atlas measures up from the bottom of a map; a sheet, down from its top.
      for (const pin of worldPins(makeWorld(kept.settings), kept.links)) {
        if (!there.get(pin.record)) continue;
        markers.create(db, {
          map_id: mid,
          entity_id: pin.record,
          label: pin.label,
          x: Math.round(pin.x * image.width),
          y: Math.round((1 - pin.y) * image.height),
          category: 'world',
          layer: 'Locations',
          hidden: true,
        });
      }
      db.prepare(`INSERT INTO world_maps (map_id, kept) VALUES (?, ?) ON CONFLICT(map_id) DO UPDATE SET kept = excluded.kept, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`).run(
        mid,
        JSON.stringify(kept),
      );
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
