/**
 * Making a world map: the land from layered noise shaped by the layout chosen, its shores traced from the squares,
 * then heights, woods, rivers running down to the sea, cities with a realm round each, and the lettering, each piece
 * moved until it sits on nothing else. All of it follows from the number, so the same choices give the same map.
 */
import { noise } from '../plan/model.js';
import { placeNamer, type NameAsk } from '../placenames/index.js';
import {
  CELL as C,
  CLIFF_FALL,
  MARGIN as M,
  GROUNDS,
  MOST_REALMS,
  MOST_TOWNS,
  NAME_LENGTH,
  SHEET,
  landmarkRoom,
  townFigure,
  townScale,
  landmarkScale,
  type Amount,
  type Brush,
  type Cover,
  type Ground,
  type Label,
  type Landmark,
  type Peak,
  type Pt,
  type Road,
  type Stroke,
  type Town,
  type Tree,
  type WorldMap,
  type WorldSettings,
} from './model.js';

const { w: W, h: H } = SHEET;

/** A stream of chances from a number. */
export function chances(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ease = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, x: number) => ease(Math.max(0, Math.min(1, (x - a) / (b - a))));
/** Smooth noise, 0 to 1. */
function soft(x: number, y: number, s: number): number {
  const [xi, yi] = [Math.floor(x), Math.floor(y)];
  const [xf, yf] = [ease(x - xi), ease(y - yi)];
  const [a, b, c, d] = [noise(xi, yi, s), noise(xi + 1, yi, s), noise(xi, yi + 1, s), noise(xi + 1, yi + 1, s)];
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
/** Noise in several sizes laid over one another, 0 to 1. */
export function layered(x: number, y: number, s: number, layers = 4): number {
  let [v, amp, f, total] = [0, 1, 1, 0];
  for (let i = 0; i < layers; i++) {
    v += soft(x * f, y * f, s + i * 17) * amp;
    total += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / total;
}

const SEA_LEVEL: Record<Amount, number> = { few: 0.1, some: 0, many: -0.1 };
const HEIGHTS: Record<Amount, number> = { few: 0.66, some: 0.56, many: 0.47 };
const WOODS: Record<Amount, number> = { few: 0.6, some: 0.53, many: 0.46 };

const FIRST = ['Ael', 'Kae', 'Var', 'Thal', 'Mor', 'Ys', 'Or', 'Bren', 'Cal', 'Dun', 'Eth', 'Hal', 'Ith', 'Lor', 'Nar', 'Sel', 'Tor', 'Ul', 'Vey', 'Zeph', 'Ar', 'Bel', 'Cor', 'Fen'];
const MIDDLE = ['a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'y'];
const LAST = ['mar', 'ris', 'holm', 'dor', 'th', 'wyn', 'gard', 'mere', 'vale', 'ros', 'nis', 'bar', 'hold', 'wick', 'fell', 'ford', 'haven'];
const REALMS = ['The %s Marches', 'The %s Dominion', 'The %s Veil', 'The %s Reach', 'The %s Wilds', 'The %s Ascendancy', 'The %s Fens', 'The %s Crown', 'The %s Hold', 'The %s Vale'];
const WORDS = ['Hollow', 'Radiant', 'Eternal', 'Verdant', 'Ashen', 'Sunken', 'Gilded', 'Silent', 'Iron', 'Thorned', 'Pale', 'Storm', 'Amber', 'Hallowed', 'Broken', 'Winter'];
const SEAS = ['The %s Tides', 'The %s Deep', 'The %s Sea', 'The %s Water'];

type Seg = [string, Pt, string, Pt];
/** Join short pieces, each known by the two places it ends at, into lines and rings. */
function join(segs: Seg[]): Pt[][] {
  const at = new Map<string, number[]>();
  segs.forEach((s, k) => {
    for (const key of [s[0], s[2]]) at.set(key, [...(at.get(key) ?? []), k]);
  });
  const used = new Uint8Array(segs.length);
  const walk = (start: number, from: string) => {
    const line: Pt[] = [];
    let [k, key] = [start, from];
    for (;;) {
      used[k] = 1;
      const s = segs[k];
      const forward = s[0] === key;
      if (!line.length) line.push(forward ? s[1] : s[3]);
      line.push(forward ? s[3] : s[1]);
      key = forward ? s[2] : s[0];
      const next = (at.get(key) ?? []).find((n) => !used[n]);
      if (next === undefined) break;
      k = next;
    }
    return line;
  };
  const lines: Pt[][] = [];
  // Lines with a loose end first, from that end; what is left is rings.
  segs.forEach((s, k) => {
    for (const key of [s[0], s[2]]) if (!used[k] && (at.get(key) ?? []).length === 1) lines.push(walk(k, key));
  });
  segs.forEach((s, k) => {
    if (!used[k]) lines.push(walk(k, s[0]));
  });
  return lines;
}
/** Round a line's corners off, by cutting each one. */
function rounded(pts: Pt[], closed: boolean, times = 2): Pt[] {
  for (let t = 0; t < times; t++) {
    const o: Pt[] = [];
    const n = pts.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b] = [pts[i], pts[(i + 1) % n]];
      o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    pts = closed ? o : [pts[0], ...o, pts[n - 1]];
  }
  return pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}

/**
 * A part of a map made again (1.1.11), the rest left as it is. `cast` is the number the part's chances are drawn from.
 * It is asked only of a map changed by hand, and what it gives is written back into that map's changes.
 */
export interface WorldAgain {
  cast: number;
  /**
   * Other places for the lesser towns, each within the region it stands in: all of them, or those of one region.
   * `chiefs` moves the chief cities too, and the regions go with them. `stay` are the towns left where they are.
   */
  places?: { region?: number; chiefs?: boolean; stay?: number[] };
  /** The names the map makes up are made from this number, not from the map's own. */
  names?: boolean;
}

export function makeWorld(settings: WorldSettings, again?: WorldAgain): WorldMap {
  const seed = Math.max(1, Math.round(settings.seed)) | 0;
  // The number names are made from: the map's own, unless they are being made again.
  const naming = again?.names ? Math.max(1, Math.round(again.cast)) | 0 : seed;
  const rnd = chances(naming * 7919 + 1);
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const taken = new Set<string>();
  /** A name not used yet on this map. */
  const fresh = (make: () => string) => {
    let text = make();
    for (let tries = 0; tries < 30 && taken.has(text); tries++) text = make();
    taken.add(text);
    return text;
  };
  const name = () => fresh(() => `${pick(FIRST)}${rnd() < 0.5 ? pick(MIDDLE) : ''}${pick(LAST)}`);
  /**
   * The GM's own name for a part, or the one made up. One is always made up first, whether or not it is used: the
   * chances that place everything else follow on from it, so naming a part must not move the map.
   */
  const called = (own: string | undefined, made: string) => {
    const text = (own ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH);
    if (text) taken.add(text);
    return text || made;
  };
  /** A name set on up to three lines: a word, what lies between, and a word. */
  const stacked = (text: string) => {
    const words = text.toUpperCase().split(' ').filter(Boolean);
    return words.length < 3 ? words : [words[0], words.slice(1, -1).join(' '), words[words.length - 1]];
  };
  const own = settings.names;
  const hand = settings.changes;
  // A part of a larger world drawn closer (1.1.7): what the land is like here is asked of that world, where this place
  // of the sheet lies on its sheet. Distances measured in squares are that many times longer, and are counted so.
  const view = settings.view;
  const vk = view ? Math.max(1, view.k) : 1;
  const PX = (x: number) => (view ? view.x + x / vk : x);
  const PY = (y: number) => (view ? view.y + y / vk : y);
  // Names from the lists (1.1.5), if the map asks for them: each to suit its ground, and none like another. The GM's
  // own names are told to it first, so that nothing made up is like one of them.
  const namer = settings.manner ? placeNamer(naming) : null;
  if (namer) for (const text of [...(own?.towns ?? []), ...(own?.realms ?? []), ...(own?.lands ?? []), own?.sea]) namer.keep(text);
  /** What is asked of a name: the ground it is for, and the world's manner if it has one. */
  const inManner = (ground: NameAsk): NameAsk => (settings.manner && settings.manner !== 'land' ? { ...ground, [settings.manner]: 4 } : ground);
  /** A name on up to three lines, as even as its words allow: the lists' names run to five words. */
  const evenly = (text: string) => {
    const words = text.toUpperCase().split(' ').filter(Boolean);
    if (words.length < 3) return words;
    let [best, least] = [[words.join(' ')], Infinity];
    for (let a = 1; a < words.length; a++)
      for (let b = a; b <= words.length; b++) {
        const lines = [words.slice(0, a), words.slice(a, b), words.slice(b)].filter((l) => l.length).map((l) => l.join(' '));
        // The longest line as short as may be; and of two as good, the one whose first line is the shorter.
        const cost = Math.max(...lines.map((l) => l.length)) * 100 + lines[0].length;
        if (cost < least) [best, least] = [lines, cost];
      }
    return best;
  };
  const lettered = (text: string) => (namer ? evenly(text) : stacked(text));
  // Changed by hand, a town put down without a name is not given one that another town on the map has.
  if (hand) for (const text of own?.towns ?? []) if (text.trim()) taken.add(text.trim());
  /**
   * A value as the brush has left it: each touch of the brush that reaches here draws it towards what that brush
   * paints, fully at the touch's middle and not at all at its edge; later touches are over earlier ones.
   */
  // The touches of the brush, sorted into the squares of the sheet each reaches, in the order they were made: a place
  // then asks only of the touches near it, however many there are on the whole map.
  const NEAR = 96;
  const [nearX, nearY] = [Math.ceil(W / NEAR) + 2, Math.ceil(H / NEAR) + 2];
  const nearAt = (x: number, y: number) => Math.max(0, Math.min(nearY - 1, Math.floor(y / NEAR) + 1)) * nearX + Math.max(0, Math.min(nearX - 1, Math.floor(x / NEAR) + 1));
  /**
   * A value as a set of brush touches has left it: each touch that reaches a place draws the value towards what that
   * brush makes of it (`to` says what, for the brushes that change it), fully at the touch's middle and not at all at
   * its edge; later touches are over earlier ones.
   */
  const brushwork = (strokes: Stroke[]) => {
    const near: number[][] = [];
    if (strokes.length) {
      for (let k = 0; k < nearX * nearY; k++) near.push([]);
      strokes.forEach((s, k) => {
        const [x0, x1] = [Math.max(0, Math.floor((s.x - s.r) / NEAR) + 1), Math.min(nearX - 1, Math.floor((s.x + s.r) / NEAR) + 1)];
        const [y0, y1] = [Math.max(0, Math.floor((s.y - s.r) / NEAR) + 1), Math.min(nearY - 1, Math.floor((s.y + s.r) / NEAR) + 1)];
        for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) near[cy * nearX + cx].push(k);
      });
    }
    // Each square's touches again, kept to the brushes a kind of value asks after, with what each brush makes of it
    // (1.1.36): a map at its limits has thousands of touches, and a woods value need not pass every touch of land and
    // sea on its way, nor look up each one's brush. The same touches, in the same order, as the whole list gives. Each
    // kind of value asks with one `to` of its own (PAINTS, below), by which its lists are kept.
    const kept = new WeakMap<Partial<Record<Brush, number>>, { s: Stroke[]; t: number[] }[]>();
    const nearFor = (to: Partial<Record<Brush, number>>) => {
      let lists = kept.get(to);
      if (!lists) {
        lists = near.map((square) => {
          const mine = square.filter((k) => to[strokes[k].what] !== undefined);
          return { s: mine.map((k) => strokes[k]), t: mine.map((k) => to[strokes[k].what]!) };
        });
        kept.set(to, lists);
      }
      return lists;
    };
    return (v: number, x: number, y: number, to: Partial<Record<Brush, number>>) => {
      if (!near.length) return v;
      const here = nearFor(to)[nearAt(x, y)];
      for (let i = 0; i < here.s.length; i++) {
        const s = here.s[i];
        const target = here.t[i];
        const dx = x - s.x;
        const dy = y - s.y;
        if (dx > s.r || dx < -s.r || dy > s.r || dy < -s.r) continue;
        const d = Math.hypot(dx, dy);
        if (d < s.r) v += (target - v) * (1 - step(0.5 * s.r, s.r, d));
      }
      return v;
    };
  };
  // On a part drawn closer, the larger world's touches come first, each where it is on that world's sheet; then its own.
  const under = brushwork(view?.strokes ?? []);
  const over = brushwork(hand?.strokes ?? []);
  const painted = (v: number, x: number, y: number, to: Partial<Record<Brush, number>>) => over(view ? under(v, PX(x), PY(y), to) : v, x, y, to);
  // What lies on the ground, each alone where it is painted: the brush of one takes the others away.
  const lies = (what: Brush): Partial<Record<Brush, number>> => ({ wood: 0, pine: 0, marsh: 0, waste: 0, ice: 0, ruin: 0, farm: 0, clear: 0, [what]: 1 });
  // What each brush makes of each kind of value: one object for each kind, by which brushwork keeps its lists.
  const PAINTS = {
    land: { land: 0.6, sea: -0.6 },
    height: { high: 1, low: 0 },
    wood: { wood: 0.9, pine: 0.9, marsh: 0, waste: 0, ice: 0, ruin: 0, farm: 0, clear: 0 },
    fir: { pine: 2, wood: -1 },
    marsh: lies('marsh'),
    waste: lies('waste'),
    ice: lies('ice'),
    ruin: lies('ruin'),
    farm: lies('farm'),
    chasm: { chasm: 1, low: 0 },
    cliff: { cliff: 1, low: 0 },
  } satisfies Record<string, Partial<Record<Brush, number>>>;
  const has = (what: Brush) => !!hand?.strokes.some((s) => s.what === what) || !!view?.strokes?.some((s) => s.what === what);

  // ---- The land ---------------------------------------------------------------------------------------------------------
  const nx = Math.ceil(W / C) + 2 * M;
  const ny = Math.ceil(H / C) + 2 * M;
  const wx = (i: number) => (i - M) * C;
  const wy = (j: number) => (j - M) * C;
  /** How far the layout lifts the land here, or drowns it. */
  const shape = (u: number, v: number): number => {
    const wander = (layered(u * 2.1, v * 2.1, seed + 5, 2) - 0.5) * 0.24;
    switch (settings.layout) {
      case 'two': {
        const centre = 0.5 + 0.07 * Math.sin(v * 5 + seed) + (layered(v * 2.2, 3.3, seed + 5, 3) - 0.5) * 0.22;
        return step(0.05, 0.3, Math.abs(u - centre)) * 0.72 - 0.16;
      }
      case 'one':
        return 0.66 - step(0.32, 0.58, Math.hypot((u - 0.5) * 1.0, (v - 0.5) * 1.2) + wander) * 0.9;
      case 'isles':
        return 0.13 - step(0.34, 0.6, Math.hypot((u - 0.5) * 0.95, (v - 0.5) * 1.15)) * 0.4;
      case 'inner':
        return step(0.16, 0.4, Math.hypot((u - 0.5) * 0.9, (v - 0.5) * 1.3) + wander) * 0.8 - 0.26;
      default:
        return 0.56 - step(0.36, 0.7, u + wander) * 0.9;
    }
  };
  const grain = settings.layout === 'isles' ? 2.3 : 1;
  const landAt = (x: number, y: number) => {
    const [u, v] = [PX(x) / W, PY(y) / H];
    // Seen closer a shore has more turns in it: small ones, that move it very little from where the larger sheet has it.
    const closer = view ? ((layered(u * 15 * vk, v * 9 * vk, seed + 7, 3) - 0.5) * 0.2) / vk : 0;
    return painted(
      layered(u * 5.2 * grain, v * 3.2 * grain, seed, 5) * 1.15 - 0.62 + shape(u, v) + (layered(u * 15, v * 9, seed + 3, 4) - 0.5) * 0.34 + closer + SEA_LEVEL[settings.sea],
      x,
      y,
      PAINTS.land,
    );
  };
  // Heights at the corners of the squares. The outermost are sea, so that every shore closes on itself out of sight.
  const corner = new Float32Array((nx + 1) * (ny + 1));
  const at = (i: number, j: number) => corner[j * (nx + 1) + i];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) corner[j * (nx + 1) + i] = i === 0 || j === 0 || i === nx || j === ny ? -1 : landAt(wx(i), wy(j));
  const land = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) land[j * nx + i] = (at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1)) / 4 > 0 ? 1 : 0;
  /** How many squares each square is from the other element: land from the sea, or sea from the land. */
  const reach = (from: 0 | 1) => {
    const dist = new Int16Array(nx * ny).fill(-1);
    let edge: number[] = [];
    for (let k = 0; k < nx * ny; k++)
      if (land[k] === from) {
        dist[k] = 0;
        edge.push(k);
      }
    while (edge.length) {
      const next: number[] = [];
      for (const k of edge) {
        const [i, j] = [k % nx, (k / nx) | 0];
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const [a, b] = [i + di, j + dj];
          if (a < 0 || b < 0 || a >= nx || b >= ny || dist[b * nx + a] >= 0) continue;
          dist[b * nx + a] = dist[k] + 1;
          next.push(b * nx + a);
        }
      }
      edge = next;
    }
    return dist;
  };
  const fromSea = reach(0);
  const fromLand = reach(1);
  const square = (x: number, y: number) => {
    const [i, j] = [Math.floor(x / C) + M, Math.floor(y / C) + M];
    return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
  };
  const isLand = (x: number, y: number) => land[square(x, y)] === 1;
  const inland = (x: number, y: number) => {
    const k = square(x, y);
    return k < 0 ? 0 : fromSea[k] / vk;
  };
  const heightAt = (x: number, y: number) =>
    painted(
      hand?.bare
        ? 0
        : Math.pow(1 - Math.abs(layered(PX(x) / 520, PY(y) / 420, seed + 40, 3) * 2 - 1), 2.4) * step(2, 9, inland(x, y)) * step(0.38, 0.6, layered(PX(x) / 700, PY(y) / 560, seed + 44, 2)) * 1.25,
      x,
      y,
      PAINTS.height,
    );
  // What grows or lies on the ground. Woods, pines, marsh, barrens and open ground each take the place of the others.
  const woodAt = (x: number, y: number) => painted(hand?.bare ? 0 : layered(PX(x) / 300, PY(y) / 260, seed + 60, 4) * step(1, 4, inland(x, y)), x, y, PAINTS.wood);
  // Firs in the north and on high ground, broad trees elsewhere, unless the one or the other is painted. The brushes
  // paint past the mark, so that a wood is all of one kind to its very edge, where the brush is faint.
  const firAt = (x: number, y: number) => painted(layered(PX(x) / 500, PY(y) / 400, seed + 70, 2) + (1 - PY(y) / H) * 0.25, x, y, PAINTS.fir);
  const [marshy, barren, riven] = [has('marsh'), has('waste'), has('chasm')];
  const marshAt = (x: number, y: number) => (marshy ? painted(0, x, y, PAINTS.marsh) : 0);
  const wasteAt = (x: number, y: number) => (barren ? painted(0, x, y, PAINTS.waste) : 0);
  // Ice, ruined ground and farmland (1.1.9).
  const [icy, ruined, farmed] = [has('ice'), has('ruin'), has('farm')];
  const iceAt = (x: number, y: number) => (icy ? painted(0, x, y, PAINTS.ice) : 0);
  const ruinAt = (x: number, y: number) => (ruined ? painted(0, x, y, PAINTS.ruin) : 0);
  const farmAt = (x: number, y: number) => (farmed ? painted(0, x, y, PAINTS.farm) : 0);
  // A chasm is opened with its own brush and closed by levelling the ground.
  const chasmAt = (x: number, y: number) => (riven ? painted(0, x, y, PAINTS.chasm) : 0);
  // Drawn fine, mountains are smaller and stand closer.
  const fine = settings.fine ? 0.54 : 1;
  const high = HEIGHTS[settings.mountains];
  const wooded = WOODS[settings.woods];

  // ---- Its shores: each crossing is known by the edge it lies on, so the pieces meet exactly --------------------------------
  const outline = (at: (i: number, j: number) => number) => {
    const shore: Seg[] = [];
    const cross = (i0: number, j0: number, i1: number, j1: number): Pt => {
      const [a, b] = [at(i0, j0), at(i1, j1)];
      const t = a / (a - b);
      return [wx(i0) + (wx(i1) - wx(i0)) * t, wy(j0) + (wy(j1) - wy(j0)) * t];
    };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const s = [at(i, j) > 0, at(i + 1, j) > 0, at(i + 1, j + 1) > 0, at(i, j + 1) > 0];
        const e: [string, Pt][] = [];
        if (s[0] !== s[1]) e.push([`h${i},${j}`, cross(i, j, i + 1, j)]);
        if (s[1] !== s[2]) e.push([`v${i + 1},${j}`, cross(i + 1, j, i + 1, j + 1)]);
        if (s[2] !== s[3]) e.push([`h${i},${j + 1}`, cross(i, j + 1, i + 1, j + 1)]);
        if (s[3] !== s[0]) e.push([`v${i},${j}`, cross(i, j, i, j + 1)]);
        if (e.length === 2) shore.push([e[0][0], e[0][1], e[1][0], e[1][1]]);
        else if (e.length === 4) {
          const [p, q] = s[0] ? [3, 1] : [1, 3];
          shore.push([e[0][0], e[0][1], e[p][0], e[p][1]], [e[2][0], e[2][1], e[q][0], e[q][1]]);
        }
      }
    return join(shore);
  };
  const coast = outline(at)
    .filter((l) => l.length > 6)
    .map((l) => rounded(l, true));
  // Chasms: where the chasm brush has been, on land. Their edges are left sharper than a shore's.
  let chasms: Pt[][] = [];
  if (riven) {
    const deep = new Float32Array((nx + 1) * (ny + 1));
    // Its edge is broken, not the smooth edge of the brush.
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const c = chasmAt(wx(i), wy(j));
        deep[j * (nx + 1) + i] = c < 0.05 ? -1 : Math.min(c - 0.5 + (layered(wx(i) / 20, wy(j) / 20, seed + 81, 2) - 0.5) * 1.15, at(i, j));
      }
    chasms = outline((i, j) => deep[j * (nx + 1) + i])
      .filter((l) => l.length > 5)
      .map((l) => rounded(l, true, 1));
  }
  const inChasm = (x: number, y: number) => riven && chasmAt(x, y) > 0.3;
  // The sheet of ice (1.1.12): the edge of it, where ice is painted on land, so that the whole of it is drawn pale and
  // not only its cracks.
  let ice: Pt[][] = [];
  if (icy) {
    const cold = new Float32Array((nx + 1) * (ny + 1));
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const c = iceAt(wx(i), wy(j));
        cold[j * (nx + 1) + i] = c < 0.05 ? -1 : Math.min(c - 0.45, at(i, j));
      }
    ice = outline((i, j) => cold[j * (nx + 1) + i])
      .filter((l) => l.length > 5)
      .map((l) => rounded(l, true));
  }
  // Shores (1.1.10). A shore is a cliff where high ground comes down to the sea (on a land swept bare, where heights are
  // painted by it), and wherever the cliff's brush has been; Lowland takes a cliff away.
  const cliffAt = (x: number, y: number) => {
    let most = 0;
    for (const [dx, dy] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]] as const) most = Math.max(most, heightAt(x + dx, y + dy)); // prettier-ignore
    return painted(step(high - 0.1, high + 0.12, most), x, y, PAINTS.cliff);
  };
  const cliffs: WorldMap['cliffs'] = [];
  // Every stretch of cliff, whichever way it looks: the water off it is rough.
  const steep: Pt[] = [];
  // A cliff's face is drawn below and to the west of its edge, a cliff's fall away: so only where there is open water
  // there (1.1.12). In a narrow inlet the face would fill the water from side to side. Looked for along the fall, out
  // to four times as far, and to either side of it half way.
  const [fallX, fallY] = [-0.486 * CLIFF_FALL, 0.874 * CLIFF_FALL];
  const openBelow = (x: number, y: number) =>
    [1.2, 2.4, 3.8].every((k) => !isLand(x + fallX * k, y + fallY * k)) && [-1.4, 1.4].every((s) => !isLand(x + fallX * 2.4 + fallY * s, y + fallY * 2.4 - fallX * s));
  for (let j = 1; j < ny - 1; j++)
    for (let i = 1; i < nx - 1; i++) {
      // The squares of land that touch the sea.
      if (!land[j * nx + i] || (land[j * nx + i - 1] && land[j * nx + i + 1] && land[(j - 1) * nx + i] && land[(j + 1) * nx + i])) continue;
      const [x, y] = [wx(i) + C / 2, wy(j) + C / 2];
      if (x < -C || y < -C || x > W + C || y > H + C || cliffAt(x, y) < 0.5) continue;
      steep.push([x, y]);
      if (openBelow(x, y)) cliffs.push([x, y, 14]);
    }

  /** The room a piece of lettering takes: less when the sheet is drawn fine. */
  const sized = (kind: Label['kind'], lines: string[]) => {
    const longest = Math.max(...lines.map((l) => l.length));
    const k = settings.fine ? 0.76 : 1;
    if (kind === 'realm') return { w: Math.round((longest * 19 + 30) * k), h: Math.round((lines.length * 31 + 16) * k) };
    if (kind === 'land') return { w: Math.round((longest * 50 + 40) * k), h: Math.round(80 * k) };
    return { w: Math.round(Math.max(210, longest * 30) * k), h: Math.round(lines.length * 46 * k) };
  };

  const onSheet = (i: number, j: number) => wx(i) > 40 && wx(i) < W - 40 && wy(j) > 130 && wy(j) < H - 60;
  // The lands: the squares of land that touch, each land with how much of it is on the sheet and where its middle is.
  const part = new Int32Array(nx * ny).fill(-1);
  const lands: { id: number; n: number; sx: number; sy: number }[] = [];
  for (let k0 = 0; k0 < nx * ny; k0++) {
    if (!land[k0] || part[k0] >= 0) continue;
    const id = lands.length;
    const sum = { id, n: 0, sx: 0, sy: 0 };
    let edge = [k0];
    part[k0] = id;
    while (edge.length) {
      const next: number[] = [];
      for (const k of edge) {
        const [i, j] = [k % nx, (k / nx) | 0];
        if (onSheet(i, j)) {
          sum.n++;
          sum.sx += wx(i);
          sum.sy += wy(j);
        }
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const [a, b] = [i + di, j + dj];
          if (a < 0 || b < 0 || a >= nx || b >= ny || !land[b * nx + a] || part[b * nx + a] >= 0) continue;
          part[b * nx + a] = id;
          next.push(b * nx + a);
        }
      }
      edge = next;
    }
    lands.push(sum);
  }

  // ---- Cities, and the realm round each chief city ------------------------------------------------------------------------
  const towns: Town[] = [];
  const realms = Math.max(1, Math.min(MOST_REALMS, Math.round(settings.realms)));
  const wanted = realms + Math.max(0, Math.min(MOST_TOWNS, Math.round(settings.towns)));
  // Changed by hand, each city is where it was put.
  for (const t of hand?.towns ?? [])
    towns.push({
      x: Math.round(t.x),
      y: Math.round(t.y),
      name: called(own?.towns[towns.length], name()),
      capital: t.capital,
      realm: -1,
      land: -1,
      ...(t.quiet ? { quiet: true as const } : {}),
      ...(t.look === undefined ? {} : { look: t.look }),
      ...(t.size === undefined ? {} : { size: t.size }),
      ...(t.great === undefined ? {} : { great: t.great }),
    });
  for (let tries = 0; tries < (hand ? 0 : 6000) && towns.length < wanted; tries++) {
    const [x, y] = [70 + rnd() * (W - 140), 150 + rnd() * (H - 240)];
    if (inland(x, y) < 2 || heightAt(x, y) > 0.3) continue;
    const apart = towns.length < realms ? 230 : 150;
    if (towns.some((t) => Math.hypot(t.x - x, t.y - y) < apart)) continue;
    towns.push({ x: Math.round(x), y: Math.round(y), name: called(own?.towns[towns.length], name()), capital: towns.length < realms, realm: -1, land: -1 });
  }
  /** The ground a town stands on, as the lists of names know it. */
  const groundAt = (x: number, y: number): NameAsk => {
    const near: Pt[] = [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60], [42, 42], [-42, 42], [42, -42], [-42, -42]]; // prettier-ignore
    const share = (is: (px: number, py: number) => boolean) => near.filter(([dx, dy]) => is(x + dx, y + dy)).length / near.length;
    const ask: NameAsk = {};
    if (inland(x, y) <= 4) ask.coast = 2;
    if (share((px, py) => heightAt(px, py) > high - 0.12) >= 0.2) ask.mountain = 2;
    if (share((px, py) => woodAt(px, py) > wooded) >= 0.4) ask.forest = 2;
    if (share((px, py) => marshAt(px, py) > 0.5) >= 0.3) ask.marsh = 3;
    if (share((px, py) => wasteAt(px, py) > 0.25) >= 0.3) ask.waste = 3;
    // The cold north is the top of the sheet, or wherever ice is painted.
    if (PY(y) < H * 0.22 || share((px, py) => iceAt(px, py) > 0.5) >= 0.3) ask.north = 2;
    // Only a town on open ground has the common run of names: a town in a wood has a wood's name.
    if (!Object.keys(ask).length) ask.open = 2;
    return ask;
  };
  // One is made for every town, used or not, so that naming one town does not rename another.
  if (namer)
    towns.forEach((t, i) => {
      const made = namer.town(inManner(groundAt(t.x, t.y)), i);
      if (!(own?.towns[i] ?? '').trim() && made) t.name = made;
    });
  const capitals = towns.filter((t) => t.capital);
  /** Whose ground each square of land is: the region of the chief city nearest it, by a way that wanders a little. */
  const regions = () => {
    const realm = new Int8Array(nx * ny).fill(-1);
    if (capitals.length)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          if (!land[j * nx + i]) continue;
          const [x, y] = [wx(i) + (layered(i / 26, j / 26, seed + 80, 2) - 0.5) * 260, wy(j) + (layered(i / 26, j / 26, seed + 81, 2) - 0.5) * 260];
          let [best, near] = [0, Infinity];
          capitals.forEach((c, k) => {
            const far = Math.hypot(c.x - x, c.y - y);
            if (far < near) [best, near] = [k, far];
          });
          realm[j * nx + i] = best;
        }
    // A realm's brush gives ground to that realm, whoever's chief city is nearer.
    for (const s of hand?.strokes ?? []) {
      if (s.what !== 'realm' || s.realm == null || s.realm < 0 || s.realm >= capitals.length) continue;
      for (let j = Math.max(0, Math.floor((s.y - s.r) / C) + M); j < Math.min(ny, Math.ceil((s.y + s.r) / C) + M); j++)
        for (let i = Math.max(0, Math.floor((s.x - s.r) / C) + M); i < Math.min(nx, Math.ceil((s.x + s.r) / C) + M); i++)
          if (land[j * nx + i] && Math.hypot(wx(i) + C / 2 - s.x, wy(j) + C / 2 - s.y) < s.r * 0.8) realm[j * nx + i] = s.realm;
    }
    // A square or two of one region lying inside another is no part of it (1.1.12): it goes to the region about it.
    // Left alone, each was ringed by a border of its own, a small red loop on the sheet.
    for (let pass = 0; pass < 2; pass++) {
      const was = realm.slice();
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const mine = was[j * nx + i];
          if (mine < 0) continue;
          const count = new Map<number, number>();
          let around = 0;
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              const r = was[(j + dj) * nx + i + di];
              if ((!di && !dj) || r < 0) continue;
              around++;
              count.set(r, (count.get(r) ?? 0) + 1);
            }
          if ((count.get(mine) ?? 0) > 2) continue;
          for (const [r, n] of count) if (r !== mine && n >= around - 2 && n >= 3) realm[j * nx + i] = r;
        }
    }
    return realm;
  };
  let realm = regions();
  // Places made again (1.1.11): the lesser towns, and if asked the chief cities, each found another place by chance, as
  // the map finds a place for a town: on land a little in from the shore, off the mountains, apart from the others.
  const replaced = !!(again?.places && hand);
  if (again?.places && hand) {
    const ask = again.places;
    const r = chances(Math.max(1, Math.round(again.cast)) * 7919 + 13);
    const stay = new Set(ask.stay ?? []);
    const was = towns.map((t) => realm[square(t.x, t.y)] ?? -1);
    const room = (o: Town) => townFigure(o, settings.fine).wide / 2;
    // Not where a name is written, nor on a landmark: both stay where the GM has them.
    const taken = (x: number, y: number) =>
      (hand.labels ?? []).some((l) => l.kind !== 'sea' && Math.abs(l.x - x) < 150 && Math.abs(l.y - y) < 46) || (hand.landmarks ?? []).some((l) => Math.hypot(l.x - x, l.y - y) < 64);
    const free = (x: number, y: number) => inland(x, y) >= 2 && heightAt(x, y) <= 0.3 && !inChasm(x, y) && !taken(x, y);
    /** Somewhere else for a town: within a box, where `fits`, and `apart` from every other town. */
    const elsewhere = (t: Town, box: [number, number, number, number], apart: number, fits: (x: number, y: number) => boolean) => {
      for (let tries = 0; tries < 900; tries++) {
        const [x, y] = [box[0] + r() * (box[2] - box[0]), box[1] + r() * (box[3] - box[1])];
        if (!free(x, y) || !fits(x, y)) continue;
        // After many tries a town is let stand a little nearer its neighbours than the map would put it.
        const least = tries < 600 ? apart : apart * 0.7;
        if (towns.some((o) => o !== t && Math.hypot(o.x - x, o.y - y) < Math.max(least, o.capital || t.capital ? room(o) + room(t) + 40 : 0))) continue;
        [t.x, t.y] = [Math.round(x), Math.round(y)];
        return true;
      }
      return false;
    };
    const sheet: [number, number, number, number] = [70, 150, W - 70, H - 90];
    if (ask.chiefs) {
      // A chief city stays on the land it is on: a region does not cross the sea because it was drawn again.
      const landOf = (x: number, y: number) => part[square(x, y)] ?? -1;
      towns.forEach((t, i) => {
        if (!t.capital || stay.has(i)) return;
        const on = landOf(t.x, t.y);
        elsewhere(t, sheet, 230, (x, y) => on < 0 || landOf(x, y) === on);
      });
      realm = regions();
    }
    // The ground of each region, as a box about it, so that a small region is not looked for all over the sheet.
    const boxes = capitals.map((): [number, number, number, number] => [W, H, 0, 0]);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const b = boxes[realm[j * nx + i]];
        if (b) [b[0], b[1], b[2], b[3]] = [Math.min(b[0], wx(i)), Math.min(b[1], wy(j)), Math.max(b[2], wx(i) + C), Math.max(b[3], wy(j) + C)];
      }
    towns.forEach((t, i) => {
      if (t.capital || stay.has(i) || (ask.region !== undefined && was[i] !== ask.region)) return;
      const b = boxes[was[i]];
      const box: [number, number, number, number] = b && b[2] > b[0] ? [Math.max(sheet[0], b[0]), Math.max(sheet[1], b[1]), Math.min(sheet[2], b[2]), Math.min(sheet[3], b[3])] : sheet;
      elsewhere(t, box, 150, (x, y) => was[i] < 0 || realm[square(x, y)] === was[i]);
    });
  }
  for (const t of towns) t.realm = realm[square(t.x, t.y)] ?? -1;
  const between: Seg[] = [];
  for (let j = 1; j < ny; j++)
    for (let i = 1; i < nx; i++) {
      const r = realm[j * nx + i];
      if (r < 0) continue;
      const [west, north] = [realm[j * nx + i - 1], realm[(j - 1) * nx + i]];
      if (west >= 0 && west !== r) between.push([`${i},${j}`, [wx(i), wy(j)], `${i},${j + 1}`, [wx(i), wy(j + 1)]]);
      if (north >= 0 && north !== r) between.push([`${i},${j}`, [wx(i), wy(j)], `${i + 1},${j}`, [wx(i + 1), wy(j)]]);
    }
  const borders = join(between)
    .filter((l) => l.length > 3)
    .map((l) => rounded(l, false, 3));

  // ---- Lettering ------------------------------------------------------------------------------------------------------------
  /** The ground of each region, as the lists of names know it: what it mostly is, and whether it has a shore. */
  const realmGround = (() => {
    let made: NameAsk[] | null = null;
    return (k: number): NameAsk => {
      if (!made) {
        const count = capitals.map(() => ({ all: 0, forest: 0, mountain: 0, marsh: 0, waste: 0, coast: 0, north: 0 }));
        for (let j = 0; j < ny; j += 2)
          for (let i = 0; i < nx; i += 2) {
            const c = count[realm[j * nx + i]];
            if (!c) continue;
            const [x, y] = [wx(i), wy(j)];
            c.all++;
            if (heightAt(x, y) > high - 0.12) c.mountain++;
            else if (woodAt(x, y) > wooded) c.forest++;
            if (marshAt(x, y) > 0.5) c.marsh++;
            if (wasteAt(x, y) > 0.25) c.waste++;
            if (fromSea[j * nx + i] <= 2 * vk) c.coast++;
            if (PY(y) < H * 0.22) c.north++;
          }
        made = count.map((c) => {
          const part = (v: number) => v / Math.max(1, c.all);
          const ask: NameAsk = {};
          if (part(c.forest) > 0.3) ask.forest = 2;
          if (part(c.mountain) > 0.14) ask.mountain = 2;
          if (part(c.marsh) > 0.1) ask.marsh = 3;
          if (part(c.waste) > 0.12) ask.waste = 3;
          if (part(c.coast) > 0.14) ask.coast = 1;
          if (part(c.north) > 0.5) ask.north = 2;
          if (settings.layout === 'isles' && !hand) ask.isles = 2;
          // A region is a realm as well as a country: the names of kingdoms suit any, a little.
          ask.open = Object.keys(ask).length ? 0.5 : 2;
          return ask;
        });
      }
      return made[k] ?? { open: 2 };
    };
  })();
  // Each of these makes the old name first, used or not: the chances that place everything else follow on from it.
  const realmMade = (k: number) => {
    const old = fresh(() => pick(REALMS).replace('%s', pick(WORDS)));
    return (namer && namer.region(inManner(realmGround(k)), 100 + k)) || old;
  };
  const landMade = (slot: number) => {
    const old = name();
    return (namer && namer.land(inManner({ open: 1 }), 200 + slot)) || old;
  };
  // The lists have few seas: one map in three has one of them, and the others a sea named as before.
  const seaMade = (y: number) => {
    const old = pick(SEAS).replace('%s', pick(WORDS));
    return (namer && naming % 3 === 0 && namer.sea(PY(y) < H * 0.3 ? { north: 1 } : {}, 300)) || old;
  };
  const labels: Label[] = [];
  /** What each region is called, lettered on the sheet or not (1.1.38): a region too small for its name still has one. */
  const realmNames: string[] = [];
  if (!hand)
    capitals.forEach((_, k) => {
      let [sx, sy, n] = [0, 0, 0];
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++)
          if (realm[j * nx + i] === k && onSheet(i, j)) {
            sx += wx(i);
            sy += wy(j);
            n++;
          }
      if (n < 120) return;
      realmNames[k] = called(own?.realms[k], realmMade(k));
      const lines = lettered(realmNames[k]);
      labels.push({ x: sx / n, y: sy / n, lines, kind: 'realm', slot: k, ...sized('realm', lines) });
    });
  // Each land of any size is named across its middle.
  (hand ? [] : lands)
    .filter((x) => x.n > 2600)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .forEach((l, slot) => {
      const text = called(own?.lands[slot], landMade(slot)).toUpperCase();
      labels.push({ x: l.sx / l.n, y: l.sy / l.n - 40, lines: [text], kind: 'land', slot, ...sized('land', [text]) });
      for (const t of towns) if (part[square(t.x, t.y)] === l.id) t.land = slot;
    });
  // The sea is named where it is widest.
  {
    let [best, far] = [-1, 5];
    for (let j = M + 16; j < ny - M - 10; j++)
      for (let i = M + 14; i < nx - M - 14; i++)
        if (fromLand[j * nx + i] > far && !(wx(i) < 330 && wy(j) > H - 330) && !(wy(j) < 200 && Math.abs(wx(i) - W / 2) < 420)) [best, far] = [j * nx + i, fromLand[j * nx + i]];
    if (best >= 0 && !hand) {
      const lines = lettered(called(own?.sea, seaMade(wy((best / nx) | 0))));
      labels.push({ x: wx(best % nx), y: wy((best / nx) | 0), lines, kind: 'sea', slot: 0, ...sized('sea', lines) });
    }
  }
  // Changed by hand, each piece of lettering is where it was put, and says what its part is called.
  const regionsMoved = !!(replaced && again?.places?.chiefs);
  for (const l of hand?.labels ?? []) {
    let [x, y] = [Math.round(l.x), Math.round(l.y)];
    if (l.kind === 'realm') {
      // A region whose chief city has been found another place (1.1.11) is named across the middle of its new ground.
      if (regionsMoved) {
        let [sx, sy, n] = [0, 0, 0];
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++)
            if (realm[j * nx + i] === l.slot && onSheet(i, j)) {
              sx += wx(i);
              sy += wy(j);
              n++;
            }
        if (n) [x, y] = [Math.round(sx / n), Math.round(sy / n)];
      }
      realmNames[l.slot] = called(own?.realms[l.slot], realmMade(l.slot));
      const lines = lettered(realmNames[l.slot]);
      labels.push({ x, y, lines, kind: 'realm', slot: l.slot, ...sized('realm', lines) });
    } else if (l.kind === 'land') {
      const text = called(own?.lands[l.slot], landMade(l.slot)).toUpperCase();
      labels.push({ x, y, lines: [text], kind: 'land', slot: l.slot, ...sized('land', [text]) });
      // The land it names is the one it is written on (its name sits a little above the land's middle).
      const on = [0, 40, -40].map((dy) => part[square(x, y + dy)]).find((id) => id !== undefined && id >= 0);
      for (const t of towns) if (on !== undefined && part[square(t.x, t.y)] === on) t.land = l.slot;
    } else {
      const lines = lettered(called(own?.sea, seaMade(y)));
      labels.push({ x, y, lines, kind: 'sea', slot: 0, ...sized('sea', lines) });
    }
  }
  // Each piece is moved until it sits on no other, nor on a city: the nearest free place, or the least bad. On a map
  // changed by hand each is where it was put, but for the names of regions that have just been moved.
  if (!hand || regionsMoved) {
    const over = (a: Label, b: { x: number; y: number; w: number; h: number }) => Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) * Math.max(0, (a.h + b.h) / 2 - Math.abs(a.y - b.y));
    const cities = towns.map((t) => {
      const k = townScale(t, settings.fine);
      return { x: t.x, y: t.y - 4 * k, w: Math.max(77, 118 * k), h: Math.max(66, 100 * k) };
    });
    const placed: Label[] = [];
    for (const l of [...labels].sort((a, b) => b.w * b.h - a.w * a.h)) {
      if (hand && l.kind !== 'realm') {
        placed.push(l);
        continue;
      }
      const [x0, y0] = [l.x, l.y];
      let best = { x: x0, y: y0, cost: Infinity };
      for (const dy of [0, 45, -45, 90, -90, 140, -140, 200, -200, 260, -260])
        for (const dx of [0, 70, -70, 150, -150, 240, -240]) {
          const x = Math.max(l.w / 2 + 40, Math.min(W - l.w / 2 - 40, x0 + dx));
          const y = Math.max(130, Math.min(H - 70, y0 + dy));
          const dry = l.kind !== 'sea';
          if (isLand(x, y) !== dry) continue;
          const here = { ...l, x, y };
          // Its corners should be on the same element as its middle: a realm's name is not written half on the water.
          const astray = [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].filter(([p, q]) => isLand(x + (p * l.w) / 2.4, y + (q * l.h) / 2.4) !== dry).length;
          const cost = [...placed, ...cities].reduce((sum, o) => sum + over(here, o), 0) + astray * 2500 + (Math.abs(dx) + Math.abs(dy)) * 0.5;
          if (cost < best.cost) best = { x, y, cost };
        }
      l.x = Math.round(best.x);
      l.y = Math.round(best.y);
      placed.push(l);
    }
  }
  const landmarks: Landmark[] = (hand?.landmarks ?? []).map((l) => ({
    kind: l.kind,
    x: Math.round(l.x),
    y: Math.round(l.y),
    name: l.name.trim().slice(0, NAME_LENGTH),
    ...(l.size && l.size !== 'medium' ? { size: l.size } : {}),
    ...(l.quiet ? { quiet: true } : {}),
    ...(l.turn ? { turn: l.turn } : {}),
    ...(l.look === undefined ? {} : { look: l.look }),
  }));
  /**
   * Whether a place is kept clear for lettering, for a city or for a landmark. The room kept is round, not square, so
   * that a wood closes about a city as a wood does, and is as large as the thing is drawn.
   */
  const within = (x: number, y: number, cx: number, cy: number, a: number, b: number) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1;
  const kept = (x: number, y: number, pad = 0) =>
    labels.some((l) => l.kind !== 'sea' && within(x, y, l.x, l.y, l.w * 0.56 + pad, l.h * 0.66 + pad)) ||
    towns.some((t) => {
      const f = townFigure(t, settings.fine);
      // A great place keeps a little less than its picture, so that a wood closes on it; and writes its name where it does.
      if (t.great !== undefined)
        return (
          within(x, y, t.x, f.top + f.tall * 0.46, f.wide * 0.36 + pad, f.tall * 0.36 + pad) ||
          (!t.quiet && t.capital && !f.onIt && Math.abs(x - f.plate[0]) < t.name.length * 7 + 14 + pad && Math.abs(y - f.plate[1]) < 16 + pad)
        );
      // The city, and under it the plate or the line its name is written on, if it is lettered.
      return (
        within(x, y, t.x, t.y - 24 * f.k, 70 * f.k + pad, 62 * f.k + pad) ||
        (!t.quiet && Math.abs(x - t.x) < (t.capital ? t.name.length * 7 + 14 : 30) + pad && y > t.y && y < (t.capital ? f.plate[1] + 16 : t.y + 55 * f.k) + pad)
      );
    }) ||
    landmarks.some((l) => {
      const k = landmarkScale(l);
      // A name alone takes the room of its letters, about where it is put.
      if (l.kind === 'name') {
        // Turned, it is asked in its own frame.
        const a = (-(l.turn ?? 0) * Math.PI) / 180;
        const [dx, dy] = [(x - l.x) * Math.cos(a) - (y - l.y) * Math.sin(a), (x - l.x) * Math.sin(a) + (y - l.y) * Math.cos(a)];
        return Math.abs(dx) < l.name.length * 7 * k + 10 + pad && Math.abs(dy) < 14 * k + pad;
      }
      const lettered = !!l.name && !l.quiet && Math.abs(x - l.x) < 40 + pad && y > l.y && y < l.y + 12 * k + 20 + pad;
      // The country put down a piece at a time keeps only its own ground, so that a tree can be set at a wood's edge
      // and a mountain among mountains; and a great tree only the ground about its trunk, with the wood under its boughs.
      const room = landmarkRoom(l);
      if (room) {
        if (l.kind === 'tree') return within(x, y, l.x, l.y - 24 * k, 52 * k + pad, 40 * k + pad) || lettered;
        const [across, up] = [room[0] * 0.85, room[1] * 0.7];
        return within(x, y, l.x, l.y - (up * k) / 2, (across * k) / 2 + pad, (up * k) / 2 + pad) || lettered;
      }
      return within(x, y, l.x, l.y - 46 * k, 64 * k + pad, 66 * k + pad) || lettered;
    });

  // ---- What stands on the land ----------------------------------------------------------------------------------------------
  const peaks: Peak[] = [];
  // Drawn fine, the rows of peaks are closer and each is smaller; otherwise they are as they always were.
  const [peakDown, peakAcross] = settings.fine ? [17, 30] : [26, 46];
  for (let gy = 0; gy < H + 60; gy += peakDown)
    for (let gx = -20; gx < W + 40; gx += peakAcross) {
      const r = chances((gx * 31 + gy * 17 + seed) | 0);
      const [x, y] = [gx + (r() - 0.5) * 30 * fine + ((gy / peakDown) % 2) * (peakAcross / 2), gy + (r() - 0.5) * 16 * fine];
      const m = heightAt(x, y);
      if (m < high || !isLand(x, y) || inChasm(x, y)) continue;
      const size = step(high, high + 0.42, m);
      const [w, h] = [(50 + size * 54 + r() * 12) * fine, (38 + size * 56 + r() * 10) * fine];
      if (kept(x, y - h * 0.5, 22) || kept(x - w / 2, y - 8, 10) || kept(x + w / 2, y - 8, 10)) continue;
      const own = Math.floor(r() * 1e9);
      peaks.push({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), seed: own });
      // A lower shoulder beside most of them.
      if (r() < 0.7) peaks.push({ x: Math.round(x + w * (r() < 0.5 ? -0.42 : 0.42)), y: Math.round(y + 5), w: Math.round(w * 0.55), h: Math.round(h * 0.5), seed: own + 1 });
    }
  const hills: WorldMap['hills'] = [];
  for (let gy = 0; gy < H; gy += 34)
    for (let gx = 0; gx < W; gx += 52) {
      const r = chances((gx * 13 + gy * 7 + seed + 5) | 0);
      const [x, y] = [gx + r() * 40, gy + r() * 26];
      const m = heightAt(x, y);
      if (m < high - 0.22 || m >= high || !isLand(x, y) || kept(x, y, 14) || woodAt(x, y) > wooded + 0.03 || inChasm(x, y)) continue;
      hills.push({ x: Math.round(x), y: Math.round(y), w: Math.round(22 + r() * 16) });
    }
  const trees: Tree[] = [];
  // Drawn fine, trees are smaller and stand closer, so that a wood is a texture and not a row of trees.
  const [treeDown, treeAcross] = settings.fine ? [6.5, 7.5] : [10, 11];
  for (let gy = 6; gy < H; gy += treeDown)
    for (let gx = 0; gx < W; gx += treeAcross) {
      const r = chances((Math.round(gx * 5) + Math.round(gy * 3) + seed + 9) | 0);
      const [x, y] = [gx + (r() - 0.5) * (treeAcross - 2) + (Math.round(gy / treeDown) % 2) * (treeAcross / 2), gy + (r() - 0.5) * (treeDown - 3)];
      if (woodAt(x, y) < wooded || !isLand(x, y) || heightAt(x, y) > high || kept(x, y - 8, 8) || inChasm(x, y)) continue;
      // Firs in the north and on high ground, or where pines are painted; broad trees elsewhere, a little thinner.
      const fir = firAt(x, y) > 0.66;
      if (!fir && (Math.round(gx / treeAcross) + Math.round(gy / treeDown)) % 2 > 0.5 && r() < 0.5) continue;
      trees.push({ x: Math.round(x), y: Math.round(y), size: Math.round((0.9 + r() * 0.5) * 100) / 100, fir });
    }
  const tufts: Pt[] = [];
  for (let gy = 10; gy < H; gy += 26)
    for (let gx = 10; gx < W; gx += 38) {
      const r = chances((gx * 3 + gy * 11 + seed + 2) | 0);
      const [x, y] = [gx + r() * 30, gy + r() * 20];
      if (!isLand(x, y) || inland(x, y) < 2 || heightAt(x, y) > high - 0.22 || woodAt(x, y) > wooded - 0.01 || kept(x, y, 6) || r() < 0.45) continue;
      if (marshAt(x, y) > 0.3 || wasteAt(x, y) > 0.3 || iceAt(x, y) > 0.3 || farmAt(x, y) > 0.3 || inChasm(x, y)) continue;
      tufts.push([Math.round(x), Math.round(y)]);
    }
  // Marsh: clumps of reed with a little standing water. Barrens: a stipple, thick where the brush was and thin at its edge.
  const reeds: Pt[] = [];
  if (marshy)
    for (let gy = 8; gy < H; gy += 17)
      for (let gx = 6; gx < W; gx += 25) {
        const r = chances((gx * 7 + gy * 13 + seed + 41) | 0);
        const [x, y] = [gx + r() * 20 + ((gy / 17) % 2) * 12, gy + r() * 12];
        if (marshAt(x, y) < 0.5 || !isLand(x, y) || heightAt(x, y) > high || kept(x, y, 6) || inChasm(x, y)) continue;
        reeds.push([Math.round(x), Math.round(y)]);
      }
  const dots: Pt[] = [];
  if (barren)
    for (let gy = 4; gy < H; gy += 9)
      for (let gx = 4; gx < W; gx += 11) {
        const r = chances((gx * 11 + gy * 5 + seed + 43) | 0);
        const [x, y] = [gx + r() * 10, gy + r() * 8];
        const m = wasteAt(x, y);
        if (m < 0.25 || r() > m * 0.85 || !isLand(x, y) || heightAt(x, y) > high || kept(x, y, 4) || inChasm(x, y)) continue;
        dots.push([Math.round(x), Math.round(y)]);
      }

  // ---- The ground between places (1.1.9) ---------------------------------------------------------------------------------------
  const cover: WorldMap['cover'] = [];
  {
    const open = (x: number, y: number) =>
      isLand(x, y) && inland(x, y) >= 2 && heightAt(x, y) < high - 0.22 && woodAt(x, y) < wooded - 0.02 && marshAt(x, y) < 0.3 && wasteAt(x, y) < 0.25 && iceAt(x, y) < 0.3 && !inChasm(x, y);
    const lay = (x: number, y: number, what: Cover, room: number) => {
      if (!kept(x, y - 6, room)) cover.push({ x: Math.round(x), y: Math.round(y), what });
    };
    // Ruined ground: what is left standing, the trees that died there, stones, and the pits of old blows.
    if (ruined)
      for (let gy = 14; gy < H; gy += settings.fine ? 30 : 40)
        for (let gx = 12; gx < W; gx += settings.fine ? 44 : 58) {
          const r = chances((gx * 17 + gy * 29 + seed + 53) | 0);
          const [x, y, w] = [gx + r() * 40, gy + r() * 26, r()];
          if (ruinAt(x, y) < 0.5 || !isLand(x, y) || heightAt(x, y) > high || inChasm(x, y)) continue;
          if (w < 0.78) lay(x, y, w < 0.19 ? 'ruin' : w < 0.52 ? 'dead' : w < 0.66 ? 'rock' : 'crater', 10);
        }
    // Ice (1.1.12): drifts lie on it, thinly, each a low mound; nothing else is drawn on it but what stands in it.
    if (icy)
      for (let gy = 20; gy < H; gy += settings.fine ? 50 : 64)
        for (let gx = 18; gx < W; gx += settings.fine ? 84 : 108) {
          const r = chances((gx * 19 + gy * 43 + seed + 61) | 0);
          const [x, y, w] = [gx + r() * 84 + ((gy / 64) % 2) * 40, gy + r() * 44, r()];
          // Not at the edge of the sheet, where its frame would cut one in two.
          if (w > 0.7 || x < 60 || x > W - 60 || y < 80 || y > H - 60 || iceAt(x, y) < 0.6 || !isLand(x, y) || inland(x, y) < 2 || heightAt(x, y) > high - 0.2 || inChasm(x, y)) continue;
          lay(x, y, 'drift', 18);
        }
    // Farmland: where it is painted; and, on a world the map made, about its towns, as far as a town is large.
    const tilled = (x: number, y: number) =>
      farmAt(x, y) > 0.5 || (!hand?.bare && ruinAt(x, y) < 0.3 && towns.some((t) => Math.hypot(t.x - x, (t.y - y) * 1.5) < 60 + 80 * townScale(t, settings.fine)));
    for (let gy = 16; gy < H; gy += settings.fine ? 30 : 38)
      for (let gx = 14; gx < W; gx += settings.fine ? 46 : 60) {
        const r = chances((gx * 23 + gy * 31 + seed + 57) | 0);
        const [x, y, w] = [gx + r() * 36 + ((gy / 38) % 2) * 20, gy + r() * 22, r()];
        if (!tilled(x, y) || !open(x, y)) continue;
        if (w < 0.74) lay(x, y, w < 0.6 ? 'field' : 'house', 14);
      }
    // The open ground of a world the map made is not bare paper: a lone tree here, a low rise there.
    if (!hand?.bare)
      for (let gy = 30; gy < H; gy += 96)
        for (let gx = 30; gx < W; gx += 132) {
          const r = chances((gx * 37 + gy * 41 + seed + 59) | 0);
          const [x, y, w] = [gx + r() * 110, gy + r() * 80, r()];
          if (w > 0.62 || !open(x, y) || inland(x, y) < 3 || tilled(x, y) || ruinAt(x, y) > 0.3) continue;
          lay(x, y, w < 0.34 ? 'tree' : 'knoll', 16);
        }
  }

  // ---- Rivers: from far inland, always towards the sea ------------------------------------------------------------------------
  const rivers: Pt[][] = [];
  {
    const r = chances(seed + 303);
    const seen = new Uint8Array(nx * ny);
    for (let tries = 0; tries < (hand?.only?.includes('rivers') ? 0 : 900) && rivers.length < (hand?.bare ? 6 : 11); tries++) {
      let [i, j] = [M + Math.floor(r() * (nx - 2 * M)), M + Math.floor(r() * (ny - 2 * M))];
      if (!land[j * nx + i] || fromSea[j * nx + i] < 9 * vk || seen[j * nx + i]) continue;
      const pts: Pt[] = [];
      let reached = false;
      for (let steps = 0; steps < 400; steps++) {
        pts.push([wx(i) + C / 2, wy(j) + C / 2]);
        seen[j * nx + i] = 1;
        if (!land[j * nx + i]) {
          // On land swept bare there is no high ground to send a river off the sheet: it is kept only if its sea is on it.
          reached = !hand?.bare || (i >= M + 2 && j >= M + 2 && i < nx - M - 2 && j < ny - M - 2);
          break;
        }
        let [bi, bj, low] = [i, j, Infinity];
        for (let dj = -1; dj <= 1; dj++)
          for (let di = -1; di <= 1; di++) {
            const [a, b] = [i + di, j + dj];
            if ((!di && !dj) || a < 0 || b < 0 || a >= nx || b >= ny) continue;
            // On land swept bare there is no relief to turn a river, so it is given more of its own way to wander.
            const e = fromSea[b * nx + a] + layered(a / (hand?.bare ? 3.4 : 5), b / (hand?.bare ? 3.4 : 5), seed + 90, 2) * (hand?.bare ? 20 : 3.2) + (seen[b * nx + a] ? 50 : 0);
            if (e < low) [bi, bj, low] = [a, b, e];
          }
        if (fromSea[bj * nx + bi] > fromSea[j * nx + i] + (hand?.bare ? 3 : 1)) break;
        [i, j] = [bi, bj];
      }
      if (reached && pts.length > 14)
        rivers.push(
          rounded(
            pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1),
            false,
            3,
          ),
        );
    }
  }

  // ---- Roads from each city to its nearest neighbour; where the way lies over water it is a sea road -----------------------------
  const roads: Road[] = [];
  {
    const r = chances(seed + 21);
    const done = new Set<string>();
    for (const a of hand?.only?.includes('roads') ? [] : towns) {
      const b = towns.filter((t) => t !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
      if (!b || Math.hypot(b.x - a.x, b.y - a.y) > 520) continue;
      const key = [a.name, b.name].sort().join('|');
      if (done.has(key)) continue;
      done.add(key);
      const by: Pt = [Math.round((a.x + b.x) / 2 + (r() - 0.5) * 90), Math.round((a.y + b.y) / 2 + (r() - 0.5) * 70)];
      roads.push({ from: [a.x, Math.round(a.y + 20 * townScale(a, settings.fine))], by, to: [b.x, Math.round(b.y + 20 * townScale(b, settings.fine))], sea: !isLand(by[0], by[1]) });
    }
  }

  // ---- The sea: ships on open water, and the swell ---------------------------------------------------------------------------------
  const ships: Pt[] = [];
  const skerries: Pt[] = [];
  const swell: WorldMap['swell'] = [];
  {
    const r = chances(seed + 31);
    const written = (x: number, y: number, pad: number) => labels.some((l) => Math.abs(x - l.x) < l.w / 2 + pad && Math.abs(y - l.y) < l.h / 2 + pad);
    // Rocks off the shore (1.1.10): thick under a cliff, and here and there off any shore; never where a name is written.
    const k = chances(seed + 37);
    for (let j = M; j < ny - M; j += 2)
      for (let i = M; i < nx - M; i += 2) {
        const [x, y, luck] = [wx(i) + k() * C * 2, wy(j) + k() * C * 2, k()];
        const at = square(x, y);
        if (at < 0 || land[at] || fromLand[at] < 2 * vk || fromLand[at] > 7 * vk || skerries.length >= 160) continue;
        const rough = steep.some(([cx, cy]) => Math.abs(cx - x) < 70 && Math.abs(cy - y) < 70);
        if (luck > (rough ? 0.16 : 0.012) || written(x, y, 20) || skerries.some((s) => Math.hypot(s[0] - x, s[1] - y) < 24)) continue;
        skerries.push([Math.round(x), Math.round(y)]);
      }
    for (let tries = 0; tries < 400 && ships.length < 3; tries++) {
      const [x, y] = [W * 0.1 + r() * W * 0.8, 160 + r() * (H - 300)];
      const k = square(x, y);
      if (k < 0 || fromLand[k] < 8 || written(x, y, 50) || ships.some((s) => Math.hypot(s[0] - x, s[1] - y) < 240)) continue;
      ships.push([Math.round(x), Math.round(y)]);
    }
    for (let i = 0; i < 1500; i++) {
      const [x, y] = [r() * W, r() * H];
      const len = 8 + r() * 16;
      if (!isLand(x, y) && !written(x, y, 0)) swell.push({ x: Math.round(x), y: Math.round(y), len: Math.round(len) });
    }
  }

  // ---- Lines laid on the map as they are to be drawn (1.1.7): rivers and borders beside those found, and the ways ------------
  const ways: WorldMap['ways'] = [];
  for (const l of hand?.lines ?? []) {
    if (l.pts.length < 2) continue;
    const pts = rounded(l.pts, false, 2).map(([x, y]): Pt => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    if (l.kind === 'river') rivers.push(pts);
    else if (l.kind === 'border') borders.push(pts);
    else ways.push({ kind: l.kind, pts });
  }
  // ---- The ground each city stands on and each region mostly is, for whatever is made from the map --------------------------
  const grounds = (ask: NameAsk): Ground[] => GROUNDS.filter((g) => (ask[g] ?? 0) > 0 && (g !== 'open' || Object.keys(ask).length === 1));
  const byRiver = (x: number, y: number) => rivers.some((line) => line.some(([px, py]) => Math.hypot(px - x, py - y) < 46));
  const ground = {
    towns: towns.map((t) => {
      const g = grounds(groundAt(t.x, t.y));
      // A city is as wide as it is drawn: one whose houses reach the water is on the shore, wherever its middle is.
      const shore = !g.includes('coast') && inland(t.x, t.y) * C <= townFigure(t, settings.fine).wide / 2 + 36;
      return [...(shore ? (['coast'] as const) : []), ...g.filter((x) => !shore || x !== 'open'), ...(byRiver(t.x, t.y) ? (['river'] as const) : [])];
    }),
    realms: capitals.map((_, k) => grounds(realmGround(k))),
  };
  const rooms: WorldMap['rooms'] = capitals.map(() => null);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = realm[j * nx + i];
      if (k < 0) continue;
      const [x, y] = [wx(i), wy(j)];
      const r = rooms[k];
      rooms[k] = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x + C), Math.max(r[3], y + C)] : [x, y, x + C, y + C];
    }

  // A region whose name is not lettered is named last of all, so that naming it moves nothing else on the map.
  const regionNames = capitals.map((_, k) => realmNames[k] ?? called(own?.realms[k], realmMade(k)));

  return {
    seed,
    regionNames,
    coast,
    rivers,
    borders,
    towns,
    labels,
    landmarks,
    peaks,
    hills,
    trees,
    tufts,
    reeds,
    dots,
    chasms,
    roads,
    ships,
    swell,
    ways,
    ground,
    rooms,
    ice,
    cover,
    cliffs,
    skerries,
    ...(settings.fine ? { fine: true as const } : {}),
  };
}
