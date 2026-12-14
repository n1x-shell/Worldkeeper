import { campaignDates, syncCampaignDateText, syncSessionDate } from './calendars.js';
import { z } from 'zod';
import type { DB } from '../db/connection.js';
import { makeCrud, zId, zText } from './crud.js';
import { indexAux, plainText, removeAux } from './search.js';
import { parseJson, now } from '../lib/json.js';
import { badRequest, notFound } from '../lib/errors.js';
import { acceptAsBaseline, getEntity, updateEntity } from './entities.js';
import { loadMentionIndex } from './mentions.js';
import { REALM_KEY_RE } from '../../../shared/realms.js';
import { QUICK_ENCOUNTER_TITLE } from '../../../shared/encounters.js';
import { readRevealLine } from '../../../shared/revealLog.js';
import { awardLine } from './progress.js';

// ---------- Campaigns ----------
export const campaigns = makeCrud({
  table: 'campaigns',
  schema: z.object({
    title: z.string().trim().min(1).max(300),
    premise: zText().default(''),
    starting_location_id: zId,
    // Text dates as written (kept in step with date_year/date_day, which the calendar pages use; see calendars.ts).
    starting_date: z.string().max(200).default(''),
    current_date: z.string().max(200).default(''),
    status: z.enum(['planning', 'active', 'paused', 'completed', 'archived']).default('planning'),
    players: z.array(z.object({ name: z.string().max(200), contact: z.string().max(300).default('') })).max(50).default([]),
    active_factions: z.array(z.string().max(40)).max(200).default([]),
    notes: zText().default(''),
    /** The world the campaign is set in (a realm of kind World). */
    world_id: z.string().regex(REALM_KEY_RE).nullable().default('world'),
    /** How the party advances: milestones the GM calls, or experience points. */
    advancement: z.enum(['milestone', 'xp']).default('milestone'),
  }),
  jsonColumns: ['players', 'active_factions'],
  orderBy: 'updated_at DESC',
  // A date written as text (a new campaign, an edit, an import) is read through the campaign's calendar.
  onChange: (db, row) => syncCampaignDateText(db, row.id as number),
});

/** A character's 2024 sheet. Also checks what a player saves on the table server (see characterPages.ts). */
const featureList = z.array(z.object({ name: z.string().max(200), source: z.string().max(200), text: z.string().max(10000) })).max(150);

export const characterSheetSchema = z
  .object({
    abilities: z.record(z.string(), z.number().int().min(1).max(30)).optional(),
    saves: z.array(z.string()).optional(),
    skills: z.array(z.string()).optional(),
    ac: z.number().int().min(0).max(50).optional(),
    maxHp: z.number().int().min(0).max(2000).optional(),
    hp: z.number().int().min(-2000).max(2000).optional(),
    initiativeBonus: z.number().int().min(-10).max(30).optional(),
    speed: z.string().max(100).optional(),
    spellSlots: z.record(z.string(), z.object({ max: z.number().int(), used: z.number().int() })).optional(),
    concentration: z.string().max(200).nullable().optional(),
    conditions: z.array(z.string()).optional(),
    exhaustion: z.number().int().min(0).max(6).optional(),
    equipment: z.string().max(20000).optional(),
    lastRest: z.string().max(200).optional(),
    shardscarred: z.string().max(5000).optional(),
    expertise: z.array(z.string().max(60)).max(18).optional(),
    tempHp: z.number().int().min(0).max(2000).optional(),
    hitDie: z.string().max(10).optional(),
    hitDiceSpent: z.number().int().min(0).max(20).optional(),
    deathSaves: z.object({ successes: z.number().int().min(0).max(3), failures: z.number().int().min(0).max(3) }).optional(),
    inspiration: z.boolean().optional(),
    coins: z.object({ cp: z.number().int().min(0).optional(), sp: z.number().int().min(0).optional(), ep: z.number().int().min(0).optional(), gp: z.number().int().min(0).optional(), pp: z.number().int().min(0).optional() }).optional(),
    subclass: z.string().max(200).optional(),
    background: z.string().max(200).optional(),
    alignment: z.string().max(60).optional(),
    size: z.string().max(20).optional(),
    xp: z.number().int().min(0).max(1000000).optional(),
    armorProf: z.string().max(2000).optional(),
    weaponProf: z.string().max(2000).optional(),
    toolProf: z.string().max(2000).optional(),
    languages: z.string().max(2000).optional(),
    masteries: z.array(z.string().max(200)).max(20).optional(),
    attacks: z.array(z.object({ name: z.string().max(200), bonus: z.string().max(40), damage: z.string().max(200), notes: z.string().max(500) })).max(30).optional(),
    spellAbility: z.string().max(10).optional(),
    spells: z
      .array(
        z.object({
          name: z.string().max(200),
          level: z.number().int().min(0).max(9),
          prepared: z.boolean(),
          time: z.string().max(200).optional(),
          range: z.string().max(100).optional(),
          concentration: z.boolean().optional(),
          ritual: z.boolean().optional(),
          material: z.boolean().optional(),
          notes: z.string().max(1000).optional(),
        }),
      )
      .max(200)
      .optional(),
    classFeatures: featureList.optional(),
    speciesTraits: featureList.optional(),
    featList: featureList.optional(),
    armorTraining: z.object({ light: z.boolean().optional(), medium: z.boolean().optional(), heavy: z.boolean().optional(), shields: z.boolean().optional() }).optional(),
    armorWorn: z.string().max(100).optional(),
    shield: z.boolean().optional(),
    attunement: z.array(z.string().max(200)).max(3).optional(),
    resources: z
      .array(z.object({ name: z.string().max(100), max: z.number().int().min(0).max(999), used: z.number().int().min(0).max(999), reset: z.enum(['short', 'short-one', 'long']) }))
      .max(20)
      .optional(),
    pronouns: z.string().max(60).optional(),
    // An uploaded portrait's file name (see the portrait routes); never a link to anywhere else.
    portrait: z.string().regex(/^portrait-[a-z0-9-]+\.(webp|jpg|png)$/).optional(),
    features: z.string().max(20000).optional(),
    traits: z.string().max(20000).optional(),
    feats: z.string().max(20000).optional(),
    appearance: z.string().max(5000).optional(),
    personality: z.string().max(5000).optional(),
    backstory: z.string().max(20000).optional(),
    hometown: z.string().max(40).nullable().optional(),
    ties: z
      .array(z.object({ entity_id: z.string().max(40), kind: z.string().max(40), note: z.string().max(2000).default('') }))
      .max(60)
      .optional(),
  })
  .passthrough();

/** Only what changed on a sheet (shared/sheetDiff.ts): the fields set, and the fields removed. */
export const sheetPatchSchema = z.object({ set: z.record(z.string(), z.unknown()).default({}), unset: z.array(z.string().max(60)).max(200).default([]) });

export const characters = makeCrud({
  table: 'characters',
  schema: z.object({
    campaign_id: z.number().int(),
    name: z.string().trim().min(1).max(200),
    player: z.string().max(200).default(''),
    kind: z.enum(['pc', 'companion', 'retired', 'dead']).default('pc'),
    species: z.string().max(200).default(''),
    class_name: z.string().max(200).default(''),
    level: z.number().int().min(1).max(20).default(1),
    sheet: characterSheetSchema.default({}),
    notes: zText().default(''),
  }),
  jsonColumns: ['sheet'],
  orderBy: 'kind, name',
});

export const quests = makeCrud({
  table: 'quests',
  schema: z.object({
    campaign_id: z.number().int(),
    title: z.string().trim().min(1).max(300),
    status: z.enum(['open', 'active', 'completed', 'failed', 'abandoned', 'rumoured']).default('open'),
    description: zText().default(''),
    giver_id: zId,
    location_id: zId,
    player_visible: z.boolean().default(false),
    notes: zText().default(''),
  }),
  boolColumns: ['player_visible'],
  orderBy: "status = 'completed', updated_at DESC",
  onChange: (db, r) => indexAux(db, 'quest', r.id as number, r.title as string, `${r.description}\n${r.notes}`),
  onDelete: (db, id) => removeAux(db, 'quest', id),
});

const adventureData = z
  .object({
    premise: z.string().max(50000).default(''),
    hook: z.string().max(50000).default(''),
    stakes: z.string().max(50000).default(''),
    opposition: z.string().max(50000).default(''),
    clues: z.array(z.object({ text: z.string().max(5000), found: z.boolean().default(false) })).default([]),
    obstacles: z.string().max(50000).default(''),
    encounters: z.string().max(50000).default(''),
    rewards: z.string().max(50000).default(''),
    approaches: z.string().max(50000).default(''),
    consequences: z.string().max(50000).default(''),
    ifIgnored: z.string().max(50000).default(''),
  })
  .passthrough();

export const adventures = makeCrud({
  table: 'adventures',
  schema: z.object({
    campaign_id: z.number().int().nullable().optional(),
    title: z.string().trim().min(1).max(300),
    status: z.enum(['draft', 'ready', 'running', 'completed', 'shelved']).default('draft'),
    arc: z.string().max(300).default(''),
    source_hook_id: zId,
    data: adventureData.default(adventureData.parse({})),
    linked_ids: z.array(z.string().max(40)).max(500).default([]),
  }),
  jsonColumns: ['data', 'linked_ids'],
  orderBy: 'updated_at DESC',
  onChange: (db, r) => indexAux(db, 'adventure', r.id as number, r.title as string, plainText(r.data)),
  onDelete: (db, id) => removeAux(db, 'adventure', id),
});

export const scenes = makeCrud({
  table: 'scenes',
  schema: z.object({
    adventure_id: z.number().int(),
    title: z.string().trim().min(1).max(300),
    kind: z.enum(['scene', 'location', 'encounter', 'clue', 'social', 'travel', 'climax', 'branch']).default('scene'),
    body: zText().default(''),
    read_aloud: zText().default(''),
    linked_ids: z.array(z.string().max(40)).max(200).default([]),
    sort_order: z.number().int().default(0),
    x: z.number().default(0),
    y: z.number().default(0),
  }),
  jsonColumns: ['linked_ids'],
  orderBy: 'sort_order, id',
});

export const sceneLinks = makeCrud({
  table: 'scene_links',
  schema: z.object({
    adventure_id: z.number().int(),
    from_scene: z.number().int(),
    to_scene: z.number().int(),
    label: z.string().max(300).default(''),
  }),
});

/** Copy a scene (and nothing else) into another adventure. */
export function copyScene(db: DB, sceneId: number, targetAdventureId: number) {
  const s = scenes.get(db, sceneId);
  adventures.get(db, targetAdventureId);
  const { id: _id, adventure_id: _a, ...rest } = s;
  return scenes.create(db, { ...rest, adventure_id: targetAdventureId, title: `${s.title}` });
}

/**
 * Run a library adventure in a campaign (1.1.21, UX review campaign-1, firstrun-2): a copy of it, its scenes and the
 * links between them, for the campaign, so the one in the library stays for any other campaign. The copy remembers where
 * it came from (`data.from_library`); asked again for the same campaign, the copy already made is the answer.
 */
export function copyAdventure(db: DB, adventureId: number, campaignId: number) {
  const src = adventures.get(db, adventureId) as unknown as { id: number; title: string; status: string; arc: string; source_hook_id: string | null; data: Record<string, unknown>; linked_ids: string[] };
  campaigns.get(db, campaignId);
  const made = db.prepare(`SELECT id FROM adventures WHERE campaign_id = ? AND json_extract(data, '$.from_library') = ?`).get(campaignId, adventureId) as { id: number } | undefined;
  if (made) return adventures.get(db, made.id);
  return db.transaction(() => {
    const copy = adventures.create(db, {
      campaign_id: campaignId,
      title: src.title,
      status: src.status === 'running' || src.status === 'completed' ? 'ready' : src.status,
      arc: src.arc,
      source_hook_id: src.source_hook_id,
      data: { ...src.data, from_library: src.id },
      linked_ids: src.linked_ids,
    }) as unknown as { id: number };
    const ids = new Map<number, number>();
    for (const sc of scenes.list(db, { adventure_id: src.id }) as unknown as ({ id: number } & Record<string, unknown>)[]) {
      const { id, adventure_id: _a, ...rest } = sc;
      ids.set(id, (scenes.create(db, { ...rest, adventure_id: copy.id }) as unknown as { id: number }).id);
    }
    for (const l of sceneLinks.list(db, { adventure_id: src.id }) as unknown as { from_scene: number; to_scene: number; label: string }[]) {
      const from = ids.get(l.from_scene);
      const to = ids.get(l.to_scene);
      if (from && to) sceneLinks.create(db, { adventure_id: copy.id, from_scene: from, to_scene: to, label: l.label });
    }
    return adventures.get(db, copy.id);
  })();
}

/** Create an adventure workspace from a source hook record without inventing content. */
export function adventureFromHook(db: DB, hookId: string, campaignId: number | null) {
  const hook = getEntity(db, hookId);
  return adventures.create(db, {
    campaign_id: campaignId,
    title: hook.name,
    source_hook_id: hook.id,
    linked_ids: [hook.id],
    data: { ...adventureData.parse({}), premise: `See the source hook ${loadMentionIndex(db).mentionFor(hook.id)}.` },
  });
}

// ---------- Sessions ----------
const prepSchema = z
  .object({
    recap: z.string().max(50000).default(''),
    partyLocation: z.string().max(2000).default(''),
    goals: z.string().max(50000).default(''),
    scenes: z.string().max(50000).default(''),
    npcNotes: z.string().max(50000).default(''),
    readAloud: z.string().max(50000).default(''),
    clues: z.string().max(50000).default(''),
    encounters: z.string().max(50000).default(''),
    treasure: z.string().max(50000).default(''),
    consequences: z.string().max(50000).default(''),
    questions: z.string().max(50000).default(''),
    relevantIds: z.array(z.string().max(40)).default([]),
    adventureIds: z.array(z.number().int()).default([]),
  })
  .passthrough();

export const sessions = makeCrud({
  table: 'sessions',
  schema: z.object({
    campaign_id: z.number().int(),
    number: z.number().int().min(0),
    title: z.string().max(300).default(''),
    status: z.enum(['planned', 'live', 'completed']).default('planned'),
    played_on: z.string().max(100).default(''),
    /** The real-world day a session not yet played is planned for (YYYY-MM-DD), or none. */
    planned_for: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'A planned day is written YYYY-MM-DD')
      .nullable()
      .optional()
      .or(z.literal('').transform(() => null)),
    in_world_date: z.string().max(200).default(''),
    /** The in-world date through the campaign's calendar (kept in step with in_world_date; calendars.ts). */
    date_year: z.number().int().nullable().optional(),
    date_day: z.number().int().min(1).max(1000).nullable().optional(),
    prep: prepSchema.default(prepSchema.parse({})),
    recap: zText().default(''),
    recap_player_visible: z.boolean().default(false),
    current_scene_id: z.number().int().nullable().optional(),
  }),
  jsonColumns: ['prep'],
  boolColumns: ['recap_player_visible'],
  orderBy: 'number DESC',
  onChange: (db, r) => {
    syncSessionDate(db, r.id as number);
    indexAux(db, 'session', r.id as number, `Session ${r.number}: ${r.title}`, `${r.recap}\n${plainText(r.prep)}`);
  },
  onDelete: (db, id) => removeAux(db, 'session', id),
});

/** How soon after a new session another "Prepare next session" counts as the same press. */
const REPEAT_PRESS_MS = 15_000;

export function createNextSession(db: DB, campaignId: number, title = '') {
  campaigns.get(db, campaignId);
  const last = db.prepare('SELECT * FROM sessions WHERE campaign_id = ? ORDER BY number DESC LIMIT 1').get(campaignId) as
    | { id: number; number: number; recap: string; title: string; status: string; updated_at: string }
    | undefined;
  // The same press arriving again (a GM pressing twice while the first was on its way): the session it just made is
  // the answer, not another one.
  if (
    last &&
    last.status === 'planned' &&
    last.title === title &&
    Date.now() - Date.parse(last.updated_at) < REPEAT_PRESS_MS &&
    !db.prepare('SELECT 1 FROM session_log WHERE session_id = ?').get(last.id)
  )
    return sessions.get(db, last.id);
  // Last time is the last session played, not the last one made (a planned one has no recap yet).
  const played = db.prepare(`SELECT recap FROM sessions WHERE campaign_id = ? AND status = 'completed' ORDER BY number DESC LIMIT 1`).get(campaignId) as { recap: string } | undefined;
  const prep = prepSchema.parse({ recap: played?.recap ?? '' });
  // It starts on the campaign's date, which the GM changes as play moves on.
  const now = campaignDates(db, campaignId).date;
  return sessions.create(db, { campaign_id: campaignId, number: (last?.number ?? 0) + 1, title, prep, date_year: now.year, date_day: now.day });
}

/**
 * Delete a session made by mistake (campaign-6, after-10). One that is being played, or that has a recorded log, is
 * the record of play and stays. What was prepared for it stays in the campaign: its encounters, world changes and the
 * rest lose the link to it. Later sessions not yet played move up a number, so no gap is left in the plan.
 */
export function deleteSession(db: DB, id: number) {
  const s = sessions.get(db, id) as { id: number; campaign_id: number; number: number; status: string };
  if (s.status === 'live') throw badRequest('This session is being played. End it before deleting it.');
  const logged = (db.prepare('SELECT COUNT(*) AS n FROM session_log WHERE session_id = ?').get(id) as { n: number }).n;
  if (logged) throw badRequest(`This session has ${logged} recorded log ${logged === 1 ? 'entry' : 'entries'}: it stays as the record of what was played.`);
  db.transaction(() => {
    // Every other row that names the session by number only (no cascade): it stays, without the session.
    const tables = (db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT IN ('sessions', 'session_log')`).all() as { name: string }[]).map((t) => t.name);
    for (const t of tables) {
      const col = (db.prepare(`SELECT name, "notnull" AS nn FROM pragma_table_info('${t}') WHERE name = 'session_id'`).get() as { name: string; nn: number } | undefined) ?? null;
      if (col && !col.nn) db.prepare(`UPDATE "${t}" SET session_id = NULL WHERE session_id = ?`).run(id);
    }
    sessions.remove(db, id);
    const later = db.prepare('SELECT id, number, status FROM sessions WHERE campaign_id = ? AND number > ? ORDER BY number').all(s.campaign_id, s.number) as { id: number; number: number; status: string }[];
    if (later.every((x) => x.status === 'planned')) for (const x of later) sessions.update(db, x.id, { number: x.number - 1 });
  })();
  return { ok: true };
}

/**
 * Delete an adventure (campaign-6): its scenes and their links go with it, and the sessions that had it in play no
 * longer do. The log of what was played keeps its words.
 */
export function deleteAdventure(db: DB, id: number) {
  adventures.get(db, id);
  db.transaction(() => {
    const sceneIds = new Set((db.prepare('SELECT id FROM scenes WHERE adventure_id = ?').all(id) as { id: number }[]).map((r) => r.id));
    for (const row of db.prepare('SELECT id, prep, current_scene_id FROM sessions').all() as { id: number; prep: string; current_scene_id: number | null }[]) {
      const prep = parseJson<{ adventureIds?: unknown }>(row.prep, {});
      const ids = Array.isArray(prep.adventureIds) ? prep.adventureIds : [];
      const inPlay = ids.includes(id);
      const onScene = row.current_scene_id != null && sceneIds.has(row.current_scene_id);
      if (!inPlay && !onScene) continue;
      db.prepare(`UPDATE sessions SET prep = ?, current_scene_id = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`).run(
        JSON.stringify(inPlay ? { ...prep, adventureIds: ids.filter((x) => x !== id) } : prep),
        onScene ? null : row.current_scene_id,
        row.id,
      );
    }
    adventures.remove(db, id);
  })();
  return { ok: true };
}

export const sessionLog = makeCrud({
  table: 'session_log',
  schema: z.object({
    session_id: z.number().int(),
    kind: z.enum(['note', 'quest', 'combat', 'npc', 'location', 'loot', 'change', 'scene', 'reveal', 'travel', 'standing', 'treasure', 'handout', 'roll', 'award']).default('note'),
    text: z.string().trim().min(1).max(20000),
    entity_id: zId,
  }),
  orderBy: 'id',
});

/** Lines of the log the tracker and the app wrote for the GM's bookkeeping, not for a recap. */
const ROAD_ROLL = /^On the road to .+, day \d+ \(/;
const COMBAT_BOOKKEEPING = /^(Combat begins: .+|Round \d+ begins in .+\.|.+ ended after \d+ round\(s\)\.)$/;
/**
 * Build an editable recap draft strictly from what was recorded. Nothing is invented. The draft is text the players
 * may read once the GM publishes it, so what is for the GM alone stays out of it: the world changes still to review,
 * the encounter rolls of a journey (suggestions, not what was played), the tracker's round-by-round lines, and the
 * app's note on how the draft was made. Those come back separately, in `forGm`, for the GM's page only.
 */
export function recapDraft(db: DB, sessionId: number): { draft: string; entries: number; forGm: string[] } {
  const s = sessions.get(db, sessionId) as { number: number; title: string; in_world_date: string; played_on: string; campaign_id: number };
  const log = sessionLog.list(db, { session_id: sessionId }) as { kind: string; text: string; entity_id: string | null; created_at: string }[];
  const mentions = loadMentionIndex(db);
  const name = (id: string | null) => (id && mentions.byId.has(id) ? ` (${mentions.mentionFor(id)})` : '');
  const sections: [string, string[]][] = [
    ['Scenes', []],
    ['Events and notes', []],
    ['People met', []],
    ['Places visited', []],
    ['Quest updates', []],
    ['Combat', []],
    ['Treasure and items', []],
    ['Revealed to players', []],
  ];
  const bucket: Record<string, number> = { scene: 0, note: 1, npc: 2, location: 3, travel: 3, quest: 4, combat: 5, loot: 6, treasure: 6, reveal: 7 };
  const forGm: string[] = [];
  const told: { entity: string | null; told: string[] }[] = [];
  let roadRolls = 0;
  const rounds = new Map<string, number>();
  for (const l of log) {
    if (l.kind === 'change') continue;
    // Experience and levels given: the GM's bookkeeping (after-9), listed for them below from the awards themselves.
    if (l.kind === 'award') continue;
    if (ROAD_ROLL.test(l.text)) {
      roadRolls++;
      continue;
    }
    if (l.kind === 'combat' && COMBAT_BOOKKEEPING.test(l.text)) {
      const ended = /^(.+) ended after (\d+) round\(s\)\.$/.exec(l.text);
      if (ended) rounds.set(ended[1], Number(ended[2]));
      continue;
    }
    if (l.kind === 'reveal') {
      // "Players learned: Millbrook, A first look" keeps only what was told; a line taken back after takes it out again.
      const r = readRevealLine(l.text, l.entity_id ? (mentions.byId.get(l.entity_id)?.name ?? null) : null);
      if (!r) told.push({ entity: l.entity_id, told: [l.text] });
      else if (r.takenBack) {
        for (let i = told.length - 1; i >= 0; i--) {
          const t = told[i];
          if (t.entity !== l.entity_id) continue;
          if (r.recordOnly) told.splice(i, 1);
          else {
            t.told = t.told.filter((x) => !r.told.includes(x));
            if (!t.told.length) told.splice(i, 1);
          }
        }
      } else if (r.told.length) told.push({ entity: l.entity_id, told: r.told });
      continue;
    }
    sections[bucket[l.kind] ?? 1][1].push(`- ${l.text}${name(l.entity_id)}`);
  }
  for (const t of told) sections[7][1].push(`- ${t.told.join('; ')}${name(t.entity)}`);
  if (roadRolls) forGm.push(`${roadRolls} encounter roll${roadRolls === 1 ? '' : 's'} on the road, left out: add the ones that were played.`);
  const encs = db.prepare('SELECT title, round, status, combatants FROM encounters WHERE session_id = ?').all(sessionId) as {
    title: string;
    round: number;
    status: string;
    combatants: string;
  }[];
  for (const e of encs) {
    const n = rounds.get(e.title) ?? e.round;
    if (e.status === 'prepared' && !n) continue; // never fought
    // Who the players saw: a combatant hidden from them stays out.
    const cs = parseJson<{ name: string; defeated?: boolean; hidden?: boolean }[]>(e.combatants, []).filter((c) => !c.hidden);
    const who = cs.map((c) => c.name + (c.defeated ? ' (defeated)' : '')).join(', ');
    sections[5][1].push(`- ${e.title}${n ? ` (${n} round${n === 1 ? '' : 's'})` : ''}${who ? `: ${who}` : ''}.`);
  }
  const changes = db
    .prepare(`SELECT entity_id, field, value, status FROM campaign_state WHERE session_id = ? ORDER BY id`)
    .all(sessionId) as { entity_id: string | null; field: string; value: string; status: string }[];
  for (const c of changes) {
    const what = c.entity_id && mentions.byId.has(c.entity_id) ? `${mentions.byId.get(c.entity_id)!.name}: ` : '';
    forGm.push(`World change (${c.status === 'proposed' ? 'to review' : c.status}): ${what}${c.field}: ${c.value}`);
  }
  for (const a of sessionAwardLines(db, sessionId)) forGm.push(a);
  // Nothing recorded for the players: no draft at all (the GM's page says so), not a lone date.
  if (!sections.some(([, lines]) => lines.length)) return { draft: '', entries: log.length, forGm };
  const out: string[] = [s.in_world_date ? `**In-world date:** ${s.in_world_date}` : ''];
  for (const [title, lines] of sections) if (lines.length) out.push('', `## ${title}`, ...lines);
  const draft = out
    .filter((l, i) => !(l === '' && (i === 0 || out[i - 1] === '')))
    .join('\n')
    .trim();
  return { draft, entries: log.length, forGm };
}

/** The experience and levels given for a session, one line per award: "Experience: 12 XP each to Brakka, Kit (Thugs in the alley)". */
export function sessionAwardLines(db: DB, sessionId: number): string[] {
  const rows = db
    .prepare(
      `SELECT a.batch, a.kind, a.amount, a.reason, c.name FROM progress_awards a LEFT JOIN characters c ON c.id = a.character_id
       WHERE a.session_id = ? ORDER BY a.id`,
    )
    .all(sessionId) as { batch: string; kind: string; amount: number; reason: string; name: string | null }[];
  const by = new Map<string, { kind: string; amount: number; reason: string; names: string[] }>();
  for (const r of rows) {
    const a = by.get(r.batch) ?? { kind: r.kind, amount: r.amount, reason: r.reason, names: [] };
    if (r.name) a.names.push(r.name);
    by.set(r.batch, a);
  }
  return [...by.values()].map((a) => awardLine(a.kind, a.amount, a.names, a.reason));
}

/** The recap draft's text alone (see recapDraft). */
export function generateRecapDraft(db: DB, sessionId: number): string {
  return recapDraft(db, sessionId).draft;
}

// ---------- Campaign state (overlay on canon; never edits the encyclopedia) ----------
export const campaignState = makeCrud({
  table: 'campaign_state',
  schema: z.object({
    campaign_id: z.number().int(),
    entity_id: zId,
    field: z.string().trim().min(1).max(200),
    value: z.string().max(20000),
    note: z.string().max(20000).default(''),
    session_id: z.number().int().nullable().optional(),
    status: z.enum(['proposed', 'active', 'superseded', 'rejected', 'promoted']).default('active'),
  }),
  orderBy: 'id DESC',
});

/** Recording a new value for (entity, field) supersedes the previous active one. */
export function recordState(db: DB, input: Record<string, unknown>) {
  const tx = db.transaction(() => {
    const row = campaignState.create(db, input) as { id: number; campaign_id: number; entity_id: string | null; field: string; status: string };
    if (row.status === 'active') supersede(db, row);
    return row;
  });
  return tx();
}

function supersede(db: DB, row: { id: number; campaign_id: number; entity_id: string | null; field: string }) {
  db.prepare(
    `UPDATE campaign_state SET status = 'superseded' WHERE campaign_id = ? AND field = ? AND status = 'active' AND id != ?
       AND ((entity_id IS NULL AND ? IS NULL) OR entity_id = ?)`,
  ).run(row.campaign_id, row.field, row.id, row.entity_id, row.entity_id);
}

export function decideState(db: DB, id: number, accept: boolean) {
  const row = campaignState.get(db, id) as { id: number; campaign_id: number; entity_id: string | null; field: string; status: string };
  if (row.status !== 'proposed') throw badRequest('Only proposed changes can be accepted or rejected');
  const tx = db.transaction(() => {
    campaignState.update(db, id, { status: accept ? 'active' : 'rejected' });
    if (accept) supersede(db, row);
  });
  tx();
  return campaignState.get(db, id);
}

export function stateForEntity(db: DB, entityId: string) {
  return db
    .prepare(
      `SELECT s.*, c.title AS campaign_title FROM campaign_state s JOIN campaigns c ON c.id = s.campaign_id
       WHERE s.entity_id = ? AND s.status IN ('active','proposed') ORDER BY s.id DESC`,
    )
    .all(entityId);
}

/** Ask for a campaign development to become world canon. Nothing changes until the DM approves. */
/** The campaign changes already proposed as world canon and still waiting in Canon Review. */
function pendingPromotions(db: DB): Set<number> {
  const rows = db.prepare(`SELECT json_extract(payload, '$.stateId') AS sid FROM proposals WHERE kind = 'campaign_promotion' AND status = 'pending'`).all() as { sid: number | null }[];
  return new Set(rows.filter((r) => r.sid != null).map((r) => Number(r.sid)));
}

/** Campaign changes as the pages show them: with the record's name, and whether one is waiting in Canon Review. */
export function listCampaignState(db: DB, where: Record<string, string | number | null>) {
  const rows = campaignState.list(db, where) as { id: number; entity_id: string | null }[];
  const pending = pendingPromotions(db);
  const nameOf = db.prepare('SELECT name FROM entities WHERE id = ?');
  return rows.map((r) => ({
    ...r,
    entity_name: r.entity_id ? ((nameOf.get(r.entity_id) as { name: string } | undefined)?.name ?? null) : null,
    awaiting_canon: pending.has(r.id),
  }));
}

export function proposePromotion(db: DB, stateId: number, reason: string) {
  const s = campaignState.get(db, stateId) as { id: number; campaign_id: number; entity_id: string | null; field: string; value: string; note: string };
  if (!s.entity_id) throw badRequest('Only changes attached to a record can be promoted to canon');
  if (pendingPromotions(db).has(s.id)) throw badRequest('This change is already waiting for your approval in Canon Review.');
  const c = campaigns.get(db, s.campaign_id) as { title: string };
  const res = db
    .prepare(`INSERT INTO proposals (kind, entity_id, campaign_id, title, payload, reason) VALUES ('campaign_promotion', ?, ?, ?, ?, ?)`)
    .run(s.entity_id, s.campaign_id, `${s.field} → ${s.value}`, JSON.stringify({ stateId: s.id, field: s.field, value: s.value, note: s.note, campaign: c.title }), reason);
  return Number(res.lastInsertRowid);
}

// ---------- Faction plans ----------
export const factionPlans = makeCrud({
  table: 'faction_plans',
  schema: z.object({
    campaign_id: z.number().int().nullable().optional(),
    faction_id: z.string().min(1).max(40),
    title: z.string().trim().min(1).max(300),
    goal: zText(50000).default(''),
    deadline: z.string().max(300).default(''),
    progress: z.number().int().min(0).max(100).default(0),
    segments: z.number().int().min(1).max(100).default(6),
    status: z.enum(['active', 'paused', 'succeeded', 'failed', 'abandoned']).default('active'),
    attitude: z.string().max(300).default(''),
    notes: zText().default(''),
  }),
  orderBy: "status != 'active', updated_at DESC",
});

/** Advancing a plan is always an explicit DM action and is logged in the campaign state. */
export function advancePlan(db: DB, id: number, delta: number, reason: string) {
  const p = factionPlans.get(db, id) as { progress: number; segments: number; campaign_id: number | null; faction_id: string; title: string };
  const progress = Math.max(0, Math.min(p.segments, p.progress + delta));
  const updated = factionPlans.update(db, id, { progress });
  if (p.campaign_id) {
    campaignState.create(db, {
      campaign_id: p.campaign_id,
      entity_id: p.faction_id,
      field: `Plan: ${p.title}`,
      value: `${progress}/${p.segments}`,
      note: reason,
      status: 'active',
    });
  }
  return updated;
}

// ---------- Encounters ----------
export const encounters = makeCrud({
  table: 'encounters',
  schema: z.object({
    campaign_id: z.number().int().nullable().optional(),
    session_id: z.number().int().nullable().optional(),
    title: z.string().trim().min(1).max(300),
    notes: zText().default(''),
    /** Where it happens (a place), so it shows on the map. */
    location_id: zId,
    round: z.number().int().min(0).default(0),
    turn_index: z.number().int().min(0).default(0),
    status: z.enum(['prepared', 'running', 'finished']).default('prepared'),
    combatants: z
      .array(
        z.object({
          id: z.string().max(40),
          name: z.string().max(200),
          initiative: z.number().int().nullable(),
          initiativeBonus: z.number().int().default(0),
          hp: z.number().int(),
          maxHp: z.number().int(),
          tempHp: z.number().int().default(0),
          ac: z.number().int().nullable(),
          conditions: z.array(z.string().max(100)).default([]),
          concentration: z.string().max(200).nullable().default(null),
          isPC: z.boolean().default(false),
          hidden: z.boolean().default(false),
          entityId: z.string().max(40).nullable().default(null),
          /** A creature from the GM's books ("book:xmm:goblin-warrior"), for its stat block. GM only. */
          statblockId: z.string().max(120).nullable().default(null),
          /** What players call it, on their phones (a monster's real name stays with the GM). */
          playerName: z.string().max(200).default(''),
          notes: z.string().max(5000).default(''),
          defeated: z.boolean().default(false),
          /** A party member's character (its hit points are the sheet's), a group rolled for together, its XP. */
          characterId: z.number().int().nullable().optional(),
          group: z.string().max(40).nullable().optional(),
          xp: z.number().int().min(0).max(1_000_000).nullable().optional(),
          /** Things that end by themselves, and things that run out (shared/play.ts). */
          effects: z.array(z.object({ id: z.string().max(40), name: z.string().max(100), endRound: z.number().int().min(0).max(100000), anchor: z.string().max(40).nullable() })).max(30).optional(),
          counters: z
            .array(z.object({ name: z.string().max(100), max: z.number().int().min(0).max(999), used: z.number().int().min(0).max(999), eachTurn: z.boolean().optional(), recharge: z.number().int().min(2).max(6).nullable().optional() }))
            .max(30)
            .optional(),
        }),
      )
      .max(200)
      .default([]),
  }),
  jsonColumns: ['combatants'],
  orderBy: 'updated_at DESC',
});

/**
 * The campaign's quick fight (the sidebar's "Quick initiative", 1.1.19, live-17 and nav-10): the one already there, or a
 * new one. One call, so a page whose list is out of date can no longer make a second; never without a campaign.
 */
export function quickEncounter(db: DB, campaignId: number) {
  campaigns.get(db, campaignId);
  const found = db.prepare('SELECT id FROM encounters WHERE campaign_id = ? AND title = ? ORDER BY updated_at DESC, id DESC LIMIT 1').get(campaignId, QUICK_ENCOUNTER_TITLE) as { id: number } | undefined;
  return found ? encounters.get(db, found.id) : encounters.create(db, { campaign_id: campaignId, title: QUICK_ENCOUNTER_TITLE });
}

// ---------- Notes, random tables, dice ----------
export const notes = makeCrud({
  table: 'notes',
  schema: z.object({
    campaign_id: z.number().int().nullable().optional(),
    title: z.string().max(300).default('Untitled note'),
    body: zText(2_000_000).default(''),
    pinned: z.boolean().default(false),
  }),
  boolColumns: ['pinned'],
  orderBy: 'pinned DESC, updated_at DESC',
  onChange: (db, r) => indexAux(db, 'note', r.id as number, r.title as string, r.body as string),
  onDelete: (db, id) => removeAux(db, 'note', id),
});

export const randomTables = makeCrud({
  table: 'random_tables',
  schema: z.object({
    name: z.string().trim().min(1).max(300),
    die: z.string().max(50).default(''),
    entries: z.array(z.object({ weight: z.number().int().min(1).max(1000).default(1), text: z.string().max(5000) })).max(1000).default([]),
    source: z.string().max(1000).default('user'),
    /** The place it's for, the party levels it suits, what it's for, and whether the app made it. */
    region_id: z.string().max(40).nullable().optional(),
    level_min: z.number().int().min(1).max(20).nullable().optional(),
    level_max: z.number().int().min(1).max(20).nullable().optional(),
    kind: z.enum(['encounter', 'treasure', 'other']).default('other'),
    auto: z.boolean().default(false),
  }),
  jsonColumns: ['entries'],
  boolColumns: ['auto'],
  orderBy: 'name',
  // A table given only a source ("… (REG-001)") and a name ("… levels 1 to 4") gets its region, band and kind from them.
  onChange: (db, r) => {
    const region = r.region_id ?? /\(([A-Z]{2,5}-[\w-]+)\)/.exec(String(r.source ?? ''))?.[1] ?? null;
    const m = r.level_min == null ? /levels?\s+(\d+)\s*(?:to|-|–)\s*(\d+)/i.exec(String(r.name)) : null;
    const kind = r.kind !== 'other' ? r.kind : /^Encounters/i.test(String(r.name)) ? 'encounter' : /^Treasure/i.test(String(r.name)) ? 'treasure' : 'other';
    if (region !== r.region_id || m || kind !== r.kind)
      db.prepare('UPDATE random_tables SET region_id = ?, level_min = COALESCE(?, level_min), level_max = COALESCE(?, level_max), kind = ? WHERE id = ?').run(
        region,
        m ? Number(m[1]) : null,
        m ? Number(m[2]) : null,
        kind,
        r.id,
      );
  },
});

export function rollTable(db: DB, id: number, rng: () => number = Math.random) {
  const t = randomTables.get(db, id) as { name: string; entries: { weight: number; text: string }[] };
  if (!t.entries.length) throw badRequest('This table has no entries');
  const total = t.entries.reduce((a, e) => a + e.weight, 0);
  let r = Math.floor(rng() * total);
  for (const e of t.entries) {
    if (r < e.weight) return { table: t.name, result: e.text };
    r -= e.weight;
  }
  return { table: t.name, result: t.entries[t.entries.length - 1].text };
}

// ---------- Overview ----------
export function campaignOverview(db: DB, id: number) {
  const c = campaigns.get(db, id);
  return {
    campaign: c,
    characters: characters.list(db, { campaign_id: id }),
    quests: quests.list(db, { campaign_id: id }),
    sessions: sessions.list(db, { campaign_id: id }),
    adventures: adventures.list(db, { campaign_id: id }),
    plans: factionPlans.list(db, { campaign_id: id }),
    state: listCampaignState(db, { campaign_id: id }),
    encounters: encounters.list(db, { campaign_id: id }),
  };
}

/**
 * Delete a campaign and everything that is its own (1.1.21, UX review campaign-6): its characters, sessions and their
 * logs, quests, adventures and their scenes, encounters, notes, handouts, treasure, changes to the world, and its undo
 * steps. The world's records are not touched (a campaign never changes them directly). The tables that point at a
 * campaign without a foreign key (or, for adventures, keep the row with no campaign) are cleared here; the rest go by
 * their ON DELETE CASCADE. Search forgets what it had of them.
 */
export function deleteCampaign(db: DB, id: number) {
  campaigns.get(db, id);
  const wasActive = getActiveCampaignId(db) === id;
  db.transaction(() => {
    const ids = (sql: string) => (db.prepare(sql).all(id) as { id: number }[]).map((r) => r.id);
    const gone: [string, number[]][] = [
      ['session', ids('SELECT id FROM sessions WHERE campaign_id = ?')],
      ['quest', ids('SELECT id FROM quests WHERE campaign_id = ?')],
      ['adventure', ids('SELECT id FROM adventures WHERE campaign_id = ?')],
      ['note', ids('SELECT id FROM notes WHERE campaign_id = ?')],
    ];
    for (const p of db.prepare('SELECT entity_id FROM profiles WHERE campaign_id = ?').all(id) as { entity_id: string }[]) removeAux(db, 'profile', `${p.entity_id}:${id}`);
    for (const [kind, list] of gone) for (const ref of list) removeAux(db, kind, ref);
    // Adventures would otherwise stay with no campaign, as if they were the library's own.
    db.prepare('DELETE FROM adventures WHERE campaign_id = ?').run(id);
    for (const t of ['notes', 'proposals', 'profiles', 'rumour_heard', 'secret_progress', 'clue_found', 'undo_actions']) db.prepare(`DELETE FROM ${t} WHERE campaign_id = ?`).run(id);
    db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
    // The active campaign gone: the one worked on most lately becomes active, else none.
    if (wasActive) setActiveCampaign(db, (db.prepare('SELECT id FROM campaigns ORDER BY updated_at DESC LIMIT 1').get() as { id: number } | undefined)?.id ?? null);
  })();
}

export function getActiveCampaignId(db: DB): number | null {
  const s = db.prepare(`SELECT value FROM settings WHERE key = 'active_campaign_id'`).get() as { value: string } | undefined;
  if (!s) return null;
  const id = Number(s.value);
  return db.prepare('SELECT 1 FROM campaigns WHERE id = ?').get(id) ? id : null;
}

export function setActiveCampaign(db: DB, id: number | null) {
  if (id == null) db.prepare(`DELETE FROM settings WHERE key = 'active_campaign_id'`).run();
  else {
    campaigns.get(db, id);
    db.prepare(`INSERT INTO settings (key, value) VALUES ('active_campaign_id', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(String(id));
  }
}

// ---------- Proposals / canon review ----------
export function listProposals(db: DB, status = 'pending') {
  type Row = { id: number; kind: string; entity_id: string | null; campaign_id: number | null; title: string; payload: string; reason: string; status: string; entity_name: string | null; created_at: string };
  return (db.prepare('SELECT p.*, e.name AS entity_name FROM proposals p LEFT JOIN entities e ON e.id = p.entity_id WHERE p.status = ? ORDER BY p.id DESC').all(status) as Row[]).map(
    (p) => ({ ...p, payload: parseJson<Record<string, unknown>>(p.payload, {}) }),
  );
}

export function decideProposal(db: DB, id: number, decision: 'approved' | 'rejected' | 'revise', note: string) {
  const p = db.prepare('SELECT * FROM proposals WHERE id = ?').get(id) as
    | { id: number; kind: string; entity_id: string | null; payload: string; status: string; title: string }
    | undefined;
  if (!p) throw notFound('Proposal');
  if (p.status !== 'pending' && p.status !== 'revise') throw badRequest('This proposal has already been decided');
  const tx = db.transaction(() => {
    if (decision === 'approved' && p.entity_id) {
      const payload = parseJson<Record<string, string | number>>(p.payload, {});
      if (p.kind === 'new_entity') {
        const e = getEntity(db, p.entity_id);
        updateEntity(
          db,
          p.entity_id,
          {
            canon_status: 'CANON',
            canon_flags: e.canon_flags.filter((f) => f !== 'PROPOSED').concat(e.canon_flags.includes('CANON') ? [] : ['CANON']),
            tags: e.tags.filter((t) => t !== 'status/proposed').concat(e.tags.includes('status/canon') ? [] : ['status/canon']),
            reason: `Approved as canon in Canon Review. ${note}`.trim(),
          },
          'canon-approval',
        );
      } else if (p.kind === 'campaign_promotion') {
        const e = getEntity(db, p.entity_id);
        const field = String(payload.field);
        const fields = e.fields.filter(([k]) => k !== field);
        fields.push([field, String(payload.value)]);
        updateEntity(
          db,
          p.entity_id,
          { fields, reason: `Promoted from campaign "${payload.campaign}" with the GM's approval. ${note}`.trim() },
          'canon-approval',
        );
        // The DM approved this change, so it becomes the reviewed baseline for this record.
        if (e.origin === 'import') acceptAsBaseline(db, p.entity_id, `Campaign promotion approved: ${p.title}`);
        if (payload.stateId) db.prepare(`UPDATE campaign_state SET status = 'promoted' WHERE id = ?`).run(payload.stateId);
      }
    }
    db.prepare('UPDATE proposals SET status = ?, decision_note = ?, decided_at = ? WHERE id = ?').run(decision, note, now(), id);
  });
  tx();
  return db.prepare('SELECT * FROM proposals WHERE id = ?').get(id);
}

/** Party members tied to a record (hometown or a tie), in one campaign or all. */
export function partyTiesFor(db: DB, entityId: string, campaignId?: number | null) {
  const rows = db
    .prepare(`SELECT id, campaign_id, name, kind, sheet FROM characters ${campaignId ? 'WHERE campaign_id = ?' : ''} ORDER BY name`)
    .all(...(campaignId ? [campaignId] : [])) as { id: number; campaign_id: number; name: string; kind: string; sheet: string }[];
  const out: { character_id: number; campaign_id: number; name: string; tie: string; note: string }[] = [];
  for (const r of rows) {
    let sheet: { hometown?: string | null; ties?: { entity_id: string; kind: string; note?: string }[] } = {};
    try {
      sheet = JSON.parse(r.sheet || '{}');
    } catch {
      sheet = {};
    }
    if (sheet.hometown === entityId) out.push({ character_id: r.id, campaign_id: r.campaign_id, name: r.name, tie: 'Hometown', note: '' });
    for (const t of sheet.ties ?? []) if (t.entity_id === entityId) out.push({ character_id: r.id, campaign_id: r.campaign_id, name: r.name, tie: t.kind, note: t.note ?? '' });
  }
  return out;
}
