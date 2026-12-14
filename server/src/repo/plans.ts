/**
 * Plans of places (v0.9.24, docs/BETA_PLAN.md C8): what a place's record says about it, read for its plan; the plan
 * the GM settled on, remembered so that it is drawn the same again; its key written into the record; and the Atlas map
 * made from it. The laying out and the drawing are in shared/plan.
 */
import fs from 'node:fs';
import { writeFileSafely } from '../lib/safeWrite.js';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { badRequest, notFound } from '../lib/errors.js';
import { parseJson } from '../lib/json.js';
import {
  BUILDING_USES,
  FEATURE_KINDS,
  KEY_KINDS,
  LANDS,
  MAX_NAMES,
  PLAN_KINDS,
  TOWN_SIZES,
  hasOwnNames,
  ideaFor,
  newItem,
  suggest,
  type KeyItem,
  type PlaceFacts,
  type PlanSettings,
} from '../../../shared/plan/index.js';
import { getEntity, updateEntity } from './entities.js';
import { maps, markers } from './maps.js';
import { placeProfile } from './places.js';
import { DANGERS, WEALTHS, difficultyFor } from '../../../shared/places.js';
import { TREASURE_TIERS } from '../../../shared/treasureTiers.js';
import { bookTreasure } from './bookData.js';
import { getActiveCampaignId } from './campaigns.js';
import { suggestEncounters } from './encounters.js';
import { partyLevel } from './journey.js';
import { BOOKS_REGION, rollTreasure } from './treasure.js';
import { types } from './recordTypes.js';

const zSettings = z.object({
  kind: z.enum(PLAN_KINDS),
  seed: z.number().int().min(1).max(2147483647),
  names: z.array(z.string().trim().min(1).max(80)).max(MAX_NAMES),
  size: z.enum(['small', 'medium', 'large']),
  rough: z.boolean(),
  ways: z.enum(['one', 'some', 'many']),
  secrets: z.boolean(),
  traps: z.boolean(),
  use: z.string().refine((u) => u in BUILDING_USES, 'Choose what the building is for'),
  town: z.enum(Object.keys(TOWN_SIZES) as [keyof typeof TOWN_SIZES, ...(keyof typeof TOWN_SIZES)[]]),
  water: z.enum(['none', 'river', 'coast']),
  walled: z.boolean(),
  around: z.enum(['fields', 'woods', 'open']),
  key: z
    .array(z.lazy(() => zRoom))
    .max(MAX_NAMES)
    .optional(),
  drawn: z.lazy(() => zDrawn).optional(),
  // Joined plans (v0.9.27): where the way in comes from, and a town's districts with the GM's names for them.
  from: z.string().trim().max(160).optional(),
  districts: z.boolean().optional(),
  wards: z
    .array(z.object({ name: z.string().max(60), record: z.string().max(60).optional() }))
    .max(12)
    .optional(),
  // The lie of the land (v0.9.28).
  land: z.enum(LANDS).optional(),
});

// A plan changed by hand, as it is kept (shared/plan/edit.ts): checked for shape and size, not for sense.
const whole = z.number().int();
const sq = z.number().min(-10).max(400);
// A settlement's rivers, roads and shores run on past the edge of the sheet.
const far = z.number().min(-1000).max(1400);
const zPoint = z.tuple([far, far]);
const zArea = z.object({
  n: whole.min(1).max(999),
  name: z.string().max(80),
  x: sq,
  y: sq,
  feet: z.tuple([z.number().min(0).max(100000), z.number().min(0).max(100000)]).nullable(),
  // A way out may name where it leads ("stairs up to the wine cellar of the Gilded Flagon, north").
  exits: z.array(z.string().max(260)).max(40),
  floor: z.string().max(40).optional(),
  kept: z.boolean().optional(),
});
const zGrid = z
  .object({
    kind: z.enum(['dungeon', 'cave', 'building', 'ship']),
    land: z.enum(LANDS).optional(),
    rifts: z.lazy(() => zRifts).optional(),
    w: whole.min(1).max(300),
    h: whole.min(1).max(300),
    feet: z.number().positive().max(1000),
    cells: z.array(whole.min(0).max(100000)).max(200000),
    rock: z.array(whole.min(0).max(100000)).max(200000),
    rough: z.array(whole.min(0).max(100000)).max(2000),
    openings: z
      .array(
        z.object({
          x: whole.min(0).max(300),
          y: whole.min(0).max(300),
          side: z.enum(['n', 'w']),
          kind: z.enum(['door', 'double', 'arch', 'secret', 'bars', 'window', 'open']),
          to: z.string().max(4).optional(),
        }),
      )
      .max(4000),
    features: z
      .array(
        z.object({
          kind: z.enum(FEATURE_KINDS),
          x: sq,
          y: sq,
          w: z.number().positive().max(40),
          h: z.number().positive().max(40),
          dir: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(),
          gm: z.boolean().optional(),
          n: z.number().int().min(1).max(3).optional(),
        }),
      )
      .max(6000),
    areas: z.array(zArea).max(MAX_NAMES * 2),
    captions: z.array(z.object({ text: z.string().max(60), x: sq, y: sq })).max(20),
  })
  // The squares add up to the sheet: a drawing that does not is not one this app made.
  .refine((g) => [g.cells, g.rock].every((runs) => runs.length % 2 === 0 && runs.reduce((sum, v, i) => (i % 2 ? sum + v : sum), 0) === g.w * g.h), 'The drawing’s squares do not fill its sheet');
const zLine = z.array(zPoint).max(800);
const zTown = z.object({
  kind: z.literal('settlement'),
  w: whole.min(1).max(300),
  h: whole.min(1).max(300),
  feet: z.number().positive().max(1000),
  roads: z.array(z.object({ points: zLine, width: z.number().positive().max(20) })).max(1500),
  buildings: z.array(z.object({ corners: z.array(zPoint).min(3).max(12), key: whole.min(1).max(999).optional() })).max(6000),
  squares: z.array(zLine).max(40),
  rivers: z.array(z.object({ points: zLine, width: z.number().positive().max(40) })).max(10),
  water: z.array(zLine).max(10),
  bridges: z.array(z.object({ x: sq, y: sq, angle: z.number(), length: z.number().positive().max(60), width: z.number().positive().max(20) })).max(60),
  piers: z.array(z.object({ x: sq, y: sq, angle: z.number(), length: z.number().positive().max(60) })).max(60),
  wall: z
    .object({
      points: zLine,
      closed: z.boolean(),
      width: z.number().positive().max(10),
      towers: zLine,
      gates: z.array(z.object({ x: sq, y: sq, angle: z.number(), width: z.number().positive().max(20) })).max(40),
    })
    .nullable(),
  trees: z.array(z.tuple([sq, sq, z.number().positive().max(10)])).max(4000),
  fields: z.array(z.object({ corners: z.array(zPoint).min(3).max(12), angle: z.number() })).max(200),
  areas: z.array(zArea).max(MAX_NAMES * 2),
  districts: z
    .array(z.object({ name: z.string().max(60), at: zPoint, outline: zLine }))
    .max(12)
    .optional(),
  districtLines: z
    .array(z.tuple([zPoint, zPoint]))
    .max(120)
    .optional(),
  land: z.enum(LANDS).optional(),
  rifts: z.lazy(() => zRifts).optional(),
  island: zLine.optional(),
  growths: z
    .array(z.tuple([sq, sq, z.number().positive().max(20)]))
    .max(2000)
    .optional(),
});
const zRifts = z.array(z.object({ points: zLine, width: z.number().positive().max(20) })).max(4);
const zDrawn = z.union([zGrid, zTown]);

const short = z.string().max(200);
/** One thing keyed to a place (shared/plan/key.ts). */
const zItem = z.object({
  id: z.string().min(1).max(40),
  kind: z.enum(KEY_KINDS),
  title: short,
  text: z.string().max(6000),
  creatures: z
    .array(z.object({ name: short, count: z.number().int().min(1).max(999), id: z.string().max(200).optional() }))
    .max(40)
    .optional(),
  dc: z.number().int().min(1).max(40).nullable().optional(),
  damage: short.optional(),
  coins: short.optional(),
  things: z
    .array(z.object({ name: short, count: z.number().int().min(1).max(9999) }))
    .max(60)
    .optional(),
  entity: z.string().max(60).nullable().optional(),
});
const zRoom = z.object({
  id: z.string().min(1).max(40),
  // Kept as typed (a name half typed may end in a space); only a name of nothing is refused.
  name: z
    .string()
    .max(80)
    .refine((v) => v.trim().length > 0, 'A place needs a name'),
  drawnAs: z
    .string()
    .max(80)
    .refine((v) => v.trim().length > 0, 'A place needs a name'),
  floor: z.enum(['ground', 'upper', 'under']).optional(),
  aloud: z.string().max(6000),
  items: z.array(zItem).max(40),
  record: z.string().max(60).optional(),
});

/** What a record's realm is called, and the realms that one is in: a domain of the Ethereal Realm is in the Ethereal Realm. */
function realmNames(db: DB, id: string | null): string | undefined {
  const names: string[] = [];
  const get = db.prepare('SELECT name, parent_id FROM realms WHERE id = ?');
  for (let at = id, steps = 0; at && steps < 8; steps++) {
    const r = get.get(at) as { name: string; parent_id: string | null } | undefined;
    if (!r) break;
    names.push(r.name);
    at = r.parent_id;
  }
  return names.length ? names.join('. ') : undefined;
}

/** What the record says of the place, for choosing and keying its plan. */
function facts(db: DB, id: string): { facts: PlaceFacts; place: boolean; version: number } {
  const e = getEntity(db, id);
  const reg = types(db);
  const placeTypes = reg.list.filter((t) => t.traits.place).map((t) => t.key);
  const children = placeTypes.length
    ? (
        db.prepare(`SELECT name FROM entities WHERE parent_id = ? AND archived = 0 AND type IN (${placeTypes.map(() => '?').join(',')}) ORDER BY name LIMIT ${MAX_NAMES}`).all(id, ...placeTypes) as {
          name: string;
        }[]
      ).map((r) => r.name)
    : [];
  const profile = placeProfile(db, id);
  return {
    facts: { id: e.id, type: e.type, name: e.name, fields: e.fields, body: e.body, children, terrain: profile.terrain, danger: profile.danger, wealth: profile.wealth, realm: realmNames(db, e.realm) },
    place: !!reg.get(e.type)?.traits.place && !reg.get(e.type)?.traits.regionLike,
    version: e.version,
  };
}

interface Saved {
  settings: string;
  map_id: number | null;
}
const savedRow = (db: DB, id: string) => db.prepare('SELECT settings, map_id FROM place_plans WHERE entity_id = ?').get(id) as Saved | undefined;

export interface PlanInfo {
  entity: { id: string; name: string; type: string; version: number };
  /** A single place (a town, a building, a dungeon), not a country or a continent. */
  place: boolean;
  /** The plan the GM settled on, if there is one. */
  saved: PlanSettings | null;
  /** The plan that suits the record as it is written now. */
  suggested: PlanSettings;
  /** Whether the record names its own places (in its text, or as records kept under it). */
  ownNames: boolean;
  /**
   * The Atlas map made from the plan, if it is still there. `behind`: it was drawn from the plan as it was before its
   * drawing, its choices or the names of its places last changed, so the table sees an older plan.
   */
  map: { id: number; name: string; behind: boolean } | null;
  /** The plans this one is joined to (v0.9.27). */
  joined: Joined;
}
export interface Joined {
  /** The place this one is kept under, with its number on that place's plan (or the district it is), if it has one. */
  within: { id: string; name: string; plan: boolean; n: number | null; ward: string | null } | null;
  /** Places kept as records under this one, and whether each has a plan kept. */
  under: { id: string; name: string; type: string; plan: boolean }[];
  /** Ways on that lead here from other places' plans: which place, and the numbered place in it. */
  from: { id: string; name: string; n: number; room: string; how: string }[];
}

/** A kept plan's key and wards, read loosely: only to see what they point at. */
interface Loose {
  key?: { name?: string; record?: string; items?: { kind?: string; entity?: string | null; title?: string }[] }[];
  wards?: { name?: string; record?: string }[];
}
function joinedTo(db: DB, id: string, name: string, placeTypes: string[]): Joined {
  const loose = (text: string | undefined) => parseJson<Loose>(text ?? '', {}) ?? {};
  const me = db.prepare('SELECT parent_id FROM entities WHERE id = ?').get(id) as { parent_id: string | null } | undefined;
  let within: Joined['within'] = null;
  const parent = me?.parent_id
    ? (db.prepare('SELECT id, name, type FROM entities WHERE id = ? AND archived = 0').get(me.parent_id) as { id: string; name: string; type: string } | undefined)
    : undefined;
  if (parent && placeTypes.includes(parent.type)) {
    const row = savedRow(db, parent.id);
    const theirs = loose(row?.settings);
    const at = (theirs.key ?? []).findIndex((r) => r.record === id);
    const byName = at >= 0 ? at : (theirs.key ?? []).findIndex((r) => !r.record && (r.name ?? '').trim().toLowerCase() === name.trim().toLowerCase());
    const ward = (theirs.wards ?? []).find((w) => w.record === id);
    within = { id: parent.id, name: parent.name, plan: !!row, n: byName >= 0 ? byName + 1 : null, ward: ward?.name?.trim() || null };
  }
  const under = placeTypes.length
    ? (
        db
          .prepare(
            `SELECT e.id, e.name, e.type, EXISTS (SELECT 1 FROM place_plans p WHERE p.entity_id = e.id) AS plan FROM entities e WHERE e.parent_id = ? AND e.archived = 0 AND e.type IN (${placeTypes.map(() => '?').join(',')}) ORDER BY e.name LIMIT 80`,
          )
          .all(id, ...placeTypes) as { id: string; name: string; type: string; plan: number }[]
      ).map((r) => ({ ...r, plan: !!r.plan }))
    : [];
  // Other places' plans that name this one as where a way leads.
  const from: Joined['from'] = [];
  const rows = db
    .prepare(`SELECT p.entity_id AS id, e.name, p.settings FROM place_plans p JOIN entities e ON e.id = p.entity_id WHERE p.entity_id != ? AND e.archived = 0 AND instr(p.settings, ?) > 0 LIMIT 60`)
    .all(id, JSON.stringify(id)) as { id: string; name: string; settings: string }[];
  for (const r of rows)
    (loose(r.settings).key ?? []).forEach((room, i) => {
      for (const it of room.items ?? [])
        if (it.kind === 'way' && it.entity === id) from.push({ id: r.id, name: r.name, n: i + 1, room: String(room.name ?? '').trim(), how: String(it.title ?? '').trim() });
    });
  return { within, under, from: from.slice(0, 40) };
}

/**
 * What an Atlas map shows of a plan, in a few letters: its drawing and choices, and the names of its places and the
 * records they are (the pins), but not what is written in the key, which the map does not show. Written into the name
 * of the map's picture when it is made, so that the plan can tell later whether its map is out of date.
 */
export function mapPrint(s: PlanSettings): string {
  const { key, ...rest } = s;
  const shown = { ...rest, key: key?.map((r) => ({ name: r.name, record: r.record ?? null })) ?? null };
  const sorted = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sorted)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v as Record<string, unknown>)
              .filter(([, x]) => x !== undefined)
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([k, x]) => [k, sorted(x)]),
          )
        : v;
  return createHash('sha256')
    .update(JSON.stringify(sorted(shown)))
    .digest('hex')
    .slice(0, 10);
}
/** The print a plan's map picture was made with (`map-plan-<id>-v<print>-<random>`); none for one made before 1.1.16 or put in by hand. */
const printOf = (file: string | null) => (file ? (/-v([0-9a-f]{10})-[0-9a-f]{12}\.\w+$/.exec(file)?.[1] ?? null) : null);

export function planInfo(db: DB, id: string): PlanInfo {
  const f = facts(db, id);
  const row = savedRow(db, id);
  const parsed = row ? zSettings.safeParse(parseJson(row.settings, null)) : null;
  const found = row?.map_id ? (db.prepare('SELECT id, name, image_file FROM maps WHERE id = ?').get(row.map_id) as { id: number; name: string; image_file: string | null } | undefined) : undefined;
  const print = found ? printOf(found.image_file) : null;
  const map = found ? { id: found.id, name: found.name, behind: !!print && !!parsed?.success && print !== mapPrint(parsed.data) } : null;
  const placeTypes = types(db)
    .list.filter((t) => t.traits.place)
    .map((t) => t.key);
  return {
    entity: { id: f.facts.id, name: f.facts.name, type: f.facts.type, version: f.version },
    place: f.place,
    saved: parsed?.success ? parsed.data : null,
    suggested: suggest(f.facts),
    ownNames: hasOwnNames(f.facts),
    map,
    joined: joinedTo(db, id, f.facts.name, placeTypes),
  };
}

export function savePlan(db: DB, id: string, input: unknown): PlanInfo {
  getEntity(db, id);
  const settings = zSettings.parse(input);
  db.prepare(
    `INSERT INTO place_plans (entity_id, settings) VALUES (?, ?)
     ON CONFLICT(entity_id) DO UPDATE SET settings = excluded.settings, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
  ).run(id, JSON.stringify(settings));
  return planInfo(db, id);
}

/** Forget the plan. The picture and the map made from it stay: they are the record's own now. */
export function forgetPlan(db: DB, id: string): PlanInfo {
  db.prepare('DELETE FROM place_plans WHERE entity_id = ?').run(id);
  return planInfo(db, id);
}

/** The key's section in a record's text: "Key to the battle map" (1.1.30), or "Map key" as it was written before. */
const KEY_SECTION = /^##\s+(Key to the battle map|Map key)\b.*$/im;

/**
 * Write a plan's key into the record's text, as a section of its own: in place of the key that is there, or at the
 * end. Read back, the key gives the plan the same places in the same order, so the text and the drawing keep in step.
 */
export function writeKey(db: DB, id: string, input: unknown) {
  const o = z.object({ markdown: z.string().trim().min(1).max(20000), gm: z.boolean().default(true), expected_version: z.number().int().optional() }).parse(input);
  const e = getEntity(db, id);
  const at = KEY_SECTION.exec(e.body);
  // A key written before keeps its heading's words, so what players were shown of it by name stays shown.
  const section = `## ${at?.[1] ?? 'Key to the battle map'}${o.gm ? ' (GM only)' : ''}\n\n${o.markdown}\n`;
  let body: string;
  if (at) {
    const rest = e.body.slice(at.index + at[0].length);
    const next = /^##\s/m.exec(rest);
    body = `${e.body.slice(0, at.index)}${section}${next ? `\n${rest.slice(next.index)}` : ''}`;
  } else body = `${e.body.replace(/\s+$/, '')}\n\n${section}`;
  return updateEntity(db, id, { body, expected_version: o.expected_version });
}

/**
 * Make the plan a map in the Atlas (or draw it again on the map made before): the picture as the players may see it,
 * a pin for each numbered place (hidden until the GM shows it), and the scale, so the ruler measures in feet's worth
 * of miles. The pins a plan made before are replaced; any the GM added are kept.
 */
export function planToMap(db: DB, id: string, uploadsDir: string, image: { buffer: Buffer; ext: string; width: number; height: number }, input: unknown) {
  const o = z
    .object({
      squares: z.number().positive().max(400),
      feet: z.number().positive().max(1000),
      areas: z
        .array(z.object({ n: z.number().int().min(1).max(999), name: z.string().max(80), x: z.number().min(0).max(400), y: z.number().min(0).max(400), entity: z.string().max(60).optional() }))
        .max(MAX_NAMES * 2),
    })
    .parse(input);
  const e = getEntity(db, id);
  if (!savedRow(db, id)) throw badRequest('Keep the battle map first');
  const row = savedRow(db, id)!;
  const kept = zSettings.safeParse(parseJson(row.settings, null));
  const existing = row.map_id ? (db.prepare('SELECT id, image_file FROM maps WHERE id = ?').get(row.map_id) as { id: number; image_file: string | null } | undefined) : undefined;
  const px = image.width / o.squares;
  const file = `map-plan-${id.replace(/[^\w-]/g, '')}${kept.success ? `-v${mapPrint(kept.data)}` : ''}-${randomBytes(6).toString('hex')}${image.ext}`;
  writeFileSafely(path.join(uploadsDir, file), image.buffer);
  const data = { image_file: file, kind: 'image' as const, width: image.width, height: image.height, scale_miles: (o.squares * o.feet) / 5280 };
  let mapId: number;
  try {
    mapId = db.transaction(() => {
      const map = existing ? maps.update(db, existing.id, data) : maps.create(db, { name: `${e.name}: battle map`, entity_id: id, realm_id: e.realm || null, layers: ['Locations'], ...data });
      const mid = Number((map as { id: number }).id);
      db.prepare(`DELETE FROM map_markers WHERE map_id = ? AND category = 'plan'`).run(mid);
      // A numbered place that is a record (tied to one in the key, or kept under this one by the same name) has its
      // pin lead to that record.
      const under = new Map((db.prepare('SELECT id, name FROM entities WHERE parent_id = ? AND archived = 0').all(id) as { id: string; name: string }[]).map((c) => [c.name.toLowerCase(), c.id]));
      const there = db.prepare('SELECT 1 FROM entities WHERE id = ? AND archived = 0');
      const tied = (entity: string | undefined) => (entity && there.get(entity) ? entity : null);
      // The Atlas measures up from the bottom of a map; a plan, down from its top.
      for (const a of o.areas)
        markers.create(db, {
          map_id: mid,
          entity_id: tied(a.entity) ?? under.get(a.name.toLowerCase()) ?? null,
          label: `${a.n}. ${a.name}`,
          x: Math.round(a.x * px),
          y: Math.round(image.height - a.y * px),
          category: 'plan',
          layer: 'Locations',
          hidden: true,
        });
      db.prepare('UPDATE place_plans SET map_id = ? WHERE entity_id = ?').run(mid, id);
      return mid;
    })();
  } catch (err) {
    fs.rmSync(path.join(uploadsDir, file), { force: true });
    throw err;
  }
  if (existing?.image_file && existing.image_file !== file) fs.rmSync(path.join(uploadsDir, path.basename(existing.image_file)), { force: true });
  const made = db.prepare('SELECT id, name FROM maps WHERE id = ?').get(mapId) as { id: number; name: string } | undefined;
  if (!made) throw notFound('Map');
  return { map: made, updated: !!existing };
}

/**
 * Something to key to a place. From the GM's books: an encounter for the party's level and the place's danger and
 * terrain, or loot for the party's level and the place's wealth. From the app's own ideas (shared/plan/key.ts): a
 * trap, a puzzle or a hazard, with numbers to fit. The level is the active campaign's party's unless one is given.
 */
export function suggestKeyItem(db: DB, input: unknown, rng: () => number = Math.random): { item: KeyItem; level: number } {
  const o = z
    .object({
      kind: z.enum(['encounter', 'loot', 'trap', 'puzzle', 'hazard']),
      entity: z.string().max(60).optional(),
      level: z.number().int().min(1).max(20).optional(),
      danger: z.enum(DANGERS).optional(),
      wealth: z.enum(WEALTHS).optional(),
      /** A hoard (a treasury, a vault), not what one creature carries. */
      hoard: z.boolean().default(false),
    })
    .parse(input);
  const profile = o.entity ? placeProfile(db, o.entity) : null;
  const campaign = getActiveCampaignId(db);
  const level = o.level ?? (campaign ? partyLevel(db, campaign) : 1);
  if (o.kind === 'trap' || o.kind === 'puzzle' || o.kind === 'hazard') return { level, item: ideaFor(o.kind, level, o.danger ?? profile?.danger ?? 'risky', rng) };
  if (o.kind === 'encounter') {
    const size = campaign ? (db.prepare(`SELECT COUNT(*) n FROM characters WHERE campaign_id = ? AND kind = 'pc'`).get(campaign) as { n: number }).n || 4 : 4;
    const { ideas } = suggestEncounters(db, { level, size, difficulty: difficultyFor(o.danger ?? profile?.danger ?? 'risky'), terrain: profile?.terrain ?? [], count: 3, rng });
    if (!ideas.length) throw badRequest('Nothing in your books fits a party of this level here. Add the creatures yourself, or bring in a book of monsters.');
    const idea = ideas[Math.floor(rng() * ideas.length)];
    return { level, item: newItem('encounter', { creatures: idea.creatures.map((c) => ({ name: c.name, count: c.count, id: c.id })) }) };
  }
  const tier = TREASURE_TIERS[level >= 17 ? 3 : level >= 11 ? 2 : level >= 5 ? 1 : 0];
  const label = o.entity ? getEntity(db, o.entity).name : 'This place';
  const roll = rollTreasure({
    tier: tier.key,
    region: BOOKS_REGION,
    kind: o.hoard ? 'hoard' : 'individual',
    books: bookTreasure(db),
    place: { label, wealth: o.wealth ?? profile?.wealth ?? 'modest' },
    fading: false,
    rng,
  });
  const things = [...roll.goods.map((g) => ({ name: `${g.text} (${g.gp} gp)`, count: g.count })), ...roll.items.map((i) => ({ name: i.name, count: 1 }))];
  return { level, item: newItem('loot', { title: o.hoard ? 'A hoard' : '', coins: roll.coins.amount ? `${roll.coins.amount.toLocaleString('en')} ${roll.coins.coin}` : '', things }) };
}
