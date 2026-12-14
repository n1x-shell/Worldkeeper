/**
 * The world map maker itself (1.1.4): the sheet, the tools over it, and what is beside it. It asks nothing of a server,
 * so the app's page and the page for trying it in a browser are both this, each with what it adds: the app gives it
 * records to tie parts to and the Atlas to keep a map in; the other gives it nothing.
 *
 * How it is worked: pick anything on the sheet with a click and name it, tie it to a record, change it or take it away
 * in the bar above the sheet; drag it, or use the arrow keys, to move it. Paint, Add and Remove are the other tools.
 * Everything on the map is also listed beside it, one line each, for naming many things quickly.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  Brush as BrushIcon,
  Check as Tick,
  Download,
  Eraser,
  Hand as HandIcon,
  Link2,
  Map as MapIcon,
  MapPinPlus,
  MousePointer2,
  PenLine,
  Redo2,
  RefreshCw,
  Route,
  Shuffle,
  Trash2,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  LINES,
  LINE_LABELS,
  MOST_LINES,
  GREAT_PLACES,
  AMOUNTS,
  BRUSHES,
  BRUSH_SIZES,
  LANDMARKS,
  LANDMARK_GROUPS,
  LANDMARK_LABELS,
  LANDMARK_SIZES,
  LAYOUTS,
  LAYOUT_LABELS,
  MANNER_LABELS,
  MOST_HAND_TOWNS,
  MOST_LANDMARKS,
  MOST_REALMS,
  MOST_TOWNS,
  NAME_LENGTH,
  NAME_MANNERS,
  NO_LINKS,
  NO_NAMES,
  OROS_WORLD,
  SHEET,
  addLabel,
  addLandmark,
  addLine,
  addTown,
  changeLandmark,
  changeLine,
  cleared,
  drawWorld,
  findsOwn,
  fromChoices,
  greatTown,
  letterAll,
  letterTown,
  lookTown,
  looksOf,
  makeWorld,
  moveLabel,
  moveLine,
  moveTown,
  onLand,
  otherNames,
  otherPlaces,
  ownLines,
  paint,
  removeLabel,
  removeLandmark,
  removeLine,
  removeTown,
  sizeLandmarks,
  sizeTown,
  type Amount,
  type Brush,
  type KeptWorld,
  type LandmarkKind,
  type LandmarkSize,
  type LineKind,
  type Pt,
  type Layout,
  type NameManner,
  type WorldArt,
  type WorldMap,
  type WorldDrawOptions,
  type WorldLinks,
  type WorldSettings,
} from '@shared/world/index';
import { WorldHandOverlay, samePick, type BrushSize, type HandTool, type Picked } from './WorldHand';
import { Check, Field, Segmented, Tabs } from './ui/inputs';
import { Card } from './ui/surfaces';
import { toPng } from '../lib/planPicture';
import { keepUnder, pinchZoom } from '../lib/pinch';
import { usePinch } from '../lib/usePinch';

const WIDTHS = [2000, 3000, 4000] as const;
const AMOUNT_WORDS: Record<'sea' | 'mountains' | 'woods', Record<Amount, string>> = {
  sea: { few: 'Little', some: 'Some', many: 'Much' },
  mountains: { few: 'Few', some: 'Some', many: 'Many' },
  woods: { few: 'Few', some: 'Some', many: 'Many' },
};
const BRUSH_WORDS: Record<Brush, string> = {
  land: 'Land',
  sea: 'Sea',
  high: 'Mountains',
  low: 'Lowland',
  wood: 'Woods',
  pine: 'Pines',
  marsh: 'Marsh',
  waste: 'Barrens',
  ice: 'Ice',
  ruin: 'Ruined ground',
  farm: 'Farmland',
  clear: 'Open ground',
  chasm: 'A chasm',
  cliff: 'A cliff',
  realm: 'A region’s ground',
};
const BRUSH_SAYS: Record<Brush, string> = {
  land: 'Draw over the sea to raise land from it.',
  sea: 'Draw over land to sink it under the sea.',
  high: 'Draw over land to raise mountains and hills.',
  low: 'Draw over heights to level them, and over a chasm to close it.',
  wood: 'Draw over land to grow broad-leaved woods on it.',
  pine: 'Draw over land to grow pines on it.',
  marsh: 'Draw over land to make it marsh: reeds and standing water. For a lake in it, use Sea.',
  waste: 'Draw over land to make it barren: ash, sand or stone, shown as a stipple.',
  ice: 'Draw over land to freeze it: a sheet of ice broken into plates. Mountains painted on it stand in it.',
  ruin: 'Draw over land to lay it waste: ruins, dead trees, stones and the pits of old blows, thinly.',
  farm: 'Draw over land to till it: hedged fields and farmhouses.',
  clear: 'Draw over woods, marsh, barrens, ice, ruin or farmland to make it open ground again.',
  chasm: 'Draw over land to open a chasm in it. A small brush makes a crack, a large one a canyon.',
  cliff: 'Draw along a shore to make it a cliff: its face is drawn where it looks south or west, and rocks lie off it. Lowland takes it away.',
  realm: 'Draw over land to give it to the region chosen.',
};
const SIZE_WORDS: Record<BrushSize, string> = { small: 'Small', medium: 'Medium', large: 'Large' };
/** What a picked thing is called in the list, to find its line there. */
const keyOf = (p: Picked) => (p.what === 'label' ? `label-${p.kind}-${p.slot}` : `${p.what}-${p.i}`);
const ADDING = ['town', 'capital', 'landmark', 'land', 'sea'] as const;
type Adding = (typeof ADDING)[number];
const ADD_WORDS: Record<Adding, string> = { town: 'A town', capital: 'A chief city and its region', landmark: 'A landmark', land: 'A land’s name', sea: 'The sea’s name' };
type List = 'towns' | 'regions' | 'landmarks' | 'lands';
type Run = (what: string, fn: () => Promise<void> | void) => Promise<void>;

/** A name typed without the map being made again at every letter: it is given when the typing stops, or on leaving. */
function NameInput(props: {
  value: string;
  onCommit: (text: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
  onFocus?: () => void;
  testid?: string;
  /** Changed to have the keyboard put here, with what is in it selected (a thing just added, atlas-11). */
  focusOn?: number;
  /** After Enter has given the name: where the keyboard goes next. */
  onEnter?: () => void;
}) {
  const [draft, setDraft] = useState(props.value);
  const waiting = useRef<number | undefined>(undefined);
  const given = useRef(props.value);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!props.focusOn) return;
    // After the click that added the thing has done with the keyboard (a click on the sheet takes it away from fields).
    const t = window.setTimeout(() => {
      box.current?.focus();
      box.current?.select();
    }, 0);
    return () => window.clearTimeout(t);
  }, [props.focusOn]);
  useEffect(() => {
    if (props.value !== given.current) {
      given.current = props.value;
      setDraft(props.value);
    }
  }, [props.value]);
  const give = (text: string) => {
    window.clearTimeout(waiting.current);
    if (text === given.current) return;
    given.current = text;
    props.onCommit(text);
  };
  useEffect(() => () => window.clearTimeout(waiting.current), []);
  return (
    <input
      ref={box}
      className={`input ${props.className ?? ''}`}
      aria-label={props.label}
      value={draft}
      maxLength={NAME_LENGTH}
      placeholder={props.placeholder}
      data-testid={props.testid}
      onFocus={props.onFocus}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        window.clearTimeout(waiting.current);
        waiting.current = window.setTimeout(() => give(text), 450);
      }}
      onBlur={() => give(draft)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        give(draft);
        props.onEnter?.();
      }}
    />
  );
}

/** How many times its frame's width the sheet can be drawn (1.1.11), by the buttons; and the most, by the wheel. */
const ZOOMS = [1, 1.5, 2, 3, 4];
const ZOOM_MOST = ZOOMS[ZOOMS.length - 1];
/** A map number at random: for another world, and for a bare land. */
const anySeed = () => 1 + Math.floor(Math.random() * 2147483646);
/** The lines the pen draws. A border is not one of them: borders follow the regions' ground, and are only carried onto a part drawn closer. */
const DRAWN_LINES: LineKind[] = ['river', 'road', 'track', 'seaway', 'wall'];
const LINE_HINTS: Record<LineKind, string> = {
  river: 'A river, from its spring to the sea or a lake.',
  road: 'A made road, ruled firm.',
  track: 'A track or a lesser way, dotted.',
  seaway: 'A way over the sea, dotted pale on the water.',
  wall: 'A wall across the country, heavy and broken by its towers.',
  border: 'A border between regions.',
};

export function WorldMapStudio(props: {
  kept: KeptWorld;
  onKept: (next: KeptWorld) => void;
  /** How a file the page has made is handed to the reader. */
  save: (blob: Blob, name: string) => Promise<void> | void;
  /** In the app: something to choose a record with, and what a record is called. */
  renderRecordPicker?: (value: string | null, onChange: (id: string | null) => void) => ReactNode;
  recordName?: (id: string) => string | undefined;
  /** In the app: what else there is to start a new world from (the records of a world). */
  newWorldExtra?: ReactNode;
  /** In the app (1.1.27, firstrun-4): another way to begin, before the map of Oros (a map of the GM's own world). */
  beginExtra?: ReactNode;
  /**
   * In the app (1.1.16): how the page draws a map to keep it, from the header, with the lettering and engravings the
   * maker has; empty until they are here.
   */
  drawerRef?: MutableRefObject<((k: KeptWorld) => { svg: string; width: number; height: number }) | null>;
  /** What the page has to say (1.1.16), shown over the sheet when the maker has nothing of its own to say. */
  said?: ReactNode;
  /** A word from the page about where the drawing goes, under the sheet's own settings. */
  note?: string;
  /**
   * In the app (1.1.16): asked before a map is begun again over the one in hand; false leaves it as it is. A map kept in
   * the Atlas is not to be drawn over by a click.
   */
  askBegin?: () => Promise<boolean>;
  /** In the app (1.1.16): a new world to begin on as the maker opens, chosen before it was shown. */
  startWith?: 'made' | 'bare' | 'oros';
  /** Told when a change is made by hand, so the page can drop what it said of the map before. */
  onChanged?: () => void;
  /** In the app: what leads down from a picked city or region (1.1.7): its plan, and the country about it drawn closer. */
  renderDown?: (of: { what: 'town'; i: number } | { what: 'region'; slot: number }, map: WorldMap) => ReactNode;
}) {
  const { kept } = props;
  const { settings, title, borders, roads, links } = kept;
  const names = settings.names ?? NO_NAMES;
  const byHand = !!settings.changes;
  const marks = settings.changes?.landmarks ?? [];
  const [px, setPx] = useState<number>(2000);
  const [fonts, setFonts] = useState<WorldDrawOptions['fonts']>();
  // The engravings the sheet is made of. Until they are here (or are known not to be coming) nothing is shown, so that
  // the sheet is not seen drawn one way and then another.
  const [art, setArt] = useState<WorldArt | null>();
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const [tool, setTool] = useState<HandTool>('select');
  // The pen (1.1.8): the kind of line it draws, and the points of the line being drawn.
  const [line, setLine] = useState<LineKind>('river');
  const [pen, setPen] = useState<Pt[]>([]);
  const lines = settings.changes?.lines ?? [];
  const penDone = () => {
    if (pen.length < 2) return;
    const next = addLine(settings, line, pen);
    setPen([]);
    if (!next) return setSaid(`A sheet takes ${MOST_LINES} lines drawn on it, and this one has them.`);
    hand(withSettings(next));
  };
  const [brush, setBrush] = useState<Brush>('land');
  const [size, setSize] = useState<BrushSize>('medium');
  const [brushRealm, setBrushRealm] = useState(0);
  const [adding, setAdding] = useState<Adding>('town');
  const [mark, setMark] = useState<LandmarkKind>('tree');
  const [markSize, setMarkSize] = useState<LandmarkSize>('medium');
  // Which engraving of its kind the next landmark is put down as: none chosen, by its place.
  const [markLook, setMarkLook] = useState<number | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  // The thing last added, so that its name is ready to type as it is put down (atlas-11), and a count of the adding.
  const [added, setAdded] = useState<{ key: string; at: number } | null>(null);
  const pickAdded = (p: Picked) => {
    pick(p);
    setAdded((was) => ({ key: keyOf(p), at: (was?.at ?? 0) + 1 }));
  };
  const [list, setList] = useState<List>('towns');
  const listBox = useRef<HTMLOListElement>(null);
  const [past, setPast] = useState<KeptWorld[]>([]);
  const [future, setFuture] = useState<KeptWorld[]>([]);
  // The sheet drawn larger than its frame (1.1.11): how many times, and the frame it is moved about in.
  const [zoom, setZoom] = useState(1);
  // The hand: while it is on, a drag anywhere moves the sheet and nothing on it is picked or changed.
  const [looking, setLooking] = useState(false);
  const frame = useRef<HTMLDivElement | null>(null);
  const [frameBox, setFrameBox] = useState<HTMLDivElement | null>(null);
  const toFrame = (el: HTMLDivElement | null) => {
    frame.current = el;
    setFrameBox(el);
  };
  // What is to stay where it is in the frame while the sheet is drawn larger or smaller: a place on the sheet (as parts
  // of its width and height), and where in the frame that place is.
  const stays = useRef<{ fx: number; fy: number; px: number; py: number } | null>(null);
  // Two fingers (1.1.35): the size the sheet had when they went down, and the place on it that was between them, which
  // stays between them as they spread, pinch or move together.
  const zoomNow = useRef(zoom);
  zoomNow.current = zoom;
  const pinched = useRef<{ k: number; fx: number; fy: number } | null>(null);
  const inFrame = (el: HTMLElement, mid: { x: number; y: number }) => {
    const box = el.getBoundingClientRect();
    return [mid.x - box.left, mid.y - box.top];
  };
  usePinch(frameBox, {
    start: (mid) => {
      const el = frame.current;
      if (!el) return;
      const [px, py] = inFrame(el, mid);
      pinched.current = { k: zoomNow.current, fx: (el.scrollLeft + px) / el.scrollWidth, fy: (el.scrollTop + py) / el.scrollHeight };
    },
    move: (scale, mid) => {
      const [el, p] = [frame.current, pinched.current];
      if (!el || !p) return;
      const k = pinchZoom(p.k, 1, scale, 1, ZOOM_MOST);
      const [px, py] = inFrame(el, mid);
      if (k === zoomNow.current) {
        const to = keepUnder(p, el.scrollWidth, el.scrollHeight, px, py);
        [el.scrollLeft, el.scrollTop] = [to.left, to.top];
        return;
      }
      stays.current = { fx: p.fx, fy: p.fy, px, py };
      zoomNow.current = k;
      setZoom(k);
    },
  });
  const zoomTo = (next: number, about?: { clientX: number; clientY: number }) => {
    const el = frame.current;
    const k = Math.round(Math.max(1, Math.min(ZOOM_MOST, next)) * 100) / 100;
    if (!el || k === zoom) return;
    const box = el.getBoundingClientRect();
    const [px, py] = about ? [about.clientX - box.left, about.clientY - box.top] : [el.clientWidth / 2, el.clientHeight / 2];
    stays.current = { fx: (el.scrollLeft + px) / el.scrollWidth, fy: (el.scrollTop + py) / el.scrollHeight, px, py };
    setZoom(k);
  };
  useLayoutEffect(() => {
    const [el, s] = [frame.current, stays.current];
    if (!el || !s) return;
    const to = keepUnder(s, el.scrollWidth, el.scrollHeight, s.px, s.py);
    [el.scrollLeft, el.scrollTop] = [to.left, to.top];
    stays.current = null;
  }, [zoom]);
  // Ctrl (or ⌘) and the wheel draw it nearer or farther about the pointer. A wheel alone moves over the sheet, as it
  // moves over anything that is larger than its frame.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomTo(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
  /** A place on the sheet brought into view, if the sheet is larger than its frame and the place is out of it. */
  const reveal = (x: number, y: number) => {
    const el = frame.current;
    if (!el || zoom === 1) return;
    const [cx, cy] = [(x / SHEET.w) * el.scrollWidth, (y / SHEET.h) * el.scrollHeight];
    const edge = 60;
    if (cx > el.scrollLeft + edge && cx < el.scrollLeft + el.clientWidth - edge && cy > el.scrollTop + edge && cy < el.scrollTop + el.clientHeight - edge) return;
    el.scrollTo({ left: cx - el.clientWidth / 2, top: cy - el.clientHeight / 2 });
  };
  // A part made again (1.1.11): which part (a region, or the whole map), and how.
  const [againWhere, setAgainWhere] = useState<number | null>(null);
  const [againChiefs, setAgainChiefs] = useState(false);
  const [againStay, setAgainStay] = useState(false);
  const [againManner, setAgainManner] = useState<NameManner | null>(null);

  /** A change that Undo takes back. */
  const hand = (next: KeptWorld | null) => {
    if (!next) return;
    setPast((p) => [...p.slice(-29), kept]);
    setFuture([]);
    props.onKept(next);
    setSaid('');
    props.onChanged?.();
  };
  const withSettings = (next: WorldSettings | null): KeptWorld | null => (next ? { ...kept, settings: next } : null);
  const undo = () => {
    setPast(past.slice(0, -1));
    setFuture([kept, ...future]);
    props.onKept(past[past.length - 1]);
    setPicked(null);
  };
  const redo = () => {
    setPast([...past, kept]);
    setFuture(future.slice(1));
    props.onKept(future[0]);
    setPicked(null);
  };
  // Ctrl+Z undoes, Ctrl+Shift+Z and Ctrl+Y redo (atlas-17), as they do anywhere, but not while a name is being typed
  // (the field undoes its own typing) or a question is asked over the page. With the pen, Ctrl+Z takes back a point.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      const at = e.target as HTMLElement | null;
      if (at && (/^(input|textarea|select)$/i.test(at.tagName) || at.isContentEditable)) return;
      if (document.querySelector('[data-overlay]')) return;
      e.preventDefault();
      if (k === 'z' && !e.shiftKey) {
        if (tool === 'draw' && pen.length) setPen(pen.slice(0, -1));
        else if (past.length) undo();
      } else if (future.length) redo();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  useEffect(() => {
    let live = true;
    void import('../lib/worldFonts').then((m) => live && setFonts(m.WORLD_FONTS)).catch(() => undefined);
    void import('../lib/worldArt').then((m) => live && setArt(m.WORLD_ART)).catch(() => live && setArt(null));
    return () => {
      live = false;
    };
  }, []);
  const map = useMemo(() => makeWorld(settings), [settings]);
  // Not drawn until the engravings are in hand (or known to be missing): a sheet drawn before then is never shown (1.1.36).
  const drawing = useMemo(() => (art === undefined ? null : drawWorld(map, { title, borders, roads, px, fonts, art: art ?? undefined })), [map, title, borders, roads, px, fonts, art]);
  // The page keeps the map from its header: it is drawn as it is here, once the lettering and engravings are in hand.
  const drawerRef = props.drawerRef;
  useEffect(() => {
    if (!drawerRef) return;
    drawerRef.current =
      art === undefined || !drawing ? null : (k) => (k === kept ? drawing : drawWorld(makeWorld(k.settings), { title: k.title, borders: k.borders, roads: k.roads, px, fonts, art: art ?? undefined }));
  }, [drawerRef, kept, drawing, px, fonts, art]);
  // Shown from a file of its own in the browser's keeping: a sheet is a couple of megabytes, too long for an address.
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!drawing) return;
    const url = URL.createObjectURL(new Blob([drawing.svg], { type: 'image/svg+xml' }));
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [drawing]);

  // ---- Everything on the map, each with what it is called -----------------------------------------------------------------
  const tidy = (text: string) => text.toLowerCase().replace(/(^|[\s-])\S/g, (c) => c.toUpperCase());
  const written = (kind: 'land' | 'realm' | 'sea', slot: number) => tidy(map.labels.find((l) => l.kind === kind && l.slot === slot)?.lines.join(' ') ?? '');
  const chiefs = map.towns.map((t, i) => ({ t, i })).filter((c) => c.t.capital);
  const regionNames = chiefs.map((_, k) => names.realms[k]?.trim() || written('realm', k) || map.regionNames[k] || `Region ${k + 1}`);
  /** What a picked thing is: the kind of thing, its name as typed, its name as shown, and the record it is. */
  const about = (p: Picked): { kind: string; value: string; shown: string; link: string | null } | null => {
    // A line has no name and is no record: it has a bar of its own.
    if (p.what === 'line') return null;
    if (p.what === 'town') {
      const t = map.towns[p.i];
      return t ? { kind: t.capital ? 'Chief city' : 'Town', value: names.towns[p.i] ?? '', shown: t.name, link: links.towns[p.i] ?? null } : null;
    }
    if (p.what === 'landmark') {
      const l = marks[p.i];
      return l ? { kind: LANDMARK_LABELS[l.kind], value: l.name, shown: 'Its name, if it is to have one', link: links.landmarks?.[p.i] ?? null } : null;
    }
    const lettered = map.labels.some((l) => l.kind === p.kind && l.slot === p.slot);
    // A region is its chief city's whether or not its name is lettered on the sheet.
    if (!lettered && !(p.kind === 'realm' && p.slot < chiefs.length)) return null;
    if (p.kind === 'sea') return { kind: 'The sea', value: names.sea, shown: written('sea', 0), link: links.sea };
    const part = p.kind === 'realm' ? 'realms' : 'lands';
    return {
      kind: p.kind === 'realm' ? 'Region' : 'Land',
      value: names[part][p.slot] ?? '',
      // A region too small for its name to be lettered still has one (1.1.38), and is made a record by it.
      shown: written(p.kind, p.slot) || (p.kind === 'realm' ? (map.regionNames[p.slot] ? `${map.regionNames[p.slot]} (not lettered)` : 'Not lettered on the sheet') : ''),
      link: links[part][p.slot] ?? null,
    };
  };
  const listed = <T,>(of: T[], i: number, value: T, empty: T): T[] => {
    const next = [...of];
    while (next.length <= i) next.push(empty);
    next[i] = value;
    return next;
  };
  /** A name changed as it is typed: not one of the changes Undo counts. */
  const setName = (p: Picked, text: string) => {
    if (p.what === 'line') return;
    const t = text.slice(0, NAME_LENGTH);
    if (p.what === 'landmark') return props.onKept({ ...kept, settings: changeLandmark(settings, p.i, { name: t }) });
    const n = settings.names ?? NO_NAMES;
    const next =
      p.what === 'town'
        ? { ...n, towns: listed(n.towns, p.i, t, '') }
        : p.kind === 'sea'
          ? { ...n, sea: t }
          : p.kind === 'realm'
            ? { ...n, realms: listed(n.realms, p.slot, t, '') }
            : { ...n, lands: listed(n.lands, p.slot, t, '') };
    props.onKept({ ...kept, settings: { ...settings, names: next } });
  };
  const setLink = (p: Picked, id: string | null) => {
    if (p.what === 'line') return;
    const l: WorldLinks =
      p.what === 'town'
        ? { ...links, towns: listed(links.towns, p.i, id, null) }
        : p.what === 'landmark'
          ? { ...links, landmarks: listed(links.landmarks ?? [], p.i, id, null) }
          : p.kind === 'sea'
            ? { ...links, sea: id }
            : p.kind === 'realm'
              ? { ...links, realms: listed(links.realms, p.slot, id, null) }
              : { ...links, lands: listed(links.lands, p.slot, id, null) };
    // A part that becomes a record takes the record's name.
    const called = id ? props.recordName?.(id) : undefined;
    const base = { ...kept, links: l };
    if (!called) return props.onKept(base);
    const t = called.slice(0, NAME_LENGTH);
    if (p.what === 'landmark') return props.onKept({ ...base, settings: changeLandmark(settings, p.i, { name: t }) });
    const n = settings.names ?? NO_NAMES;
    const next =
      p.what === 'town'
        ? { ...n, towns: listed(n.towns, p.i, t, '') }
        : p.kind === 'sea'
          ? { ...n, sea: t }
          : p.kind === 'realm'
            ? { ...n, realms: listed(n.realms, p.slot, t, '') }
            : { ...n, lands: listed(n.lands, p.slot, t, '') };
    props.onKept({ ...base, settings: { ...settings, names: next } });
  };
  const without = <T,>(of: T[] | undefined, i: number) => (of ?? []).filter((_, k) => k !== i);
  const remove = (p: Picked) => {
    setPicked(null);
    if (p.what === 'line') return hand(withSettings(removeLine(settings, p.i)));
    if (p.what === 'landmark') return hand({ ...kept, settings: removeLandmark(settings, p.i), links: { ...links, landmarks: without(links.landmarks, p.i) } });
    if (p.what === 'town') {
      const town = map.towns[p.i];
      const k = map.towns.slice(0, p.i).filter((t) => t.capital).length;
      const next = removeTown(settings, p.i);
      if (!next) return;
      return hand({ ...kept, settings: next, links: { ...links, towns: without(links.towns, p.i), realms: town?.capital ? without(links.realms, k) : links.realms } });
    }
    if (p.kind === 'realm') return setSaid('A region’s name goes with its chief city: take the city away and its region goes too.');
    hand({ ...kept, settings: removeLabel(settings, p.kind, p.slot), links: p.kind === 'sea' ? { ...links, sea: null } : { ...links, lands: without(links.lands, p.slot) } });
  };
  const move = (p: Picked, x: number, y: number) =>
    hand(
      withSettings(
        p.what === 'town'
          ? moveTown(settings, p.i, x, y)
          : p.what === 'landmark'
            ? changeLandmark(settings, p.i, { x, y })
            : p.what === 'line'
              ? moveLine(settings, p.i, x, y)
              : moveLabel(settings, p.kind, p.slot, x, y),
      ),
    );
  const addAt = (x: number, y: number) => {
    if (adding === 'landmark') {
      const put = addLandmark(settings, mark, x, y, '', markSize);
      if (!put) return setSaid(`A sheet takes ${MOST_LANDMARKS} landmarks, and this one has them.`);
      const next = markLook === null ? put : changeLandmark(put, marks.length, { look: markLook });
      hand(withSettings(next));
      return pickAdded({ what: 'landmark', i: marks.length });
    }
    if (adding === 'land' || adding === 'sea') {
      const next = addLabel(settings, adding, x, y);
      if (!next) return setSaid(adding === 'sea' ? 'The sea has its name on the map already. Pick it to change or move it.' : 'A sheet names three lands, and this one has them.');
      hand(withSettings(next));
      return pickAdded({ what: 'label', kind: adding, slot: next.changes!.labels.filter((l) => l.kind === adding).length - 1 });
    }
    if (!onLand(map, x, y)) return setSaid('That is the sea. Put it on land, or paint land there first.');
    const next = addTown(settings, x, y, '', adding === 'capital');
    if (!next) return setSaid(adding === 'capital' ? `A sheet takes ${MOST_REALMS} regions, and this one has them.` : `A sheet takes ${MOST_HAND_TOWNS} lesser towns, and this one has them.`);
    hand(withSettings(next));
    pickAdded({ what: 'town', i: next.changes!.towns.length - 1 });
  };
  const pick = (p: Picked | null) => {
    setPicked(p);
    if (p && p.what !== 'line') setList(p.what === 'town' ? 'towns' : p.what === 'landmark' ? 'landmarks' : p.kind === 'realm' ? 'regions' : 'lands');
  };
  // A thing picked on the sheet has its line in the list opened, and that line brought into the list's view (atlas-8):
  // only the list moves, never the page, so the sheet stays where it is.
  const pickedKey = picked && picked.what !== 'line' ? keyOf(picked) : null;
  useEffect(() => {
    if (!pickedKey) return;
    const frameId = window.requestAnimationFrame(() => {
      const box = listBox.current;
      const line = box?.querySelector<HTMLElement>(`[data-row="${pickedKey}"]`);
      if (!box || !line) return;
      if (line.offsetTop < box.scrollTop || line.offsetTop + line.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, line.offsetTop - 8);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [pickedKey, list]);
  const fromList = (p: Picked) => {
    setPicked(p);
    // With Add on, a name typed in the list leaves Add on (atlas-11); with anything else, the line picks the thing.
    if (tool !== 'add') setTool('select');
    // With the sheet drawn larger, what is chosen in the list is brought into view.
    const at = p.what === 'town' ? map.towns[p.i] : p.what === 'landmark' ? map.landmarks[p.i] : p.what === 'label' ? map.labels.find((l) => l.kind === p.kind && l.slot === p.slot) : undefined;
    if (at) reveal(at.x, at.y);
  };
  // ---- A part made again (1.1.11) -------------------------------------------------------------------------------------------
  const againRegion = againWhere !== null && againWhere < chiefs.length ? againWhere : undefined;
  const tied = (of: (string | null)[] | undefined) => (of ?? []).map((id, i) => (id ? i : -1)).filter((i) => i >= 0);
  const tiedTowns = tied(links.towns);
  const placesAgain = () => {
    setPicked(null);
    const made = otherPlaces(settings, anySeed(), { region: againRegion, chiefs: againRegion === undefined && againChiefs, stay: againStay ? tiedTowns : [] });
    if (!made.count) {
      if (againStay && tiedTowns.length) return setSaid('No town was moved: those there are tied to records, and were left where they are.');
      return setSaid(againRegion === undefined ? 'There is no town to find another place for.' : `${regionNames[againRegion]} has no lesser town to find another place for.`);
    }
    hand(withSettings(made.settings));
    setSaid(`${some(made.count, 'town has', 'towns have')} another place. Undo puts ${made.count === 1 ? 'it' : 'them'} back.`);
  };
  const namesAgain = () => {
    const made = otherNames(settings, anySeed(), {
      manner: againManner ?? settings.manner ?? 'land',
      region: againRegion,
      stay: { towns: tiedTowns, realms: tied(links.realms), lands: tied(links.lands), sea: !!links.sea },
    });
    if (!made.count) return setSaid('Everything there is tied to a record, and is called what its record is.');
    hand(withSettings(made.settings));
    setSaid(`${some(made.count, 'name', 'names')} made again. Undo brings back ${made.count === 1 ? 'the old one' : 'the old ones'}.`);
  };
  /** A world made anew from the choices: nothing of this one is kept, not its names nor which records its parts were. */
  const newWorld = () => {
    setPicked(null);
    const { names: _names, fine: _fine, ...fresh } = fromChoices(settings);
    // A new world's names are from the lists, each to suit its ground, unless another manner is chosen.
    const manner = settings.manner ?? 'land';
    hand({ ...kept, settings: { ...fresh, manner, realms: Math.max(1, Math.min(MOST_REALMS, settings.realms)), towns: Math.max(0, Math.min(MOST_TOWNS, settings.towns)) }, links: NO_LINKS });
  };
  const chosen = picked ? about(picked) : null;
  /** The engravings the picked thing may be drawn with, and which of them it is (none chosen: by its place). */
  const looks = (() => {
    if (!art || !picked || picked.what === 'label') return null;
    if (picked.what === 'town') {
      // A city has the engravings of its kind, and after them the great places, any of which it may be drawn as.
      const t = map.towns[picked.i];
      if (!t) return null;
      const is = t.great === undefined;
      return { list: art[t.capital ? 'city' : 'town'], now: is ? t.look : undefined, chance: is && t.look === undefined, great: art.great, greatNow: t.great, words: null };
    }
    const l = marks[picked.i];
    const kind = l ? looksOf(l.kind) : null;
    if (!l || !kind || art[kind].length < 2) return null;
    // A great place is always one of them: none is given by chance.
    return l.kind === 'wonder'
      ? { list: art[kind], now: (l.look ?? 0) % art[kind].length, chance: null, great: null, greatNow: undefined, words: GREAT_PLACES.map((g) => g.label) }
      : { list: art[kind], now: l.look, chance: l.look === undefined, great: null, greatNow: undefined, words: null };
  })();
  /** The engravings the kind of landmark about to be put down may be drawn with. */
  const addLooks = (() => {
    const kind = art ? looksOf(mark) : null;
    return art && kind && art[kind].length > 1 ? art[kind] : null;
  })();
  const setLook = (look: number | null) => {
    if (picked?.what === 'town') hand(withSettings(lookTown(settings, picked.i, look)));
    if (picked?.what === 'landmark') hand(withSettings(changeLandmark(settings, picked.i, { look: look ?? undefined })));
  };
  /** A bare land to build on by hand: a new land from the choices, with nothing on it. */
  const bareLand = () => {
    setPicked(null);
    setList('towns');
    const { names: _names, fine: _fine, ...fresh } = fromChoices(settings);
    hand({ ...kept, settings: cleared({ ...fresh, manner: settings.manner ?? 'land', seed: anySeed(), realms: 1, towns: 0 }), links: NO_LINKS });
    setSaid('A bare land. Paint its mountains and woods, then Add its cities, its landmarks and its names.');
  };
  const oros = () => (setPicked(null), hand(OROS_WORLD));
  /** A way of beginning again, asked about first where the page asks (a map kept in the Atlas). */
  const begin = (fn: () => void) => () =>
    void (async () => {
      if (props.askBegin && !(await props.askBegin())) return;
      fn();
    })();
  // A beginning chosen before the maker opened (1.1.16): the drawing it replaces is still there to Undo.
  useEffect(() => {
    if (props.startWith === 'made') newWorld();
    else if (props.startWith === 'bare') bareLand();
    else if (props.startWith === 'oros') oros();
    // Once, as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const file = (title.trim() || 'World map').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const run: Run = async (what, fn) => {
    setBusy(what);
    setSaid('');
    try {
      await fn();
    } catch (e) {
      setSaid((e as Error).message);
    } finally {
      setBusy('');
    }
  };
  const set = (more: Partial<WorldSettings>) => props.onKept({ ...kept, settings: { ...settings, ...more } });
  const count = (label: string, value: number, low: number, high: number, change: (n: number) => void, hint?: string) => (
    <Field label={label} hint={hint}>
      <input
        className="input w-24"
        type="number"
        min={low}
        max={high}
        value={value}
        disabled={byHand}
        onChange={(e) => change(Math.max(low, Math.min(high, Math.round(Number(e.target.value)) || low)))}
      />
    </Field>
  );
  const amount = (label: string, which: 'sea' | 'mountains' | 'woods') => (
    <Field label={label}>
      <select className="input" value={settings[which]} disabled={byHand} onChange={(e) => set({ [which]: e.target.value as Amount })}>
        {AMOUNTS.map((a) => (
          <option key={a} value={a}>
            {AMOUNT_WORDS[which][a]}
          </option>
        ))}
      </select>
    </Field>
  );
  const choose = <T extends string>(label: string, value: T, options: readonly T[], words: Record<T, string>, change: (v: T) => void, width = 'w-44', testid?: string) => (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="text-dim">{label}</span>
      <select className={`input ${width}`} value={value} onChange={(e) => change(e.target.value as T)} data-testid={testid}>
        {options.map((o) => (
          <option key={o} value={o}>
            {words[o]}
          </option>
        ))}
      </select>
    </label>
  );
  const SIZES = Object.keys(LANDMARK_SIZES) as LandmarkSize[];

  /** Over the sheet, for the thing picked (or just added): what it is, its name, its record, and taking it away. */
  const pickedBar =
    picked && picked.what !== 'line' && chosen ? (
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2" data-testid="world-picked-bar">
        <span className="label !mb-0">{chosen.kind}</span>
        <NameInput
          key={keyOf(picked)}
          value={chosen.value}
          onCommit={(text) => setName(picked, text)}
          placeholder={chosen.shown}
          label={`${chosen.kind}: its name`}
          className="h-8 w-56 py-1 text-sm"
          testid="world-picked-name"
          focusOn={added?.key === keyOf(picked) ? added.at : undefined}
          onEnter={() => (document.activeElement as HTMLElement | null)?.blur()}
        />
        {props.renderRecordPicker && <div className="w-64 max-w-full">{props.renderRecordPicker(chosen.link, (id) => setLink(picked, id))}</div>}
        <span className="grow" />
        {!(picked.what === 'label' && picked.kind === 'realm') && (
          <button type="button" className="btn" onClick={() => remove(picked)} data-testid="world-picked-remove">
            <X size={14} /> Take it away
          </button>
        )}
      </div>
    ) : null;
  /** In the list, under the line of the thing picked: the rest of what can be done with it (atlas-7, atlas-8). */
  const pickedMore = (p: Picked) => {
    if (p.what === 'line') return null;
    const c = about(p);
    if (!c) return null;
    const down =
      props.renderDown &&
      (p.what === 'town' ? props.renderDown({ what: 'town', i: p.i }, map) : p.what === 'label' && p.kind === 'realm' ? props.renderDown({ what: 'region', slot: p.slot }, map) : null);
    const town = p.what === 'town' ? map.towns[p.i] : undefined;
    const mark = p.what === 'landmark' ? marks[p.i] : undefined;
    // Over the sheet there is its record already, beside the list: here only where the list is under the sheet.
    const onlyRecord = !town && !mark && !down;
    return (
      <div className={`mt-1.5 space-y-2 border-t border-line/60 pb-1 pl-6 pt-2 text-sm ${onlyRecord ? 'lg:hidden' : ''}`} data-testid="world-picked">
        {props.renderRecordPicker && <div className="lg:hidden">{props.renderRecordPicker(c.link, (id) => setLink(p, id))}</div>}
        {(town || mark) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {town && p.what === 'town' && choose('Size', town.size ?? 'medium', SIZES, SIZE_WORDS, (z) => hand(withSettings(sizeTown(settings, p.i, z))), 'w-28', 'world-picked-size')}
            {mark && p.what === 'landmark' && (
              <>
                {choose('It is', mark.kind, LANDMARKS, LANDMARK_LABELS, (kind) => props.onKept({ ...kept, settings: changeLandmark(settings, p.i, { kind, look: undefined }) }), 'w-40')}
                {choose('Size', mark.size ?? 'medium', SIZES, SIZE_WORDS, (z) => props.onKept({ ...kept, settings: changeLandmark(settings, p.i, { size: z }) }), 'w-28', 'world-picked-size')}
                {mark.kind === 'name' && (
                  <label className="inline-flex items-center gap-2 text-sm" title="Turn the name to run along what it names: a range, a river, a rift">
                    <span className="text-dim">Turned</span>
                    <input
                      className="input w-20"
                      type="number"
                      min={-90}
                      max={90}
                      step={5}
                      value={mark.turn ?? 0}
                      onChange={(e) => props.onKept({ ...kept, settings: changeLandmark(settings, p.i, { turn: Math.max(-90, Math.min(90, Math.round(Number(e.target.value)) || 0)) }) })}
                      aria-label="How far the name is turned, in degrees"
                      data-testid="world-picked-turn"
                    />
                  </label>
                )}
              </>
            )}
            {town && p.what === 'town' && (
              <span data-testid="world-picked-lettered">
                <Check checked={!town.quiet} onChange={(v) => hand(withSettings(letterTown(settings, p.i, v)))}>
                  Its name on the sheet
                </Check>
              </span>
            )}
            {mark && p.what === 'landmark' && mark.kind !== 'name' && (
              <span data-testid="world-picked-lettered">
                <Check checked={!mark.quiet} onChange={(v) => hand(withSettings(changeLandmark(settings, p.i, { quiet: !v })))}>
                  Its name on the sheet
                </Check>
              </span>
            )}
          </div>
        )}
        {looks && (
          <div className="min-w-0" role="group" aria-label="The engraving it is drawn with" data-testid="world-looks">
            <span className="label !mb-0">Drawn as</span>
            <div className="flex min-w-0 gap-1 overflow-x-auto py-1">
              {looks.chance !== null && (
                <button
                  type="button"
                  className={`chip shrink-0 ${looks.chance ? 'border-gold text-gold' : 'border-line'}`}
                  aria-pressed={looks.chance}
                  onClick={() => setLook(null)}
                  data-testid="world-look-any"
                >
                  By chance
                </button>
              )}
              {looks.list.map((stamp, n) => (
                <button
                  key={n}
                  type="button"
                  className={`shrink-0 rounded-sm border p-0.5 ${looks.now === n ? 'border-gold ring-2 ring-gold' : 'border-line'}`}
                  style={{ background: '#f3d9b5' }}
                  aria-pressed={looks.now === n}
                  aria-label={looks.words?.[n] ?? `Engraving ${n + 1} of ${looks.list.length}`}
                  title={looks.words?.[n] ?? `Engraving ${n + 1} of ${looks.list.length}`}
                  onClick={() => setLook(n)}
                  data-testid={`world-look-${n}`}
                >
                  <img src={stamp.src} alt="" className="h-9 w-12 object-contain" />
                </button>
              ))}
            </div>
          </div>
        )}
        {looks?.great && p.what === 'town' && (
          <div className="min-w-0" role="group" aria-label="The great place it is drawn as" data-testid="world-greats">
            <span className="label !mb-0">Or as a great place</span>
            <div className="flex min-w-0 gap-1 overflow-x-auto py-1">
              {looks.great.map((stamp, n) => (
                <button
                  key={`g${n}`}
                  type="button"
                  className={`shrink-0 rounded-sm border p-0.5 ${looks.greatNow === n ? 'border-gold ring-2 ring-gold' : 'border-line'}`}
                  style={{ background: '#f3d9b5' }}
                  aria-pressed={looks.greatNow === n}
                  aria-label={GREAT_PLACES[n]?.label ?? `Great place ${n + 1}`}
                  title={GREAT_PLACES[n]?.label}
                  onClick={() => hand(withSettings(greatTown(settings, p.i, n)))}
                  data-testid={`world-great-${n}`}
                >
                  <img src={stamp.src} alt="" className="h-9 w-14 object-contain" />
                </button>
              ))}
            </div>
          </div>
        )}
        {down}
      </div>
    );
  };
  /**
   * One line of the list beside the map: a thing's name to type, and a way to take it away. The line of the thing picked
   * opens to show all that can be done with it (atlas-8), so that the list is enough on its own at any width.
   */
  const row = (of: List, p: Picked, n: number, hint?: string) => {
    const a = about(p);
    if (!a) return null;
    const on = samePick(picked, p) && (tool === 'select' || tool === 'add');
    const more = on ? pickedMore(p) : null;
    return (
      <li key={keyOf(p)} data-row={keyOf(p)} className={`rounded-sm px-1 py-0.5 ${on ? 'bg-raised/60 ring-1 ring-gold/40' : ''}`}>
        <div className="flex items-center gap-1.5">
          <span className="w-5 shrink-0 text-right text-xs text-dim">{n}</span>
          <NameInput
            value={a.value}
            onCommit={(text) => setName(p, text)}
            placeholder={a.shown}
            label={`${a.kind} ${n}${hint ? `, ${hint}` : ''}: its name`}
            className="h-8 min-w-0 flex-1 py-1 text-sm"
            onFocus={() => fromList(p)}
            testid={`world-name-${of}-${n - 1}`}
          />
          {a.link && <Link2 size={13} className="shrink-0 text-gold" aria-label="It is one of your records" />}
          {hint && <span className="shrink-0 text-[11px] text-dim">{hint}</span>}
          {!(p.what === 'label' && p.kind === 'realm') && (
            <button type="button" className="shrink-0 rounded-sm p-1 text-dim hover:text-ink" aria-label={`Take ${a.value || a.shown || a.kind} away`} onClick={() => remove(p)}>
              <X size={14} />
            </button>
          )}
        </div>
        {more}
      </li>
    );
  };
  const lands = map.labels.filter((l) => l.kind === 'land').sort((a, b) => a.slot - b.slot);
  const rows: Record<List, ReactNode[]> = {
    towns: map.towns.map((t, i) => row('towns', { what: 'town', i }, i + 1, t.capital ? 'chief city' : undefined)),
    regions: chiefs.map((_, k) => row('regions', { what: 'label', kind: 'realm', slot: k }, k + 1)),
    landmarks: marks.map((l, i) => row('landmarks', { what: 'landmark', i }, i + 1, LANDMARK_LABELS[l.kind].replace(/^An? /, ''))),
    lands: [
      ...lands.map((l) => row('lands', { what: 'label', kind: 'land', slot: l.slot }, l.slot + 1)),
      map.labels.some((l) => l.kind === 'sea') ? row('lands', { what: 'label', kind: 'sea', slot: 0 }, lands.length + 1, 'the sea') : null,
    ],
  };
  const counts: Record<List, number> = { towns: map.towns.length, regions: rows.regions.filter(Boolean).length, landmarks: marks.length, lands: rows.lands.filter(Boolean).length };
  const tab = (word: string, n: number) => (
    <span className="-mx-1.5 inline-flex items-baseline gap-1">
      {word} <span className="text-xs">{n}</span>
    </span>
  );
  const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const EMPTY: Record<List, string> = {
    towns: 'No cities or towns. Choose Add over the sheet, then “A town” or “A chief city and its region”.',
    regions: 'No regions. A region comes with its chief city: choose Add, then “A chief city and its region”.',
    landmarks: 'No landmarks. Choose Add over the sheet, then “A landmark”.',
    lands: 'Nothing is lettered. Choose Add, then “A land’s name” or “The sea’s name”.',
  };

  return (
    // Two columns down to 1024 wide (atlas-8): the list beside the sheet, narrower under 1280.
    <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[23rem_minmax(0,1fr)]">
      <div className="order-2 min-w-0 space-y-4 lg:order-1">
        <Card title="On the map" aside={some(map.towns.length + marks.length, 'place', 'places')}>
          <div className="space-y-2" data-testid="world-list">
            <Tabs
              tabs={[
                { id: 'towns', label: tab('Towns', counts.towns) },
                { id: 'regions', label: tab('Regions', counts.regions) },
                { id: 'landmarks', label: tab('Landmarks', counts.landmarks) },
                { id: 'lands', label: tab('Lands', counts.lands) },
              ]}
              value={list}
              onChange={setList}
            />
            {counts[list] ? (
              <ol ref={listBox} className="relative max-h-[32rem] space-y-0.5 overflow-y-auto pr-1" data-testid={`world-list-${list}`}>
                {rows[list]}
              </ol>
            ) : (
              <p className="py-2 text-xs text-dim">{EMPTY[list]}</p>
            )}
            {list === 'landmarks' && marks.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2 text-sm" role="group" aria-label="Make every landmark one size">
                <span className="text-dim">Make them all</span>
                {SIZES.map((z) => (
                  <button key={z} type="button" className="chip border-line" onClick={() => hand(withSettings(sizeLandmarks(settings, z)))} data-testid={`world-landmarks-${z}`}>
                    {SIZE_WORDS[z]}
                  </button>
                ))}
              </div>
            )}
            {(list === 'towns' || list === 'landmarks') && counts[list] > 1 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2 text-sm" role="group" aria-label={`Which ${list} have their names on the sheet`}>
                <span className="text-dim">Names on the sheet</span>
                <button type="button" className="chip border-line" onClick={() => hand(withSettings(letterAll(settings, list, true)))} data-testid={`world-letter-${list}-all`}>
                  All of them
                </button>
                <button type="button" className="chip border-line" onClick={() => hand(withSettings(letterAll(settings, list, false)))} data-testid={`world-letter-${list}-none`}>
                  None
                </button>
              </div>
            )}
            <p className="text-xs text-dim">Type a name to change it. A name left empty is made up. Pick a thing here or on the sheet: its line opens with all that can be done with it.</p>
          </div>
        </Card>

        <Card title="Start a new map">
          <div className="space-y-3">
            {/* The ways to begin (atlas-7): here, and not over the sheet, so that the sheet has the room. */}
            <div className="space-y-2" role="group" aria-label="Begin a map">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn"
                  onClick={begin(newWorld)}
                  title="The app makes a world from the choices below: its land, mountains, woods, regions and towns"
                  data-testid="world-start-made"
                >
                  <Wand2 size={14} /> A world made for you
                </button>
                <button type="button" className="btn" onClick={begin(bareLand)} title="A new land with nothing on it, to build up by hand" data-testid="world-start-bare">
                  <PenLine size={14} /> A bare land, by hand
                </button>
                {props.beginExtra}
                <button
                  type="button"
                  className="btn"
                  onClick={begin(oros)}
                  title="The world that comes with the app, drawn here by hand: a map to learn the tools on, or to make your own from"
                  data-testid="world-start-oros"
                >
                  <MapIcon size={14} /> The map of Oros
                </button>
              </div>
              <p className="text-xs text-dim">Whichever you begin with, every part of it can be changed by hand, and Undo takes the beginning back.</p>
            </div>
            <p className="label !mb-0 border-t border-line pt-3">A world made for you: its choices</p>
            {byHand && (
              <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3" data-testid="world-by-hand">
                <p className="text-xs text-dim">This map is worked by hand, so the choices below are held: changing them would make the land anew under what is placed.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary" onClick={begin(newWorld)} data-testid="world-new">
                    <RefreshCw size={14} /> Make a new world from the choices
                  </button>
                </div>
                <p className="text-xs text-dim">That gives up this map for one the app makes, with names of its own. Undo brings this one back.</p>
              </div>
            )}
            <Field label="The shape of it" hint={LAYOUT_LABELS[settings.layout].hint}>
              <select className="input" value={settings.layout} disabled={byHand} onChange={(e) => set({ layout: e.target.value as Layout })}>
                {LAYOUTS.map((l) => (
                  <option key={l} value={l}>
                    {LAYOUT_LABELS[l].label}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-3 gap-2">
              {amount('Sea', 'sea')}
              {amount('Mountains', 'mountains')}
              {amount('Woods', 'woods')}
            </div>
            <Field
              label="The names it makes up"
              hint={
                byHand
                  ? 'For what you add from now on: on a map worked by hand, the names already there are kept.'
                  : 'Each to suit where the thing stands: a harbour’s name on the coast, a pass’s in the mountains. A manner tilts them all one way.'
              }
            >
              <select
                className="input"
                value={settings.manner ?? ''}
                onChange={(e) => {
                  const { manner: _was, ...rest } = settings;
                  props.onKept({ ...kept, settings: e.target.value ? { ...rest, manner: e.target.value as NameManner } : rest });
                }}
                data-testid="world-manner"
              >
                {!settings.manner && <option value="">Made of sounds, as before</option>}
                {NAME_MANNERS.map((m) => (
                  <option key={m} value={m}>
                    {MANNER_LABELS[m]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex flex-wrap gap-3">
              {count('Regions', settings.realms, 1, MOST_REALMS, (n) => set({ realms: n }), 'Each with its chief city.')}
              {count('Lesser towns', settings.towns, 0, MOST_TOWNS, (n) => set({ towns: n }))}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button type="button" className="btn-primary" disabled={byHand} onClick={() => set({ seed: anySeed() })} data-testid="world-another">
                <RefreshCw size={14} /> Draw another
              </button>
              {count('Map number', settings.seed, 1, 2147483647, (seed) => set({ seed }), 'The same number and choices always give the same map.')}
            </div>
            {props.newWorldExtra}
          </div>
        </Card>

        <Card title="The sheet">
          <div className="space-y-3">
            <Field label="Its title" hint="Written in the frame at the top. Leave it empty for none.">
              <input className="input" value={title} maxLength={40} onChange={(e) => props.onKept({ ...kept, title: e.target.value })} />
            </Field>
            <div className="flex flex-col gap-1.5">
              <Check checked={borders} onChange={(v) => props.onKept({ ...kept, borders: v })}>
                The lines between regions
              </Check>
              <Check checked={roads} onChange={(v) => props.onKept({ ...kept, roads: v })}>
                Roads and sea ways
              </Check>
              <Check
                checked={!!settings.fine}
                onChange={(v) => {
                  const { fine: _was, ...rest } = settings;
                  props.onKept({ ...kept, settings: v ? { ...rest, fine: true } : rest });
                }}
              >
                Drawn fine: smaller mountains and lettering, for a sheet with much on it
              </Check>
            </div>
            <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
              <Field label="Pixels across">
                <select className="input w-28" value={px} onChange={(e) => setPx(Number(e.target.value))}>
                  {WIDTHS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </Field>
              <button
                type="button"
                className="btn"
                disabled={!!busy || !drawing}
                onClick={() => drawing && void run('png', async () => props.save(await toPng(drawing.svg, drawing.width, drawing.height), `${file}.png`))}
                data-testid="world-png"
              >
                <Download size={14} /> {busy === 'png' ? 'Making it…' : 'Picture (PNG)'}
              </button>
              <button
                type="button"
                className="btn"
                disabled={!!busy || !drawing}
                onClick={() => drawing && void run('svg', () => props.save(new Blob([drawing.svg], { type: 'image/svg+xml' }), `${file}.svg`))}
                data-testid="world-svg"
              >
                <Download size={14} /> Drawing (SVG)
              </button>
            </div>
            <p className="text-xs text-dim" data-testid="world-note">
              {props.note || (drawing ? `The picture is ${drawing.width} × ${drawing.height} pixels. What you draw here is yours to use as you like.` : '')}
            </p>
          </div>
        </Card>

        <Card title="Draw a part again">
          <div className="space-y-3" data-testid="world-again">
            <p className="text-xs text-dim">One part of the map made again by chance, the rest left as it is. Undo takes it back.</p>
            <Field label="Which part">
              <select className="input" value={againRegion ?? ''} onChange={(e) => setAgainWhere(e.target.value === '' ? null : Number(e.target.value))} data-testid="world-again-where">
                <option value="">The whole map</option>
                {regionNames.map((n, k) => (
                  <option key={k} value={k}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
            <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3">
              <p className="label !mb-0">Where its towns stand</p>
              {againRegion === undefined && chiefs.length > 0 && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={againChiefs} onChange={(e) => setAgainChiefs(e.target.checked)} data-testid="world-again-chiefs" />
                  The chief cities too, and their regions with them
                </label>
              )}
              {tiedTowns.length > 0 && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={againStay} onChange={(e) => setAgainStay(e.target.checked)} data-testid="world-again-stay" />
                  Leave those tied to a record where they are
                </label>
              )}
              <button type="button" className="btn" onClick={placesAgain} data-testid="world-again-places">
                <Shuffle size={14} /> Other places for the towns
              </button>
              <p className="text-xs text-dim">
                Each town is found another place in its own region, on the land as it is now. Its name, its engraving and its record go with it. A road you drew to a town stays where you drew it.
              </p>
            </div>
            <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3">
              <p className="label !mb-0">What its parts are called</p>
              <Field label="In the manner of">
                <select className="input" value={againManner ?? settings.manner ?? 'land'} onChange={(e) => setAgainManner(e.target.value as NameManner)} data-testid="world-again-manner">
                  {NAME_MANNERS.map((m) => (
                    <option key={m} value={m}>
                      {MANNER_LABELS[m]}
                    </option>
                  ))}
                </select>
              </Field>
              <button type="button" className="btn" onClick={namesAgain} data-testid="world-again-names">
                <Type size={14} /> Other names
              </button>
              <p className="text-xs text-dim">
                {againRegion === undefined ? 'Every town and region, the lands and the sea' : 'The region and its towns'}, each named to suit where it stands. A part tied to one of your records keeps
                its record’s name.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="order-1 min-w-0 space-y-2 lg:sticky lg:top-4 lg:order-2 lg:self-start">
        <div className="panel elev-1 p-2">
          <div className="mb-2 space-y-2" data-testid="world-tools">
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="What the pointer does on the sheet"
                value={tool}
                onChange={(t) => {
                  setTool(t);
                  setLooking(false);
                  setPen([]);
                  setSaid('');
                }}
                options={[
                  {
                    value: 'select',
                    label: (
                      <span className="inline-flex items-center gap-1.5" data-testid="world-tool-move">
                        <MousePointer2 size={14} /> Select
                      </span>
                    ),
                    title: 'Pick a thing to name or change it; drag it to move it',
                  },
                  {
                    value: 'paint',
                    label: (
                      <span className="inline-flex items-center gap-1.5" data-testid="world-tool-paint">
                        <BrushIcon size={14} /> Paint
                      </span>
                    ),
                    title: 'Land and sea, mountains, woods, and whose ground is whose',
                  },
                  {
                    value: 'add',
                    label: (
                      <span className="inline-flex items-center gap-1.5" data-testid="world-tool-add">
                        <MapPinPlus size={14} /> Add
                      </span>
                    ),
                    title: 'A town, a chief city and its region, a landmark, or lettering',
                  },
                  {
                    value: 'draw',
                    label: (
                      <span className="inline-flex items-center gap-1.5" data-testid="world-tool-draw">
                        <Route size={14} /> Draw
                      </span>
                    ),
                    title: 'A river, a road, a track, a sea way or a wall, drawn point by point',
                  },
                  {
                    value: 'remove',
                    label: (
                      <span className="inline-flex items-center gap-1.5" data-testid="world-tool-remove">
                        <Eraser size={14} /> Remove
                      </span>
                    ),
                    title: 'Click a thing to take it away',
                  },
                ]}
              />
              <span className="grow" />
              {/* Undo, Redo and Clear together, wrapping as one (atlas-17). */}
              <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label="Undo and redo">
                <button type="button" className="btn" disabled={!past.length} onClick={undo} title="Undo (Ctrl+Z)" aria-keyshortcuts="Control+Z" data-testid="world-undo">
                  <Undo2 size={14} /> Undo
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!future.length}
                  onClick={redo}
                  title="Redo (Ctrl+Shift+Z or Ctrl+Y)"
                  aria-keyshortcuts="Control+Shift+Z Control+Y"
                  data-testid="world-redo"
                >
                  <Redo2 size={14} /> Redo
                </button>
                <button
                  type="button"
                  className="btn"
                  title="Take everything off the map but its land and water"
                  onClick={() => {
                    setPicked(null);
                    setList('towns');
                    hand({ ...kept, settings: cleared(settings), links: NO_LINKS });
                    setSaid('Cleared to the land and the water. Undo brings it all back.');
                  }}
                  data-testid="world-clear"
                >
                  <Trash2 size={14} /> Clear
                </button>
              </span>
            </div>

            {/* Of one height whatever the tool, so that the sheet under it never moves (atlas-7). */}
            <div className="flex h-[7.5rem] flex-wrap content-center items-center gap-x-3 gap-y-2 overflow-y-auto rounded-sm border border-line bg-raised/30 px-2 py-1.5" data-testid="world-tool-bar">
              {tool === 'select' && picked?.what === 'line' && lines[picked.i] && (
                <>
                  <span className="label !mb-0">{LINE_LABELS[lines[picked.i].kind]}</span>
                  {choose(
                    'It is',
                    lines[picked.i].kind,
                    lines[picked.i].kind === 'border' ? LINES : DRAWN_LINES,
                    LINE_LABELS,
                    (kind) => hand(withSettings(changeLine(settings, picked.i, { kind }))),
                    'w-36',
                    'world-line-is',
                  )}
                  <span className="text-xs text-dim" data-testid="world-tool-says">
                    {lines[picked.i].pts.length} points. Drag the line to move it, or one of its points to bend it; on a point, the arrow keys move it and Delete takes it out.
                  </span>
                  <span className="grow" />
                  <button type="button" className="btn" onClick={() => remove(picked)} data-testid="world-picked-remove">
                    <X size={14} /> Take it away
                  </button>
                </>
              )}
              {tool === 'select' &&
                picked?.what !== 'line' &&
                (pickedBar ? (
                  <>
                    {pickedBar}
                    <p className="w-full text-xs text-dim">The rest of what can be done with it is in its line in the list.</p>
                  </>
                ) : (
                  <p className="text-xs text-dim" data-testid="world-tool-says">
                    Click a city, a landmark or a piece of lettering to name it or change it; drag it to move it. With the keyboard: Tab to one, Enter to pick it, the arrow keys to move it (Shift for
                    longer steps).
                  </p>
                ))}
              {tool === 'paint' && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="What the brush paints">
                    {BRUSHES.map((b) => (
                      <button
                        key={b}
                        type="button"
                        className={`chip ${brush === b ? 'border-gold text-gold' : 'border-line'}`}
                        aria-pressed={brush === b}
                        onClick={() => setBrush(b)}
                        data-testid={`world-brush-${b}`}
                      >
                        {BRUSH_WORDS[b]}
                      </button>
                    ))}
                  </div>
                  {choose('Brush', size, Object.keys(BRUSH_SIZES) as BrushSize[], SIZE_WORDS, setSize, 'w-28')}
                  {brush === 'realm' && (
                    <label className="inline-flex items-center gap-2 text-sm">
                      <span className="text-dim">Region</span>
                      <select
                        className="input w-56"
                        value={Math.min(brushRealm, Math.max(0, regionNames.length - 1))}
                        onChange={(e) => setBrushRealm(Number(e.target.value))}
                        data-testid="world-brush-realm"
                      >
                        {regionNames.map((name, k) => (
                          <option key={k} value={k}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <p className="w-full text-xs text-dim" data-testid="world-tool-says">
                    {brush === 'realm' && !regionNames.length ? 'There is no region to paint for yet: add a chief city and its region first.' : BRUSH_SAYS[brush]} Painting needs a mouse, a pen or a
                    finger.
                  </p>
                </>
              )}
              {tool === 'add' && (
                <>
                  {choose('Put down', adding, ADDING, ADD_WORDS, setAdding, 'w-60', 'world-adding')}
                  {adding === 'landmark' && (
                    <>
                      <label className="inline-flex items-center gap-2 text-sm">
                        <span className="text-dim">Which</span>
                        <select
                          className="input w-56"
                          value={mark}
                          onChange={(e) => {
                            setMark(e.target.value as LandmarkKind);
                            setMarkLook(null);
                          }}
                          data-testid="world-landmark-kind"
                        >
                          {LANDMARK_GROUPS.map((g) => (
                            <optgroup key={g.label} label={g.label}>
                              {g.kinds.map((kind) => (
                                <option key={kind} value={kind}>
                                  {LANDMARK_LABELS[kind]}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </label>
                      {choose('Size', markSize, SIZES, SIZE_WORDS, setMarkSize, 'w-28', 'world-landmark-size')}
                    </>
                  )}
                  <button type="button" className="btn" onClick={() => addAt(1000, 600)} title="For when there is no pointer: it can then be moved with the arrow keys" data-testid="world-add-middle">
                    Put one in the middle
                  </button>
                  {adding === 'landmark' && addLooks && (
                    <div className="flex min-w-0 basis-full items-center gap-2" role="group" aria-label="The engraving it is put down as" data-testid="world-add-looks">
                      <span className="label !mb-0 shrink-0">Drawn as</span>
                      <div className="flex min-w-0 gap-1 overflow-x-auto py-1">
                        {mark !== 'wonder' && (
                          <button
                            type="button"
                            className={`chip shrink-0 ${markLook === null ? 'border-gold text-gold' : 'border-line'}`}
                            aria-pressed={markLook === null}
                            onClick={() => setMarkLook(null)}
                          >
                            By chance
                          </button>
                        )}
                        {addLooks.map((stamp, n) => (
                          <button
                            key={n}
                            type="button"
                            className={`shrink-0 rounded-sm border p-0.5 ${(markLook ?? (mark === 'wonder' ? 0 : -1)) === n ? 'border-gold ring-2 ring-gold' : 'border-line'}`}
                            style={{ background: '#f3d9b5' }}
                            aria-pressed={(markLook ?? (mark === 'wonder' ? 0 : -1)) === n}
                            aria-label={mark === 'wonder' ? (GREAT_PLACES[n]?.label ?? `Great place ${n + 1}`) : `Engraving ${n + 1} of ${addLooks.length}`}
                            title={mark === 'wonder' ? GREAT_PLACES[n]?.label : `Engraving ${n + 1} of ${addLooks.length}`}
                            onClick={() => setMarkLook(n)}
                            data-testid={`world-add-look-${n}`}
                          >
                            <img src={stamp.src} alt="" className="h-9 w-12 object-contain" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {pickedBar ?? (
                    <p className="w-full text-xs text-dim" data-testid="world-tool-says">
                      Click where it should stand, then type its name.
                    </p>
                  )}
                </>
              )}
              {tool === 'draw' && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="The line the pen draws">
                    {DRAWN_LINES.map((k) => (
                      <button
                        key={k}
                        type="button"
                        className={`chip ${line === k ? 'border-gold text-gold' : 'border-line'}`}
                        aria-pressed={line === k}
                        onClick={() => setLine(k)}
                        data-testid={`world-line-kind-${k}`}
                      >
                        {LINE_LABELS[k]}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="btn-primary" disabled={pen.length < 2} onClick={penDone} data-testid="world-pen-done">
                    <Tick size={14} /> Finish the line
                  </button>
                  <button type="button" className="btn" disabled={!pen.length} onClick={() => setPen(pen.slice(0, -1))} data-testid="world-pen-back">
                    <Undo2 size={14} /> Take back a point
                  </button>
                  <button type="button" className="btn" disabled={!pen.length} onClick={() => setPen([])} data-testid="world-pen-leave">
                    <X size={14} /> Leave it
                  </button>
                  <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-2 text-sm" role="group" aria-label="What the map finds for itself">
                    {(['rivers', 'roads'] as const).map((what) => {
                      const finds = !(settings.changes?.only ?? []).includes(what);
                      return (
                        <span key={what} className="inline-flex items-center gap-2" data-testid={`world-finds-${what}`}>
                          <Check checked={finds} onChange={(v) => hand(withSettings(findsOwn(settings, what, v)))}>
                            {what === 'rivers' ? 'The map finds rivers of its own' : 'The map finds roads of its own'}
                          </Check>
                          {finds && (
                            <button
                              type="button"
                              className="chip border-line"
                              onClick={() => hand(withSettings(ownLines(settings, what)))}
                              title={`Those it has found become lines of yours, to bend, move or take away; and it finds no more`}
                              data-testid={`world-own-${what}`}
                            >
                              Make them mine
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                  <p className="w-full text-xs text-dim" data-testid="world-tool-says">
                    {LINE_HINTS[line]} Click along it, point after point; a double click, or Finish the line, ends it.{' '}
                    {pen.length ? `${pen.length} ${pen.length === 1 ? 'point' : 'points'} so far.` : ''} Afterwards, Select picks a line: drag it, drag one of its points, or take it away.
                  </p>
                </>
              )}
              {tool === 'remove' && (
                <p className="text-xs text-dim" data-testid="world-tool-says">
                  Click a town, a landmark, a line or a land’s name to take it away. With a chief city goes its region. Undo brings back what was taken.
                </p>
              )}
            </div>
          </div>

          {/* What the maker says back (1.1.16): over the sheet, where the GM is looking, until the next thing is done. */}
          <div className="min-h-[1.5rem] px-1 text-sm text-ink" role="status" data-testid="world-said">
            {said || props.said}
          </div>

          {/* The frame the sheet is seen in. Drawn larger, the sheet is moved about in it: by its bars, by the wheel, by
              the arrow keys when the frame has the keyboard, and with Select by dragging the paper. */}
          {/* As large as the column is wide, or as the window is high under the tools, whichever is less (atlas-7). */}
          <div className="relative mx-auto w-full" style={{ maxWidth: `max(28rem, calc((100dvh - 19rem) * ${SHEET.w / SHEET.h}))` }}>
            <span className="absolute right-3 top-2 z-10 inline-flex items-center gap-1 rounded-md bg-panel/85 p-1 shadow" role="group" aria-label="How large the sheet is drawn">
              <button
                type="button"
                className="btn"
                disabled={zoom <= 1}
                onClick={() => zoomTo([...ZOOMS].reverse().find((z) => z < zoom - 0.01) ?? 1)}
                aria-label="Draw the sheet smaller"
                title="Draw the sheet smaller"
                data-testid="world-zoom-out"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                className="btn min-w-[3.75rem] justify-center tabular-nums"
                disabled={zoom <= 1}
                onClick={() => zoomTo(1)}
                title="Show the whole sheet"
                aria-label={`The sheet is drawn at ${Math.round(zoom * 100)} per cent. Show the whole sheet`}
                data-testid="world-zoom-fit"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className="btn"
                disabled={zoom >= ZOOM_MOST}
                onClick={() => zoomTo(ZOOMS.find((z) => z > zoom + 0.01) ?? ZOOM_MOST)}
                aria-label="Draw the sheet larger"
                title="Draw the sheet larger, to work on a part of it"
                data-testid="world-zoom-in"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                className={looking && zoom > 1 ? 'btn-primary' : 'btn'}
                disabled={zoom <= 1}
                aria-pressed={looking && zoom > 1}
                onClick={() => setLooking(!looking)}
                aria-label="Move the sheet: while this is on, dragging moves the sheet and changes nothing on it"
                title="Move the sheet: while this is on, dragging moves the sheet and changes nothing on it"
                data-testid="world-zoom-hand"
              >
                <HandIcon size={14} />
              </button>
            </span>
            <div
              ref={toFrame}
              className={`relative touch-none ${zoom > 1 ? 'overflow-auto' : 'overflow-hidden'}`}
              style={{ aspectRatio: `${SHEET.w} / ${SHEET.h}` }}
              {...(zoom > 1 ? { tabIndex: 0, role: 'group', 'aria-label': 'The sheet, drawn larger than its frame. The arrow keys move over it.' } : {})}
              data-testid="world-frame"
            >
              <div className="relative" style={{ width: `${zoom * 100}%`, aspectRatio: `${SHEET.w} / ${SHEET.h}` }}>
                {src && (
                  <img
                    src={src}
                    alt={`A world map${title.trim() ? ` titled ${title.trim()}` : ''}: ${map.towns.length} cities and towns in ${chiefs.length} regions, ${marks.length} landmarks`}
                    className="mx-auto block h-auto w-full"
                    data-testid="world-drawing"
                  />
                )}
                <WorldHandOverlay
                  onPan={
                    zoom > 1
                      ? (dx, dy) => {
                          const el = frame.current;
                          if (el) [el.scrollLeft, el.scrollTop] = [el.scrollLeft - dx, el.scrollTop - dy];
                        }
                      : undefined
                  }
                  map={map}
                  tool={looking && zoom > 1 ? 'look' : tool}
                  brush={brush}
                  size={size}
                  realm={Math.min(brushRealm, Math.max(0, regionNames.length - 1))}
                  picked={picked}
                  onPick={pick}
                  onMove={move}
                  onPaint={(strokes) => strokes.length && hand(withSettings(paint(settings, strokes)))}
                  onAdd={addAt}
                  onRemove={remove}
                  lines={lines}
                  pen={pen}
                  onPen={(p) => setPen((was) => (was.length && Math.hypot(was[was.length - 1][0] - p[0], was[was.length - 1][1] - p[1]) < 6 ? was : [...was, [Math.round(p[0]), Math.round(p[1])]]))}
                  onPenDone={penDone}
                  onPoint={(i, n, at) => lines[i] && hand(withSettings(at ? moveLine(settings, i, at[0], at[1], n) : changeLine(settings, i, { pts: lines[i].pts.filter((_, k) => k !== n) })))}
                />
              </div>
            </div>
          </div>
        </div>
        <p className="text-xs text-dim">
          {some(chiefs.length, 'region', 'regions')}, {some(map.towns.length, 'city or town', 'cities and towns')}, {some(marks.length, 'landmark', 'landmarks')},{' '}
          {some(map.rivers.length, 'river', 'rivers')}.
          {zoom > 1 && (
            <span data-testid="world-zoom-says">
              {' '}
              Drawn larger: move over the sheet with the wheel or its bars, with the hand beside the size, or with Select by dragging bare paper. Ctrl and the wheel, or two fingers, draw it nearer or
              farther.
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
