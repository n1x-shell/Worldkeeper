/**
 * The table display (v0.9.9, docs/BETA_PLAN.md B4): a page for a television or second screen at the table. The GM
 * chooses what it shows: the campaign's title card, a map, a handout or a record's picture. Whatever is chosen is
 * read for the display through the players' projection, so it can only ever show what players may see.
 */
import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { badRequest, notFound } from '../lib/errors.js';
import { parseJson } from '../lib/json.js';
import { playerEntity, playerMaps } from '../player/projection.js';
import { battleMapIds } from './maps.js';
import { revealMapPartToCampaign, revealToCampaign } from './reveals.js';
import { pushHandout } from './handouts.js';
import { discoveredOn, inPlay } from './exploration.js';

const displaySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('title') }),
  /**
   * `nofog`: the whole map, without the darkness over what the party hasn't found (1.1.20, live-11). `reveal`: show
   * the map to this campaign's players first, if they can't see it yet (1.1.30); its pins stay as they are.
   */
  z.object({ kind: z.literal('map'), map_id: z.number().int(), nofog: z.boolean().optional(), reveal: z.boolean().optional() }),
  z.object({ kind: z.literal('handout'), handout_id: z.number().int() }),
  /**
   * One of a record's pictures (entity_images.id). `reveal`: tick "Players see it" on the picture and reveal its
   * record to this campaign first, if players don't know them yet (1.1.30, plans-9).
   */
  z.object({ kind: z.literal('picture'), image_id: z.number().int(), reveal: z.boolean().optional() }),
]);
export type Display = z.infer<typeof displaySchema>;
/** What is kept: the choice, without the asking to reveal. */
type Kept = { kind: 'title' } | { kind: 'map'; map_id: number; nofog?: boolean } | { kind: 'handout'; handout_id: number } | { kind: 'picture'; image_id: number };

const key = (campaignId: number) => `table_display:${campaignId}`;

/** What the GM chose (the title card until they choose). */
export function getDisplay(db: DB, campaignId: number): Kept {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key(campaignId)) as { value: string } | undefined;
  const d = displaySchema.safeParse(parseJson<unknown>(row?.value ?? '', null));
  return d.success ? d.data : { kind: 'title' };
}

interface Picture {
  entity_id: string;
  file: string;
  caption: string;
}
const picture = (db: DB, imageId: number) =>
  db.prepare('SELECT entity_id, file, caption FROM entity_images WHERE id = ? AND player_visible = 1 AND removed = 0').get(imageId) as Picture | undefined;

/**
 * Choose what the display shows. Refused if players couldn't see it, unless the GM asked to reveal it (to this
 * campaign) as it goes up; a handout shown is a handout given.
 */
export function setDisplay(db: DB, campaignId: number, body: unknown): Kept {
  if (!db.prepare('SELECT 1 FROM campaigns WHERE id = ?').get(campaignId)) throw notFound('Campaign');
  const asked = displaySchema.parse(body ?? {});
  return db.transaction(() => {
    const { reveal, ...d } = asked as Display & { reveal?: boolean };
    show(db, campaignId, d, !!reveal);
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key(campaignId), JSON.stringify(d));
    return d;
  })();
}

function show(db: DB, campaignId: number, d: Kept, reveal: boolean) {
  if (d.kind === 'map' && !playerMaps(db, campaignId).some((m) => m.id === d.map_id)) {
    if (!reveal) throw badRequest('Players can’t see that map yet: show it to them first (Atlas, the map’s settings)');
    if (!db.prepare('SELECT 1 FROM maps WHERE id = ?').get(d.map_id)) throw notFound('Map');
    revealMapPartToCampaign(db, campaignId, 'map', d.map_id, true);
  }
  if (d.kind === 'handout') {
    const h = db.prepare('SELECT pushed_at FROM handouts WHERE id = ? AND campaign_id = ?').get(d.handout_id, campaignId) as { pushed_at: string | null } | undefined;
    if (!h) throw notFound('Handout');
    if (!h.pushed_at) pushHandout(db, d.handout_id, true);
  }
  if (d.kind === 'picture') {
    if (reveal) {
      const any = db.prepare('SELECT entity_id FROM entity_images WHERE id = ? AND removed = 0').get(d.image_id) as { entity_id: string } | undefined;
      if (!any) throw notFound('Picture');
      db.prepare('UPDATE entity_images SET player_visible = 1 WHERE id = ?').run(d.image_id);
      if (!playerEntity(db, any.entity_id, campaignId)) revealToCampaign(db, campaignId, any.entity_id);
    }
    const p = picture(db, d.image_id);
    if (!p) throw badRequest('Tick “Players see it” on that picture first (Edit pictures, on the record)');
    if (!playerEntity(db, p.entity_id, campaignId)) throw badRequest('Players don’t know that record yet: reveal it first, on the record’s Reveal to players tab');
  }
}

/**
 * How much of a map the party has found: the places on it (its pins that stand for a record, as the Atlas marks them
 * found) and how many are discovered. `dark`: whether the display darkens what isn't found, which it does only while the campaign is in play.
 */
export function mapFound(db: DB, campaignId: number, mapId: number) {
  // A battle map has no fog (1.1.30): nothing on it is dark, whatever is found.
  if (battleMapIds(db).has(mapId)) return { places: 0, found: 0, dark: false };
  const places = (db.prepare('SELECT DISTINCT entity_id FROM map_markers WHERE map_id = ? AND entity_id IS NOT NULL').all(mapId) as { entity_id: string }[]).map((r) => r.entity_id);
  const found = new Set(discoveredOn(db, campaignId, mapId));
  return { places: places.length, found: places.filter((id) => found.has(id)).length, dark: inPlay(db, campaignId) != null };
}

/** What the GM can choose from: the maps players see, the campaign's handouts, and what is on the display now (with how much of its map is found). */
export function displayOptions(db: DB, campaignId: number) {
  if (!db.prepare('SELECT 1 FROM campaigns WHERE id = ?').get(campaignId)) throw notFound('Campaign');
  const display = getDisplay(db, campaignId);
  const battleMaps = battleMapIds(db);
  return {
    display,
    found: display.kind === 'map' ? mapFound(db, campaignId, display.map_id) : null,
    /** `battle_map`: made from a place's battle map, so shown without fog whatever is chosen. */
    maps: playerMaps(db, campaignId).map((m) => ({ id: m.id, name: m.name, ...(battleMaps.has(m.id) ? { battle_map: true } : {}) })),
    handouts: db.prepare('SELECT id, title, pushed_at FROM handouts WHERE campaign_id = ? ORDER BY pushed_at IS NULL, pushed_at DESC, id DESC').all(campaignId) as {
      id: number;
      title: string;
      pushed_at: string | null;
    }[],
  };
}

export type PlayerDisplay =
  | { kind: 'title'; title: string; date: string }
  | { kind: 'map'; map_id: number; title: string; nofog: boolean }
  | { kind: 'handout'; title: string; body: string; image_file: string | null }
  | { kind: 'picture'; title: string; caption: string; file: string };

/**
 * The display as players may see it. Something chosen that players can no longer see (a map hidden again, a handout
 * taken back, a picture unticked) falls back to the title card.
 */
export function playerDisplay(db: DB, campaignId: number | null): PlayerDisplay {
  const c = campaignId == null ? undefined : (db.prepare('SELECT title, "current_date" FROM campaigns WHERE id = ?').get(campaignId) as { title: string; current_date: string } | undefined);
  const title: PlayerDisplay = { kind: 'title', title: c?.title ?? '', date: c?.current_date ?? '' };
  if (!c || campaignId == null) return title;
  const d = getDisplay(db, campaignId);
  if (d.kind === 'map') {
    const m = playerMaps(db, campaignId).find((x) => x.id === d.map_id);
    // A battle map is never fogged (1.1.30).
    return m ? { kind: 'map', map_id: m.id, title: m.name, nofog: !!d.nofog || battleMapIds(db).has(m.id) } : title;
  }
  if (d.kind === 'handout') {
    const h = db.prepare('SELECT title, body, image_file FROM handouts WHERE id = ? AND campaign_id = ? AND pushed_at IS NOT NULL').get(d.handout_id, campaignId) as
      | { title: string; body: string; image_file: string | null }
      | undefined;
    return h ? { kind: 'handout', ...h } : title;
  }
  if (d.kind === 'picture') {
    const p = picture(db, d.image_id);
    const e = p ? playerEntity(db, p.entity_id, campaignId) : null;
    return p && e ? { kind: 'picture', title: e.name, caption: p.caption, file: p.file } : title;
  }
  return title;
}
