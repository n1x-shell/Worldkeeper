import type { CalendarDef } from '../../../shared/calendar';
import type { Sheet } from '@shared/sheet';
import type { RealmInfo } from '@shared/realms';
import type { RecordTypeDef } from '@shared/recordTypes';
import { useEffect, useState } from 'react';

/**
 * Where the player view gets its data.
 *  - apiSource: the live player API (/api/player/*), used inside the app and by the LAN player server.
 *  - staticSource: one published snapshot file, used by the static handbook on GitHub Pages.
 * Both only ever see the server's player-safe projection.
 */

export interface PEntity {
  id: string;
  name: string;
  type: string;
  realm: string;
  typeLabel: string;
  realmLabel: string;
  /** Every continent it belongs to (older handbooks don't have this). */
  realms?: string[];
  bloom?: boolean;
  summary: string;
  facts?: string[];
  sections?: { heading: string; content: string }[];
  /** Its pictures the GM shows players, the record's own first (v0.9.3). */
  images?: { file: string; caption: string }[];
}
export interface PMap {
  id: number;
  name: string;
  image_file: string | null;
  width: number;
  height: number;
  parent_map_id: number | null;
  markers: { id: number; label: string; x: number; y: number; entity_id: string | null; child_map_id: number | null }[];
  shapes: { id: number; kind: string; label: string; color: string; points: [number, number][]; entity_id?: string | null }[];
  /** Fog of war and the party's trail, sent only while the active campaign has a live session. */
  exploration?: { discovered: string[]; trail: { x: number; y: number; label: string }[] } | null;
}
/** One line of the players' timeline: a history row revealed to them, a session they played, or an event they were shown. */
export type PTimelineEntry =
  | { kind: 'history'; id: number; when: string; year: number | null; day: number | null; text: string }
  | { kind: 'session'; id: number; when: string; year: number; day: number | null; number: number; title: string; recap: boolean }
  | { kind: 'event'; id: number; when: string; year: number; day: number; title: string };
export interface PCampaign {
  id: number;
  title: string;
  current_date: string;
  quests: { id: number; title: string; status: string; description: string }[];
  recaps: { id: number; number: number; title: string; played_on: string; recap: string }[];
  /** The campaign's story among the world's history, by in-world date (v0.7). */
  timeline?: PTimelineEntry[];
  /** The campaign's date and what's coming (festivals, and events the GM shares). */
  calendar?: {
    def: CalendarDef;
    date: { year: number; day: number };
    coming: { kind: string; title: string; notes: string; where: string | null; inDays: number; date: { year: number; day: number } }[];
  };
  /** Regions the party knows, and what it has seen and heard there. */
  regions?: { id: string; name: string; discovered: string[]; lastVisit: { place: string | null; session: number | null } | null; heard: string[] }[];
  /** Handouts the GM has given the players, newest first. */
  handouts?: { id: number; title: string; body: string; image_file: string | null; pushed_at: string }[];
  /** What the party carries or has stored. */
  treasure?: {
    id: number;
    name: string;
    kind: string;
    quantity: number;
    value_gp: number;
    rarity: string;
    entity_id: string | null;
    holder: string;
    status: string;
    found_at: string;
    fades: boolean;
    anchored: boolean;
  }[];
  /** Omens of something coming: one for each stage the GM has reached. */
  omens?: { omen: string; rumours: string[] }[];
  /** The party's standing with factions (only ones the GM shares), and what its ranks bring. */
  standing?: {
    faction_id: string;
    name: string;
    renown: number;
    rank: string;
    next: { name: string; at: number } | null;
    ladder?: string[];
    neutral?: string;
    earned: { rank: string; text: string }[];
  }[];
}
/** A tie in the faction web: allied or opposed. */
export interface PTie {
  a: string;
  b: string;
  aName: string;
  bName: string;
  kind: 'allied' | 'opposed';
  aRealm: string;
  bRealm: string;
}
export interface PlayerSnapshot {
  app: string;
  appName?: string;
  generated_at: string;
  entities: PEntity[];
  maps: PMap[];
  campaigns: PCampaign[];
  factionWeb?: PTie[];
  realms?: RealmInfo[];
  types?: RecordTypeDef[];
  /** False when the GM turned the built-in SRD rules off. */
  rulesSrd?: boolean;
  /** Openly licensed rules the GM publishes, to join the SRD in the builder. */
  openRules?: { kind: string; name: string; cls: string; data: Record<string, unknown>; source: string }[];
  /** The modules on (v0.4.4 on). */
  modules?: string[];
  /** Before modules: the setting's "campaign mechanics". */
  mechanics?: Record<string, boolean>;
}

/** During a live session: the running fight's turn order (no monster numbers) and the newest handout. */
export interface PLive {
  live: boolean;
  fight?: { round: number; order: { name: string; pc: boolean; current: boolean; hp: { hp: number; max: number } | null }[] } | null;
  latest_handout?: { id: number; title: string } | null;
  /** The table's newest rolls (never the GM's behind the screen), newest first. */
  rolls?: PRoll[];
}
/** What the table display shows (the GM's choice, as players may see it). */
export type PDisplay =
  | { kind: 'title'; title: string; date: string }
  | { kind: 'map'; map_id: number; title: string; nofog?: boolean }
  | { kind: 'handout'; title: string; body: string; image_file: string | null }
  | { kind: 'picture'; title: string; caption: string; file: string };
/** A roll in the table's log. */
export interface PRoll {
  id: number;
  who: string;
  label: string;
  expression: string;
  mode: 'normal' | 'adv' | 'dis';
  total: number;
  detail: string;
  created_at: string;
}

export interface PlayerSource {
  info(): Promise<{
    appName: string;
    publishedAt?: string;
    /** On a campaign's own handbook address (/player/c/<code>): which campaign it is. */
    campaign?: { id: number; title: string };
    realms?: RealmInfo[];
    types?: RecordTypeDef[];
    rulesSrd?: boolean;
    openRules?: PlayerSnapshot['openRules'];
    modules?: string[];
    mechanics?: Record<string, boolean>;
  }>;
  entities(): Promise<PEntity[]>;
  entity(id: string): Promise<PEntity | null>;
  search(q: string): Promise<PEntity[]>;
  maps(): Promise<PMap[]>;
  campaigns(): Promise<PCampaign[]>;
  factionWeb(): Promise<PTie[]>;
  imageUrl(file: string): string;
  /** Only in the app (not the published handbook): the live session feed. */
  live?(): Promise<PLive>;
  /** Only on the GM's servers: what the table display shows. */
  display?(): Promise<PDisplay>;
  /** Only on the GM's servers: the address that says when something changed (see changes.ts). */
  changes?: string;
  /** Only on the table server: a character's own page, by its private code. */
  myPage?(code: string): Promise<PCharacterPage | null>;
  saveMyPage?(
    code: string,
    patch: Partial<Pick<PCharacterPage, 'true_name' | 'memories' | 'known_by' | 'notes'>> & { character?: Partial<Pick<PCharacterPage, 'name' | 'species' | 'class_name' | 'sheet' | 'sheet_at'>> & { sheet_patch?: import('../../../shared/sheetDiff').SheetDiff } },
  ): Promise<PCharacterPage>;
  /** A roll from the character's sheet: the server rolls it and the table sees it. */
  rollMine?(code: string, ask: { label: string; expression: string; mode: 'normal' | 'adv' | 'dis' }): Promise<PRoll>;
  /** The character's change log, without the GM's own notes. */
  myLog?(code: string): Promise<import('./sheet/LogTab').LogEntry[]>;
  /** Save a new portrait (a small data URL), or remove it (null). */
  myPortrait?(code: string, image: string | null): Promise<PCharacterPage>;
  /** Only in the GM's own app (never the table server or the handbook): the campaigns a new character can join. */
  gmCampaigns?(): Promise<{ campaigns: { id: number; title: string }[]; active: number | null } | null>;
  /**
   * Only in the GM's own app: add a character to a campaign's Party and Characters, or fill in one already there
   * (`into`: a blank sheet from the first-run wizard, firstrun-8). Returns the character's id.
   */
  gmSaveCharacter?(campaignId: number, c: { name: string; species: string; class_name: string; level: number; sheet: Record<string, unknown> }, portrait?: string, into?: number): Promise<number>;
  /** Only in the GM's own app: a character of the party, for the builder to fill in. */
  gmCharacter?(id: number): Promise<{ id: number; campaign_id: number; name: string; level: number; class_name: string } | null>;
}

/** A character's own page: memories, true name, who knows it, and Thinning (set by the GM). */
export interface PCharacterPage {
  /** Their campaign's handbook code (/player/c/<code>), when the table server gives it. */
  handbook?: string | null;
  name: string;
  species: string;
  class_name: string;
  level: number;
  true_name: string;
  memories: { id?: number; text: string; struck: boolean }[];
  known_by: string[];
  thinning: number;
  shardscarred: boolean;
  notes: string;
  updated_at: string;
  /** The character's D&D 2024 sheet (without the GM's own notes). */
  sheet: Sheet;
  /** When the sheet was last changed, by anyone (the GM's awards included). */
  sheet_at?: string;
}

/** The table couldn't be reached at all (closed, or the wifi dropped), as against the server saying no. */
export class LostTable extends Error {
  constructor(what: string) {
    super(`${what}: can't reach the table.`);
    this.name = 'LostTable';
  }
}

/** fetch, but a request that never reached the table says so in plain words (`what`: "Not saved", "Couldn't roll"). */
export async function reach(what: string, url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new LostTable(what);
  }
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Request failed (${r.status})`);
  return (await r.json()) as T;
}

/**
 * The player API under a prefix: /api/player (the active campaign) or /api/player/c/<code> (one campaign's own
 * handbook address, docs/LIBRARIES_PLAN.md §2.3). Pictures always come from /api/player/uploads.
 */
export function makeApiSource(api = '/api/player'): PlayerSource {
  return {
    info: () => getJson(`${api}/info`),
    entities: () => getJson(`${api}/entities`),
    entity: async (id) => {
      const r = await fetch(`${api}/entities/${encodeURIComponent(id)}`);
      return r.ok ? ((await r.json()) as PEntity) : null;
    },
    search: (q) => getJson(`${api}/search?q=${encodeURIComponent(q)}`),
    maps: () => getJson(`${api}/maps`),
    campaigns: () => getJson(`${api}/campaigns`),
    factionWeb: () => getJson(`${api}/faction-web`),
    imageUrl: (file) => `/api/player/uploads/${encodeURIComponent(file)}`,
    live: () => getJson(`${api}/live`),
    display: () => getJson(`${api}/display`),
    changes: '/api/player/events',
    myPage: async (code) => {
      const r = await fetch(`${api}/me/${encodeURIComponent(code)}`);
      // Too many wrong codes from this device: the table says how long to wait (server/src/player/codeGuesses.ts).
      if (r.status === 429) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'Too many wrong codes from this device. Wait ten minutes.');
      return r.ok ? ((await r.json()) as PCharacterPage) : null;
    },
    saveMyPage: async (code, patch) => {
      const r = await reach('Not saved', `${api}/me/${encodeURIComponent(code)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      const body = (await r.json().catch(() => ({}))) as PCharacterPage & { error?: string };
      if (!r.ok) throw new Error(body.error ?? `Couldn't save (${r.status})`);
      return body;
    },
    rollMine: async (code, ask) => {
      const r = await reach("Couldn't roll", `${api}/me/${encodeURIComponent(code)}/roll`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ask) });
      const body = (await r.json().catch(() => ({}))) as PRoll & { error?: string };
      if (!r.ok) throw new Error(body.error ?? `Couldn't roll (${r.status})`);
      return body;
    },
    myLog: (code) => getJson(`${api}/me/${encodeURIComponent(code)}/log`),
    myPortrait: async (code, image) => {
      const r = await reach(
        'The portrait was not saved',
        `${api}/me/${encodeURIComponent(code)}/portrait`,
        image ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }) } : { method: 'DELETE' },
      );
      const body = (await r.json().catch(() => ({}))) as PCharacterPage & { error?: string };
      if (!r.ok) throw new Error(body.error ?? `Couldn't save the portrait (${r.status})`);
      return body;
    },
  };
}

/** The API path for the handbook at the current address: a campaign's own (/player/c/<code>), or the plain one. */
export function playerApiBase(path = typeof location === 'undefined' ? '' : location.pathname): string {
  const m = /^\/player\/c\/([A-Za-z0-9]+)(\/|$)/.exec(path);
  return m ? `/api/player/c/${m[1]}` : '/api/player';
}

export const apiSource: PlayerSource = {
  ...makeApiSource('/api/player'),
  // The table server runs in player mode, where the GM's routes don't exist: these are for the GM's app only.
  gmCampaigns: async () => {
    const h = await getJson<{ mode?: string }>('/api/health').catch(() => null);
    if (h?.mode !== 'dm') return null;
    const [campaigns, active] = await Promise.all([getJson<{ id: number; title: string }[]>('/api/campaigns'), getJson<{ id: number | null }>('/api/campaigns/active')]);
    return { campaigns: campaigns.map((c) => ({ id: c.id, title: c.title })), active: active.id };
  },
  gmSaveCharacter: async (campaignId, c, portrait, into) => {
    const send = async <T>(url: string, method: string, body: unknown) => {
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const out = (await r.json().catch(() => ({}))) as T & { error?: string };
      if (!r.ok) throw new Error(out.error ?? `Couldn't save (${r.status})`);
      return out;
    };
    // Filling in a sheet replaces what is on it; who plays it, its status, the GM's notes and its page are kept.
    const made = into ? await send<{ id: number }>('/api/characters/' + into, 'PATCH', c) : await send<{ id: number }>('/api/characters', 'POST', { campaign_id: campaignId, kind: 'pc', ...c });
    if (portrait) await send('/api/characters/' + made.id + '/portrait', 'POST', { image: portrait });
    return made.id;
  },
  gmCharacter: async (id) => {
    const h = await getJson<{ mode?: string }>('/api/health').catch(() => null);
    if (h?.mode !== 'dm') return null;
    const c = await getJson<{ id: number; campaign_id: number; name: string; level: number; class_name: string }>('/api/characters/' + id).catch(() => null);
    return c && { id: c.id, campaign_id: c.campaign_id, name: c.name, level: c.level, class_name: c.class_name };
  },
};

export function staticSource(snapshotUrl: string, uploadsBase: string): PlayerSource {
  let loaded: Promise<PlayerSnapshot> | null = null;
  const snap = () => (loaded ??= getJson<PlayerSnapshot>(snapshotUrl));
  return {
    info: async () => {
      const s = await snap();
      return {
        appName: s.appName ?? 'The Worldkeeper',
        publishedAt: s.generated_at,
        realms: s.realms,
        types: s.types,
        rulesSrd: s.rulesSrd !== false,
        openRules: s.openRules,
        modules: s.modules,
        mechanics: s.mechanics,
      };
    },
    entities: async () => (await snap()).entities,
    entity: async (id) => (await snap()).entities.find((e) => e.id === id) ?? null,
    search: async (q) => {
      const n = q.trim().toLowerCase();
      if (!n) return [];
      return (await snap()).entities.filter((e) => [e.name, e.summary, ...(e.facts ?? []), ...(e.sections ?? []).map((s) => `${s.heading} ${s.content}`)].join('\n').toLowerCase().includes(n));
    },
    maps: async () => (await snap()).maps,
    campaigns: async () => (await snap()).campaigns,
    factionWeb: async () => (await snap()).factionWeb ?? [],
    imageUrl: (file) => `${uploadsBase}${encodeURIComponent(file)}`,
  };
}

/** Load something from the player source; re-runs when `key` changes. */
export function usePlayerData<T>(load: () => Promise<T>, key: string): { data: T | undefined; error: Error | null } {
  const [state, setState] = useState<{ data: T | undefined; error: Error | null; key: string | null }>({ data: undefined, error: null, key: null });
  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setState({ data, error: null, key }),
      (error: Error) => live && setState({ data: undefined, error, key }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? { data: state.data, error: state.error } : { data: undefined, error: null };
}
