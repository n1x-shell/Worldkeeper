/**
 * A part of a world drawn closer (1.1.7): one region of a world map as a sheet of its own. The new sheet is a window on
 * the larger one, some two to eight times as large: its shores, heights and woods are the larger world's, read where
 * each of its places lies on that world; its cities, landmarks and lettering are those of the window, each where it
 * was; and the larger sheet's rivers, roads and borders are laid on it as lines, so that they run as they did. From
 * then on it is a map like any other, to be worked by hand and kept.
 */
import { makeWorld } from './make.js';
import {
  CLOSER,
  MOST_HAND_TOWNS,
  MOST_LANDMARKS,
  MOST_LINES,
  MOST_LINE_POINTS,
  MOST_STROKES,
  SHEET,
  type KeptWorld,
  type Landmark,
  type LineKind,
  type Pt,
  type Stroke,
  type WorldChanges,
  type WorldLine,
  type WorldMap,
} from './model.js';

const { w: W, h: H } = SHEET;
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** What a closer sheet is drawn about: a region (by its number) or a city (by its number). */
export type CloserAbout = { region: number } | { town: number };
/** How many times larger a part can be asked to be drawn. */
export const CLOSER_TIMES = [2, 3, 4, 6] as const;

/**
 * The window a part is drawn in: of the sheet's own shape, `times` as close, about the middle of the region's ground or
 * about the city, and nowhere off the larger sheet. Null if the larger sheet is already as close as one is drawn.
 */
export function closerWindow(map: WorldMap, about: CloserAbout, times: number, already = 1): { x: number; y: number; k: number } | null {
  if (CLOSER.most / already < CLOSER.least) return null;
  const k = clamp(times, CLOSER.least, CLOSER.most / already);
  let middle: Pt;
  if ('town' in about) {
    const t = map.towns[about.town];
    if (!t) return null;
    middle = [t.x, t.y - 20];
  } else {
    const room = map.rooms[about.region];
    if (!room) return null;
    middle = [(clamp(room[0], 0, W) + clamp(room[2], 0, W)) / 2, (clamp(room[1], 0, H) + clamp(room[3], 0, H)) / 2];
  }
  const [ww, wh] = [W / k, H / k];
  let [x, y] = [middle[0] - ww / 2, middle[1] - wh / 2];
  // A region's sheet has the region's chief city on it, well within its edges, though the region be larger than the sheet.
  const chief = 'region' in about ? map.towns[about.region] : undefined;
  if (chief?.capital) [x, y] = [clamp(x, chief.x - ww * 0.82, chief.x - ww * 0.18), clamp(y, chief.y - wh * 0.78, chief.y - wh * 0.3)];
  return { x: clamp(x, 0, W - ww), y: clamp(y, 0, H - wh), k };
}

/**
 * The sheet of a part of a map, made from that map: a region, or the country about a city, `times` as close. `under`
 * is the Atlas map the larger sheet is, if it is one, so that this one is filed under it.
 */
export function closerSheet(kept: KeptWorld, about: CloserAbout, times: number, under?: number): KeptWorld | null {
  const s = kept.settings;
  const map = makeWorld(s);
  const was = s.view?.k ?? 1;
  const win = closerWindow(map, about, times, was);
  if (!win) return null;
  // The region it is a sheet of: the one asked for, or the one the city stands in.
  const slot = 'town' in about ? (map.towns[about.town]?.realm ?? -1) : about.region;
  const { k } = win;
  const to = (x: number, y: number): Pt => [(x - win.x) * k, (y - win.y) * k];
  const within = ([x, y]: Pt, edge = 0) => x >= edge && x <= W - edge && y >= edge && y <= H - edge;
  const whole = ([x, y]: Pt): Pt => [Math.round(x), Math.round(y)];

  // Its cities: the region's own chief city first, if it is in the window, then every other there. A neighbour's
  // chief city is a town here; and a sheet whose region's chief city is off it has no chief city.
  const shown = (i: number) => within(to(map.towns[i].x, map.towns[i].y), 24);
  const chief = slot >= 0 && map.towns[slot]?.capital && shown(slot);
  const order = [...(chief ? [slot] : []), ...map.towns.map((_, i) => i).filter((i) => !(chief && i === slot) && shown(i))].slice(0, 1 + MOST_HAND_TOWNS);
  const towns: WorldChanges['towns'] = order.map((i, n) => {
    const t = map.towns[i];
    const [x, y] = whole(to(t.x, t.y));
    const capital = chief && n === 0;
    return {
      x: clamp(x, 60, W - 60),
      y: clamp(y, 120, H - 80),
      capital,
      ...(t.quiet ? { quiet: true } : {}),
      // An engraving chosen for a chief city is one of the cities'; as a town it has the towns' to choose from.
      ...(t.look !== undefined && t.capital === capital ? { look: t.look } : {}),
      ...(t.size ? { size: t.size } : {}),
      ...(t.great !== undefined ? { great: t.great } : {}),
    };
  });

  // What it is a sheet of, if that is one of the records: the city it is about, or the region.
  const of = ('town' in about ? kept.links.towns[about.town] : kept.links.realms[slot]) ?? undefined;
  // Its lettering: the region's name where it was, if that is on the sheet, and the sea's.
  const named = map.labels.find((l) => l.kind === 'realm' && l.slot === slot);
  const name = (named?.lines.join(' ') ?? s.names?.realms[slot] ?? '').trim();
  const at = named ? to(named.x, named.y) : ([W / 2, H * 0.3] as Pt);
  const labels: WorldChanges['labels'] = chief ? [{ kind: 'realm', slot: 0, x: Math.round(clamp(at[0], 260, W - 260)), y: Math.round(clamp(at[1], 170, H - 140)) }] : [];
  const sea = map.labels.find((l) => l.kind === 'sea');
  if (sea && within(to(sea.x, sea.y), 160)) labels.push({ kind: 'sea', slot: 0, ...(([x, y]) => ({ x, y }))(whole(to(sea.x, sea.y))) });

  // Its landmarks, and the names of the regions about it, each lettered where it was.
  const marks: { mark: Landmark; link: string | null }[] = [];
  map.landmarks.forEach((l, i) => {
    const p = whole(to(l.x, l.y));
    if (within(p, 12)) marks.push({ mark: { ...l, x: p[0], y: p[1] }, link: kept.links.landmarks?.[i] ?? null });
  });
  for (const l of map.labels) {
    const p = whole(to(l.x, l.y));
    if (l.kind === 'realm' && (l.slot !== slot || !chief) && within(p, 90)) marks.push({ mark: { kind: 'name', x: p[0], y: p[1], name: l.lines.join(' ') }, link: kept.links.realms[l.slot] ?? null });
  }
  marks.length = Math.min(marks.length, MOST_LANDMARKS);

  // The larger world's brushwork that reaches the window, where it is on that world's sheet.
  const old = s.view;
  const world = { x: (old?.x ?? 0) + win.x / was, y: (old?.y ?? 0) + win.y / was, k: was * k };
  const [reach, far] = [W / world.k, H / world.k];
  const touches: Stroke[] = [
    ...(old?.strokes ?? []),
    ...(s.changes?.strokes ?? []).filter((t) => t.what !== 'realm').map((t): Stroke => ({ x: (old?.x ?? 0) + t.x / was, y: (old?.y ?? 0) + t.y / was, r: t.r / was, what: t.what })),
  ]
    .filter((t) => t.x + t.r > world.x - 60 && t.x - t.r < world.x + reach + 60 && t.y + t.r > world.y - 60 && t.y - t.r < world.y + far + 60)
    .slice(-MOST_STROKES);

  // Its rivers, roads and borders, as lines: each piece of one that crosses the window, through its points.
  const lines: WorldLine[] = [];
  const lay = (kind: LineKind, pts: Pt[]) => {
    let run: Pt[] = [];
    const end = () => {
      if (run.length > 1 && lines.length < MOST_LINES) {
        const each = Math.ceil(run.length / MOST_LINE_POINTS);
        lines.push({ kind, pts: run.filter((_, i) => i % each === 0 || i === run.length - 1).map(([x, y]): Pt => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]) });
      }
      run = [];
    };
    for (const [x, y] of pts) {
      const p = to(x, y);
      if (p[0] > -80 && p[0] < W + 80 && p[1] > -80 && p[1] < H + 80) run.push(p);
      else end();
    }
    end();
  };
  for (const river of map.rivers) lay('river', river);
  // A border steps from square to square, and where regions meet at a corner it goes round a square and comes back. The
  // larger sheet rules it smooth as it draws it, too small for the turn to show; here the turn is taken out first.
  const unlooped = (pts: Pt[]) => {
    const out: Pt[] = [];
    for (const p of pts) {
      let back = -1;
      for (let j = out.length - 3; j >= Math.max(0, out.length - 40); j--)
        if (Math.hypot(out[j][0] - p[0], out[j][1] - p[1]) < 7) {
          back = j;
          break;
        }
      if (back >= 0) out.length = back + 1;
      else out.push(p);
    }
    return out;
  };
  for (const border of map.borders) {
    const plain = unlooped(border);
    lay(
      'border',
      plain.filter((_, i) => i % 4 === 0 || i === plain.length - 1),
    );
  }
  for (const way of map.ways) lay(way.kind, way.pts);
  for (const road of map.roads) {
    // A road found by the map is a curve from one city to another: walked here in fourteen steps.
    const pts: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const [a, b] = [1 - i / 14, i / 14];
      pts.push([a * a * road.from[0] + 2 * a * b * road.by[0] + b * b * road.to[0], a * a * road.from[1] + 2 * a * b * road.by[1] + b * b * road.to[1]]);
    }
    lay(road.sea ? 'seaway' : 'track', pts);
  }

  return {
    ...(under === undefined ? {} : { under }),
    ...(of ? { of } : {}),
    settings: {
      seed: s.seed,
      layout: s.layout,
      sea: s.sea,
      mountains: s.mountains,
      woods: s.woods,
      realms: chief ? 1 : 0,
      towns: towns.length - (chief ? 1 : 0),
      ...(s.manner ? { manner: s.manner } : {}),
      names: { lands: [], realms: chief ? [name] : [], towns: order.map((i) => map.towns[i].name), sea: sea?.lines.join(' ') ?? s.names?.sea ?? '' },
      view: { ...world, ...(touches.length ? { strokes: touches } : {}) },
      changes: {
        towns,
        labels,
        strokes: [],
        ...(marks.length ? { landmarks: marks.map((m) => m.mark) } : {}),
        ...(s.changes?.bare ? { bare: true } : {}),
        ...(lines.length ? { lines } : {}),
        only: ['rivers', 'roads'],
      },
    },
    // It is called for what it is a sheet of: the region, or the city the country is about.
    title: ('town' in about ? (map.towns[about.town]?.name ?? name) : name).slice(0, 40),
    borders: kept.borders,
    roads: kept.roads,
    links: {
      lands: [],
      realms: chief ? [kept.links.realms[slot] ?? null] : [],
      towns: order.map((i) => kept.links.towns[i] ?? null),
      sea: kept.links.sea,
      ...(marks.length ? { landmarks: marks.map((m) => m.link) } : {}),
    },
  };
}
