/**
 * A world map, drawn (1.1.0): the app draws a sheet in the manner of an old engraving, to take away as a picture or to
 * make a map in the Atlas. Its parts are called what the GM calls them and can be the GM's records (1.1.1); it is
 * changed by hand (1.1.2) and has landmarks put on it (1.1.3). The maker itself is the WorldMapStudio component, which
 * the page for trying it in a browser also is; this page gives it the records and the Atlas.
 *
 * It opens on the map of Oros, drawn by the maker's own means (1.1.4), unless a map was being drawn on this device or
 * one is opened from the Atlas. In a library without the Oros worldbook it opens instead on a world made for the GM,
 * with their world's name for its title (1.1.27, firstrun-4): not somebody else's world, already drawn and named.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpLeft, FilePlus2, Globe2, LayoutGrid, Map as MapIcon, PenLine, Save, Wand2, ZoomIn } from 'lucide-react';
import {
  AMOUNTS,
  LAYOUTS,
  MOST_HAND_TOWNS,
  MOST_LANDMARKS,
  MOST_REALMS,
  MOST_TOWNS,
  NAME_LENGTH,
  NAME_MANNERS,
  NEW_WORLD,
  NO_NAMES,
  OROS_WORLD,
  CLOSER_TIMES,
  closerSheet,
  fillNames,
  fromChoices,
  makeWorld,
  planOfTown,
  roomFor,
  soundChanges,
  soundView,
  unrecorded,
  type Amount,
  type CloserAbout,
  type KeptWorld,
  type Layout,
  type Unrecorded,
  type WorldMap,
  type WorldLinks,
  type WorldNames,
  type WorldRecords,
  type WorldSettings,
} from '@shared/world/index';
import { api } from '../lib/api';
import { useAppState } from '../lib/store';
import { toPng } from '../lib/planPicture';
import { saveFile } from '../lib/saveFile';
import { EntityPicker } from '../components/EntityPicker';
import { WorldMapStudio } from '../components/WorldMapStudio';
import { Field, Loading, PageHeader, ask, askChoice, askText, toast } from '../components/ui';
import { usePacks } from '../lib/packs';
import { askToLeave, useLeaveGuard } from '../lib/leaveGuard';
import type { Entity } from '../lib/types';
import type { PlanSettings } from '@shared/plan/index';

const KEY = 'wk.world.map';
/** The larger maps left for a part drawn closer (1.1.7), the last left first: each as it stood, and the Atlas map it was. */
const OVER = 'wk.world.map.over';

/** A map kept in the Atlas, as changed on this device and not kept again (1.1.16): one for each map, by its number. */
const keptKey = (id: number) => `wk.world.map.at.${id}`;
/** The name a new map begins with, which is no name to tell it by in the Atlas. */
const FIRST_TITLE = 'The World';

/** The changes to a kept map remembered on this device, if there are any and they make sense. */
function rememberedOf(id: number): KeptWorld | null {
  try {
    const raw = localStorage.getItem(keptKey(id));
    return raw ? sound(JSON.parse(raw) as Partial<KeptWorld>) : null;
  } catch {
    return null;
  }
}
/** The title of a drawing not kept in the Atlas, if one is remembered on this device. */
function looseTitle(): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sound(JSON.parse(raw) as Partial<KeptWorld>).title.trim() || 'the map without a title' : null;
  } catch {
    return null;
  }
}
/** "1 region and 3 towns": the parts with no record, counted by kind. */
function partsWord(parts: Unrecorded[]) {
  const words = (
    [
      ['region', 'region', 'regions'],
      ['town', 'town', 'towns'],
      ['landmark', 'landmark', 'landmarks'],
    ] as const
  )
    .map(([what, one, many]) => [parts.filter((p) => p.what === what).length, one, many] as const)
    .filter(([n]) => n > 0)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : (words[0] ?? '');
}

/** Whether a drawing not kept is remembered on this device. */
function anyRemembered(): boolean {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
/** What was being drawn last time on this device, if it still makes sense; otherwise the map of Oros. */
function remembered(): KeptWorld {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return OROS_WORLD;
    return sound(JSON.parse(raw) as Partial<KeptWorld>);
  } catch {
    return OROS_WORLD;
  }
}
/** A map read back from where it was remembered: every part of it as it was if it makes sense, and the usual if not. */
function sound(k: Partial<KeptWorld>): KeptWorld {
  const s = (k.settings ?? {}) as Partial<WorldSettings>;
  const amount = (v: unknown, or: Amount) => (AMOUNTS.includes(v as Amount) ? (v as Amount) : or);
  const whole = (v: unknown, low: number, high: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(low, Math.min(high, Math.round(v))) : or);
  const texts = (v: unknown, most: number) => (Array.isArray(v) ? v.slice(0, most).map((x) => (typeof x === 'string' ? x.slice(0, NAME_LENGTH) : '')) : []);
  const ids = (v: unknown, most: number) => (Array.isArray(v) ? v.slice(0, most).map((x) => (typeof x === 'string' && x.length <= 60 ? x : null)) : []);
  const names = (s.names ?? {}) as Partial<WorldNames>;
  const links = (k.links ?? {}) as Partial<WorldLinks>;
  // Changed by hand, it has the cities that were put on it, however many the choices said.
  const changes = soundChanges(s.changes);
  const view = soundView(s.view);
  const chief = changes?.towns.filter((t) => t.capital).length ?? 0;
  const towns = MOST_REALMS + MOST_HAND_TOWNS;
  return {
    ...(typeof k.under === 'number' && Number.isInteger(k.under) && k.under > 0 ? { under: k.under } : {}),
    ...(typeof k.of === 'string' && k.of.length <= 60 ? { of: k.of } : {}),
    settings: {
      seed: whole(s.seed, 1, 2147483647, NEW_WORLD.seed),
      layout: LAYOUTS.includes(s.layout as Layout) ? (s.layout as Layout) : NEW_WORLD.layout,
      sea: amount(s.sea, NEW_WORLD.sea),
      mountains: amount(s.mountains, NEW_WORLD.mountains),
      woods: amount(s.woods, NEW_WORLD.woods),
      realms: changes ? chief : whole(s.realms, 1, MOST_REALMS, NEW_WORLD.realms),
      towns: changes ? changes.towns.length - chief : whole(s.towns, 0, MOST_TOWNS, NEW_WORLD.towns),
      names: { lands: texts(names.lands, 3), realms: texts(names.realms, MOST_REALMS), towns: texts(names.towns, towns), sea: typeof names.sea === 'string' ? names.sea.slice(0, NAME_LENGTH) : '' },
      ...(s.fine === true ? { fine: true } : {}),
      ...(s.manner && NAME_MANNERS.includes(s.manner) ? { manner: s.manner } : {}),
      ...(view ? { view } : {}),
      ...(changes ? { changes } : {}),
    },
    title: typeof k.title === 'string' ? k.title.slice(0, 40) : 'The World',
    borders: k.borders !== false,
    roads: k.roads !== false,
    links: {
      lands: ids(links.lands, 3),
      realms: ids(links.realms, MOST_REALMS),
      towns: ids(links.towns, towns),
      sea: typeof links.sea === 'string' ? links.sea : null,
      ...(changes?.landmarks ? { landmarks: ids(links.landmarks, MOST_LANDMARKS) } : {}),
    },
  };
}
/** The larger maps left behind, read back: the last left first. */
function left(): { kept: KeptWorld; map: number | null }[] {
  try {
    const list = JSON.parse(localStorage.getItem(OVER) ?? '[]') as { kept?: Partial<KeptWorld>; map?: unknown }[];
    return Array.isArray(list) ? list.slice(0, 4).map((o) => ({ kept: sound(o.kept ?? {}), map: typeof o.map === 'number' && Number.isInteger(o.map) ? o.map : null })) : [];
  } catch {
    return [];
  }
}

export function WorldMapMaker() {
  const navigate = useNavigate();
  const { index, realms, recordTypes, reloadIndex } = useAppState();
  const [params, setParams] = useSearchParams();
  const mapId = /^\d+$/.test(params.get('map') ?? '') ? Number(params.get('map')) : null;
  const [kept, setKept] = useState<KeptWorld>(() => (mapId == null ? remembered() : OROS_WORLD));
  const [loaded, setLoaded] = useState(mapId == null);
  const [said, setSaid] = useState('');
  /** The map just kept, and what on it has no record and so no pin. */
  const [made, setMade] = useState<{ id: number; name: string; missing: Unrecorded[] } | null>(null);
  /** A kept map opened with changes from this device (1.1.16): the map as it is in the Atlas, to go back to. */
  const [offer, setOffer] = useState<KeptWorld | null>(null);
  /** A drawing not kept is on this device (1.1.16): the page opens on a choice, to go on with it or begin another. */
  // Coming back from a town's battle map (?resume=1, atlas-16) goes straight on with the drawing.
  const [choosing, setChoosing] = useState(() => (mapId == null && params.get('resume') !== '1' ? looseTitle() : null));
  useEffect(() => {
    if (params.get('resume') !== '1') return;
    const next = new URLSearchParams(params);
    next.delete('resume');
    setParams(next, { replace: true });
    // Once, as the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [startWith, setStartWith] = useState<'made' | 'bare' | 'oros'>();
  /**
   * Nothing remembered and no map opened: what to begin on waits for knowing whether the Oros worldbook is in the
   * library (firstrun-4). Without it, a world made for the GM, called by their world's name.
   */
  const packs = usePacks();
  const [fresh] = useState(() => mapId == null && !anyRemembered());
  const [decided, setDecided] = useState(!fresh);
  useEffect(() => {
    if (decided || !packs.loaded) return;
    if (!packs.has('worldkeeper')) {
      const own = realms.find((r) => r.kind === 'world' && !r.archived)?.name.trim();
      setKept({ ...OROS_WORLD, title: (own || FIRST_TITLE).slice(0, 40) });
      setStartWith('made');
    }
    setDecided(true);
    // Once, when the packs are known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packs.loaded, decided]);
  /** Which map in the Atlas the map in hand is, as far as its changes on this device go. */
  const keptAs = useRef<number | null>(mapId);
  /** How the maker draws a map, for keeping it from the header. */
  const drawerRef = useRef<((k: KeptWorld) => { svg: string; width: number; height: number }) | null>(null);
  const [scope, setScope] = useState('');
  // The way down (1.1.7): how many times closer a part is drawn, which sheet the page is on (a part drawn closer is a
  // new one, with nothing to undo), and what is being done.
  const [times, setTimes] = useState<number>(3);
  const [sheet, setSheet] = useState(0);
  const [busy, setBusy] = useState('');
  /** Whether the map has been changed since it was last kept in the Atlas: its pins there are then not changed from here. */
  const [dirty, setDirty] = useState(false);
  /** Set when the page goes to a map it already has in hand, so that the map is not fetched over it. */
  const stay = useRef(false);
  const { settings } = kept;

  // A map opened from the Atlas is the one kept there; otherwise the page picks up where it was left on this device.
  useEffect(() => {
    if (mapId == null) return;
    if (stay.current) {
      stay.current = false;
      return;
    }
    let live = true;
    api
      .get<{ kept: KeptWorld | null }>(`/api/maps/${mapId}/world`)
      .then((r) => {
        if (!live) return;
        setDirty(false);
        setOffer(null);
        if (r.kept) {
          // Changes made to it on this device and not kept are offered back (1.1.16).
          keptAs.current = mapId;
          const here = rememberedOf(mapId);
          if (here && JSON.stringify(here) !== JSON.stringify(sound(r.kept))) {
            setKept(here);
            setDirty(true);
            setOffer(r.kept);
          } else setKept(r.kept);
        } else setSaid('That map was not drawn here, so there is nothing of it to change. This is a new one.');
        if (!r.kept) setParams({}, { replace: true });
        setLoaded(true);
      })
      .catch((e: Error) => {
        if (!live) return;
        setSaid(e.message);
        setParams({}, { replace: true });
        setLoaded(true);
      });
    return () => {
      live = false;
    };
    // Only when the map asked for changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId]);
  useEffect(() => {
    if (mapId != null || !loaded) return;
    try {
      // The map of Oros untouched is what the page opens on anyway: only a map that differs is worth remembering.
      if (kept === OROS_WORLD) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      /* not remembered on this device */
    }
  }, [kept, mapId, loaded]);
  // A kept map's changes are remembered on this device until they are kept or thrown away (1.1.16), so that leaving the
  // page any way at all loses nothing.
  useEffect(() => {
    if (mapId == null || !loaded || keptAs.current !== mapId) return;
    try {
      if (dirty) localStorage.setItem(keptKey(mapId), JSON.stringify(kept));
      else localStorage.removeItem(keptKey(mapId));
    } catch {
      /* not remembered on this device */
    }
  }, [kept, dirty, mapId, loaded]);

  // The map of Oros says what its parts are called, not which records they are. Where this library has one record of a
  // part's name (as it does with the Oros worldbook added), the part is that record.
  useEffect(() => {
    if (kept !== OROS_WORLD || !loaded || mapId != null || !index.size) return;
    const byName = new Map<string, string | null>();
    for (const e of index.values()) {
      if (e.archived || e.redirect_to) continue;
      const key = e.name.trim().toLowerCase();
      byName.set(key, byName.has(key) ? null : e.id);
    }
    const one = (name: string | undefined) => (name ? (byName.get(name.trim().toLowerCase()) ?? null) : null);
    const n = kept.settings.names ?? NO_NAMES;
    const links: WorldLinks = {
      lands: n.lands.map(one),
      realms: n.realms.map(one),
      towns: n.towns.map(one),
      sea: one(n.sea),
      landmarks: (kept.settings.changes?.landmarks ?? []).map((l) => one(l.name)),
    };
    if ([...links.lands, ...links.realms, ...links.towns, links.sea, ...(links.landmarks ?? [])].some(Boolean)) setKept({ ...kept, links });
  }, [kept, loaded, mapId, index]);

  // ---- A world's records, to make a new map from ---------------------------------------------------------------------------
  const places = realms.filter((r) => !r.archived);
  const chosen = scope || places.find((r) => r.kind === 'world')?.id || places[0]?.id || '';
  const recordsOf = (root: string): WorldRecords => {
    const within = new Set([root]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const r of places)
        if (r.parent_id && within.has(r.parent_id) && !within.has(r.id)) {
          within.add(r.id);
          grew = true;
        }
    }
    const traits = new Map(recordTypes.map((t) => [t.key, t.traits]));
    const here = [...index.values()].filter((e) => !e.archived && !e.redirect_to && within.has(e.realm)).sort((a, b) => a.name.localeCompare(b.name));
    const regions = here.filter((e) => traits.get(e.type)?.regionLike && !traits.get(e.type)?.intro);
    const settled = recordTypes.some((t) => t.key === 'settlement');
    const cities = here.filter((e) => (settled ? e.type === 'settlement' : traits.get(e.type)?.place && !traits.get(e.type)?.regionLike));
    // Its lands are the continents in it; a continent on its own is its one land.
    const continents = places.filter((r) => r.kind === 'continent' && (r.id === root || within.has(r.id)));
    // The land a record is in: its own realm if that is one of the lands, or the nearest land above it.
    const landOf = (realm: string) => {
      for (let at: string | null | undefined = realm, steps = 0; at && steps < 12; steps++) {
        if (continents.some((c) => c.id === at)) return at;
        at = places.find((r) => r.id === at)?.parent_id;
      }
      return undefined;
    };
    return {
      lands: continents.map((r) => ({ id: r.intro_id && index.has(r.intro_id) ? r.intro_id : '', name: r.name, key: r.id })),
      realms: regions.map((e) => ({ id: e.id, name: e.name, under: landOf(e.realm) })),
      towns: cities.map((e) => ({ id: e.id, name: e.name, under: e.parent_id, land: landOf(e.realm) })),
    };
  };
  // The GM's own world, to begin a map from its records (firstrun-4): when it has places on record to draw.
  const hasPlaces = useMemo(() => [...index.values()].some((e) => !e.archived && !e.redirect_to && recordTypes.find((t) => t.key === e.type)?.traits?.place), [index, recordTypes]);
  const ownWorld = hasPlaces ? (places.find((r) => r.kind === 'world') ?? null) : null;
  const fill = (root = chosen) => {
    const records = recordsOf(root);
    if (!records.realms.length && !records.towns.length && !records.lands.length) {
      setSaid('That world has no regions or settlements on record yet.');
      return;
    }
    // A new world from the choices, with as many regions and towns as the records need, within what the choices make.
    const room = roomFor(records);
    // What the records do not name is named from the lists, to suit its ground.
    const base: WorldSettings = { ...fromChoices(settings), ...room, names: undefined, manner: settings.manner ?? 'land' };
    const given = fillNames(makeWorld(base), records);
    setKept((k) => ({ ...k, settings: { ...base, names: { ...given.names, sea: (k.settings.names ?? NO_NAMES).sea } }, links: { ...given.links, sea: k.links.sea } }));
    setMade(null);
    const used = [...given.links.lands, ...given.links.realms, ...given.links.towns].filter(Boolean).length;
    const over = records.realms.length - room.realms + Math.max(0, records.towns.length - room.realms - room.towns);
    setSaid(`A new map with ${used} of its records on it.${over > 0 ? ` ${over} more would not fit: add them by hand, where a sheet takes more.` : ''} Pick any of them to change it.`);
  };

  // ---- The way down (1.1.7): records made of the map's parts, a town's plan, and a part drawn closer --------------------------
  const run = async (what: string, fn: () => Promise<void>) => {
    setBusy(what);
    try {
      await fn();
    } catch (e) {
      toast((e as Error).message, 'danger');
    } finally {
      setBusy('');
    }
  };
  /** Which records its parts are, changed; and kept at once where the map is one in the Atlas, with its pins. */
  const relink = async (links: WorldLinks) => {
    setKept((k) => ({ ...k, links }));
    if (mapId != null && !dirty) await api.put(`/api/maps/${mapId}/world/links`, { links });
  };
  /** The kind of record each part becomes in this library: a settlement, a region, and a landmark (or the nearest it has). */
  const kinds = () => {
    const has = (key: string) => recordTypes.some((t) => t.key === key);
    const town = has('settlement') ? 'settlement' : (recordTypes.find((t) => t.traits?.place && !t.traits?.regionLike)?.key ?? null);
    return { town, region: recordTypes.find((t) => t.traits?.regionLike && !t.traits?.intro)?.key ?? null, landmark: has('landmark') ? 'landmark' : has('location') ? 'location' : town };
  };
  /**
   * Records made of parts of the map that have none: each called what the map calls it, with its terrain from the
   * ground it is on, for the GM only, and a city kept under its region's record. Returns the map's records as they
   * then are, and how many were made.
   */
  const record = async (parts: Unrecorded[]) => {
    const kind = kinds();
    const links: WorldLinks = { lands: [...kept.links.lands], realms: [...kept.links.realms], towns: [...kept.links.towns], sea: kept.links.sea, landmarks: [...(kept.links.landmarks ?? [])] };
    const put = (list: (string | null)[], i: number, id: string) => {
      while (list.length <= i) list.push(null);
      list[i] = id;
    };
    let made = 0;
    // What was made is tied to the map even if a later one is refused, so that no record is left made but not on it.
    try {
      for (const part of parts) {
        const type = part.what === 'region' ? kind.region : part.what === 'town' ? kind.town : kind.landmark;
        if (!type || !chosen) continue;
        const e = await api.post<Entity>('/api/entities', {
          name: part.name,
          type,
          realm: chosen,
          parent_id: part.what === 'town' && part.region >= 0 ? (links.realms[part.region] ?? null) : null,
          aliases: [],
          source_raw: 'DM entry (The Worldkeeper)',
          tags: [`realm/${chosen}`, 'vis/gm'],
          fields: part.terrain ? [['Terrain', part.terrain]] : [],
          body: '',
          notes: '',
        });
        put(part.what === 'region' ? links.realms : part.what === 'town' ? links.towns : links.landmarks!, part.i, e.id);
        made++;
      }
    } finally {
      if (made) {
        await relink(links);
        await reloadIndex();
      }
    }
    return { links, made };
  };
  /** The parts of a map with no record: whatever the page calls a record that is gone from the library is counted as having none. */
  const unrecordedOf = (k: KeptWorld) => {
    const there = (id: string | null | undefined) => (id && index.has(id) ? id : null);
    return unrecorded(makeWorld(k.settings), { ...k.links, realms: k.links.realms.map(there), towns: k.links.towns.map(there), landmarks: (k.links.landmarks ?? []).map(there) });
  };
  const recordAll = () =>
    run('records', async () => {
      const parts = unrecordedOf(kept);
      if (!parts.length) {
        setSaid('Every region, city and named landmark on this map is one of your records already.');
        return;
      }
      // Asked first (1.1.16): how many, of what, and where they go.
      const where = places.find((r) => r.id === chosen)?.name ?? 'this world';
      const n = parts.length;
      const sure = await ask({
        title: n === 1 ? 'Make a record?' : `Make ${n} records?`,
        body: `Make ${n === 1 ? 'a record' : `${n} records`} in ${where} (${partsWord(parts)}), for you only? Each is called what the map calls it.`,
        confirmLabel: n === 1 ? 'Make it' : `Make ${n} records`,
      });
      if (!sure) return;
      const { made } = await record(parts);
      const count = (what: Unrecorded['what'], one: string, many: string) => {
        const n = parts.filter((p) => p.what === what).length;
        return n ? [`${n} ${n === 1 ? one : many}`] : [];
      };
      setMade(null);
      setSaid(
        made
          ? `${made} ${made === 1 ? 'record' : 'records'} made (${[...count('region', 'region', 'regions'), ...count('town', 'city or town', 'cities and towns'), ...count('landmark', 'landmark', 'landmarks')].join(', ')}), for you only until you show them, each with its terrain from the ground it is on.${mapId == null ? ' Keep the map in the Atlas to pin them there.' : dirty ? ' Keep the changes in the Atlas to pin them there.' : ' Their pins are on the Atlas map.'}`
          : 'This library has no kind of record for a region or a settlement, so none were made.',
      );
    });
  /** A town's plan: made to suit where the town stands, if it has none yet; and the town made a record first, if it is not one. */
  const planOf = (i: number, map: WorldMap) =>
    run('plan', async () => {
      let id = kept.links.towns[i] ?? null;
      let madeNow = false;
      if (!id || !index.has(id)) {
        const part = unrecorded(map, { ...kept.links, towns: kept.links.towns.map((l, k) => (k === i ? null : l)) }).find((p) => p.what === 'town' && p.i === i);
        id = part ? ((await record([part])).links.towns[i] ?? null) : null;
        madeNow = !!id;
      }
      if (!id) throw new Error('This library has no kind of record for a town, so it has no battle map to keep.');
      const info = await api.get<{ saved: PlanSettings | null; suggested: PlanSettings }>(`/api/entities/${encodeURIComponent(id)}/plan`);
      const ask = planOfTown(map, i);
      if (!info.saved && ask) await api.put(`/api/entities/${encodeURIComponent(id)}/plan`, { ...info.suggested, ...ask });
      // It says so when the town was made a record to have it (atlas-16), and the battle map has a way back here.
      if (madeNow) toast(`${map.towns[i]?.name ?? 'The town'} is now a record (for you only), with this battle map.`, 'ok');
      void navigate(`/e/${id}/plan?from=world-map${mapId != null ? `&map=${mapId}` : ''}`);
    });
  /** A part drawn closer: a sheet of its own. The larger map is left as it stands, to come back to. */
  const closer = (about: CloserAbout) => {
    const next = closerSheet(kept, about, times, mapId ?? undefined);
    if (!next) {
      setSaid('This sheet is already as close as one is drawn.');
      return;
    }
    try {
      localStorage.setItem(OVER, JSON.stringify([{ kept, map: mapId }, ...left()].slice(0, 4)));
    } catch {
      /* not remembered on this device: the larger map is still in the Atlas, if it was kept there */
    }
    keptAs.current = null;
    setKept(next);
    setDirty(true);
    setMade(null);
    setOffer(null);
    setSheet((n) => n + 1);
    if (mapId != null) setParams({}, { replace: true });
    setSaid(
      `“${next.title}”, drawn ${next.settings.view && settings.view ? Math.round((next.settings.view.k / settings.view.k) * 10) / 10 : times} times closer, as a sheet of its own. Work on it as on any map. ${mapId != null ? 'Made a map in the Atlas, it is filed under the map it is a part of.' : 'To have it filed under the larger map in the Atlas, keep that one there first.'}`,
    );
  };
  const over = kept.settings.view ? left()[0] : undefined;
  const name = kept.title.trim() || 'this map';
  /** What would be lost on leaving, for the question asked then. */
  const what = mapId != null ? `the changes to “${name}”` : `“${name}” in the Atlas`;

  /**
   * Keep the map in the Atlas: a new one, or the changes to one there. A map called what another map in the Atlas is
   * called, or still called what every new map is, is given a name of its own first. False if the GM gave none.
   */
  const keep = async (): Promise<boolean> => {
    const draw = drawerRef.current;
    if (!draw) throw new Error('The sheet is still being drawn. Try again in a moment.');
    let k = kept;
    const maps = await api.get<{ id: number; name: string }[]>('/api/maps');
    for (;;) {
      const called = k.title.trim() || 'World map';
      const taken = maps.some((m) => m.id !== mapId && m.name.trim().toLowerCase() === called.toLowerCase());
      if (!taken && !(mapId == null && called === FIRST_TITLE)) break;
      const given = await askText({
        title: 'What is it called in the Atlas?',
        body: `${taken ? `There is a map called “${called}” in the Atlas already.` : `“${called}” is what every new map is called.`} Give this one a name of its own: it is written in the sheet’s frame too.`,
        label: 'Its name',
        confirmLabel: 'Keep in the Atlas',
      });
      if (given == null || !given.trim()) return false;
      k = { ...k, title: given.trim().slice(0, 40) };
      setKept(k);
    }
    const drawing = draw(k);
    const form = new FormData();
    form.append('world', JSON.stringify(k));
    if (mapId != null) form.append('map', String(mapId));
    const file = (k.title.trim() || 'World map').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    form.append('image', new File([await toPng(drawing.svg, drawing.width, drawing.height)], `${file}.png`, { type: 'image/png' }));
    const r = await api.post<{ map: { id: number; name: string }; updated: boolean; pins: number }>('/api/world-maps', form);
    keptAs.current = r.map.id;
    // The Atlas sidebar's list of maps reads again (a map renamed and kept again keeps the same address).
    window.dispatchEvent(new Event('wk-maps-changed'));
    setMade({ ...r.map, missing: unrecordedOf(k) });
    setDirty(false);
    setOffer(null);
    setSaid('');
    const pins = r.pins ? `, with ${r.pins} ${r.pins === 1 ? 'pin' : 'pins'} to your records` : '';
    toast(
      r.updated
        ? `The changes to “${r.map.name}” are kept in the Atlas${pins}. Pins you put there yourself are as they were.`
        : `“${r.map.name}” is in the Atlas${pins}, for you only until you show it to the players.`,
      'ok',
    );
    // From now on this page is that map: keeping it again draws it again. The drawing remembered on this device is in
    // the Atlas now, so "Draw a world map" begins afresh (1.1.16).
    if (mapId == null) {
      setParams({ map: String(r.map.id) }, { replace: true });
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* nothing was remembered */
      }
    }
    return true;
  };
  /** Kept from a button or a question: a fault is told, and the GM stays. */
  const keepAsked = async () => {
    setBusy('atlas');
    try {
      return await keep();
    } catch (e) {
      toast((e as Error).message, 'danger');
      return false;
    } finally {
      setBusy('');
    }
  };
  /** Left without keeping: the copy of a kept map's changes on this device goes too, so it is not offered back. */
  const letGo = () => {
    try {
      if (mapId != null) localStorage.removeItem(keptKey(mapId));
    } catch {
      /* nothing was remembered */
    }
  };
  useLeaveGuard({ dirty, what, keep: keepAsked, leave: letGo });

  const back = async () => {
    // The page's own way back asks too: a part drawn closer and not kept is not remembered anywhere.
    if (dirty) {
      const choice = await askToLeave(what, true);
      if (choice === 'stay' || (choice === 'keep' && !(await keepAsked()))) return;
      if (choice === 'leave') letGo();
    }
    if (over) {
      try {
        localStorage.setItem(OVER, JSON.stringify(left().slice(1)));
      } catch {
        /* as above */
      }
      stay.current = over.map != null && over.map !== mapId;
      keptAs.current = over.map;
      setKept(over.kept);
      setDirty(true);
      setMade(null);
      setOffer(null);
      setSheet((n) => n + 1);
      setSaid('');
      setParams(over.map != null ? { map: String(over.map) } : {}, { replace: true });
    } else if (kept.under) setParams({ map: String(kept.under) }, { replace: true });
  };
  /** Before a map kept in the Atlas is begun again: a new map, or the kept one's drawing replaced (1.1.16). */
  const askBegin = async () => {
    if (mapId == null) return true;
    const choice = await askChoice<'stay' | 'replace' | 'new'>({
      title: 'Begin a map',
      body: `“${name}” is a map in the Atlas. Begin a new map, or draw this one again?`,
      choices: [
        { key: 'stay', label: 'Cancel' },
        { key: 'replace', label: `Replace the drawing of “${name}”`, danger: true },
        { key: 'new', label: `Start a new map (“${name}” stays as it is in the Atlas)`, primary: true },
      ],
      cancel: 'stay',
    });
    if (choice === 'stay') return false;
    if (choice === 'new') {
      // Its changes not kept, if any, stay on this device for the next time it is opened.
      keptAs.current = null;
      setMade(null);
      setOffer(null);
      setParams({}, { replace: true });
    }
    return true;
  };
  /** The changes offered back are not wanted: the map as it is in the Atlas. */
  const throwAway = () => {
    if (!offer) return;
    setKept(offer);
    setOffer(null);
    setDirty(false);
    setSheet((n) => n + 1);
    setSaid('Thrown away: this is the map as it is in the Atlas.');
  };
  const begin = (how: 'made' | 'bare' | 'oros' | null) => {
    if (how) setStartWith(how);
    setChoosing(null);
  };
  // The beginning chosen is made once, as the maker opens (its effect runs before this one), and not again when the
  // maker is opened afresh on another sheet.
  useEffect(() => {
    if (startWith) setStartWith(undefined);
  }, [startWith]);

  const state = mapId == null ? 'Not kept yet' : dirty ? 'Changed since it was kept' : 'Kept';
  const note =
    mapId != null
      ? 'Keeping it again replaces its picture and the pins this page made. Pins, regions and routes you put on the map yourself stay.'
      : 'In the Atlas each part that is a record has a pin that opens it, and the map can be opened here again to change.';
  const small = 'btn h-7 px-2 py-0 text-xs';
  // What the page says over the sheet: its last word, changes offered back, or what was kept with no pin.
  const line: ReactNode =
    said ||
    (offer ? (
      <span className="inline-flex flex-wrap items-center gap-2" data-testid="world-offer">
        You have changes to “{name}” that are not in the Atlas yet.
        <button type="button" className={small} disabled={!!busy} onClick={() => void keepAsked()} data-testid="world-offer-keep">
          Keep them in the Atlas
        </button>
        <button type="button" className={small} disabled={!!busy} onClick={throwAway} data-testid="world-offer-throw">
          Throw them away
        </button>
      </span>
    ) : made?.missing.length ? (
      <span className="inline-flex flex-wrap items-center gap-2" data-testid="world-unpinned">
        Kept. {partsWord(made.missing)} {made.missing.length === 1 ? 'has no record, so no pin' : 'have no record, so no pins'}.
        <button type="button" className={small} disabled={!!busy || !chosen} onClick={() => void recordAll()} data-testid="world-unpinned-records">
          {made.missing.length === 1 ? 'Make a record of it' : 'Make records of them'}
        </button>
      </span>
    ) : null);

  return (
    <div className="space-y-3">
      <PageHeader
        title={mapId != null ? 'Change a world map' : 'Draw a world map'}
        subtitle="A sheet in the manner of an old engraving. Pick anything on it to name it or make it one of your records; paint its land, add to it, or start another; then keep it in the Atlas, where each record has its pin."
        actions={
          <>
            {kept.settings.view && (over || kept.under) && (
              <button type="button" className="btn" onClick={() => void back()} title="The map this one is a part of" data-testid="world-back">
                <ArrowUpLeft size={14} /> {over?.kept.title.trim() || 'The larger map'}
              </button>
            )}
            {!choosing && (
              <>
                <span className={`self-center text-sm ${state === 'Kept' ? 'text-dim' : 'text-gold'}`} role="status" data-testid="world-state">
                  {busy === 'atlas' ? 'Keeping it…' : state}
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy || !loaded || !chosen}
                  onClick={() => void recordAll()}
                  title="Every region, city and named landmark on the map that is not yet one of your records becomes one, called what the map calls it, with its terrain from the ground it is on. You are asked first."
                  data-testid="world-records"
                >
                  <FilePlus2 size={14} /> {busy === 'records' ? 'Making them…' : 'Make records of what has none'}
                </button>
                <button type="button" className={mapId == null || dirty ? 'btn-primary' : 'btn'} disabled={!!busy || !loaded} onClick={() => void keepAsked()} data-testid="world-atlas">
                  <Save size={14} /> {mapId != null ? 'Keep changes in the Atlas' : 'Keep in the Atlas'}
                </button>
              </>
            )}
            {mapId != null ? (
              <Link className="btn" to={`/atlas/${mapId}`} data-testid="world-open">
                <MapIcon size={14} /> Open it in the Atlas
              </Link>
            ) : (
              <Link className="btn" to="/atlas">
                <MapIcon size={14} /> Manage maps
              </Link>
            )}
          </>
        }
      />
      {choosing ? (
        <div className="panel elev-1 max-w-2xl space-y-3 p-4" data-testid="world-chooser">
          <p className="text-sm">“{choosing}”, a map you were drawing, is on this device and not kept in the Atlas. Go on with it, or begin another: Undo brings it back until you leave the page.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => begin(null)} data-testid="world-choose-loose">
              Go on with “{choosing}”
            </button>
            <button type="button" className="btn" onClick={() => begin('made')} data-testid="world-choose-made">
              <Wand2 size={14} /> A world made for you
            </button>
            <button type="button" className="btn" onClick={() => begin('bare')} data-testid="world-choose-bare">
              <PenLine size={14} /> A bare land, by hand
            </button>
            <button type="button" className="btn" onClick={() => begin('oros')} data-testid="world-choose-oros">
              <MapIcon size={14} /> The map of Oros
            </button>
          </div>
        </div>
      ) : !decided ? (
        <Loading />
      ) : (
        <WorldMapStudio
          key={sheet}
          beginExtra={
            ownWorld && (
              <button
                type="button"
                className="btn"
                onClick={() => void askBegin().then((go) => go && fill(ownWorld.id))}
                title="A new map: your world's continents become its lands, its regions the map's regions, its settlements the cities"
                data-testid="world-start-own"
              >
                <Globe2 size={14} /> From your world: {ownWorld.name}
              </button>
            )
          }
          renderDown={(of, map) => (
            <span className="inline-flex flex-wrap items-center gap-2" data-testid="world-down">
              {of.what === 'town' && (
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void planOf(of.i, map)}
                  title="Leaves this page for a battle map of the town, laid out to suit where it stands: a harbour on a shore, walls for a chief city or among mountains, woods or fields about it. If the town is not yet one of your records it is made one (for you only). The battle map has a way back here."
                  data-testid="world-plan"
                >
                  <LayoutGrid size={14} /> {busy === 'plan' ? 'Opening it…' : 'Open its battle map'}
                </button>
              )}
              <button
                type="button"
                className="btn"
                onClick={() => closer(of.what === 'town' ? { town: of.i } : { region: of.slot })}
                title={of.what === 'town' ? 'The country about this city as a sheet of its own, drawn closer' : 'This region as a sheet of its own, drawn closer'}
                data-testid="world-closer"
              >
                <ZoomIn size={14} /> Draw it closer
              </button>
              <select className="input h-8 w-28 py-1 text-sm" aria-label="How many times closer" value={times} onChange={(e) => setTimes(Number(e.target.value))} data-testid="world-closer-times">
                {CLOSER_TIMES.map((n) => (
                  <option key={n} value={n}>
                    {n} times
                  </option>
                ))}
              </select>
            </span>
          )}
          kept={kept}
          onKept={(next) => {
            setKept(next);
            setSaid('');
            setDirty(true);
          }}
          onChanged={() => setMade(null)}
          save={saveFile}
          note={note}
          drawerRef={drawerRef}
          said={line}
          askBegin={askBegin}
          startWith={startWith}
          renderRecordPicker={(value, onChange) => <EntityPicker value={value && index.has(value) ? value : null} onChange={onChange} placeholder="Its record, if it is one…" />}
          recordName={(id) => index.get(id)?.name}
          newWorldExtra={
            places.length > 0 && (
              <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3" data-testid="world-names">
                <Field
                  label="Or from the records of"
                  hint="A new map: its continents become the lands, its regions the regions of the map, its settlements the cities, each in the region it is kept under where there is room."
                >
                  <select className="input" value={chosen} onChange={(e) => setScope(e.target.value)}>
                    {places.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <button type="button" className="btn" onClick={() => fill()} data-testid="world-fill">
                  <Wand2 size={14} /> Make a map of its records
                </button>
              </div>
            )
          }
        />
      )}
    </div>
  );
}
