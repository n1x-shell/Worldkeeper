/**
 * A world map changed by hand (1.1.2). The first change fixes every city and every piece of lettering where the map
 * put it, and writes down every name, so that nothing moves that the GM did not move. After that: a city or a piece of
 * lettering is put somewhere else; land, heights, woods and realms are painted with a brush; a lesser town is added
 * or taken away. Each of these gives a new set of choices; the map is made from them as it always is.
 */
import {
  BRUSHES,
  CLOSER,
  GREAT_PLACES,
  LANDMARKS,
  LINES,
  MOST_LINES,
  MOST_LINE_POINTS,
  LANDMARK_SIZES,
  MOST_LANDMARKS,
  MOST_LOOKS,
  MOST_REALMS,
  MOST_STROKES,
  MOST_HAND_TOWNS,
  NAME_LENGTH,
  SHEET,
  type Brush,
  type Label,
  type Landmark,
  type LandmarkKind,
  type LandmarkSize,
  type LineKind,
  type Pt,
  type Stroke,
  type WorldChanges,
  type WorldLine,
  type WorldMap,
  type WorldNames,
  type WorldSettings,
  type WorldView,
} from './model.js';
import { makeWorld } from './make.js';
import type { NameManner } from '../placenames/index.js';

/** A city as the changes by hand hold it. */
type HandTown = WorldChanges['towns'][number];

const inSheet = (x: number, y: number): Pt => [Math.round(Math.max(20, Math.min(SHEET.w - 20, x))), Math.round(Math.max(20, Math.min(SHEET.h - 20, y)))];
const title = (text: string) => text.toLowerCase().replace(/(^|[\s-])\S/g, (c) => c.toUpperCase());

export const BRUSH_SIZES = { small: 30, medium: 60, large: 110 } as const;

/** Changes by hand read back from where they were remembered: as they were if they make sense, or nothing. */
export function soundChanges(v: unknown): WorldChanges | undefined {
  const c = v as Partial<WorldChanges> | null | undefined;
  if (!c || !Array.isArray(c.towns) || !Array.isArray(c.labels) || !Array.isArray(c.strokes)) return undefined;
  const at = (p: { x?: unknown; y?: unknown } | null) => !!p && typeof p.x === 'number' && typeof p.y === 'number' && p.x >= 0 && p.x <= SHEET.w && p.y >= 0 && p.y <= SHEET.h;
  const capitals = c.towns.filter((t) => t.capital).length;
  if (!c.towns.every(at) || capitals > MOST_REALMS || c.towns.length - capitals > MOST_HAND_TOWNS) return undefined;
  if (c.labels.length > MOST_REALMS + 4 || !c.labels.every((l) => at(l) && ['realm', 'land', 'sea'].includes(l.kind) && Number.isInteger(l.slot) && l.slot >= 0 && l.slot < MOST_REALMS))
    return undefined;
  if (
    c.strokes.length > MOST_STROKES ||
    !c.strokes.every(
      (s) => at(s) && typeof s.r === 'number' && s.r >= 10 && s.r <= 200 && BRUSHES.includes(s.what) && (s.realm === undefined || (Number.isInteger(s.realm) && s.realm >= 0 && s.realm < MOST_REALMS)),
    )
  )
    return undefined;
  const marks = c.landmarks ?? [];
  if (
    !Array.isArray(marks) ||
    marks.length > MOST_LANDMARKS ||
    !marks.every(
      (l) =>
        at(l) &&
        LANDMARKS.includes(l.kind) &&
        typeof l.name === 'string' &&
        l.name.length <= NAME_LENGTH &&
        (l.size === undefined || l.size in LANDMARK_SIZES) &&
        (l.turn === undefined || (typeof l.turn === 'number' && Math.abs(l.turn) <= 90)),
    )
  )
    return undefined;
  // Lines laid on the map (1.1.7): each of a kind there is, through two points or more, none far off the sheet.
  const lines = c.lines ?? [];
  const point = (p: unknown) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 2 * SHEET.w);
  if (
    !Array.isArray(lines) ||
    lines.length > MOST_LINES ||
    !lines.every((l) => !!l && LINES.includes(l.kind) && Array.isArray(l.pts) && l.pts.length >= 2 && l.pts.length <= MOST_LINE_POINTS && l.pts.every(point))
  )
    return undefined;
  const only = Array.isArray(c.only) ? (['rivers', 'roads'] as const).filter((o) => c.only!.includes(o)) : [];
  return {
    towns: c.towns.map(tidyTown),
    labels: c.labels.map((l) => ({ kind: l.kind, slot: l.slot, x: l.x, y: l.y })),
    strokes: c.strokes.map((s) => ({ x: s.x, y: s.y, r: s.r, what: s.what, ...(s.realm === undefined ? {} : { realm: s.realm }) })),
    ...(marks.length ? { landmarks: marks.map(tidy) } : {}),
    ...(c.bare === true ? { bare: true } : {}),
    ...(lines.length ? { lines: lines.map((l) => ({ kind: l.kind, pts: l.pts.map(([x, y]): Pt => [x, y]) })) } : {}),
    ...(only.length ? { only } : {}),
  };
}
/** The window of a part drawn closer, read back from where it was remembered: as it was if it makes sense, or nothing. */
export function soundView(v: unknown): WorldView | undefined {
  const w = v as Partial<WorldView> | null | undefined;
  const num = (n: unknown, low: number, high: number) => typeof n === 'number' && Number.isFinite(n) && n >= low && n <= high;
  if (!w || !num(w.x, 0, SHEET.w) || !num(w.y, 0, SHEET.h) || !num(w.k, 1, CLOSER.most + 1e-6)) return undefined;
  const strokes = w.strokes ?? [];
  if (
    !Array.isArray(strokes) ||
    strokes.length > MOST_STROKES ||
    !strokes.every((s) => !!s && num(s.x, -200, SHEET.w + 200) && num(s.y, -200, SHEET.h + 200) && num(s.r, 1, 200) && BRUSHES.includes(s.what))
  )
    return undefined;
  return { x: w.x!, y: w.y!, k: w.k!, ...(strokes.length ? { strokes: strokes.map((s) => ({ x: s.x, y: s.y, r: s.r, what: s.what })) } : {}) };
}

/** Whether a place on the sheet is land: inside an odd number of shores. */
export function onLand(map: WorldMap, x: number, y: number): boolean {
  let inside = false;
  for (const ring of map.coast)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = [ring[i], ring[j]];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
  return inside;
}

/**
 * The same map, as one changed by hand: every city and piece of lettering fixed where it is, and every name written
 * down. Choices already changed by hand are returned as they are.
 */
export function byHand(settings: WorldSettings): WorldSettings {
  if (settings.changes) return settings;
  const map = makeWorld(settings);
  const said = (kind: Label['kind'], slot: number) => title(map.labels.find((l) => l.kind === kind && l.slot === slot)?.lines.join(' ') ?? '');
  const lands = Math.max(0, ...map.labels.filter((l) => l.kind === 'land').map((l) => l.slot + 1));
  const realms = map.towns.filter((t) => t.capital).length;
  const names: WorldNames = {
    lands: Array.from({ length: lands }, (_, i) => settings.names?.lands[i]?.trim() || said('land', i)),
    realms: Array.from({ length: realms }, (_, i) => settings.names?.realms[i]?.trim() || said('realm', i)),
    towns: map.towns.map((t) => t.name),
    sea: settings.names?.sea.trim() || said('sea', 0),
  };
  const changes: WorldChanges = {
    towns: map.towns.map((t) => ({ x: t.x, y: t.y, capital: t.capital })),
    labels: map.labels.map((l) => ({ kind: l.kind, slot: l.slot, x: l.x, y: l.y })),
    strokes: [],
  };
  return { ...settings, realms, towns: map.towns.length - realms, names, changes };
}

const changed = (settings: WorldSettings, change: (c: WorldChanges) => WorldChanges): WorldSettings => {
  const s = byHand(settings);
  return { ...s, changes: change(s.changes!) };
};

/** Put a city somewhere else. Its realm's ground goes with a chief city. */
export function moveTown(settings: WorldSettings, i: number, x: number, y: number): WorldSettings {
  const [px, py] = inSheet(x, y);
  return changed(settings, (c) => ({ ...c, towns: c.towns.map((t, k) => (k === i ? { ...t, x: px, y: py } : t)) }));
}
/** Put a piece of lettering somewhere else. */
export function moveLabel(settings: WorldSettings, kind: Label['kind'], slot: number, x: number, y: number): WorldSettings {
  const [px, py] = inSheet(x, y);
  return changed(settings, (c) => ({ ...c, labels: c.labels.map((l) => (l.kind === kind && l.slot === slot ? { ...l, x: px, y: py } : l)) }));
}

/** The touches of a brush along a line drawn with it: close enough together to run into one another. */
export function brushed(path: Pt[], r: number, what: Brush, realm?: number): Stroke[] {
  const out: Stroke[] = [];
  let last: Pt | null = null;
  for (const [x, y] of path) {
    if (last && Math.hypot(x - last[0], y - last[1]) < r * 0.5) continue;
    last = [x, y];
    out.push({ x: Math.round(x), y: Math.round(y), r, what, ...(what === 'realm' ? { realm } : {}) });
  }
  return out;
}
/** Paint with a brush. When there are too many touches to keep, the oldest are dropped. */
export function paint(settings: WorldSettings, strokes: Stroke[]): WorldSettings {
  return changed(settings, (c) => ({ ...c, strokes: [...c.strokes, ...strokes].slice(-MOST_STROKES) }));
}

/**
 * A town more, where the GM puts it, by the name given: a lesser town, or the chief city of a region more, which comes
 * with its region's name lettered above it. Null if the sheet has all it takes of that.
 */
export function addTown(settings: WorldSettings, x: number, y: number, name: string, capital = false): WorldSettings | null {
  const s = byHand(settings);
  const chief = s.changes!.towns.filter((t) => t.capital).length;
  if (capital ? chief >= MOST_REALMS : s.changes!.towns.length - chief >= MOST_HAND_TOWNS) return null;
  const [px, py] = inSheet(x, y);
  const names = s.names!;
  const towns = [...names.towns];
  while (towns.length < s.changes!.towns.length) towns.push('');
  const realms = [...names.realms];
  while (realms.length < chief) realms.push('');
  const next: WorldSettings = {
    ...s,
    realms: chief + (capital ? 1 : 0),
    towns: s.changes!.towns.length - chief + (capital ? 0 : 1),
    names: { ...names, towns: [...towns, name.trim().slice(0, NAME_LENGTH)], realms: capital ? [...realms, ''] : names.realms },
    changes: {
      ...s.changes!,
      towns: [...s.changes!.towns, { x: px, y: py, capital }],
      labels: capital ? [...s.changes!.labels, { kind: 'realm', slot: chief, x: px, y: Math.max(40, py - 110) }] : s.changes!.labels,
    },
  };
  // A name from the lists suits the ground a thing stands on. So one made up for a town put down without a name, or
  // for its region, is written down at once: it is then the town's own, and does not change if the town is moved.
  if (!next.manner) return next;
  const map = makeWorld(next);
  const last = next.changes!.towns.length - 1;
  const fixed = { ...next.names!, towns: [...next.names!.towns], realms: [...next.names!.realms] };
  if (!fixed.towns[last]) fixed.towns[last] = map.towns[last]?.name ?? '';
  if (capital && !fixed.realms[chief]) fixed.realms[chief] = title(map.labels.find((l) => l.kind === 'realm' && l.slot === chief)?.lines.join(' ') ?? '');
  return { ...next, names: fixed };
}
/**
 * A town taken away. With a chief city goes its region: its name, its lettering and the ground painted for it; the
 * regions after it are numbered one less. Null if there is no such town.
 */
export function removeTown(settings: WorldSettings, i: number): WorldSettings | null {
  const s = byHand(settings);
  const c = s.changes!;
  const town = c.towns[i];
  if (!town) return null;
  const names = s.names!;
  const towns = c.towns.filter((_, k) => k !== i);
  const chief = towns.filter((t) => t.capital).length;
  const base = { ...s, realms: chief, towns: towns.length - chief, names: { ...names, towns: names.towns.filter((_, k) => k !== i) } };
  if (!town.capital) return { ...base, changes: { ...c, towns } };
  const k = c.towns.slice(0, i).filter((t) => t.capital).length;
  return {
    ...base,
    names: { ...base.names, realms: names.realms.filter((_, n) => n !== k) },
    changes: {
      ...c,
      towns,
      labels: c.labels.filter((l) => !(l.kind === 'realm' && l.slot === k)).map((l) => (l.kind === 'realm' && l.slot > k ? { ...l, slot: l.slot - 1 } : l)),
      strokes: c.strokes.filter((t) => !(t.what === 'realm' && t.realm === k)).map((t) => (t.what === 'realm' && t.realm !== undefined && t.realm > k ? { ...t, realm: t.realm - 1 } : t)),
    },
  };
}
/** The name of a land more, or the sea's name where it has none, lettered where the GM puts it. Null if there is no room for another. */
export function addLabel(settings: WorldSettings, kind: 'land' | 'sea', x: number, y: number): WorldSettings | null {
  const s = byHand(settings);
  const have = s.changes!.labels.filter((l) => l.kind === kind).length;
  if (have >= (kind === 'land' ? 3 : 1)) return null;
  const [px, py] = inSheet(x, y);
  const names = s.names!;
  const lands = [...names.lands];
  while (lands.length < have) lands.push('');
  return { ...s, names: kind === 'land' ? { ...names, lands: [...lands, ''] } : names, changes: { ...s.changes!, labels: [...s.changes!.labels, { kind, slot: have, x: px, y: py }] } };
}
/** A land's name or the sea's taken off the map. A region's name goes with its chief city, not by this. */
export function removeLabel(settings: WorldSettings, kind: 'land' | 'sea', slot: number): WorldSettings {
  const s = byHand(settings);
  const names = s.names!;
  return {
    ...s,
    names: kind === 'land' ? { ...names, lands: names.lands.filter((_, k) => k !== slot) } : { ...names, sea: '' },
    changes: { ...s.changes!, labels: s.changes!.labels.filter((l) => !(l.kind === kind && l.slot === slot)).map((l) => (l.kind === kind && l.slot > slot ? { ...l, slot: l.slot - 1 } : l)) },
  };
}
/**
 * The map swept clear of all but its shores: no city, no lettering, no landmark, no region, no height and no wood.
 * The land and the water are as they were. What is wanted is then put back by hand.
 */
export function cleared(settings: WorldSettings): WorldSettings {
  const s = byHand(settings);
  const rivers = (s.changes!.lines ?? []).filter((l) => l.kind === 'river');
  return {
    ...s,
    realms: 0,
    towns: 0,
    names: { lands: [], realms: [], towns: [], sea: '' },
    changes: {
      towns: [],
      labels: [],
      strokes: s.changes!.strokes.filter((t) => t.what === 'land' || t.what === 'sea'),
      bare: true,
      // Rivers laid on it are its water, and stay; and a map that was to find none of its own still finds none.
      ...(rivers.length ? { lines: rivers } : {}),
      ...(s.changes!.only ? { only: s.changes!.only } : {}),
    },
  };
}
/** A landmark as it is kept: in the sheet, its name no longer than a name may be, and saying only what is not the usual. */
function tidy(l: Landmark): Landmark {
  const [x, y] = inSheet(l.x, l.y);
  const turn = Math.max(-90, Math.min(90, Math.round(l.turn ?? 0)));
  return {
    kind: l.kind,
    x,
    y,
    name: l.name.slice(0, NAME_LENGTH),
    ...(l.size && l.size !== 'medium' ? { size: l.size } : {}),
    ...(l.quiet ? { quiet: true } : {}),
    ...(l.kind === 'name' && turn ? { turn } : {}),
    ...(soundLook(l.look) === undefined || l.kind === 'name' ? {} : { look: l.look }),
  };
}
/** A city as it is kept: where it stands and whether it is a chief city, and only what else is not the usual. */
function tidyTown(t: HandTown): HandTown {
  return {
    x: t.x,
    y: t.y,
    capital: !!t.capital,
    ...(t.quiet === true ? { quiet: true } : {}),
    ...(soundLook(t.look) === undefined || soundGreat(t.great) !== undefined ? {} : { look: t.look }),
    ...(t.size === 'small' || t.size === 'large' ? { size: t.size } : {}),
    ...(soundGreat(t.great) === undefined ? {} : { great: t.great }),
  };
}
/** Which great place a thing is drawn as, if it is the number of one. */
function soundGreat(great: unknown): number | undefined {
  return typeof great === 'number' && Number.isInteger(great) && great >= 0 && great < GREAT_PLACES.length ? great : undefined;
}
/** Which engraving a thing is drawn with, if it is a number that could be one. */
function soundLook(look: unknown): number | undefined {
  return typeof look === 'number' && Number.isInteger(look) && look >= 0 && look <= MOST_LOOKS ? look : undefined;
}
export function addLandmark(settings: WorldSettings, kind: LandmarkKind, x: number, y: number, name = '', size?: LandmarkSize): WorldSettings | null {
  const s = byHand(settings);
  const marks = s.changes!.landmarks ?? [];
  if (marks.length >= MOST_LANDMARKS) return null;
  return { ...s, changes: { ...s.changes!, landmarks: [...marks, tidy({ kind, x, y, name: name.trim(), size })] } };
}
/**
 * A landmark changed: put somewhere else, called something else, made another kind of thing, drawn larger or smaller,
 * lettered or not, or (a name alone) turned.
 */
export function changeLandmark(settings: WorldSettings, i: number, change: Partial<Landmark>): WorldSettings {
  return changed(settings, (c) => ({ ...c, landmarks: (c.landmarks ?? []).map((l, k) => (k === i ? tidy({ ...l, ...change }) : l)) }));
}
/** Every landmark drawn at one size. */
export function sizeLandmarks(settings: WorldSettings, size: LandmarkSize): WorldSettings {
  return changed(settings, (c) => ({ ...c, landmarks: (c.landmarks ?? []).map((l) => tidy({ ...l, size })) }));
}
/** A city changed in how it is drawn: lettered or not, its engraving, its size, or the great place it is drawn as. */
function changeTown(settings: WorldSettings, i: number, change: Partial<HandTown>): WorldSettings {
  return changed(settings, (c) => ({ ...c, towns: c.towns.map((t, k) => (k === i ? tidyTown({ ...t, ...change }) : t)) }));
}
/** A city drawn with its name, or without it: it is on the map either way. */
export function letterTown(settings: WorldSettings, i: number, lettered: boolean): WorldSettings {
  return changeTown(settings, i, { quiet: !lettered });
}
/** A city drawn with the engraving chosen for it; or, given none, with the one its place gives it. Either way it is no longer drawn as a great place. */
export function lookTown(settings: WorldSettings, i: number, look: number | null): WorldSettings {
  return changeTown(settings, i, { look: look ?? undefined, great: undefined });
}
/** A city drawn as one of the great places (1.1.6): a single picture, as large as it is. */
export function greatTown(settings: WorldSettings, i: number, great: number): WorldSettings {
  return changeTown(settings, i, { great, look: undefined });
}
/** A city drawn smaller or larger (1.1.6). */
export function sizeTown(settings: WorldSettings, i: number, size: LandmarkSize): WorldSettings {
  return changeTown(settings, i, { size });
}
/** Every city, or every landmark, drawn with its name or without. */
export function letterAll(settings: WorldSettings, what: 'towns' | 'landmarks', lettered: boolean): WorldSettings {
  return changed(settings, (c) =>
    what === 'towns' ? { ...c, towns: c.towns.map((t) => tidyTown({ ...t, quiet: !lettered })) } : { ...c, landmarks: (c.landmarks ?? []).map((l) => tidy({ ...l, quiet: !lettered })) },
  );
}
// ---- Lines drawn by hand (1.1.8): rivers, roads, tracks, sea ways and walls ------------------------------------------------------
/** A point of a line as it is kept: on the sheet (a line may run off its edge a little), to a tenth of a unit. */
const linePoint = ([x, y]: Pt): Pt => [Math.round(Math.max(-40, Math.min(SHEET.w + 40, x)) * 10) / 10, Math.round(Math.max(-40, Math.min(SHEET.h + 40, y)) * 10) / 10];
/** A line's points as they are kept: none on top of the one before, and no more than a line takes (every so-many kept, and the last). */
function linePoints(pts: Pt[]): Pt[] {
  const apart = pts.map(linePoint).filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) >= 2);
  const each = Math.ceil(apart.length / MOST_LINE_POINTS);
  return apart.filter((_, i) => i % each === 0 || i === apart.length - 1);
}
/** A line laid on the map through the points given: a river, a road, a track, a sea way, a wall or a border. Null if it has fewer than two points, or the map has as many lines as it takes. */
export function addLine(settings: WorldSettings, kind: LineKind, pts: Pt[]): WorldSettings | null {
  const line = linePoints(pts);
  const s = byHand(settings);
  if (line.length < 2 || (s.changes!.lines ?? []).length >= MOST_LINES) return null;
  return { ...s, changes: { ...s.changes!, lines: [...(s.changes!.lines ?? []), { kind, pts: line }] } };
}
/** A line made another kind of line, or run through other points. One left with fewer than two points is as it was. */
export function changeLine(settings: WorldSettings, i: number, change: { kind?: LineKind; pts?: Pt[] }): WorldSettings {
  return changed(settings, (c) => ({
    ...c,
    lines: (c.lines ?? []).map((l, k) => {
      if (k !== i) return l;
      const pts = change.pts ? linePoints(change.pts) : l.pts;
      return { kind: change.kind ?? l.kind, pts: pts.length < 2 ? l.pts : pts };
    }),
  }));
}
/** A whole line moved, so that its first point is where it is put; or one of its points moved, and the rest left. */
export function moveLine(settings: WorldSettings, i: number, x: number, y: number, point?: number): WorldSettings {
  const line = settings.changes?.lines?.[i];
  if (!line) return settings;
  if (point !== undefined) return changeLine(settings, i, { pts: line.pts.map((p, n) => (n === point ? [x, y] : p)) });
  const [dx, dy] = [x - line.pts[0][0], y - line.pts[0][1]];
  return changeLine(settings, i, { pts: line.pts.map(([px, py]): Pt => [px + dx, py + dy]) });
}
/** A line taken off the map. */
export function removeLine(settings: WorldSettings, i: number): WorldSettings {
  return changed(settings, ({ lines, ...c }) => {
    const left = (lines ?? []).filter((_, k) => k !== i);
    return left.length ? { ...c, lines: left } : c;
  });
}
/** Whether the map finds rivers (or roads) for itself, beside those drawn on it; or has only those drawn. */
export function findsOwn(settings: WorldSettings, what: 'rivers' | 'roads', finds: boolean): WorldSettings {
  return changed(settings, ({ only, ...c }) => {
    const now = (['rivers', 'roads'] as const).filter((o) => (o === what ? !finds : (only ?? []).includes(o)));
    return now.length ? { ...c, only: now } : c;
  });
}
/**
 * The rivers (or the roads and sea ways) the map found for itself made lines of the GM's own, to be changed like any
 * drawn by hand; from then on the map finds none of that kind. A road found is a track, or a sea way where it crosses water.
 */
export function ownLines(settings: WorldSettings, what: 'rivers' | 'roads'): WorldSettings {
  const s = byHand(settings);
  if ((s.changes!.only ?? []).includes(what)) return s;
  const map = makeWorld(s);
  const drawn = (s.changes!.lines ?? []).filter((l) => l.kind === 'river').length;
  const found: WorldLine[] =
    what === 'rivers'
      ? // Those found are before those drawn in the map's list, and are thinned: a found river has a point every few units.
        map.rivers.slice(0, map.rivers.length - drawn).map((r) => ({ kind: 'river' as const, pts: linePoints(r.filter((_, i) => i % 6 === 0 || i === r.length - 1)) }))
      : map.roads.map((r) => ({
          kind: r.sea ? ('seaway' as const) : ('track' as const),
          pts: linePoints(
            Array.from({ length: 9 }, (_, i): Pt => {
              const [a, b] = [1 - i / 8, i / 8];
              return [a * a * r.from[0] + 2 * a * b * r.by[0] + b * b * r.to[0], a * a * r.from[1] + 2 * a * b * r.by[1] + b * b * r.to[1]];
            }),
          ),
        }));
  const lines = [...(s.changes!.lines ?? []), ...found.filter((l) => l.pts.length > 1)].slice(0, MOST_LINES);
  return findsOwn({ ...s, changes: { ...s.changes!, ...(lines.length ? { lines } : {}) } }, what, false);
}
/** A part of a map made again (1.1.11): the map with it, and how many things were changed. */
export interface Remade {
  settings: WorldSettings;
  count: number;
}
/**
 * Other places for a map's towns (1.1.11): each lesser town is found another place by chance, within the region it
 * stands in, on the land as it now is; all of them, or those of one region. With `chiefs`, the chief cities are found
 * other places first, each on its own land, and the regions and their names go with them. `stay` are towns left where
 * they are. Nothing else is touched: each town keeps its name, its look and what it is tied to.
 */
export function otherPlaces(settings: WorldSettings, cast: number, ask: { region?: number; chiefs?: boolean; stay?: number[] } = {}): Remade {
  const s = byHand(settings);
  const map = makeWorld(s, { cast, places: ask });
  let count = 0;
  const towns = s.changes!.towns.map((t, i) => {
    const now = map.towns[i];
    if (!now || (now.x === Math.round(t.x) && now.y === Math.round(t.y))) return t;
    count++;
    return { ...t, x: now.x, y: now.y };
  });
  const labels = ask.chiefs
    ? s.changes!.labels.map((l) => {
        const now = l.kind === 'realm' ? map.labels.find((m) => m.kind === 'realm' && m.slot === l.slot) : undefined;
        return now ? { ...l, x: now.x, y: now.y } : l;
      })
    : s.changes!.labels;
  return { settings: { ...s, changes: { ...s.changes!, towns, labels } }, count };
}
/**
 * Other names for a map's parts (1.1.11), in a manner: for the towns of the whole map or of one region, and for the
 * region itself; and on the whole map for its lands and its sea. Each is made to suit its ground, as the map names
 * things. `stay` are the parts whose names are left: those a GM has tied to records, which are called what their
 * records are. A part that is not lettered on the sheet keeps the name it has.
 */
export function otherNames(
  settings: WorldSettings,
  cast: number,
  ask: { manner: NameManner; region?: number; stay?: { towns?: number[]; realms?: number[]; lands?: number[]; sea?: boolean } },
): Remade {
  const s = byHand(settings);
  const was = s.names ?? { lands: [], realms: [], towns: [], sea: '' };
  const now = makeWorld(s);
  const whole = ask.region === undefined;
  const lettered = (kind: Label['kind'], slot: number) => now.labels.some((l) => l.kind === kind && l.slot === slot);
  const asked = {
    towns: now.towns.map((t, i) => (whole || t.realm === ask.region) && !ask.stay?.towns?.includes(i)),
    realms: now.towns.filter((t) => t.capital).map((_, k) => (whole || k === ask.region) && !ask.stay?.realms?.includes(k) && lettered('realm', k)),
    lands: was.lands.map((_, j) => whole && !ask.stay?.lands?.includes(j) && lettered('land', j)),
    sea: whole && !ask.stay?.sea && lettered('sea', 0),
  };
  // The parts asked for are left unnamed, and the map names them: in the manner asked, from another number.
  const blank = <T>(of: T[], which: boolean[], empty: T) => which.map((gone, i) => (gone ? empty : (of[i] ?? empty)));
  const unnamed: WorldNames = { towns: blank(was.towns, asked.towns, ''), realms: blank(was.realms, asked.realms, ''), lands: blank(was.lands, asked.lands, ''), sea: asked.sea ? '' : was.sea };
  const map = makeWorld({ ...s, manner: ask.manner, names: unnamed }, { cast, names: true });
  const said = (kind: Label['kind'], slot: number) => title(map.labels.find((l) => l.kind === kind && l.slot === slot)?.lines.join(' ') ?? '');
  const names: WorldNames = {
    towns: asked.towns.map((gone, i) => (gone ? map.towns[i].name : (was.towns[i] ?? ''))),
    realms: asked.realms.map((gone, k) => (gone ? said('realm', k) : (was.realms[k] ?? ''))),
    lands: asked.lands.map((gone, j) => (gone ? said('land', j) : (was.lands[j] ?? ''))),
    sea: asked.sea ? said('sea', 0) : was.sea,
  };
  const count = [...asked.towns, ...asked.realms, ...asked.lands, asked.sea].filter(Boolean).length;
  return { settings: { ...s, names }, count };
}
/** A landmark taken off the map. */
export function removeLandmark(settings: WorldSettings, i: number): WorldSettings {
  return changed(settings, (c) => ({ ...c, landmarks: (c.landmarks ?? []).filter((_, k) => k !== i) }));
}
/** The choices as they were before anything was changed by hand: the names stay, the rest is as the map makes it. */
export function fromChoices(settings: WorldSettings): WorldSettings {
  const { changes: _gone, ...rest } = settings;
  return rest;
}
