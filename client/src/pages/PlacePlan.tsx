/**
 * The plan of a place (v0.9.24, docs/BETA_PLAN.md C8): a dungeon, a cave, a building or a settlement laid out from
 * what its record says, drawn in ink, with its key beside it. The GM changes what they like, draws another, keeps the
 * one they want, and takes it away as a picture with a grid of so many pixels to a square.
 *
 * The same maker serves a record (`/e/:id/plan`) and Generators, where a plan is drawn for no record yet.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  BookmarkPlus,
  Check as Tick,
  Dices,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  Map as MapIcon,
  MonitorPlay,
  Pencil,
  Printer,
  RefreshCw,
  Undo2,
} from 'lucide-react';
import { api, useApi, useAutosave } from '../lib/api';
import { useAppState } from '../lib/store';
import { toPng } from '../lib/planPicture';
import { useLeaveGuard } from '../lib/leaveGuard';
import { saveFile } from '../lib/saveFile';
import { useRealms } from '../components/realms';
import { Card, Check, Field, Loading, LoadProblem, PageHeader, Segmented, ask, askText, toast } from '../components/ui';
import { EntityPicker } from '../components/EntityPicker';
import { sayDisplayChanged } from '../components/TableDisplayControl';
import {
  BUILDING_USES,
  DRAW_DEFAULTS,
  MAX_NAMES,
  PLAN_KINDS,
  PLAN_LABELS,
  TOWN_LABELS,
  DISTRICTS,
  LANDS,
  LAND_LABELS,
  closeUp,
  districtPlan,
  drawPlan,
  drawnNames,
  fullKeyMarkdown,
  isKeyed,
  itemLine,
  madeNames,
  makePlan,
  newItem,
  newRoom,
  pack,
  pinThings,
  planKey,
  removeRoom,
  renamed,
  renumber,
  roomMarks,
  roomsFor,
  stairsDown,
  suggestPlaceName,
  storeyNamed,
  syncRooms,
  trimmed,
  unnumber,
  unpack,
  withWards,
  type DrawOptions,
  type PlanArt,
  type KeyRoom,
  type Land,
  type PackedPlan,
  type Plan,
  type PlanKind,
  type PlanSettings,
  type TownSize,
  type Ward,
} from '@shared/plan/index';
import { PlanKey } from '../components/PlanKey';
import { PlanEditor } from '../components/PlanEditor';
import { usePlanZoom } from '../components/PlanZoom';
import { PlanDistricts, PlanJoins, planOf, type Joined } from '../components/PlanJoins';
import type { Entity } from '../lib/types';

export interface PlanInfo {
  entity: { id: string; name: string; type: string; version: number };
  place: boolean;
  saved: PlanSettings | null;
  suggested: PlanSettings;
  ownNames: boolean;
  /** `behind`: the map shows the battle map as it was before its drawing or the names of its places last changed. */
  map: { id: number; name: string; behind?: boolean } | null;
  joined: Joined;
}

const NEW_PLAN: PlanSettings = {
  kind: 'dungeon',
  seed: 1,
  names: [],
  size: 'medium',
  rough: false,
  ways: 'some',
  secrets: true,
  traps: false,
  use: 'tavern',
  town: 'village',
  water: 'none',
  walled: false,
  around: 'fields',
};
const newSeed = () => 1 + Math.floor(Math.random() * 2147483646);
/** A value written out the same way whatever order its parts were put together in, with nothing for what is not there. */
const written = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x as Record<string, unknown>)
            .filter(([, y]) => y !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : x,
  );
const same = (a: unknown, b: unknown) => written(a) === written(b);
/** A plan's choices without its key or its drawing: what it was made from. */
const choices = (s: PlanSettings): Omit<PlanSettings, 'key' | 'drawn'> => {
  const { key: _key, drawn: _drawn, ...rest } = s;
  return rest;
};
/** What a plan is laid out from: its choices without what the GM calls its districts, which redraw nothing. */
const layout = (s: PlanSettings) => {
  const { wards: _wards, ...rest } = choices(s);
  return rest;
};
/** The drawing and its key as they were before a change made by hand, to go back to. */
interface Snap {
  drawn: PackedPlan | null;
  keyed: KeyRoom[] | null;
  usual: boolean;
}

/**
 * A battle map as the GM has it on the page: enough to put it back as it was. One not kept is held in this window's
 * session storage (per record, and one for the maker with no record), so that it is offered back on return (1.1.16).
 */
interface Held {
  settings: PlanSettings;
  drawn: PackedPlan | null;
  keyed: KeyRoom[] | null;
  usual: boolean;
  called: string;
  count: number;
}
/** The battle map a maker opens with: the record's kept one, else the one that suits it, else a dungeon made afresh. */
const startOf = (info?: PlanInfo): Held => ({
  settings: choices(info?.saved ?? info?.suggested ?? { ...NEW_PLAN, seed: newSeed() }),
  drawn: info?.saved?.drawn ?? null,
  keyed: info?.saved?.key ?? null,
  usual: !!info?.saved?.key && (info.saved.kind === 'building' || info.saved.kind === 'ship') && info.saved.names.length === 0,
  called: '',
  count: info && !info.ownNames ? (info.saved ?? info.suggested).names.length || 8 : 8,
});
const heldKey = (info?: PlanInfo) => `wk.plan.unkept.${info?.entity.id ?? 'new'}`;
function readHeld(info?: PlanInfo): Held | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(heldKey(info)) ?? 'null') as Held | null;
    return v && typeof v === 'object' && v.settings && PLAN_KINDS.includes(v.settings.kind) && typeof v.called === 'string' && typeof v.count === 'number' ? v : null;
  } catch {
    return null;
  }
}

/** How the plan is shown and exported: the GM's choice, remembered on this device. */
type View = Pick<DrawOptions, 'gm' | 'grid' | 'fill' | 'paper' | 'furnishings' | 'px' | 'style' | 'dressing'> & { titled: boolean };
const VIEW_KEY = 'wk.plan.view';
const NEW_VIEW: View = { gm: true, grid: 'floor', fill: 'hatch', paper: 'white', furnishings: true, px: 70, titled: true, style: 'ink', dressing: true };
function readView(): View {
  try {
    const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}') as Partial<View>;
    const one = <T,>(x: T | undefined, among: readonly T[], or: T) => (x !== undefined && among.includes(x) ? x : or);
    return {
      gm: v.gm !== false,
      grid: one(v.grid, ['floor', 'all', 'none'] as const, NEW_VIEW.grid),
      fill: one(v.fill, ['hatch', 'solid', 'none'] as const, NEW_VIEW.fill),
      paper: one(v.paper, ['white', 'parchment', 'clear'] as const, NEW_VIEW.paper),
      furnishings: v.furnishings !== false,
      dressing: v.dressing !== false,
      px: one(v.px, PIXELS, NEW_VIEW.px),
      titled: v.titled !== false,
      style: one(v.style, ['ink', 'painted'] as const, NEW_VIEW.style),
    };
  } catch {
    return NEW_VIEW;
  }
}
/** Pixels to a square: what the common virtual tabletops and mapping tools expect. */
const PIXELS = [50, 70, 100, 140, 200] as const;
/** The largest picture a browser will reliably make. */
const MOST_PIXELS = 16000;
/** The example in the name box: a name of the kind of place the battle map is of (plans-12). */
const EXAMPLE_NAMES: Record<string, string> = {
  dungeon: 'Tomb of the Last King',
  cave: 'The Dripping Hollow',
  settlement: 'Thornbury',
  ship: 'The Grey Gull',
  tavern: 'The Blind Raven',
  temple: 'Shrine of the Morning Star',
  smithy: 'The Cold Anvil',
  shop: 'Pell’s Sundries',
  keep: 'Greywatch Keep',
  tower: 'The Leaning Tower',
  warehouse: 'The Salt Store',
  stable: 'Larkspur Stables',
  manor: 'Ashcombe Manor',
  hall: 'The Guild Hall',
  cottage: 'The Widow’s Cottage',
  house: 'The House on the Hill',
};
const exampleName = (s: PlanSettings) => (s.kind === 'building' ? (EXAMPLE_NAMES[s.use] ?? 'The House on the Hill') : (EXAMPLE_NAMES[s.kind] ?? 'Tomb of the Last King'));
/** The kinds of record a battle map made for no record can be kept under (plans-10). */
const PLACE_TYPES = ['@place'];
/** Where the active campaign's party is (GET /api/campaigns/:id/where). */
interface PartyWhere {
  place: { id: string; name: string; type: string } | null;
}
/** The heading the key is written under in a record's text: the same words as the page uses (plans-12). */
const KEY_HEADING = 'Key to the battle map';
/** Where the campaign's table display is opened. */
const tableAddress = (campaignId: number) =>
  api
    .get<{ code: string }>(`/api/campaigns/${campaignId}/handbook`)
    .then((b) => `/player/c/${b.code}/table`)
    .catch(() => '/player/table');

const Select = <T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  disabled,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
  hint?: ReactNode;
  disabled?: boolean;
}) => (
  <Field label={label} hint={hint}>
    <select className="input" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as T)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  </Field>
);

/**
 * The maker. With `info` it is a record's plan: kept on the record, its key written into the record's text. Without,
 * it is a plan of nowhere yet, which can be kept as a new record.
 */
export function PlanMaker({ info, onInfo }: { info?: PlanInfo; onInfo?: (i: PlanInfo) => void }) {
  const nav = useNavigate();
  const { reloadIndex, index, activeCampaignId } = useAppState();
  const realms = useRealms();
  // A battle map left here unkept, in this window, is put back as it was, and offered to be kept or thrown away.
  const [offered] = useState(() => readHeld(info));
  const [first] = useState(() => offered ?? startOf(info));
  const [settings, setSettings] = useState<PlanSettings>(first.settings);
  // The plan as changed by hand, once it has been: from then on it is this drawing, not made from the choices.
  const [drawn, setDrawn] = useState<PackedPlan | null>(first.drawn);
  const [past, setPast] = useState<Snap[]>([]);
  const [future, setFuture] = useState<Snap[]>([]);
  const [view, setView] = useState<View>(readView);
  const [busy, setBusy] = useState('');
  // For a plan with no record, or a record that names no places: what it is called, and how many rooms.
  const [called, setCalled] = useState(first.called);
  // The names already suggested for this plan: the next is none of them, nor like one.
  const [suggested, setSuggested] = useState<string[]>([]);
  const [count, setCount] = useState(first.count);
  // A battle map for no record is kept under a place (plans-10): where the party is, until the GM chooses another.
  const { data: party } = useApi<PartyWhere>(!info && activeCampaignId ? `/api/campaigns/${activeCampaignId}/where` : null);
  const [chosenPlace, setChosenPlace] = useState<string | null | undefined>(undefined);
  const filedUnder = chosenPlace === undefined ? (party?.place?.id ?? null) : chosenPlace;
  const filedName = filedUnder ? (index.get(filedUnder)?.name ?? (party?.place?.id === filedUnder ? party.place.name : '')) : '';
  // Put on the table display from here (plans-2): the address of the display, said under the button until the page is
  // left. (A battle map kept as a record on its way to the display arrives at its record's page with ?table=1.)
  const [onTable, setOnTable] = useState<string | null>(null);
  const [askedTable] = useState(() => new URLSearchParams(window.location.search).get('table') === '1');
  useEffect(() => {
    if (!askedTable || !activeCampaignId) return;
    void tableAddress(activeCampaignId).then(setOnTable);
    const u = new URL(window.location.href);
    u.searchParams.delete('table');
    window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash);
  }, [askedTable, activeCampaignId]);
  // Added to the record's pictures (plans-9): said under the buttons until the page is left.
  const [pictureAdded, setPictureAdded] = useState(false);
  const own = !!info?.ownNames;
  /** A name to suit what this is a battle map of: a different one each time it is asked, and the same ones in the same order for the same plan. */
  const suggestName = () => {
    const { kind, use, rough, water, around, walled, land } = settings;
    const next = suggestPlaceName({ kind, use, rough, water, around, walled, land }, settings.seed * 131 + suggested.length, suggested);
    setSuggested((was) => [...was, next].slice(-40));
    return next;
  };
  const name = info?.entity.name ?? called.trim();
  const building = settings.kind === 'building';
  // A building and a ship have the rooms of their kind until the GM names others.
  const fitted = building || settings.kind === 'ship';

  // The key. Until the GM changes anything in it, its places follow the record (or are made up to suit the kind of
  // place) and change with the choices above. From the first change on it is the GM's own, kept with the plan.
  const [keyed, setKeyed] = useState<KeyRoom[] | null>(first.keyed);
  // A building whose rooms are still the usual ones for its use is drawn from that use, not from their names.
  const [usual, setUsual] = useState(first.usual);
  // The place that is open in the key, and ringed on the plan. An address can name one to open (?room=3).
  const [params] = useSearchParams();
  // Being changed by hand. An address can open it so (?edit=1).
  const [editing, setEditing] = useState(() => params.get('edit') === '1');
  const [selected, setSelected] = useState<number | null>(() => {
    const n = Number(params.get('room'));
    return Number.isInteger(n) && n >= 1 && n <= 40 ? n - 1 : null;
  });

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify(view));
    } catch {
      /* private browsing: the choice lasts as long as the page */
    }
  }, [view]);

  // What the plan is drawn from: the key's places once it is the GM's own; else the record's, or names made up.
  const givenNames = useMemo(() => (own ? settings.names : madeNames(settings, name, count)), [own, settings, name, count]);
  const drawnFrom = useMemo(() => (keyed ? (fitted && usual ? [] : drawnNames(keyed, building)) : givenNames), [keyed, building, fitted, usual, givenNames]);
  // The plan is made again only when what it is drawn from changes, not when a word of the key does.
  const made = useMemo(() => JSON.stringify({ ...settings, names: drawnFrom }), [settings, drawnFrom]);
  const plan = useMemo<Plan>(() => (drawn ? withWards(unpack(drawn), settings.wards) : makePlan(JSON.parse(made) as PlanSettings)), [drawn, made, settings.wards]);
  const rooms = useMemo(() => keyed ?? roomsFor(plan, givenNames), [keyed, plan, givenNames]);
  const names = useMemo(() => rooms.map((r) => r.name), [rooms]);
  const full = useMemo<PlanSettings>(() => ({ ...settings, names: drawnFrom, ...(keyed ? { key: keyed } : {}), ...(drawn ? { drawn } : {}) }), [settings, drawnFrom, keyed, drawn]);
  // The painted style's pictures: fetched the first time a plan is shown painted. Until they come it is drawn in flat colours.
  const [art, setArt] = useState<PlanArt | null>(null);
  const painted = view.style === 'painted';
  useEffect(() => {
    if (!painted || art) return;
    let live = true;
    void import('../lib/planArt').then((m) => live && setArt(m.PLAN_ART)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [painted, art]);
  const options = useMemo<DrawOptions>(
    () => ({ ...DRAW_DEFAULTS, ...view, numbers: view.gm, title: view.titled ? name : '', marks: roomMarks(rooms), ...(painted && art ? { art } : {}) }),
    [view, name, rooms, painted, art],
  );
  const drawing = useMemo(() => drawPlan(plan, options), [plan, options]);
  // How large it is shown: fitted to the window, or at a size of the GM's choosing (planhand-13).
  const zoom = usePlanZoom(drawing.width, drawing.height, editing);
  const key = useMemo(() => planKey(plan, names), [plan, names]);
  // On the page the place being worked on is ringed; a picture taken away never is.
  // While it is being changed by hand it is shown whole: numbers, secret doors, traps and furnishings, whatever is
  // chosen for the copy that is taken away.
  const drawingUrl = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawing.svg)}`, [drawing]);
  const shown = useMemo(
    () =>
      selected == null && !editing
        ? drawingUrl
        : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawPlan(plan, { ...options, ...(editing ? { gm: true, furnishings: true, dressing: false } : {}), numbers: true, ring: selected == null ? null : selected + 1 }).svg)}`,
    [drawingUrl, plan, options, selected, editing],
  );

  // A choice that lays the plan out afresh lays its districts out afresh too: what they were called goes with them.
  const set = (patch: Partial<PlanSettings>) => setSettings((s) => ({ ...s, ...(drawn ? {} : { wards: undefined }), ...patch }));
  const saved = info?.saved ?? null;
  // The key, and what the districts are called: neither moves a wall, and both are kept as they are written.
  const keyText = useMemo(() => written({ key: keyed, wards: settings.wards ?? null }), [keyed, settings.wards]);
  const savedKeyText = useMemo(() => written({ key: saved?.key ?? null, wards: saved?.wards ?? null }), [saved]);
  const drawnText = useMemo(() => written(drawn), [drawn]);
  const savedDrawnText = useMemo(() => written(saved?.drawn ?? null), [saved]);
  const choicesText = useMemo(() => written(layout(full)), [full]);
  // The same plan as the one kept, whatever has changed in its key.
  const sameLayout = !!saved && drawnText === savedDrawnText && choicesText === written(layout(saved));
  const changed = !!info && (!sameLayout || keyText !== savedKeyText);
  const recordNames = info?.suggested.names ?? [];
  const lower = (xs: string[]) => xs.map((x) => x.toLowerCase());
  // The GM may leave the key and the text differing: said once for the text as it is, it is not said again.
  const leaveKey = `wk.plan.text.${info?.entity.id ?? ''}`;
  const [leftAt, setLeftAt] = useState(() => {
    try {
      return localStorage.getItem(leaveKey) ?? '';
    } catch {
      return '';
    }
  });
  const textNow = JSON.stringify(lower(recordNames));
  const textMoved =
    !!info && own && !drawn && (keyed ? textNow !== JSON.stringify(lower(names)) && leftAt !== textNow : !!saved && !same(saved.names, recordNames) && same(settings.names, saved.names));
  const leaveIt = () => {
    setLeftAt(textNow);
    try {
      localStorage.setItem(leaveKey, textNow);
    } catch {
      /* it is asked again next time */
    }
  };
  const tooBig = Math.max(drawing.width, drawing.height) > MOST_PIXELS;
  const fileName = (what: string) => `${name || PLAN_LABELS[settings.kind]}${what}`;

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(label);
    try {
      await work();
    } catch (x) {
      toast((x as Error).message, 'danger');
    } finally {
      setBusy('');
    }
  };
  const url = info ? `/api/entities/${encodeURIComponent(info.entity.id)}/plan` : '';
  const keep = async (quiet = false, what: PlanSettings = full) => {
    const next = await api.put<PlanInfo>(url, what);
    onInfo?.(next);
    setOffer(false);
    if (!quiet) toast('The battle map is kept with the record.', 'ok');
    return next;
  };

  // A kept plan's key is kept as it is written, and a plan changed by hand as it is changed: a moment after the last
  // change, without being asked. (A plan made afresh is not: that one is kept when the GM says so.)
  // The app's own autosave sends a save still waiting when the page is left, and warns if the window is closed with one.
  // Where it goes is kept with it: a plan left for another plan is saved to its own record.
  // (Once the page is left, what the server sends back is not this page's to show.)
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const auto = useAutosave((v: { url: string; what: PlanSettings }) => api.put<PlanInfo>(v.url, v.what).then((next) => here.current && onInfo?.(next)));
  const keySaved = auto.state === 'error' ? 'failed' : auto.state === 'dirty' || auto.state === 'saving' ? 'saving' : 'saved';
  const latest = useRef(full);
  latest.current = full;
  const savesItself = !!info && !!saved && changed && (drawn ? true : sameLayout);
  useEffect(() => {
    if (savesItself) auto.schedule({ url, what: latest.current });
    // Only what is kept sets this off; the rest is read as it is when the moment comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyText, drawnText, choicesText, savesItself]);

  // ---- Not kept yet (1.1.16) ---------------------------------------------------------------------------------------
  // What the GM has made here, to tell whether anything has changed since the page opened (a key's places are new
  // each time they are made up, so they are told apart by what they say, not by what they are called inside).
  const workText = useMemo(
    () => written({ settings: choices(settings), names: drawnFrom, rooms: rooms.map(({ id: _id, ...r }) => r), drawn, called: called.trim() }),
    [settings, drawnFrom, rooms, drawn, called],
  );
  // As the page opened: taken once it has drawn itself. `null`: it opened on a battle map left unkept, changed from the start.
  const [startText, setStartText] = useState<string | null | undefined>(offered ? null : undefined);
  useEffect(() => {
    if (startText === undefined) setStartText(workText);
  }, [startText, workText]);
  const touched = startText === null || (startText !== undefined && workText !== startText);
  // Kept the first time it is changed by hand (planhand-1): set while that first keeping is on its way.
  const [firstKeeping, setFirstKeeping] = useState(false);
  const firstKept = useRef(false);
  const unkept = saved ? changed && (!savesItself || keySaved === 'failed') : touched;
  const [offer, setOffer] = useState(!!offered);
  useEffect(() => {
    try {
      if (unkept) sessionStorage.setItem(heldKey(info), JSON.stringify({ settings, drawn, keyed, usual, called, count } satisfies Held));
      else sessionStorage.removeItem(heldKey(info));
    } catch {
      /* private browsing: it is not held, and leaving still asks */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unkept, settings, drawn, keyed, usual, called, count]);
  /** The battle map the page opened with, the unkept one thrown away. */
  const discard = () => {
    const s = startOf(info);
    setSettings(s.settings);
    setDrawn(s.drawn);
    setKeyed(s.keyed);
    setUsual(s.usual);
    setCalled(s.called);
    setCount(s.count);
    setPast([]);
    setFuture([]);
    setSelected(null);
    setOffer(false);
    setStartText(undefined);
  };
  // The state of the battle map, said the same at the top of the maker and beside Done.
  const keptWord = !info
    ? 'Not kept yet'
    : firstKeeping || busy === 'keep'
      ? 'Saving…'
      : !saved
        ? 'Not kept yet'
        : !changed
          ? 'Kept'
          : savesItself
            ? keySaved === 'failed'
              ? 'Not saved'
              : 'Saving…'
            : 'Changed since it was kept';

  // ---- Changed by hand ---------------------------------------------------------------------------------------------
  const remember = () => {
    // A key that was not yet the GM's own becomes so as it stood: a building's usual rooms stay drawn as the usual ones.
    setPast((h) => [...h.slice(-59), { drawn, keyed: keyed ?? rooms, usual: keyed ? usual : fitted && drawnFrom.length === 0 }]);
    setFuture([]);
  };
  /** The plan as the editor has changed it. Its numbers are closed up, and the key follows: a new room gets a place in it, a room that is gone loses its. */
  const applyEdit = (next: Plan) => {
    const { plan: closed, order } = closeUp(next);
    const nextRooms = order.map((old, i) => rooms[old - 1] ?? newRoom(closed.areas[i].name, building ? storeyNamed(closed.areas[i].floor) : undefined));
    remember();
    const packed = pack(closed);
    setDrawn(packed);
    setKeyed(nextRooms);
    setUsual(false);
    // A record's battle map not kept yet is kept at the first change made by hand; from then on it saves itself.
    if (info && !saved && !firstKept.current) {
      firstKept.current = true;
      setFirstKeeping(true);
      keep(true, { ...settings, names: drawnNames(nextRooms, building), key: nextRooms, drawn: packed })
        .then(() => toast('This battle map is now kept with the record; what you change by hand saves itself.', 'ok'))
        .catch((x: Error) => {
          firstKept.current = false;
          toast(`The battle map could not be kept just now: ${x.message}`, 'danger');
        })
        .finally(() => setFirstKeeping(false));
    }
    // A new place is opened in the key, to be named; else the one that was open stays open.
    const openId = selected != null ? rooms[selected]?.id : undefined;
    const fresh = nextRooms.findIndex((r) => !rooms.some((o) => o.id === r.id));
    const at = fresh >= 0 ? fresh : nextRooms.findIndex((r) => r.id === openId);
    setSelected(at >= 0 ? at : null);
  };
  /** Back to how it was: the drawing and the places of the key, with whatever has been written in them since. */
  const restore = (s: Snap) => {
    const now = new Map((keyed ?? []).map((r) => [r.id, r]));
    setDrawn(s.drawn);
    setKeyed(s.keyed ? s.keyed.map((r) => now.get(r.id) ?? r) : null);
    setUsual(s.usual);
    setSelected(null);
  };
  const undo = () => {
    const s = past[past.length - 1];
    if (!s) return;
    setFuture((f) => [...f, { drawn, keyed, usual }]);
    setPast((h) => h.slice(0, -1));
    restore(s);
  };
  const redo = () => {
    const s = future[future.length - 1];
    if (!s) return;
    setPast((h) => [...h, { drawn, keyed, usual }]);
    setFuture((f) => f.slice(0, -1));
    restore(s);
  };
  const mayRemove = (n: number): Promise<boolean> => {
    const r = rooms[n - 1];
    return r && isKeyed(r)
      ? ask({ title: `Take ${r.name} away?`, body: 'What is keyed to it goes with it. (Undo brings it back, until you leave this page.)', confirmLabel: 'Take it away', danger: true })
      : Promise.resolve(true);
  };

  /** The key as the GM has changed it. `redraw`: its list of places changed, so the plan is drawn from their names. */
  const changeRooms = (next: KeyRoom[], redraw: boolean) => {
    if (drawn && redraw) {
      // A plan changed by hand is not drawn again: the place removed comes off it, and its numbers follow the key's order.
      const was = new Map(rooms.map((r, i) => [r.id, i + 1]));
      const stay = new Set(next.map((r) => r.id));
      let p: Plan = pinThings(plan);
      for (const [id, n] of was) if (!stay.has(id)) p = p.kind === 'settlement' ? unnumber(p, n) : removeRoom(p, n);
      const there = new Set(p.areas.map((a) => a.n));
      const onPlan = next.filter((r) => there.has(was.get(r.id) ?? 0));
      remember();
      setDrawn(
        pack(
          renumber(
            p,
            onPlan.map((r) => was.get(r.id)!),
          ),
        ),
      );
      setKeyed(onPlan);
      return;
    }
    setKeyed(next);
    if (!keyed) setUsual(fitted && drawnFrom.length === 0);
    if (redraw) setUsual(false);
  };
  const another = async () => {
    if (drawn) {
      if (
        !(await ask({
          title: 'Start again from a battle map made afresh?',
          body: 'What you have changed by hand goes: the places of the key are laid out anew. (Undo, among the tools for changing it by hand, brings it back until you leave this page.)',
          confirmLabel: 'Start again',
          danger: true,
        }))
      )
        return;
      remember();
      setDrawn(null);
    }
    setSettings((s) => ({ ...s, seed: newSeed(), wards: undefined }));
    // A new plan is drawn for the names as they are now.
    if (keyed) setKeyed(keyed.map((r) => ({ ...r, drawnAs: r.name.trim() || r.drawnAs })));
    setSelected(null);
    setReveal((n) => n + 1);
  };
  // The drawing, brought into view when it is drawn anew while it is off the screen.
  const drawingRef = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState(0);
  useEffect(() => {
    const el = drawingRef.current;
    if (!reveal || !el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 120 || r.top > window.innerHeight - 120) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [reveal]);
  // The tools opened: the drawing and the tools over it brought up to the top of the window, where they fit (planhand-5).
  useEffect(() => {
    if (editing) drawingRef.current?.scrollIntoView({ block: 'start' });
  }, [editing]);
  const redrawForNames = () => keyed && setKeyed(keyed.map((r) => ({ ...r, drawnAs: r.name.trim() || r.drawnAs })));
  // Set when the places have been taken from the text, so that the way back to the plan kept is offered there.
  const [tookText, setTookText] = useState(false);
  const fromRecord = async () => {
    if (!keyed) {
      set({ names: recordNames });
      setTookText(true);
      return;
    }
    const { rooms: next, left } = syncRooms(keyed, recordNames);
    // What will change is said before it is done.
    const kept = new Set(next.map((r) => r.id));
    const had = new Set(keyed.map((r) => r.id));
    const gone = keyed.filter((r) => !kept.has(r.id)).map((r) => r.name);
    const come = next.filter((r) => !had.has(r.id)).map((r) => r.name);
    const places = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`;
    const body = [
      keyed.length === next.length ? `The key keeps ${places(next.length)}, as the text has them.` : `${places(keyed.length)} in the key become ${next.length}, as the text has them.`,
      gone.length ? `Taken out: ${gone.join(', ')}.` : '',
      come.length ? `Put in: ${come.join(', ')}.` : '',
      left.length ? `What is keyed to ${left.map((r) => r.name).join(', ')} here would be lost.` : '',
      'The battle map is drawn again for them.',
    ]
      .filter(Boolean)
      .join(' ');
    if (!(await ask({ title: 'Take the places from the record’s text?', body, confirmLabel: 'Take them from the text', danger: gone.length > 0 }))) return;
    setKeyed(next);
    setUsual(false);
    setSelected(null);
    setTookText(true);
  };
  /** The plan kept with the record, as it was kept. */
  const backToKept = () => {
    if (!saved) return;
    setSettings(choices(saved));
    setDrawn(saved.drawn ?? null);
    setPast([]);
    setFuture([]);
    setKeyed(saved.key ?? null);
    setUsual(!!saved.key && (saved.kind === 'building' || saved.kind === 'ship') && saved.names.length === 0);
    setSelected(null);
    setTookText(false);
  };
  const changeUse = (use: string) => {
    set({ use });
    // Another use has other rooms: what is keyed stays with its rooms, which are then drawn from their names.
    if (keyed && usual) {
      if (keyed.some(isKeyed)) setUsual(false);
      else setKeyed(null);
    }
  };

  // Printing: the plan as it is chosen above, alone or with its key after it. Without a choice (the browser's own
  // Print) your copy comes with its key and the players' copy alone.
  const [printWith, setPrintWith] = useState<'plan' | 'key' | null>(null);
  const printKey = printWith ? printWith === 'key' : view.gm;
  useEffect(() => {
    const after = () => setPrintWith(null);
    window.addEventListener('afterprint', after);
    return () => window.removeEventListener('afterprint', after);
  }, []);
  const printIt = (what: 'plan' | 'key') => {
    flushSync(() => setPrintWith(what));
    window.print();
  };
  /** An entry's words as they are printed: a link to a record is its name. */
  const printed = (t: string) => t.replace(/@\[([^\]|]+)\|[^\]]+\]/g, '$1');

  /** The players' copy (no numbers, no secret doors, no traps) or the GM's, whichever is shown on the page (plans-8). */
  // `titled`: the name to put on the sheet, when it is named only now (on its way to the table display).
  const copyOf = (players: boolean, titled?: string) =>
    players === !view.gm && titled === undefined ? drawing : drawPlan(plan, { ...options, gm: !players, numbers: !players, ...(titled !== undefined && view.titled ? { title: titled } : {}) });
  const picture = (players: boolean, titled?: string) => {
    const d = copyOf(players, titled);
    return toPng(d.svg, d.width, d.height);
  };
  /** A picture of the battle map added to the record's pictures, for the GM only until shown (plans-9). */
  const addPicture = (players: boolean) =>
    run('picture', async () => {
      if (!info) return;
      const form = new FormData();
      form.append('image', new File([await picture(players)], 'plan.png', { type: 'image/png' }));
      form.append('caption', players ? 'Battle map (players’ copy)' : 'Battle map (your copy)');
      await api.post(`/api/entities/${encodeURIComponent(info.entity.id)}/images`, form);
      setPictureAdded(true);
      toast(players ? 'The players’ copy is in the record’s pictures.' : 'Your copy is in the record’s pictures.', 'ok');
    });
  /** The key for the record's text: for the GM only once anything is keyed, or the place is not a settlement. */
  const keySection = () => ({ markdown: fullKeyMarkdown(rooms, key, (id) => index.get(id)?.name), gm: settings.kind !== 'settlement' || rooms.some(isKeyed) });

  // ---- Joined plans (v0.9.27) ----------------------------------------------------------------------------------------
  /** The record a numbered place is: the one tied to it in the key, or one kept under this place by the same name. */
  const recordOf = (r: KeyRoom) => r.record ?? info?.joined.under.find((u) => u.name.trim().toLowerCase() === r.name.trim().toLowerCase())?.id;
  /** A record kept under this one, for the GM only, in the same realm. */
  const child = async (title: string, type: string, body: string, fields: [string, string][] = []) => {
    const parent = (await api.get<{ entity: Entity }>(`/api/entities/${encodeURIComponent(info!.entity.id)}?follow=0`)).entity;
    return api.post<Entity>('/api/entities', {
      name: title,
      type,
      realm: parent.realm,
      parent_id: parent.id,
      aliases: [],
      source_raw: 'DM entry (The Worldkeeper)',
      tags: [`realm/${parent.realm}`, 'vis/gm'],
      fields,
      body,
      notes: '',
    });
  };
  const mention = () => `@[${info!.entity.name}|${info!.entity.id}]`;
  /** The key made the GM's own, if it was not yet, with a change to it. */
  const ownKey = (next: KeyRoom[]) => {
    if (!keyed) setUsual(fitted && drawnFrom.length === 0);
    setKeyed(next);
  };
  const makeRecord = (i: number) =>
    run('record', async () => {
      const r = rooms[i];
      if (!info || !r) return;
      // A place renamed since the plan was drawn ("Inn", now "The Gilded Flagon") says what it is used for, so that its
      // own plan is an inn's.
      const was = r.drawnAs.trim();
      const used: [string, string][] = was && was.toLowerCase() !== r.name.trim().toLowerCase() ? [['Used for', was.toLowerCase()]] : [];
      const e = await child(r.name.trim(), settings.kind === 'dungeon' || settings.kind === 'cave' ? 'dungeon' : 'building', `In ${mention()}.\n`, used);
      const next = rooms.map((x, j) => (j === i ? { ...x, record: e.id } : x));
      ownKey(next);
      if (saved) await keep(true, { ...full, key: next });
      await reloadIndex();
      toast(`${r.name.trim()} is a record of its own now, kept under ${info.entity.name}. Open its battle map from here.`, 'ok');
    });
  const addBelow = (at: number, title: string, kind: 'dungeon' | 'cave', stairs: boolean) =>
    run('below', async () => {
      const r = rooms[at];
      if (!info || !r) return;
      const e = await child(title, 'dungeon', `Below ${mention()}: the way down is from ${r.name.trim()}.\n`);
      // Its plan: what suits it, with the way in as the stairs up to here.
      const theirs = await api.get<PlanInfo>(`/api/entities/${encodeURIComponent(e.id)}/plan`);
      const s: PlanSettings = { ...theirs.suggested, kind, from: `${r.name.trim()} of ${info.entity.name}`.slice(0, 160) };
      await api.put(`/api/entities/${encodeURIComponent(e.id)}/plan`, { ...s, names: madeNames(s, title, theirs.suggested.names.length || 8) });
      // Here: the way on keyed to the place, and the stairs drawn in it.
      const next = rooms.map((x, j) => (j === at ? { ...x, items: [...x.items, newItem('way', { title: 'Stairs down', entity: e.id })] } : x));
      const withStairs = stairs && plan.kind !== 'settlement' ? stairsDown(plan, at + 1, title) : null;
      if (withStairs) remember();
      const nextDrawn = withStairs ? pack(withStairs) : drawn;
      ownKey(next);
      if (withStairs) {
        setDrawn(nextDrawn);
        setUsual(false);
      }
      await keep(true, { ...settings, names: drawnFrom, key: next, ...(nextDrawn ? { drawn: nextDrawn } : {}) });
      await reloadIndex();
      setSelected(at);
      toast(
        `${title} is a record under ${info.entity.name}, with a battle map of its own.${stairs && !withStairs && plan.kind !== 'settlement' ? ' There was no room to draw the stairs: set them down by hand.' : ''}`,
        'ok',
      );
    });
  // What each district is called: the plan's own names until the GM changes one.
  const districts = plan.kind === 'settlement' ? (plan.districts ?? []) : [];
  const wardsNow = (): Ward[] => districts.map((d, i) => ({ name: settings.wards?.[i]?.name ?? d.name, ...(settings.wards?.[i]?.record ? { record: settings.wards[i].record } : {}) }));
  const nameWard = (i: number, called: string) => setSettings((s) => ({ ...s, wards: wardsNow().map((w, j) => (j === i ? { ...w, name: called } : w)) }));
  const makeDistrict = (i: number) =>
    run('district', async () => {
      const cut = plan.kind === 'settlement' ? districtPlan(plan, i) : null;
      if (!info || !cut) return;
      const title = districts[i].name;
      const e = await child(title, 'settlement', `A district of ${mention()}.\n`);
      // The same streets, drawn closer: its numbered places are the ones that stand in it, to be keyed there.
      const places = cut.from.map((n) => {
        const r = rooms[n - 1];
        const record = r ? recordOf(r) : undefined;
        return { ...newRoom(r?.name.trim() || `Place ${n}`), ...(record ? { record } : {}) };
      });
      await api.put(`/api/entities/${encodeURIComponent(e.id)}/plan`, { ...layout(settings), districts: false, names: places.map((p) => p.name), key: places, drawn: cut.plan });
      const wards = wardsNow().map((w, j) => (j === i ? { ...w, record: e.id } : w));
      setSettings((s) => ({ ...s, wards }));
      if (saved) await keep(true, { ...full, wards });
      await reloadIndex();
      toast(`${title} is a record under ${info.entity.name}, with the same streets drawn closer.`, 'ok');
    });
  /** The plan with its key made the GM's own, as it is once it has been written down anywhere. */
  const withKey = (): PlanSettings => ({ ...settings, names: drawnFrom, key: rooms, ...(drawn ? { drawn } : {}) });
  const startEditing = () => {
    // From here on the key is the GM's own: what is drawn by hand has its places in it.
    if (!keyed) changeRooms(rooms, false);
    setEditing(true);
  };
  /** Done with the tools: the sheet, grown as it was worked on, is cut back to its margins (planhand-11). */
  const doneEditing = () => {
    setEditing(false);
    const cut = drawn ? trimmed(plan) : plan;
    if (cut !== plan) setDrawn(pack(cut));
    void auto.flush();
  };
  /** A numbered place moved one place earlier or later in the key, from the tools (planhand-7): as the key's own arrows do. */
  const moveInKey = (n: number, by: -1 | 1) => {
    const [i, j] = [n - 1, n - 1 + by];
    if (j < 0 || j >= rooms.length) return;
    const next = [...rooms];
    [next[i], next[j]] = [next[j], next[i]];
    changeRooms(next, true);
    setSelected(j);
  };

  /**
   * A battle map with no record kept as a new record, for the GM only, under the place chosen and in its world
   * (plans-10); `go`: then opened there, at `then` (an address's query) if given.
   */
  const recordIt = async (go: boolean, named?: string, then = '') => {
    const parent = filedUnder ? ((await api.get<{ entity: Entity }>(`/api/entities/${encodeURIComponent(filedUnder)}?follow=0`).catch(() => null))?.entity ?? null) : null;
    const realm = parent?.realm || (realms.list.find((r) => !r.archived)?.id ?? 'world');
    const title = named?.trim() || called.trim() || `A ${PLAN_LABELS[settings.kind].toLowerCase()}`;
    const section = keySection();
    const e = await api.post<Entity>('/api/entities', {
      name: title,
      type: settings.kind === 'cave' ? 'dungeon' : settings.kind === 'ship' ? 'building' : settings.kind,
      realm,
      parent_id: parent?.id ?? null,
      aliases: [],
      source_raw: 'DM entry (The Worldkeeper)',
      tags: [`realm/${realm}`, 'vis/gm'],
      fields: building ? [['Used for', BUILDING_USES[settings.use].label.toLowerCase()]] : settings.kind === 'ship' ? [['Used for', 'ship']] : [],
      body: `## ${KEY_HEADING}${section.gm ? ' (GM only)' : ''}\n\n${section.markdown}\n`,
      notes: '',
    });
    await api.put(`/api/entities/${encodeURIComponent(e.id)}/plan`, withKey());
    try {
      sessionStorage.removeItem(heldKey());
    } catch {
      /* nothing was held */
    }
    setStartText(workText);
    setOffer(false);
    await reloadIndex();
    toast(`${title} is now a record${parent ? `, under ${parent.name}` : ''}, with this battle map.`, 'ok');
    if (go) void nav(`/e/${e.id}/plan${then}`);
    return e;
  };
  const keepAsRecord = () => run('record', () => recordIt(true).then(() => undefined));
  const keepNow = () => run('keep', () => keep().then(() => undefined));

  // Leaving with a battle map not kept asks first: keep it, leave it, or stay. (It is held in this window as well.)
  useLeaveGuard({
    dirty: unkept,
    what: info ? `the battle map of ${info.entity.name}` : name ? `the battle map of ${name}` : 'this battle map',
    keep: async () => {
      try {
        if (info) await keep(true);
        else await recordIt(false).then(() => undefined);
      } catch (x) {
        toast((x as Error).message, 'danger');
        throw x;
      }
      // Kept: the page is left at once, before it would let go of what it held.
      try {
        sessionStorage.removeItem(heldKey(info));
      } catch {
        /* nothing was held */
      }
    },
    // Left without keeping: what was held in this window goes too, so it is not offered back.
    leave: () => {
      try {
        sessionStorage.removeItem(heldKey(info));
      } catch {
        /* nothing was held */
      }
    },
  });

  /** The players' copy put in the Atlas as a map of the record at `to`, with a hidden pin on each numbered place; or drawn again there. */
  const makeMap = async (to: string, titled?: string) => {
    const form = new FormData();
    form.append(
      'plan',
      JSON.stringify({
        squares: plan.w,
        feet: plan.feet,
        areas: plan.areas.map((a) => ({
          n: a.n,
          name: names[a.n - 1] ?? a.name,
          x: a.x,
          y: a.y,
          ...(rooms[a.n - 1] && recordOf(rooms[a.n - 1]) ? { entity: recordOf(rooms[a.n - 1]) } : {}),
        })),
      }),
    );
    form.append('image', new File([await picture(true, titled)], 'plan.png', { type: 'image/png' }));
    return api.post<{ map: { id: number; name: string }; updated: boolean }>(`${to}/map`, form);
  };
  const toAtlas = () =>
    run('map', async () => {
      if (changed) await keep(true);
      const made = await makeMap(url);
      onInfo?.(await api.get<PlanInfo>(url));
      // Said as it is (planhand-3): the map is made hidden from players.
      toast(made.updated ? 'The map in the Atlas is drawn again from this battle map.' : 'It is a map in the Atlas now, hidden from players until you show it.', 'ok');
    });

  /**
   * Show it on the table display, in one press (plans-2, planhand-3): kept (as a record first, if it is of no record
   * yet), made a map in the Atlas from the players' copy or drawn again there if it has changed, shown to this
   * campaign's players (the map; its numbered pins stay hidden, as the players' copy has no numbers), and put up with
   * no fog.
   */
  const showOnTable = () =>
    run('table', async () => {
      if (!activeCampaignId) return;
      let to = url;
      let what = info?.entity.name ?? '';
      let mapId: number;
      let made: Entity | null = null;
      if (info) {
        if (changed || !saved) await keep(true);
        mapId = !info.map || info.map.behind || changed || !saved ? (await makeMap(url)).map.id : info.map.id;
      } else {
        const named =
          called.trim() ||
          (await askText({ title: 'What is it called?', body: 'It is kept as a record of that name, for you only.', initial: suggestName(), confirmLabel: 'Keep it and show it' }))?.trim();
        if (!named) return;
        made = await recordIt(false, named);
        to = `/api/entities/${encodeURIComponent(made.id)}/plan`;
        what = made.name;
        mapId = (await makeMap(to, named)).map.id;
      }
      await api.put(`/api/campaigns/${activeCampaignId}/display`, { kind: 'map', map_id: mapId, nofog: true, reveal: true });
      sayDisplayChanged();
      toast(`${what} is on the table display.`, 'ok');
      if (made) {
        void nav(`/e/${made.id}/plan?table=1`);
        return;
      }
      onInfo?.(await api.get<PlanInfo>(to));
      setOnTable(await tableAddress(activeCampaignId));
    });

  const writeKey = () =>
    run('key', async () => {
      if (!info) return;
      const there = /^##\s+(Key to the battle map|Map key)\b/im.test((await api.get<{ entity: Entity }>(`/api/entities/${encodeURIComponent(info.entity.id)}?follow=0`)).entity.body);
      if (
        there &&
        !(await ask({
          title: 'Write the key again?',
          body: 'The record’s text has a key to the battle map already. This one takes its place; anything you changed in the text itself is lost. (Earlier versions of the record are kept under History.)',
          confirmLabel: 'Write it again',
        }))
      )
        return;
      await api.post(`${url}/key`, keySection());
      // The record now names these places itself, and the key is the GM's own: kept with the plan, as drawn.
      const mine = withKey();
      if (!keyed) changeRooms(rooms, false);
      await keep(true, mine);
      toast(there ? 'The key is in the record’s text again, in place of the one there.' : `The key is in the record’s text, under “${KEY_HEADING}”.`, 'ok');
    });

  const sheet = (
    <img
      src={shown}
      width={drawing.width}
      height={drawing.height}
      ref={zoom.picture}
      onLoad={zoom.onLoad}
      className={`block h-auto w-auto max-w-full rounded-sm ${editing ? '' : 'max-h-[62vh]'}`}
      style={{
        // Fitted while it is changed by hand, it fills what the tools leave of the window.
        ...(editing ? { maxHeight: 'calc(var(--plan-view, 62vh) - 1.25rem)' } : {}),
        ...zoom.style,
        background: view.paper === 'clear' && !painted ? 'repeating-conic-gradient(#e9e6df 0% 25%, #ffffff 0% 50%) 50% / 20px 20px' : undefined,
      }}
      alt={`${name ? `Battle map of ${name}` : 'The battle map'}: a ${PLAN_LABELS[settings.kind].toLowerCase()} with ${key.length} numbered ${key.length === 1 ? 'place' : 'places'}, listed in the key below.`}
      data-testid="plan-drawing"
    />
  );
  const kindChoices = PLAN_KINDS.map((k) => [k, PLAN_LABELS[k]] as [PlanKind, string]);
  const sizeWord = fitted ? 'How large it is' : 'How much room';

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]" data-testid="plan-maker">
      {/* ---- What it is made from. On a narrow page (under 1024 px) this comes under the drawing; on a wider one, beside it. ---- */}
      <div className="order-3 grid content-start gap-4 md:grid-cols-2 lg:order-none lg:row-span-3 lg:grid-cols-1">
        <Card title="The place">
          <div className="space-y-3">
            {!info && (
              <Field label="What it is called" hint="For the title on the battle map, and to suit the rooms to the place. Suggest offers a name to suit the kind of place: ask again for another.">
                <div className="flex gap-2">
                  <input className="input min-w-0 flex-1" value={called} onChange={(e) => setCalled(e.target.value)} maxLength={80} placeholder={exampleName(settings)} data-testid="plan-called" />
                  <button
                    type="button"
                    className="btn shrink-0"
                    title="A name from the lists of place names, to suit what this is a battle map of"
                    onClick={() => setCalled(suggestName())}
                    data-testid="plan-suggest-name"
                  >
                    <Dices size={14} /> Suggest
                  </button>
                </div>
              </Field>
            )}
            {!info && (
              <Field
                label="Where it is"
                hint={
                  filedUnder && party?.place?.id === filedUnder
                    ? 'Where the party is now. Kept as a record, it is filed under this place, in its world.'
                    : filedUnder
                      ? 'Kept as a record, it is filed under this place, in its world.'
                      : 'Kept as a record, it is filed under no place. Choose one to find it under that place.'
                }
              >
                <EntityPicker value={filedUnder} types={PLACE_TYPES} placeholder="Nowhere in particular" onChange={(id) => setChosenPlace(id)} />
              </Field>
            )}
            {drawn && (
              <p className="rounded-sm border border-line bg-raised/40 p-2 text-xs" data-testid="plan-by-hand-note">
                This battle map has been changed by hand, so it is its own drawing now: these choices no longer redraw it. They are used when you{' '}
                {settings.kind === 'dungeon' ? 'redraw the rest around the rooms you have locked, or ' : ''}start again.
              </p>
            )}
            {settings.kind === 'settlement' ? (
              <>
                <Select label="How big it is" value={settings.town} onChange={(town) => set({ town })} options={Object.entries(TOWN_LABELS) as [TownSize, string][]} />
                <Select
                  label="Water"
                  value={settings.water}
                  onChange={(water) => set({ water })}
                  options={[
                    ['none', 'None'],
                    ['river', 'A river'],
                    ['coast', 'The sea, or a lake'],
                  ]}
                />
                <Select
                  label="Around it"
                  value={settings.around}
                  onChange={(around) => set({ around })}
                  options={[
                    ['fields', 'Fields'],
                    ['woods', 'Woods'],
                    ['open', 'Open ground'],
                  ]}
                />
                <div className="flex flex-col gap-1.5">
                  <Check checked={settings.walled} onChange={(walled) => set({ walled })} disabled={settings.town === 'hamlet'} hint={settings.town === 'hamlet' ? 'A hamlet has no wall.' : undefined}>
                    Walled
                  </Check>
                  <Check
                    checked={!!settings.districts && DISTRICTS[settings.town] > 0}
                    onChange={(on) => set({ districts: on })}
                    disabled={!DISTRICTS[settings.town] || !!drawn}
                    hint={DISTRICTS[settings.town] ? 'Each named for what stands in it.' : 'A hamlet or a village is one place.'}
                  >
                    In districts
                  </Check>
                </div>
              </>
            ) : (
              <Select
                label={sizeWord}
                value={settings.size}
                onChange={(size) => set({ size })}
                options={
                  settings.kind === 'ship'
                    ? [
                        ['small', 'A boat (two decks, 70 ft)'],
                        ['medium', 'A ship (three decks, 110 ft)'],
                        ['large', 'A great ship (four decks, 150 ft)'],
                      ]
                    : settings.kind === 'building'
                      ? [
                          ['small', 'Small'],
                          ['medium', 'As usual'],
                          ['large', 'Large'],
                        ]
                      : [
                          ['small', 'Cramped'],
                          ['medium', 'As usual'],
                          ['large', 'Grand'],
                        ]
                }
              />
            )}
            {(settings.kind === 'dungeon' || settings.kind === 'cave') && (
              <Select
                label="Ways through it"
                value={settings.ways}
                onChange={(ways) => set({ ways })}
                options={[
                  ['one', 'One way, with side rooms'],
                  ['some', 'A few ways round'],
                  ['many', 'Many ways round'],
                ]}
              />
            )}
            {settings.kind === 'dungeon' && (
              <div className="space-y-1.5">
                <Check checked={settings.rough} onChange={(rough) => set({ rough })} hint="As a mine or a burrow is.">
                  Roughly cut
                </Check>
                <Check checked={settings.secrets} onChange={(secrets) => set({ secrets })} hint="Only ever on a second way between rooms: nobody is shut out by missing one.">
                  Secret doors
                </Check>
                <Check checked={settings.traps} onChange={(traps) => set({ traps })} hint="Marked on your copy only.">
                  Traps
                </Check>
              </div>
            )}
            {!keyed && !own && (settings.kind === 'dungeon' || settings.kind === 'cave') && (
              <Field label={settings.kind === 'cave' ? 'Chambers' : 'Rooms'}>
                <input
                  className="input w-24"
                  type="number"
                  min={1}
                  max={MAX_NAMES}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Math.min(MAX_NAMES, Math.round(Number(e.target.value)) || 1)))}
                />
              </Field>
            )}
            <Select
              label="The lie of the land"
              value={settings.land ?? 'plain'}
              onChange={(land: Land) => set({ land: land === 'plain' ? undefined : land })}
              options={LANDS.map((l) => [l, settings.kind === 'ship' && l === 'plain' ? 'At sea' : LAND_LABELS[l].label])}
              hint={drawn ? undefined : LAND_LABELS[settings.land ?? 'plain'].hint || undefined}
              disabled={!!drawn}
            />
            <p className="text-xs text-dim" data-testid="plan-names-from">
              {keyed
                ? `Its ${names.length} numbered ${names.length === 1 ? 'place is' : 'places are'} the ones in the key below: add to them, rename them or take them away there.`
                : own
                  ? `Its ${names.length} numbered ${names.length === 1 ? 'place is' : 'places are'} the ones the record names: in its text, or as records kept under it.`
                  : settings.kind === 'ship'
                    ? 'It has the usual decks and compartments of a ship of this size. Change them in the key below.'
                    : building
                      ? 'It has the usual rooms of a building of this use. Change them in the key below.'
                      : 'The numbered places are made up to suit it. Change them in the key below, and they are yours.'}
            </p>
            <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
              <Field label="Battle map number" hint={drawn ? 'The number it was first made from.' : 'The same number and choices always give the same battle map.'}>
                <input
                  className="input w-36"
                  type="number"
                  min={1}
                  max={2147483647}
                  disabled={!!drawn}
                  value={settings.seed}
                  onChange={(e) => set({ seed: Math.max(1, Math.min(2147483647, Math.round(Number(e.target.value)) || 1)) })}
                />
              </Field>
            </div>
          </div>
        </Card>

        <Card title="How it is drawn">
          <div className="space-y-3">
            <Select
              label="Grid"
              value={view.grid}
              onChange={(grid) => setView((o) => ({ ...o, grid }))}
              options={[
                ['floor', settings.kind === 'settlement' ? 'Over the whole sheet' : 'On the floors'],
                ...(settings.kind === 'settlement' ? [] : ([['all', 'Over the whole sheet']] as ['all', string][])),
                ['none', 'None'],
              ]}
            />
            <Select
              label="Style"
              value={view.style}
              onChange={(style) => setView((o) => ({ ...o, style }))}
              options={[
                ['ink', 'Ink'],
                ['painted', 'Painted'],
              ]}
            />
            {painted && <p className="text-xs text-dim">Stone, earth, timber and grass from photographs, for a picture to play on. Ink is the one to print.</p>}
            {settings.kind !== 'settlement' && !painted && (
              <Select
                label="Rock"
                value={view.fill}
                onChange={(fill) => setView((o) => ({ ...o, fill }))}
                options={[
                  ['hatch', 'Hatched'],
                  ['solid', 'Filled in'],
                  ['none', 'Left plain'],
                ]}
              />
            )}
            {!painted && (
              <Select
                label="Paper"
                value={view.paper}
                onChange={(paper) => setView((o) => ({ ...o, paper }))}
                options={[
                  ['white', 'White'],
                  ['parchment', 'Parchment'],
                  ['clear', 'None (see-through)'],
                ]}
              />
            )}
            <div className="space-y-1.5">
              {settings.kind !== 'settlement' && (
                <Check checked={view.furnishings} onChange={(furnishings) => setView((o) => ({ ...o, furnishings }))} hint="Leave them off to dress the rooms yourself in a mapping tool.">
                  Furnishings
                </Check>
              )}
              {painted && (settings.kind === 'settlement' || view.furnishings) && (
                <Check
                  checked={view.dressing}
                  onChange={(dressing) => setView((o) => ({ ...o, dressing }))}
                  hint={
                    settings.kind === 'settlement'
                      ? 'Stalls in the square, boats at the piers, chimneys, bushes and stones. Drawing only: none of it is in the key.'
                      : 'Torches and their light, rugs, cracks, damp and cobwebs. Drawing only: none of it is in the key or in anyone’s way.'
                  }
                >
                  Dressing
                </Check>
              )}
              <Check checked={view.titled} onChange={(titled) => setView((o) => ({ ...o, titled }))}>
                Its name on the sheet
              </Check>
            </div>
          </div>
        </Card>
      </div>

      {/* ---- The drawing, with what it is of and Draw another above it, on the first screen ---- */}
      <div className="order-1 min-w-0 space-y-2 lg:order-none">
        {/* Kept or not, and the button that keeps it: first on the page, above the drawing (1.1.16). */}
        <div className="panel flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2" data-testid="plan-keep">
          {info ? (
            <button type="button" className="btn-primary" disabled={!changed || !!busy} onClick={() => void keepNow()} data-testid="plan-keep-button">
              <Tick size={14} /> {saved ? (changed ? 'Keep this one instead' : 'Kept') : 'Keep this battle map'}
            </button>
          ) : (
            <button type="button" className="btn-primary" disabled={!!busy} onClick={keepAsRecord} data-testid="plan-record">
              <BookmarkPlus size={14} /> Keep it as a record
            </button>
          )}
          {saved && changed && !sameLayout && !savesItself && (
            <button type="button" className="btn" disabled={!!busy} onClick={backToKept}>
              <Undo2 size={14} /> Back to the one kept
            </button>
          )}
          {activeCampaignId && (
            <button
              type="button"
              className="btn order-last"
              disabled={!!busy || tooBig}
              onClick={() => void showOnTable()}
              title={`Kept${info ? '' : ' as a record'}, made a map from the players’ copy, shown to the players and put on the screen at the table, with no fog`}
              data-testid="plan-show-table"
            >
              <MonitorPlay size={14} /> {busy === 'table' ? 'Putting it up…' : 'Show it on the table display'}
            </button>
          )}
          <span className="min-w-0 flex-1 text-sm" role="status" data-testid="plan-kept-state">
            <strong className={keptWord === 'Kept' ? 'text-ok' : keptWord === 'Saving…' ? '' : 'text-warn'}>{keptWord}</strong>
            <span className="text-xs text-dim">
              {' '}
              {!info
                ? `— a record for you only${filedName ? `, under ${filedName},` : ''} with this battle map and its key. Nothing is kept until you keep it.`
                : !saved
                  ? '— nothing is kept until you keep it, the key included. A change by hand keeps it.'
                  : !changed
                    ? drawn
                      ? '— with the record. What you change by hand saves itself.'
                      : '— with the record: it will be here, the same, next time.'
                    : savesItself
                      ? keySaved === 'failed'
                        ? '— it could not be saved just now. Keep it to try again.'
                        : ''
                      : '— what you change is not kept until you keep this one.'}
            </span>
          </span>
        </div>
        {onTable && (
          <div className="panel flex flex-wrap items-center gap-3 border-ok/50 bg-ok/10 p-3 text-sm" role="status" data-testid="plan-on-table">
            <MonitorPlay size={15} className="text-ok" aria-hidden />
            <span className="min-w-0 flex-1">{name} is on the table display, with no fog. Its numbers, secret doors and traps are not on it.</span>
            <a className="btn" href={onTable} target="_blank" rel="noreferrer" title="Opens the display in a new window: drag it to the second screen and press Full screen">
              <ExternalLink size={14} /> Open the display
            </a>
          </div>
        )}
        {offer && unkept && (
          <div className="panel flex flex-wrap items-center gap-3 border-warn/60 bg-warn/10 p-3 text-sm" role="status" data-testid="plan-offered">
            <span className="min-w-0 flex-1">This is the battle map you had not kept.</span>
            <button type="button" className="btn-primary" disabled={!!busy} onClick={() => void (info ? keepNow() : keepAsRecord())}>
              <Tick size={14} /> Keep it
            </button>
            <button type="button" className="btn" disabled={!!busy} onClick={discard}>
              Discard it
            </button>
          </div>
        )}
        {info?.map?.behind && (
          <div className="panel flex flex-wrap items-center gap-3 border-warn/60 bg-warn/10 p-3 text-sm" role="status" data-testid="plan-map-behind">
            <span className="min-w-0 flex-1">The map in the Atlas shows this battle map as it was.</span>
            <button type="button" className="btn" disabled={!!busy || tooBig} onClick={() => void toAtlas()}>
              <RefreshCw size={14} /> Draw it again
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-end gap-2" data-testid="plan-kind-row">
          <Select
            label="A battle map of a"
            value={settings.kind}
            onChange={(kind) => {
              set({ kind });
              setReveal((n) => n + 1);
            }}
            options={kindChoices}
            disabled={!!drawn || editing}
          />
          {building && <Select label="What it is for" value={settings.use} onChange={changeUse} options={Object.entries(BUILDING_USES).map(([k, v]) => [k, v.label])} />}
          <button type="button" className={drawn ? 'btn' : 'btn-primary'} onClick={() => void another()} data-testid="plan-another">
            <RefreshCw size={14} /> {drawn ? 'Start again' : 'Draw another'}
          </button>
        </div>
        {textMoved && (
          <div className="panel flex flex-wrap items-center gap-3 border-warn/60 bg-warn/10 p-3 text-sm" role="status">
            <span className="min-w-0 flex-1">
              {keyed ? 'The key here and the record’s text name different places.' : 'The record’s text names different places now than when this battle map was kept.'}
            </span>
            <button type="button" className="btn" onClick={() => void fromRecord()}>
              <RefreshCw size={14} /> {keyed ? 'Take the places from the text' : 'Draw it for the text as it is now'}
            </button>
            {keyed && (
              <button type="button" className="btn-ghost" onClick={leaveIt}>
                Leave them as they are
              </button>
            )}
          </div>
        )}
        {tookText && !textMoved && saved && changed && !sameLayout && !savesItself && (
          <div className="panel flex flex-wrap items-center gap-3 p-3 text-sm" role="status">
            <span className="min-w-0 flex-1">The places are taken from the text. This battle map is not kept until you keep it.</span>
            <button type="button" className="btn" onClick={backToKept}>
              <Undo2 size={14} /> Back to the one kept
            </button>
          </div>
        )}
        {keyed && !drawn && renamed(keyed) && (
          <div className="panel flex flex-wrap items-center gap-3 p-3 text-sm" role="status">
            <span className="min-w-0 flex-1">Some rooms have new names. The battle map is still drawn for the old ones.</span>
            <button type="button" className="btn" onClick={redrawForNames}>
              <RefreshCw size={14} /> Draw it to suit the names
            </button>
          </div>
        )}
        <div ref={drawingRef} className="scroll-mt-4">
          {editing ? (
            <PlanEditor
              key={plan.kind}
              plan={plan}
              names={names}
              settings={settings}
              selected={selected}
              onSelect={setSelected}
              onChange={applyEdit}
              mayRemove={mayRemove}
              canUndo={past.length > 0}
              canRedo={future.length > 0}
              onUndo={undo}
              onRedo={redo}
              onDone={doneEditing}
              onMoveInKey={moveInKey}
              zoom={zoom.controls}
              scroller={zoom.scroller}
              kept={info ? keptWord : undefined}
              doneLabel={info ? 'Done' : 'Done (not kept yet)'}
              beside={
                info ? undefined : (
                  <button type="button" className="btn" disabled={!!busy} onClick={keepAsRecord}>
                    <BookmarkPlus size={14} /> Keep it as a record
                  </button>
                )
              }
            >
              {sheet}
            </PlanEditor>
          ) : (
            <div ref={zoom.scroller} className={`panel elev-1 overflow-auto p-2 ${zoom.zoom == null ? '' : 'max-h-[80vh]'}`}>
              {/* The picture, and over each number on it a button that opens that place in the key. */}
              <div className="relative mx-auto w-fit">
                {sheet}
                {plan.areas.map((a) => (
                  <button
                    key={a.n}
                    type="button"
                    className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full hover:ring-2 hover:ring-gold focus-visible:ring-2 focus-visible:ring-gold"
                    style={{ left: `${(a.x / plan.w) * 100}%`, top: `${(a.y / plan.h) * 100}%` }}
                    aria-label={`${a.n}. ${names[a.n - 1] ?? a.name}: open it in the key`}
                    aria-pressed={selected === a.n - 1}
                    title={`${a.n}. ${names[a.n - 1] ?? a.name}`}
                    onClick={() => setSelected(selected === a.n - 1 ? null : a.n - 1)}
                    data-testid="plan-room"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-dim">
          <span>
            {plan.w} × {plan.h} squares, {plan.feet} ft to a square ({plan.w * plan.feet} × {plan.h * plan.feet} ft).
          </span>
          {!editing && (
            <span className="flex items-center gap-2">
              <span>Shown:</span>
              <Segmented
                label="Whose copy is shown"
                size="sm"
                value={view.gm ? 'gm' : 'players'}
                onChange={(v) => setView((o) => ({ ...o, gm: v === 'gm' }))}
                options={[
                  { value: 'gm', label: 'Yours', title: 'Numbers, secret doors and traps' },
                  { value: 'players', label: 'The players’', title: 'No numbers, no secret doors, no traps' },
                ]}
              />
            </span>
          )}
          {!editing && (
            <button type="button" className="btn ml-auto text-xs" onClick={startEditing} data-testid="plan-edit">
              <Pencil size={13} /> Change it by hand
            </button>
          )}
          {!editing && zoom.controls}
        </div>
      </div>

      {/* ---- Its key: straight under the drawing, where a place chosen on it opens ---- */}
      <div className="order-2 min-w-0 lg:order-none lg:col-start-2">
        <Card title="Key" aside={`${key.length} ${key.length === 1 ? 'place' : 'places'}. Open one to say what is in it.`}>
          <PlanKey
            kind={settings.kind}
            lines={key}
            rooms={rooms}
            selected={selected}
            onSelect={setSelected}
            onRooms={changeRooms}
            entityId={info?.entity.id}
            drawn={!!drawn}
            still={editing}
            under={info?.joined.under}
            onMakeRecord={info ? makeRecord : undefined}
          />
        </Card>
        {/* What this plan is joined to, and a town's districts: beside the key, where its places are. */}
        {(districts.length > 0 || info) && (
          <div className="mt-4 space-y-4">
            {districts.length > 0 && <PlanDistricts districts={districts} wards={wardsNow()} busy={!!busy} onName={nameWard} onMake={info ? makeDistrict : undefined} />}
            {info && (
              <PlanJoins
                name={info.entity.name}
                kind={settings.kind}
                joined={info.joined}
                rooms={rooms}
                recordOf={recordOf}
                wardRecords={wardsNow().flatMap((w) => w.record ?? [])}
                selected={selected}
                busy={!!busy}
                onBelow={addBelow}
              />
            )}
          </div>
        )}
      </div>

      {/* ---- What to do with it ---- */}
      <div className="order-4 min-w-0 space-y-4 lg:order-none lg:col-start-2">
        <Card title="Export and share">
          <div className="space-y-3">
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Pixels to a square">
                <select className="input w-28" value={view.px} onChange={(e) => setView((o) => ({ ...o, px: Number(e.target.value) }))}>
                  {PIXELS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {/* The players' copy first: what goes to a virtual tabletop or the table (plans-8). */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2" data-testid="plan-export-buttons">
              <span className="flex flex-wrap items-center gap-2">
                <span className="label">Picture (PNG)</span>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy || tooBig}
                  title="No numbers, no secret doors, no traps"
                  onClick={() => void run('png', async () => saveFile(await picture(true), fileName(' (players).png')))}
                  data-testid="plan-png-players"
                >
                  <Download size={14} /> For the players
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy || tooBig}
                  title="With the numbers, secret doors and traps"
                  onClick={() => void run('png', async () => saveFile(await picture(false), fileName('.png')))}
                  data-testid="plan-png"
                >
                  <Download size={14} /> For you
                </button>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <span className="label">Drawing (SVG)</span>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  title="No numbers, no secret doors, no traps"
                  onClick={() => void run('svg', () => saveFile(new Blob([copyOf(true).svg], { type: 'image/svg+xml' }), fileName(' (players).svg')))}
                  data-testid="plan-svg-players"
                >
                  <Download size={14} /> For the players
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  title="With the numbers, secret doors and traps"
                  onClick={() => void run('svg', () => saveFile(new Blob([copyOf(false).svg], { type: 'image/svg+xml' }), fileName('.svg')))}
                  data-testid="plan-svg"
                >
                  <Download size={14} /> For you
                </button>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2" data-testid="plan-print-buttons">
              <span className="label">Print</span>
              <button type="button" className="btn" disabled={!!busy} onClick={() => printIt('plan')} data-testid="plan-print-plan">
                <Printer size={14} /> The battle map
              </button>
              <button type="button" className="btn" disabled={!!busy} onClick={() => printIt('key')} data-testid="plan-print-key">
                <Printer size={14} /> The battle map and its key
              </button>
            </div>
            <p className="text-xs text-dim">
              {tooBig ? (
                <span className="text-danger">At {view.px} pixels to a square this battle map is larger than a picture can be. Choose fewer.</span>
              ) : (
                <>
                  The picture is {drawing.width} × {drawing.height} pixels. The players’ copy has no numbers, secret doors or traps; yours has them. In a mapping tool or a virtual tabletop, set the
                  grid to {view.px} pixels and it lines up with this one.
                </>
              )}
            </p>
            {info && (
              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy || tooBig}
                  onClick={() => void addPicture(true)}
                  title="The players’ copy: no numbers, no secret doors, no traps"
                  data-testid="plan-add-picture"
                >
                  <ImagePlus size={14} /> Add to the record’s pictures
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={!!busy || tooBig}
                  onClick={() => void addPicture(false)}
                  title="Your copy, with the numbers, secret doors and traps, for you only"
                >
                  Add your copy too
                </button>
                <button type="button" className="btn" disabled={!!busy || tooBig} onClick={() => void toAtlas()}>
                  <MapIcon size={14} /> {info.map ? 'Draw the Atlas map again' : 'Make it a map in the Atlas'}
                </button>
                {info.map && (
                  <Link className="btn" to={`/atlas/${info.map.id}`} data-testid="plan-open-map">
                    <MapIcon size={14} /> Open the map
                  </Link>
                )}
                <button type="button" className="btn" disabled={!!busy} onClick={writeKey}>
                  <FileText size={14} /> Write the key into the record
                </button>
                {pictureAdded && (
                  <p className="w-full text-xs" role="status" data-testid="plan-picture-added">
                    Added to the record’s pictures, for you only until you show it.{' '}
                    <Link className="text-arcane hover:underline" to={`/e/${info.entity.id}`}>
                      Open the record
                    </Link>{' '}
                    to show it on the table display from under its picture.
                  </p>
                )}
                {info.map && (
                  <p className="w-full text-xs text-dim" data-testid="plan-is-map">
                    This battle map is a map in the Atlas, “{info.map.name}”: the players’ copy, with a hidden pin on each numbered place.
                    {info.map.behind ? ' It shows the battle map as it was: draw it again to bring it up to date.' : ''}
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* ---- On paper: the drawing on one page, and the key after it. Shown only when printed. ---- */}
      <div className="wk-print wk-plan-print hidden print:block" data-testid="plan-print">
        <img src={drawingUrl} alt={`Battle map of ${name || PLAN_LABELS[settings.kind]}`} className="wk-plan-print-drawing" />
        {printKey && (
          <div className="wk-plan-print-key">
            <h1 className="mb-3 text-lg font-semibold">Key to {name || PLAN_LABELS[settings.kind]}</h1>
            {rooms.map((r, i) => (
              <section key={r.id} className="mb-3">
                <h2 className="font-semibold">
                  {i + 1}. {r.name}
                </h2>
                {key[i]?.detail && <p className="italic">{key[i].detail}</p>}
                {r.aloud.trim() && <blockquote className="my-1 border-l-2 border-neutral-400 pl-2 whitespace-pre-line">{r.aloud.trim()}</blockquote>}
                {r.items.length > 0 && (
                  <ul className="list-disc pl-5">
                    {r.items.map((it, j) => {
                      const { label, text } = itemLine(it, (id) => index.get(id)?.name);
                      return (
                        <li key={j}>
                          <strong>{label}:</strong> {printed(text)}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** A record's plan: `/e/:id/plan`. */
export function PlacePlanPage() {
  const { id = '' } = useParams();
  // Opened from the world map maker (atlas-16): a way back to the map being drawn.
  const [params] = useSearchParams();
  const fromMap = /^\d+$/.test(params.get('map') ?? '') ? params.get('map') : null;
  const worldMap = params.get('from') === 'world-map' ? (fromMap ? `/atlas/world-map?map=${fromMap}` : '/atlas/world-map?resume=1') : null;
  const { data, error, reload, setData } = useApi<PlanInfo>(`/api/entities/${encodeURIComponent(id)}/plan`);
  const { index } = useAppState();
  if (!data) return error ? <LoadProblem error={error} retry={reload} what="battle map" back={{ to: '/atlas/battle-map', label: 'Battle maps' }} /> : <Loading />;
  // The plans joined to this one, at the head of the page: the one it is in or reached from, and each way on from it.
  const ups = new Map<string, { to: string; name: string }>();
  if (data.joined.within) ups.set(data.joined.within.id, { to: planOf(data.joined.within.id, data.joined.within.n), name: data.joined.within.name });
  for (const f of data.joined.from) if (!ups.has(f.id)) ups.set(f.id, { to: planOf(f.id, f.n), name: f.name });
  const downs = new Map<string, { to: string; name: string }>();
  for (const r of data.saved?.key ?? [])
    for (const it of r.items)
      if (it.kind === 'way' && it.entity && !downs.has(it.entity) && !ups.has(it.entity)) downs.set(it.entity, { to: planOf(it.entity), name: index.get(it.entity)?.name ?? 'the way on' });
  return (
    <div>
      <PageHeader
        title={`Battle map of ${data.entity.name}`}
        subtitle={
          data.place
            ? 'Laid out from what the record says. Change what you like, draw another, and keep the one you want.'
            : 'This record is not a single place (a town, a building, a dungeon), so there is little to go on: the battle map is whatever you choose here.'
        }
        actions={
          <>
            {[...ups.values()].map((u) => (
              <Link key={`up${u.to}`} className="btn" to={u.to} data-testid="plan-head-up">
                <ArrowUpFromLine size={14} /> Up to {u.name}
              </Link>
            ))}
            {[...downs.values()].map((d) => (
              <Link key={`down${d.to}`} className="btn" to={d.to} data-testid="plan-head-down">
                <ArrowDownToLine size={14} /> Down to {d.name}
              </Link>
            ))}
            {worldMap && (
              <Link className="btn" to={worldMap} data-testid="plan-back-world">
                <ArrowLeft size={14} /> Back to the world map
              </Link>
            )}
            <Link className="btn" to={`/e/${data.entity.id}`}>
              <ArrowLeft size={14} /> The record
            </Link>
          </>
        }
      />
      {/* A new record starts a new maker: its choices are that record's. */}
      <PlanMaker key={data.entity.id} info={data} onInfo={setData} />
    </div>
  );
}

/** On a place's record: its battle map, small, if one is kept; or the way to draw one. The page asks for `info` once. */
export function PlanPanel({ entityId, name, info }: { entityId: string; name: string; info: PlanInfo | undefined }) {
  // Drawn after the page has shown itself: a city's plan takes a moment.
  const [small, setSmall] = useState('');
  const saved = info?.saved;
  useEffect(() => {
    setSmall('');
    if (!saved) return;
    const t = window.setTimeout(() => setSmall(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawPlan(makePlan(saved), { px: 12, numbers: false, title: '', gm: false }).svg)}`), 30);
    return () => window.clearTimeout(t);
  }, [saved]);
  if (!info?.place) return null;
  return (
    <section className="panel elev-1 p-4" aria-label="Battle map" data-testid="plan-panel">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="section-title flex items-center gap-2">
          <MapIcon size={15} /> Battle map
        </h2>
      </div>
      {saved ? (
        <>
          <Link to={`/e/${entityId}/plan`} className="block" tabIndex={-1} aria-hidden>
            {small ? (
              <img src={small} alt="" className="h-auto max-h-56 w-full rounded-sm border border-line bg-white object-contain" />
            ) : (
              <div className="h-32 rounded-sm border border-line bg-raised/40" />
            )}
          </Link>
          <Link className="btn mt-2" to={`/e/${entityId}/plan`} title={`The battle map kept for ${name}`}>
            <MapIcon size={14} /> Open the battle map
          </Link>
        </>
      ) : (
        <>
          <p className="mb-2 text-sm text-dim">A {PLAN_LABELS[info.suggested.kind].toLowerCase()} laid out from what this record says, drawn in ink with a grid.</p>
          <Link className="btn" to={`/e/${entityId}/plan`}>
            <MapIcon size={14} /> Draw a battle map
          </Link>
        </>
      )}
    </section>
  );
}
