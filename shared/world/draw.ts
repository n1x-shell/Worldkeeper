/**
 * Drawing a world map as an old engraving: a parchment sheet, a dark sea with lighter lines running round every shore,
 * mountains with their shaded sides hatched, woods tree by tree, cities within their walls, realms lettered across
 * them, and a title, a frame and a compass. Everything on the land is drawn from the north down, so that what is
 * nearer stands in front of what is farther.
 */
import {
  CLIFF_FALL as FACE,
  LANDMARK_ROOM,
  SHEET,
  greatOf,
  landmarkRoom,
  landmarkScale,
  townFigure,
  type Landmark,
  type LandmarkKind,
  type Peak,
  type Pt,
  type Town,
  type Tree,
  type WorldMap,
} from './model.js';
import { chances, layered } from './make.js';
import { drawLandmark } from './landmarks.js';

const { w: W, h: H } = SHEET;
const INK = '#3a2d20';
const PAPER = '#f3d9b5';
const SEA = '#2b2520';
const R = Math.round;
const R1 = (v: number) => Math.round(v * 10) / 10;
const pen = `stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const path = (pts: Pt[], close = false) => `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}${close ? 'Z' : ''}`;

export interface WorldDrawOptions {
  /** What is written in the cartouche at the top. */
  title: string;
  /** Pixels across, for the picture's size. */
  px: number;
  /** The lines between realms. */
  borders: boolean;
  /** Roads, and the ways over the sea. */
  roads: boolean;
  /**
   * The two lettering faces, each a font as a data address: capitals for names, and an italic hand for lands and
   * seas. Without them the sheet is lettered in the reader's own serif face.
   */
  fonts?: { caps?: string; hand?: string };
  /**
   * The engravings (1.1.5): mountains, woods, cities, reeds and ships as an engraver of the seventeenth and eighteenth
   * centuries cut them, each a small picture. With them the sheet is made of them; without them, of lines drawn here.
   */
  art?: WorldArt;
}
export const WORLD_DRAW_DEFAULTS: WorldDrawOptions = { title: 'The World', px: 2000, borders: true, roads: true };
/** Only a font written out as letters is taken: nothing that could close the mark it is put in. */
const FONT = /^data:font\/woff2;base64,[A-Za-z0-9+/=]+$/;

/** One engraving: a picture written out as letters, and its size in its own pixels. */
interface Stamp {
  src: string;
  w: number;
  h: number;
}
const STAMP_KINDS = [
  'mountain',
  'hill',
  'pines',
  'woods',
  'tree',
  'fir',
  'scrub',
  'city',
  'town',
  'marsh',
  'ship',
  'compass',
  'castle',
  'tower',
  'temple',
  'ruins',
  'house',
  'stones',
  'beacon',
  'range',
  'grove',
  'greattree',
  'arena',
  'isle',
  'gate',
  'tomb',
  'cave',
  'fallen',
  'rock',
  'dead',
  'battle',
  'smoke',
  'anchor',
  'sunken',
  'great',
  'field',
  'drift',
] as const;
type StampKind = (typeof STAMP_KINDS)[number];
/** The engravings a sheet is made of, by what they show: several of each, so that no two neighbours need be alike. */
export type WorldArt = Record<StampKind, Stamp[]>;
const PICTURE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
/** The engravings, if every kind is there and each is a picture and nothing else. */
function soundArt(art: WorldArt | undefined): WorldArt | null {
  if (!art || typeof art !== 'object') return null;
  for (const kind of STAMP_KINDS) {
    const list = art[kind];
    if (!Array.isArray(list) || !list.length) return null;
    for (const s of list) if (!s || typeof s.src !== 'string' || !PICTURE.test(s.src) || !(s.w > 0 && s.w < 4000) || !(s.h > 0 && s.h < 4000)) return null;
  }
  return art;
}
/** A number from 0 to 1 that a place always gives: for choosing among engravings, and the small differences between them. */
function chance(x: number, y: number, salt: number): number {
  let h = Math.imul(Math.round(x * 4), 374761393) ^ Math.imul(Math.round(y * 4), 668265263) ^ Math.imul(salt + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/**
 * Puts engravings on the sheet. Each picture is written into the drawing once, however often it is used, and carries
 * the paper's own colour under the whole of its shape: so what stands in front hides what stands behind, and no line
 * shows through another.
 */
function engraver(art: WorldArt) {
  const used = new Map<string, string>();
  return {
    of: (kind: StampKind, i: number): Stamp => art[kind][i % art[kind].length],
    count: (kind: StampKind): number => art[kind].length,
    /** One engraving standing at (x, y), `k` units to each of its pixels, perhaps facing the other way. */
    put(kind: StampKind, i: number, x: number, y: number, k: number, flip = false, foot = 0.9): string {
      const n = i % art[kind].length;
      const s = art[kind][n];
      const id = `w-${kind}-${n}`;
      if (!used.has(id)) used.set(id, `<image id="${id}" width="${s.w}" height="${s.h}" href="${s.src}"/>`);
      const [half, top, q] = [(s.w * k) / 2, R1(y - s.h * k * foot), Math.round(k * 1000) / 1000];
      return flip ? `<use href="#${id}" transform="translate(${R1(x + half)} ${top}) scale(${-q} ${q})"/>` : `<use href="#${id}" transform="translate(${R1(x - half)} ${top}) scale(${q})"/>`;
    },
    /** Something else the drawing must carry once, under a name of its own. */
    keep: (id: string, mark: string) => void used.set(id, mark),
    defs: () => [...used.values()].join(''),
  };
}

type Engraver = ReturnType<typeof engraver>;
/**
 * An edge as rock breaks (1.1.12): the ring gone round in short steps, each point put a little in or out of it, by
 * more in some reaches than others. It is drawn so, as lines, and not by passing a smooth shape through a filter:
 * what passes through a filter some browsers draw coarsely once the sheet is drawn larger, and a chasm was a smear.
 */
function crag(ring: Pt[], salt: number): Pt[] {
  const out: Pt[] = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % n]];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.round(far / 5));
    for (let s = 0; s < steps; s++) {
      const [x, y] = [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps];
      const push = (layered(x / 13, y / 13, salt, 2) - 0.5) * 8 + (chance(x, y, 21) - 0.5) * 2.4;
      out.push([R1(x - ((b[1] - a[1]) / (far || 1)) * push), R1(y + ((b[0] - a[0]) / (far || 1)) * push)]);
    }
  }
  return out;
}
/**
 * How wide a chasm is at each point of its edge, from north to south: for a point of its far lip (the shape lies south
 * of it), how far south the near lip is; for a point of the near lip, nothing.
 */
function across(ring: Pt[]): number[] {
  const n = ring.length;
  return ring.map(([x, y], i) => {
    let [near, below] = [Infinity, 0];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      if (j === i || k === i) continue;
      const [a, b] = [ring[j], ring[k]];
      if (a[0] > x === b[0] > x) continue;
      const at = a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
      if (at <= y + 0.01) continue;
      below++;
      near = Math.min(near, at - y);
    }
    return below % 2 === 1 ? near : 0;
  });
}
/**
 * A chasm, or a rift put down as a landmark. Its far wall stands lit and falls to a dark floor, and the wall is as tall
 * at each place as the chasm is wide there (1.1.12; from 1.1.10 one height served the whole of a chasm): so a canyon
 * that narrows to a crack is drawn as one, with a tall wall where it is broad and a dark line where it ends. The wall is
 * hatched by strokes that hang from its lip, no two alike, with a darker cleft here and there. `ring` is its edge,
 * already broken as rock breaks; `most` the tallest a wall is drawn.
 */
function chasmDrawn(ring: Pt[], clip: string, most: number, line = 1.9): string {
  const n = ring.length;
  const wide = across(ring);
  // The wall's height, eased along the lip so that the floor's edge is not as broken as the lip is.
  const tall = wide.map((_, i) => {
    let sum = 0;
    for (let d = -3; d <= 3; d++) sum += Math.min(most, wide[(i + d + n) % n] * 0.6);
    return wide[i] ? Math.min(sum / 7, wide[i] * 0.86) : 0;
  });
  const lowered = (part: number) =>
    path(
      ring.map(([x, y], i): Pt => [x, R1(y + tall[i] * part)]),
      true,
    );
  const d = path(ring, true);
  let [hatch, clefts] = ['', ''];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    if (tall[i] < 1.6 && tall[k] < 1.6) continue;
    const [a, b] = [ring[i], ring[k]];
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.1));
    for (let s = 0; s < steps; s++) {
      const f = (s + 0.5) / steps;
      const [x, y, h] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, tall[i] + (tall[k] - tall[i]) * f];
      const luck = chance(x, y, 41);
      hatch += `M${R1(x)} ${R1(y + 0.8 + chance(x, y, 42) * h * 0.18)}v${R1(h * (0.4 + luck * 0.5))}`;
      if (chance(x, y, 43) < 0.2) clefts += `M${R1(x + 0.9)} ${R1(y + h * (0.25 + luck * 0.2))}v${R1(h * 0.7)}`;
    }
  }
  return (
    `<g clip-path="url(#${clip})"><path d="${d}" fill="#ecd3ab"/>` +
    (hatch ? `<path d="${hatch}" fill="none" stroke="${INK}" stroke-width="1.05" opacity="0.78"/>` : '') +
    (clefts ? `<path d="${clefts}" fill="none" stroke="${INK}" stroke-width="1.6" opacity="0.5"/>` : '') +
    `<path d="${lowered(0.62)}" fill="${INK}" opacity="0.4"/>` +
    `<path d="${lowered(1)}" fill="${SEA}" data-floor=""/>` +
    // The near lip catches the light: a pale line along the side toward the reader (1.1.10).
    `<path d="${d}" transform="translate(0 -1.6)" fill="none" stroke="#f3d9b5" stroke-width="2.2" opacity="0.5"/></g>` +
    `<path d="${d}" fill="none" ${pen} stroke-width="${line}"/>`
  );
}
/** The landmarks that are one engraving each: which, and the room (across and up) it is fitted to at its middle size. */
const ENGRAVED: Partial<Record<LandmarkKind, [StampKind, number, number]>> = {
  // A great tree is great: three times the breadth of a castle, as on the painted sheet of Oros.
  tree: ['greattree', ...LANDMARK_ROOM.tree!],
  mountain: ['mountain', ...LANDMARK_ROOM.mountain!],
  range: ['range', ...LANDMARK_ROOM.range!],
  hill: ['hill', ...LANDMARK_ROOM.hill!],
  wood: ['woods', ...LANDMARK_ROOM.wood!],
  pinewood: ['pines', ...LANDMARK_ROOM.pinewood!],
  grove: ['grove', ...LANDMARK_ROOM.grove!],
  onetree: ['tree', ...LANDMARK_ROOM.onetree!],
  ship: ['ship', ...LANDMARK_ROOM.ship!],
  arena: ['arena', 70, 64],
  ruins: ['ruins', 84, 60],
  tower: ['tower', 50, 64],
  castle: ['castle', 92, 80],
  stones: ['stones', 92, 40],
  lighthouse: ['beacon', 42, 60],
  battlefield: ['battle', 104, 80],
  gate: ['gate', 56, 78],
  tomb: ['tomb', 66, 52],
  vault: ['cave', 88, 54],
  skeleton: ['fallen', 84, 40],
  temple: ['temple', 88, 64],
  sunken: ['sunken', 96, 40],
  house: ['house', 56, 36],
};
/** The landmarks put together of several engravings: the one of them that can be chosen. */
const CHIEF_PART: Partial<Record<LandmarkKind, StampKind>> = { isle: 'isle', volcano: 'mountain', port: 'town', forge: 'house', stacks: 'rock', deadwood: 'dead' };
/**
 * The kind of engraving a thing is drawn with, among which one can be chosen for it: for a chief city, a town, and each
 * kind of landmark. None for what is drawn and not engraved (a rift, a name alone).
 */
export function looksOf(what: 'city' | 'town' | LandmarkKind): StampKind | null {
  return what === 'city' || what === 'town' ? what : what === 'wonder' ? 'great' : (ENGRAVED[what]?.[0] ?? CHIEF_PART[what] ?? null);
}
/**
 * A landmark, engraved. Most are one engraving. A few are put together of several: a floating isle is a crag with its
 * shadow on the ground under it, a burning mountain a mountain under its smoke, a port a town with an anchor by it,
 * sea stacks three rocks, a dead wood six bare trees, a forge a house under its smoke. A rift is drawn as chasms are.
 */
function engraved(l: Landmark, ink: Engraver, n: number): string {
  const k = landmarkScale(l);
  // The engraving chosen for it, or the one its place gives it.
  const pick = l.look ?? Math.floor(chance(l.x, l.y, 6) * 97);
  const one = (kind: StampKind, wide: number, dx = 0, dy = 6, i = pick, flip = false, foot = 0.95) => ink.put(kind, i, l.x + dx * k, l.y + dy * k, (wide * k) / ink.of(kind, i).w, flip, foot);
  if (l.kind === 'wonder') {
    // A great place: one picture, as wide as it is. What hangs in the air has its shadow on the ground under it.
    const [g, i] = [greatOf(l.look), (l.look ?? 0) % ink.count('great')];
    const shade = g.foot > 1 ? `<ellipse cx="${R1(l.x)}" cy="${R1(l.y + 6 * k)}" rx="${R1(g.wide * k * 0.3)}" ry="${R1(g.wide * k * 0.06)}" fill="${INK}" opacity="0.3" filter="url(#w-shade)"/>` : '';
    return shade + ink.put('great', i, l.x, l.y + 6 * k, (g.wide * k) / ink.of('great', i).w, false, g.foot);
  }
  const cut = ENGRAVED[l.kind];
  if (cut) {
    const s = ink.of(cut[0], pick);
    const wide = Math.min(cut[1], (cut[2] * s.w) / s.h);
    // A great tree's foot is a little above the bottom of its picture, where its ground is; and it shades that ground.
    if (l.kind === 'tree')
      return (
        `<ellipse cx="${R1(l.x)}" cy="${R1(l.y + 2 * k)}" rx="${R1(wide * k * 0.42)}" ry="${R1(wide * k * 0.07)}" fill="${INK}" opacity="0.3" filter="url(#w-shade)"/>` +
        one(cut[0], wide, 0, 8, pick, false, 0.97)
      );
    return one(cut[0], wide);
  }
  if (l.kind === 'isle')
    return `<ellipse cx="${R1(l.x)}" cy="${R1(l.y + 4 * k)}" rx="${R1(30 * k)}" ry="${R1(7 * k)}" fill="${INK}" opacity="0.3" filter="url(#w-shade)"/>` + one('isle', 76, 0, -16, pick, false, 1);
  if (l.kind === 'volcano') {
    const s = ink.of('mountain', pick);
    return one('smoke', 50, 6, (-96 * s.h * 0.7) / s.w, pick, false, 1) + one('mountain', 96, 0, 6, pick, false, 0.9);
  }
  if (l.kind === 'port') return one('town', 62) + one('anchor', 17, 37, 8);
  if (l.kind === 'forge') return one('smoke', 24, 10, -20, pick, false, 1) + one('house', 54);
  if (l.kind === 'stacks') return one('rock', 30, -24, -2) + one('rock', 22, 26, 0, pick + 1, true) + one('rock', 40, 2, 8, pick + 2);
  if (l.kind === 'deadwood') {
    // Six bare trees, the farther ones first.
    const trees = [[4, -22, 30], [-30, -16, 26], [34, -12, 24], [-14, 0, 30], [20, 4, 28], [-40, 6, 22]]; // prettier-ignore
    return trees.map(([dx, dy, tall], i) => ink.put('dead', pick + i, l.x + dx * k, l.y + dy * k, (tall * k) / ink.of('dead', pick + i).h, i % 2 === 1, 0.97)).join('');
  }
  if (l.kind === 'rift') {
    // A crack in the earth, some ninety across and aslant: its sides broken by chance, and the same every time.
    const pts: Pt[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const r = 0.72 + chance(l.x + i * 7, l.y, 12) * 0.56;
      const [u, v] = [Math.cos(a) * 46 * k * (0.8 + r * 0.25), Math.sin(a) * 8 * k * r];
      pts.push([R1(l.x + u * 0.94 + v * 0.34), R1(l.y - 6 * k - u * 0.34 + v * 0.94)]);
    }
    const edge = crag(pts, Math.round(l.x * 3 + l.y));
    ink.keep(`w-rift-${n}`, `<clipPath id="w-rift-${n}"><path d="${path(edge, true)}"/></clipPath>`);
    return chasmDrawn(edge, `w-rift-${n}`, 15 * k, 1.5);
  }
  return '';
}

/**
 * A wood as engravings: where the trees stand thick, clumps of forest, each a little over the next; and at its edges
 * and in its thin places, single trees. The clumps are spaced as leaves fall: none on top of another, none in rows.
 */
function wooded(trees: Tree[], fine: boolean) {
  const clumps: { x: number; y: number; wide: number; fir: boolean }[] = [];
  const singles: Tree[] = [];
  const CELL = 14;
  for (const fir of [true, false]) {
    const mine = trees.filter((t) => t.fir === fir);
    const grid = new Map<number, number[]>();
    const key = (x: number, y: number) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
    mine.forEach((t, i) => {
      const k = key(t.x, t.y);
      const list = grid.get(k);
      if (list) list.push(i);
      else grid.set(k, [i]);
    });
    /** The trees of this kind within a box. */
    const within = (x0: number, y0: number, x1: number, y1: number, each: (i: number) => void) => {
      for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
        for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy++)
          for (const i of grid.get(cx * 4096 + cy) ?? []) {
            const t = mine[i];
            if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) each(i);
          }
    };
    const covered = new Uint8Array(mine.length);
    const order = mine.map((_, i) => i).sort((a, b) => chance(mine[a].x, mine[a].y, 3) - chance(mine[b].x, mine[b].y, 3) || a - b);
    for (const part of [1, 0.64]) {
      // Broad trees are drawn larger than pines, crown by crown.
      const wide = (fir ? (fine ? 60 : 82) : fine ? 76 : 96) * part;
      const [a, b] = [wide * 0.5, wide * 0.21];
      const put: { x: number; y: number }[] = [];
      for (const i of order) {
        if (covered[i]) continue;
        const { x, y } = mine[i];
        // Not on top of another of its size.
        if (put.some((c) => ((c.x - x) / (a * 0.9)) ** 2 + ((c.y - y) / (b * 1.5)) ** 2 < 1)) continue;
        // And only where the wood is whole under all of it: every part of its ground has a tree.
        let full = 0;
        for (let sx = 0; sx < 3; sx++)
          for (let sy = 0; sy < 3; sy++) {
            let any = false;
            within(x - a * 0.84 + (sx * a * 1.68) / 3, y - b * 0.9 + (sy * b * 1.8) / 3, x - a * 0.84 + ((sx + 1) * a * 1.68) / 3, y - b * 0.9 + ((sy + 1) * b * 1.8) / 3, () => (any = true));
            if (any) full++;
          }
        if (full < 8) continue;
        put.push({ x, y });
        clumps.push({ x, y, wide: wide * (0.9 + chance(x, y, 4) * 0.2), fir });
        within(x - a, y - b, x + a, y + b, (j) => {
          if (((mine[j].x - x) / a) ** 2 + ((mine[j].y - y) / b) ** 2 < 0.8) covered[j] = 1;
        });
      }
    }
    // What is left stands alone, and not shoulder to shoulder.
    const apart = fine ? 7.5 : 10.5;
    const alone: Tree[] = [];
    for (const i of order) {
      if (covered[i]) continue;
      const t = mine[i];
      if (alone.some((o) => Math.abs(o.x - t.x) < apart && Math.abs(o.y - t.y) < apart * 0.8)) continue;
      alone.push(t);
    }
    singles.push(...alone);
  }
  return { clumps, singles };
}

export interface WorldDrawing {
  svg: string;
  width: number;
  height: number;
}

/**
 * A mountain as an engraver draws one: the lit slope left pale, the shaded slope toned and hatched down its fall, a
 * crest between them, and spurs running off the crest. Many of them, overlapping, make a range.
 */
function mountain(p: Peak, fine: boolean): string {
  const r = chances(p.seed);
  const { x: cx, y: by, w, h } = p;
  const peak: Pt = [cx + (r() - 0.5) * w * 0.18, by - h];
  const jagged = (a: Pt, b: Pt, n: number, amp: number): Pt[] => {
    const pts: Pt[] = [a];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push([R1(a[0] + (b[0] - a[0]) * t + (r() - 0.5) * amp), R1(a[1] + (b[1] - a[1]) * t + (r() - 0.5) * amp * 0.7)]);
    }
    return [...pts, b];
  };
  const foot: Pt = [cx + w / 2, by + h * 0.04];
  const left = jagged(peak, [cx - w / 2, by], 7, w * 0.08);
  const right = jagged(peak, foot, 7, w * 0.08);
  const ridge = jagged(peak, [cx + w * 0.07 + (r() - 0.5) * w * 0.12, by - h * 0.03], 7, w * 0.11);
  const along = (line: Pt[], t: number): Pt => {
    const f = Math.max(0, Math.min(1, t)) * (line.length - 1);
    const [a, b] = [line[Math.floor(f)], line[Math.min(line.length - 1, Math.floor(f) + 1)]];
    return [a[0] + (b[0] - a[0]) * (f % 1), a[1] + (b[1] - a[1]) * (f % 1)];
  };
  // The shaded side: strokes down its fall, close together, each from the crest part of the way to the foot.
  let hatch = '';
  const strokes = Math.max(7, R(h / (fine ? 2.6 : 3.1)));
  for (let i = 1; i < strokes; i++) {
    const t = i / strokes;
    const [a, b] = [along(ridge, t), along(right, Math.min(1, t + 0.12))];
    const len = 0.35 + r() * 0.55;
    hatch += `M${R1(a[0] + 1.5)} ${R1(a[1] + (r() - 0.5) * 2)}L${R1(a[0] + (b[0] - a[0]) * len)} ${R1(a[1] + (b[1] - a[1]) * len + h * 0.04)}`;
  }
  // Spurs: lesser crests running off the main one down the lit side, and a stroke or two of its own shade under each.
  let spurs = '';
  let lit = '';
  for (const t of [0.3 + r() * 0.1, 0.55 + r() * 0.12]) {
    const [a, b] = [along(ridge, t), along(left, Math.min(1, t + 0.28))];
    const end: Pt = [a[0] + (b[0] - a[0]) * 0.62, a[1] + (b[1] - a[1]) * 0.62 + h * 0.05];
    const mid: Pt = [(a[0] + end[0]) / 2 + (r() - 0.5) * w * 0.05, (a[1] + end[1]) / 2 + (r() - 0.5) * h * 0.04];
    spurs += `M${R1(a[0])} ${R1(a[1])}L${R1(mid[0])} ${R1(mid[1])}L${R1(end[0])} ${R1(end[1])}`;
    for (let k = 1; k <= 3; k++) {
      const u = k / 4;
      const [sx, sy] = [a[0] + (end[0] - a[0]) * u, a[1] + (end[1] - a[1]) * u];
      lit += `M${R1(sx + 1)} ${R1(sy + 1)}l${R1(w * 0.05)} ${R1(h * (0.07 + r() * 0.06))}`;
    }
  }
  const outline = [...left.slice().reverse(), ...right.slice(1)];
  const thin = fine ? 0.75 : 1;
  return (
    `<path d="${path(outline, true)}" fill="#f3e7c8"/>` +
    `<path d="${path([...ridge, ...right.slice().reverse()], true)}" fill="#a48a62" opacity="0.62"/>` +
    `<path d="${hatch}" ${pen} stroke-width="${R1(0.95 * thin)}" fill="none" opacity="0.85"/><path d="${lit}" ${pen} stroke-width="${R1(0.9 * thin)}" fill="none" opacity="0.55"/>` +
    `<path d="${path(outline)}" ${pen} stroke-width="${R1(2 * thin)}" fill="none"/><path d="${path(ridge)}${spurs}" ${pen} stroke-width="${R1(1.3 * thin)}" fill="none"/>`
  );
}

const FIR_TONES = ['#4c3f2f', '#5a4a37', '#685641', '#56462f'];
/** A fir: two tiers and a point. Drawn fine it is small, and many of them close together are a forest's texture. */
function fir(t: Tree, fine: boolean): string {
  const k = t.size * (fine ? 0.6 : 1);
  const [w, h] = [9 * k, 20 * k];
  const { x, y } = t;
  const tone = FIR_TONES[(t.x * 7 + t.y * 13) % FIR_TONES.length];
  const d = `M${x} ${R1(y - h)}l${R1(w * 0.5)} ${R1(h * 0.42)}h${R1(-w * 0.2)}l${R1(w * 0.55)} ${R1(h * 0.58)}h${R1(-w * 1.7)}l${R1(w * 0.55)} ${R1(-h * 0.58)}h${R1(-w * 0.2)}Z`;
  return (
    `<path d="${d}" fill="${tone}" stroke="${INK}" stroke-width="${fine ? 0.6 : 0.9}" stroke-linejoin="round"/>` +
    (fine ? '' : `<path d="M${x - 1} ${R(y - h * 0.85)}l${R(-w * 0.45)} ${R(h * 0.7)}" stroke="${PAPER}" stroke-width="1" opacity="0.45" fill="none"/>`)
  );
}
const LEAF_TONES = ['#d0b783', '#c4aa74', '#d8c190', '#b99f68'];
/** A broad tree: a scalloped crown on a short trunk, shaded on the side away from the light. */
function broadleaf(t: Tree, fine: boolean): string {
  const rad = 7.5 * t.size * (fine ? 0.74 : 1);
  const { x, y } = t;
  const cy = y - rad * 1.15;
  let crown = '';
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI * 1.15 + (i / 6) * Math.PI * 2.3;
    const [px, py] = [R1(x + Math.cos(a) * rad), R1(cy + Math.sin(a) * rad * 0.9)];
    crown += i ? `A${R1(rad * 0.55)} ${R1(rad * 0.55)} 0 0 1 ${px} ${py}` : `M${px} ${py}`;
  }
  let shade = '';
  for (let i = 0; i < (fine ? 2 : 3); i++) shade += `M${R1(x + rad * (0.1 + i * 0.3))} ${R1(cy - rad * (0.3 - i * 0.2))}l${R1(rad * 0.16)} ${R1(rad * 0.6)}`;
  const tone = LEAF_TONES[(t.x * 5 + t.y * 11) % LEAF_TONES.length];
  return `<path d="M${x} ${R1(y - rad * 0.4)}v${R1(rad * 0.4)}" ${pen} stroke-width="${fine ? 1 : 1.5}"/><path d="${crown}Z" fill="${tone}" ${pen} stroke-width="${fine ? 0.9 : 1.2}"/><path d="${shade}" ${pen} stroke-width="${fine ? 0.85 : 1}" fill="none" opacity="0.82"/>`;
}

/**
 * A shore as a hand draws it: each point of the line moved a little across it, by more in some reaches and less in
 * others, so that the coast is broken into small bays and points and is nowhere smooth.
 */
function rough(ring: Pt[], seed: number): Pt[] {
  const n = ring.length;
  return ring.map(([x, y], i) => {
    const [a, b] = [ring[(i - 1 + n) % n], ring[(i + 1) % n]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dy) || 1;
    const push = (layered(x / 38, y / 38, seed + 7, 3) - 0.5) * 17 + (layered(x / 11, y / 11, seed + 8, 2) - 0.5) * 6;
    return [R1(x - (dy / len) * push), R1(y + (dx / len) * push)];
  });
}

function house(x: number, y: number, w: number, h: number, tower: boolean): string {
  const roof = tower ? h * 0.45 : h * 0.6;
  let s = `<path d="M${R(x)} ${R(y)}v${R(-h)}l${R(w / 2)} ${R(-roof)}l${R(w / 2)} ${R(roof)}v${R(h)}Z" fill="${PAPER}" ${pen} stroke-width="1.5"/>`;
  s += `<path d="M${R(x + w * 0.55)} ${R(y - h * 0.9)}v${R(h * 0.85)}M${R(x + w * 0.72)} ${R(y - h * 0.75)}v${R(h * 0.7)}M${R(x + w * 0.88)} ${R(y - h * 0.6)}v${R(h * 0.55)}" ${pen} stroke-width="1" fill="none" opacity="0.75"/>`;
  if (tower) s += `<path d="M${R(x + w / 2)} ${R(y - h - roof)}v${R(-h * 0.3)}l${R(w * 0.5)} ${R(h * 0.09)}l${R(-w * 0.5)} ${R(h * 0.09)}" ${pen} stroke-width="1.3" fill="${INK}"/>`;
  else s += `<path d="M${R(x + w * 0.25)} ${R(y - h * 0.45)}h${R(w * 0.16)}" ${pen} stroke-width="1.6"/>`;
  return s;
}
/** A city within its wall, seen from the south: the far wall, the houses and towers, then the near wall and its gate. */
function city(t: Town, fine = false): string {
  const r = chances((t.x * 7 + t.y) | 0);
  // Drawn fine, a lesser town is smaller still, and a chief city a little.
  const k = t.capital ? (fine ? 0.9 : 1) : fine ? 0.45 : 0.55;
  const [rw, rh, cy] = [58 * k, 20 * k, t.y - 6 * k];
  let s = `<ellipse cx="${t.x}" cy="${R(cy)}" rx="${R(rw)}" ry="${R(rh)}" fill="#d9c08f" ${pen} stroke-width="1.6"/>`;
  const built: { x: number; y: number; w: number; h: number; tower: boolean }[] = [];
  for (let i = 0; i < (t.capital ? 15 : 7); i++) {
    const [a, q] = [r() * Math.PI * 2, Math.sqrt(r()) * 0.8];
    const tower = r() < (t.capital ? 0.32 : 0.15);
    built.push({ x: t.x + Math.cos(a) * rw * q - 6 * k, y: cy + Math.sin(a) * rh * q, w: (tower ? 12 : 13 + r() * 6) * k, h: (tower ? 22 + r() * 16 : 10 + r() * 7) * k, tower });
  }
  // A chief city has its great hall and the keep over it, in the middle of the town.
  if (t.capital) built.push({ x: t.x - 16, y: cy + 3, w: 30, h: 15, tower: false }, { x: t.x - 8, y: cy - 1, w: 16, h: 40, tower: true });
  for (const b of built.sort((p, q) => p.y - q.y)) s += house(b.x, b.y, b.w, b.h, b.tower);
  s += `<path d="M${R(t.x - rw)} ${R(cy)}a${R(rw)} ${R(rh)} 0 0 0 ${R(rw * 2)} 0v${R(9 * k)}a${R(rw)} ${R(rh)} 0 0 1 ${R(-rw * 2)} 0Z" fill="${PAPER}" ${pen} stroke-width="1.6"/>`;
  let stones = '';
  for (let i = 1; i < 12; i++) {
    const a = Math.PI - (i / 12) * Math.PI;
    stones += `M${R(t.x + Math.cos(a) * rw)} ${R(cy + Math.sin(a) * rh + 1)}v${R(8 * k)}`;
  }
  s += `<path d="${stones}" ${pen} stroke-width="0.9" fill="none" opacity="0.6"/><path d="M${R(t.x - 5 * k)} ${R(t.y + 23 * k)}v${R(-7 * k)}a${R(5 * k)} ${R(5 * k)} 0 0 1 ${R(10 * k)} 0v${R(7 * k)}Z" fill="${INK}"/>`;
  // Towers on the wall: one at each end of it for a chief city, and one each side of the gate.
  const turret = (x: number, base: number, w: number, h: number) =>
    `<path d="M${R(x - w / 2)} ${R(base)}v${R(-h)}h${R(-w * 0.12)}v${R(-w * 0.45)}h${R(w * 0.3)}v${R(w * 0.2)}h${R(w * 0.17)}v${R(-w * 0.2)}h${R(w * 0.3)}v${R(w * 0.2)}h${R(w * 0.17)}v${R(-w * 0.2)}h${R(w * 0.3)}v${R(w * 0.45)}h${R(-w * 0.12)}v${R(h)}Z" fill="${PAPER}" ${pen} stroke-width="1.4"/>` +
    `<path d="M${R(x + w * 0.18)} ${R(base - h * 0.9)}v${R(h * 0.8)}M${R(x + w * 0.34)} ${R(base - h * 0.9)}v${R(h * 0.8)}" ${pen} stroke-width="0.9" fill="none" opacity="0.7"/><path d="M${R(x - w * 0.12)} ${R(base - h * 0.7)}v${R(h * 0.22)}" ${pen} stroke-width="1.4"/>`;
  if (t.capital) s += turret(t.x - rw, cy + 9, 13, 24) + turret(t.x + rw, cy + 9, 13, 24);
  s += turret(t.x - 12 * k, cy + rh + 9 * k, 9 * k, 17 * k) + turret(t.x + 12 * k, cy + rh + 9 * k, 9 * k, 17 * k);
  return s;
}

/** Something that stands on the sheet and wants its own room: where its foot is, how wide and tall, and how little it gives way. */
interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
  firm: number;
}
/**
 * Things moved apart until none lies on another: each pair that overlaps is pushed apart the shorter way, the firmer of
 * the two giving way less; nothing is moved far from where it was put; and what still has no room is made smaller.
 */
function settled(boxes: Room[]): { dx: number; dy: number; k: number }[] {
  const at = boxes.map((b) => ({ x: b.x, y: b.y, k: 1 }));
  const over = (i: number, j: number): [number, number] => {
    const [a, b] = [boxes[i], boxes[j]];
    const ox = (a.w * at[i].k + b.w * at[j].k) / 2 + 3 - Math.abs(at[i].x - at[j].x);
    const oy = Math.min(at[i].y, at[j].y) - Math.max(at[i].y - a.h * at[i].k, at[j].y - b.h * at[j].k) + 2;
    return [ox, oy];
  };
  for (let pass = 0; pass < 80; pass++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        if (boxes[i].firm > 1e5 && boxes[j].firm > 1e5) continue;
        const [ox, oy] = over(i, j);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const give = boxes[j].firm / (boxes[i].firm + boxes[j].firm);
        if (ox < oy * 1.5) {
          const way = at[i].x < at[j].x || (at[i].x === at[j].x && i < j) ? -1 : 1;
          at[i].x += way * ox * give;
          at[j].x -= way * ox * (1 - give);
        } else {
          const way = at[i].y <= at[j].y ? -1 : 1;
          at[i].y += way * oy * give;
          at[j].y -= way * oy * (1 - give);
        }
        // Past the first passes, what still overlaps is also drawn a little smaller: the less firm of the two.
        if (pass >= 30) {
          const less = boxes[i].firm <= boxes[j].firm ? i : j;
          if (boxes[less].firm < 1e5) at[less].k = Math.max(0.6, at[less].k * 0.97);
        }
      }
    at.forEach((p, i) => {
      const far = Math.hypot(p.x - boxes[i].x, p.y - boxes[i].y);
      if (far > 120) [p.x, p.y] = [boxes[i].x + ((p.x - boxes[i].x) * 120) / far, boxes[i].y + ((p.y - boxes[i].y) * 120) / far];
    });
    if (!moved) break;
  }
  return at.map((p, i) => ({ dx: R1(p.x - boxes[i].x), dy: R1(p.y - boxes[i].y), k: p.k }));
}

/** Whether a shore is a pool's: a ring of no great size that lies within the land, so that what it holds is water. */
function pool(ring: Pt[], all: Pt[][], n: number): boolean {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of ring) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  if ((x1 - x0) * (y1 - y0) > 26000) return false;
  const [px, py] = ring[0];
  let within = 0;
  all.forEach((other, m) => {
    if (m === n) return;
    let inside = false;
    for (let i = 0, j = other.length - 1; i < other.length; j = i++) {
      const [ax, ay] = other[i];
      const [bx, by] = other[j];
      if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
    }
    if (inside) within++;
  });
  return within % 2 === 1;
}
/** A line between regions as a hand rules it: its steps from square to square rounded away. */
function eased(line: Pt[]): Pt[] {
  if (line.length < 5) return line;
  let pts = line.filter((_, i) => i % 4 === 0 || i === line.length - 1);
  for (let pass = 0; pass < 2; pass++) {
    const next: Pt[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      next.push([R1(a[0] * 0.75 + b[0] * 0.25), R1(a[1] * 0.75 + b[1] * 0.25)], [R1(a[0] * 0.25 + b[0] * 0.75), R1(a[1] * 0.25 + b[1] * 0.75)]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

export function drawWorld(map: WorldMap, options: Partial<WorldDrawOptions> = {}): WorldDrawing {
  const o = { ...WORLD_DRAW_DEFAULTS, ...options };
  const seed = map.seed % 1000;
  const [caps, hand] = [o.fonts?.caps, o.fonts?.hand].map((f) => (f && FONT.test(f) ? f : null));
  const CAPS = caps ? 'WkCaps, Georgia, serif' : "Georgia, 'Times New Roman', serif";
  const HAND = hand ? 'WkHand, Georgia, serif' : "Georgia, 'Times New Roman', serif";
  const coast = map.coast.map((l) => path(rough(l, seed), true)).join('');
  // Each chasm's edge, broken as rock breaks.
  const chasms = map.chasms.map((l) => crag(l, seed + 4));
  const chasm = chasms.length > 0;
  const art = soundArt(o.art);
  const ink = art && engraver(art);
  const out: string[] = [];

  const defs = (pictures: string) =>
    `<defs>` +
    (caps || hand ? `<style>${caps ? `@font-face{font-family:WkCaps;src:url(${caps})}` : ''}${hand ? `@font-face{font-family:WkHand;font-style:italic;src:url(${hand})}` : ''}</style>` : '') +
    // The age of the paper: stains, grain, and a wash of unevenness over the sea.
    `<filter id="w-stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 0.36  0 0 0 0 0.24  0 0 0 0 0.1  0 0 0 1.5 -0.62"/></filter>` +
    `<filter id="w-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="${seed + 1}"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.17  0 0 0 0 0.08  0 0 0 0.5 -0.17"/></filter>` +
    `<filter id="w-wash" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="${seed + 2}"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.43  0 0 0 0 0.33  0 0 0 0.9 -0.34"/></filter>` +
    `<filter id="w-soft"><feGaussianBlur stdDeviation="9"/></filter>` +
    `<filter id="w-shade"><feGaussianBlur stdDeviation="5"/></filter>` +
    `<filter id="w-mist" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="24"/></filter>` +
    `<radialGradient id="w-burn" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#5a3c1a" stop-opacity="0"/><stop offset="1" stop-color="#5a3c1a" stop-opacity="0.5"/></radialGradient>` +
    `<clipPath id="w-land"><path d="${coast}" clip-rule="evenodd"/></clipPath>` +
    `<clipPath id="w-frame"><rect x="31" y="31" width="${W - 62}" height="${H - 62}"/></clipPath>` +
    `<pattern id="w-pool" width="60" height="3.6" patternUnits="userSpaceOnUse"><path d="M0 1.8q15 -0.9 30 0t30 0" fill="none" stroke="${INK}" stroke-width="0.8" opacity="0.6"/></pattern>` +
    chasms.map((l, n) => `<clipPath id="w-chasm-${n}"><path d="${path(l, true)}"/></clipPath>`).join('') +
    // The cliffs of the shore (1.1.10): the stretches of it that are cliff, each with room below it for its face.
    (map.cliffs.length
      ? `<clipPath id="w-cliffs"><path d="${map.cliffs.map(([x, y, r]) => `M${R1(x - r - FACE * 0.5)} ${R1(y + FACE * 0.4)}a${R1(r + FACE * 0.5)} ${R1(r + FACE * 0.6)} 0 1 0 ${R1(2 * r + FACE)} 0a${R1(r + FACE * 0.5)} ${R1(r + FACE * 0.6)} 0 1 0 ${R1(-2 * r - FACE)} 0`).join('')}"/></clipPath>`
      : '') +
    (chasm || ink || map.cliffs.length
      ? `<pattern id="w-cliff" width="6" height="18" patternUnits="userSpaceOnUse"><path d="M1.5 0V11M4.5 5V18" stroke="${INK}" stroke-width="1.1" opacity="0.8"/></pattern>` +
        `<pattern id="w-cliff2" width="11" height="29" patternUnits="userSpaceOnUse"><path d="M3 2V19M8.5 13V29" stroke="${INK}" stroke-width="1.3" opacity="0.55"/></pattern>`
      : '') +
    `<clipPath id="w-sea"><path d="M-99 -99H${W + 99}V${H + 99}H-99Z${coast}" clip-rule="evenodd"/></clipPath>` +
    `${pictures}</defs>`;
  // The pictures the sheet uses are known only when it is all drawn: their place is kept, and filled at the end.
  out.push('');
  out.push(`<rect width="${W}" height="${H}" fill="${PAPER}"/>`);
  // The map itself is within its frame; the margin outside is bare paper.
  out.push(`<g clip-path="url(#w-frame)">`);

  // The sea: a plain dark tone, a little lighter where it shoals by the shore, two fine lines running round every
  // coast, and short strokes of swell.
  let sea = `<rect width="${W}" height="${H}" fill="${SEA}"/><rect width="${W}" height="${H}" filter="url(#w-wash)" opacity="0.22"/>`;
  // One fine line round every coast, a little way off it, and a fainter one beyond.
  // Engraved, each is broken here and there, as a line drawn round a shore by hand is (1.1.10).
  for (const [wide, colour, opacity, broken] of [
    [24, '#a89a7e', 0.16, '74 9 37 6'],
    [22.4, SEA, 1, ''],
    [11.5, '#bcab89', 0.34, '46 7 23 5'],
    [9.9, SEA, 1, ''],
  ] as const)
    sea += `<path d="${coast}" fill="none" stroke="${colour}" stroke-width="${wide}" stroke-linejoin="round" opacity="${opacity}"${ink && broken ? ` stroke-dasharray="${broken}"` : ''}/>`;
  const swell = map.swell.map((s) => `M${s.x} ${s.y}q${R(s.len / 2)} -4 ${s.len} 0`).join('');
  // Engraved, the sea is ruled across with fine lines, as a graver rules water.
  // The ruling is not dead straight: the water is rough, and the graver's lines waver with it (1.1.10). Each line is
  // drawn as it wavers (1.1.12), where it was a straight ruling bent by a filter: see `crag`.
  if (ink) {
    const waver = (x: number, y: number) => R1(y + (layered(x / 115, y / 40, seed + 6, 2) - 0.5) * 10);
    let ruled = '';
    for (let y = 3; y < H; y += 6.5) {
      ruled += `M-8 ${waver(-8, y)}`;
      for (let x = 24; x < W + 32; x += 32) ruled += `L${x} ${waver(x, y)}`;
    }
    sea += `<path d="${ruled}" fill="none" stroke="#8d7c62" stroke-width="0.7" opacity="0.3" data-ruled=""/>`;
  }
  out.push(`<g clip-path="url(#w-sea)">${sea}<path d="${swell}" fill="none" stroke="#a89878" stroke-width="1.1" stroke-linecap="round" opacity="0.38"/></g>`);
  // Water shut within the land is not the deep: a pool is grey, and ruled close.
  const pools = ink
    ? map.coast
        .filter((ring, n) => pool(ring, map.coast, n))
        .map((l) => path(rough(l, seed), true))
        .join('')
    : '';
  if (pools) out.push(`<path d="${pools}" fill="#b49f7e"/><path d="${pools}" fill="url(#w-pool)"/>`);

  // The land: the line of its coast. Its tones are laid over it later, when everything stands on it.
  out.push(`<path d="${coast}" fill="none" ${pen} stroke-width="${map.fine ? 1.9 : 2.4}"/>`);
  // Ice. The sheet of it is pale, all of it, with a soft edge, and that is what says it is ice. (From 1.1.9 to 1.1.11
  // it was a net of crack lines, which read as lines and not as ice.) What lies on it, its drifts, is among the cover,
  // drawn later with everything that stands on the land. It is laid before the chasms and the cliffs, which cut into it.
  if (map.ice.length) out.push(`<g clip-path="url(#w-land)"><path d="${map.ice.map((l) => path(l, true)).join('')}" fill="#fffaf0" opacity="0.92" filter="url(#w-shade)" data-ice=""/></g>`);
  // The cliffs of the shore (1.1.10): below a shore that is cliff, where it looks south or west, its face: lit and
  // hatched down its fall, darker toward its foot, with a line where it meets the water.
  if (map.cliffs.length) {
    const fall = `translate(${R1(-FACE * 0.5)} ${R1(FACE * 0.9)})`;
    out.push(
      `<g clip-path="url(#w-sea)"><g clip-path="url(#w-cliffs)"><g transform="${fall}"><path d="${coast}" fill="#ecd3ab"/><path d="${coast}" fill="url(#w-cliff)"/><path d="${coast}" fill="url(#w-cliff2)"/></g>` +
        `<g transform="translate(${R1(-FACE * 0.5)} ${R1(FACE * 0.45)})"><path d="${coast}" fill="none" stroke="${INK}" stroke-width="${R1(FACE * 0.5)}" stroke-linejoin="round" opacity="0.16"/></g>` +
        `<g transform="${fall}"><path d="${coast}" fill="none" ${pen} stroke-width="1.7" opacity="0.85"/></g></g></g>`,
    );
  }
  // Chasms: the far wall lit and hatched, the floor dark below it; the wall as tall, at each place, as the chasm is
  // wide there.
  chasms.forEach((ring, n) => out.push(chasmDrawn(ring, `w-chasm-${n}`, map.fine ? 48 : 58)));
  if (map.dots.length) {
    // The stipple of barren ground: scattered, as a hand scatters it, and here and there a heavier point.
    const spot = (big: boolean) =>
      map.dots
        .filter(([x, y]) => chance(x, y, 8) < 0.14 === big)
        .map(([x, y]) => `M${R1(x + (chance(x, y, 9) - 0.5) * 9)} ${R1(y + (chance(x, y, 10) - 0.5) * 9)}h0.1`)
        .join('');
    out.push(
      `<path d="${spot(false)}" fill="none" ${pen} stroke-width="${map.fine ? 1.7 : 2.1}" opacity="0.6"/><path d="${spot(true)}" fill="none" ${pen} stroke-width="${map.fine ? 3.4 : 4.2}" opacity="0.72"/>`,
    );
  }
  if (map.reeds.length && !ink) {
    // Clumps of reed, each with a little standing water at its foot.
    const k = map.fine ? 0.72 : 1;
    const q = (v: number) => R1(v * k);
    out.push(
      `<path d="${map.reeds.map(([x, y]) => `M${x - q(9)} ${y + q(3)}h${q(11)}M${x + q(5)} ${y + q(6)}h${q(9)}`).join('')}" fill="none" ${pen} stroke-width="${R1(1.1 * k)}" opacity="0.45"/>` +
        `<path d="${map.reeds.map(([x, y]) => `M${x} ${y}l${q(-3)} ${q(-9)}M${x + q(3)} ${y}l0 ${q(-13)}M${x + q(6)} ${y}l${q(3)} ${q(-10)}M${x + q(3)} ${y - q(13)}l${q(1)} ${q(-3)}`).join('')}" fill="none" ${pen} stroke-width="${R1(1.15 * k)}" opacity="0.78"/>`,
    );
  }
  if (!ink) out.push(`<path d="${map.tufts.map(([x, y]) => `M${x} ${y}l-3 -7M${x + 3} ${y}l0 -9M${x + 6} ${y}l3 -7`).join('')}" fill="none" ${pen} stroke-width="1.1" opacity="0.7"/>`);
  for (const river of map.rivers)
    out.push(`<path d="${path(river)}" fill="none" ${pen} stroke-width="4.2" opacity="0.9"/><path d="${path(river)}" fill="none" stroke="#cdb98f" stroke-width="1.6" stroke-linecap="round"/>`);
  if (o.roads)
    for (const road of map.roads)
      out.push(
        `<path d="M${road.from[0]} ${road.from[1]}Q${road.by[0]} ${road.by[1]} ${road.to[0]} ${road.to[1]}" fill="none" stroke="${road.sea ? '#d8c8a2' : INK}" stroke-width="2.6" stroke-dasharray="0.1 8" stroke-linecap="round" opacity="0.85"/>`,
      );

  // The ways laid on the map as lines (1.1.7): a road ruled firm, a track and a sea way dotted (the sea way pale, on the
  // dark of the water), a wall heavy and broken as its towers break it. Roads and sea ways can be left off; a wall is built.
  for (const way of map.ways) {
    if (way.kind !== 'wall' && !o.roads) continue;
    const d = path(way.pts);
    if (way.kind === 'road') out.push(`<path d="${d}" fill="none" ${pen} stroke-width="2" opacity="0.82"/>`);
    else if (way.kind === 'wall') out.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-linejoin="round" stroke-linecap="butt" stroke-width="3.4" stroke-dasharray="9 2.5" opacity="0.92"/>`);
    else out.push(`<path d="${d}" fill="none" stroke="${way.kind === 'seaway' ? '#d8c8a2' : INK}" stroke-width="2.6" stroke-dasharray="0.1 8" stroke-linecap="round" opacity="0.85"/>`);
  }

  // Everything that stands on the land, from the north down: what is nearer is drawn later, and hides what is behind.
  const fine = !!map.fine;
  /** The engraving a city is drawn with: the one chosen for it; or each chief city its own in turn, and a town by its place. */
  const townStamp = (t: Town, n: number) => {
    const k = townFigure(t, fine).k;
    // A great place is one picture, as wide as it is; its foot is where its ground is.
    if (ink && t.great !== undefined) return { kind: 'great' as StampKind, i: t.great % ink.count('great'), k, wide: 124 * k, foot: greatOf(t.great).foot };
    const kind: StampKind = t.capital ? 'city' : 'town';
    const i = t.look ?? (t.capital ? n : Math.floor(chance(t.x, t.y, 6) * 97));
    const s = ink ? ink.of(kind, i) : { w: 124, h: 98 };
    return { kind, i, k, wide: Math.min(124 * k, ((t.capital ? 92 : 100) * k * s.w) / s.h), foot: 0.93 };
  };
  // No city is drawn on another, or on a landmark: where two would lie over one another they are moved apart a little
  // (a chief city least), and if there is still no room the lesser is drawn smaller. Where each is put is its own.
  const stood: (Town & { k: number; shrunk: number })[] = (() => {
    const boxes: Room[] = map.towns.map((t, n) => {
      const st = townStamp(t, n);
      const s = ink ? ink.of(st.kind, st.i) : { w: 124, h: 98 };
      // A great place gives way least of all, and keeps a little less than its picture: its edges are soft.
      const close = t.great === undefined ? 1 : 0.8;
      return { x: t.x, y: t.y + 24 * st.k, w: st.wide * close, h: ((st.wide * s.h) / s.w) * Math.min(1, st.foot) * close, firm: t.great !== undefined ? 30 : t.capital ? 3 : 1 };
    });
    const fixed: Room[] = map.landmarks
      .filter((l) => !['name', 'mountain', 'range', 'hill', 'wood', 'pinewood', 'grove', 'onetree', 'ship', 'rift', 'sunken', 'stacks'].includes(l.kind))
      .map((l) => {
        const k = landmarkScale(l);
        const wonder = l.kind === 'wonder' ? landmarkRoom(l) : undefined;
        const room = wonder ? (['great', ...wonder] as const) : ENGRAVED[l.kind];
        // A great tree keeps only its trunk's room: a town may stand under its boughs.
        if (l.kind === 'tree') return { x: l.x, y: l.y + 6 * k, w: 44 * k, h: 50 * k, firm: 1e6 };
        return { x: l.x, y: l.y + 6 * k, w: (room?.[1] ?? 96) * k * 0.8, h: (room?.[2] ?? 70) * k * 0.8, firm: 1e6 };
      });
    const at = ink ? settled([...boxes, ...fixed]) : boxes.map(() => ({ dx: 0, dy: 0, k: 1 }));
    return map.towns.map((t, n) => ({ ...t, x: R(t.x + at[n].dx), y: R(t.y + at[n].dy), k: townStamp(t, n).k * at[n].k, shrunk: at[n].k }));
  })();
  const standing: { y: number; s: string }[] = [];
  map.landmarks.forEach((l, n) => {
    // Engraved, or (if the engravings are not to be had) drawn by lines.
    if (l.kind !== 'name') standing.push({ y: l.y + 8, s: ink ? engraved(l, ink, n) : drawLandmark(l.kind, l.x, l.y, landmarkScale(l)) });
  });
  if (ink) {
    // Engraved. A mountain is as large as its ground; a little larger or smaller by chance, and never turned, so that
    // the light falls on every one from the same side.
    for (const p of map.peaks) {
      const i = Math.floor(chance(p.x, p.y, 1) * 97);
      const s = ink.of('mountain', i);
      standing.push({ y: p.y, s: ink.put('mountain', i, p.x, p.y + p.h * 0.1, (Math.sqrt(p.w * p.h) * (1.42 + chance(p.x, p.y, 2) * 0.28)) / Math.sqrt(s.w * s.h)) });
    }
    for (const { x, y, w } of map.hills) {
      const i = Math.floor(chance(x, y, 1) * 97);
      standing.push({ y, s: ink.put('hill', i, x, y + 3, (w * 2.5) / ink.of('hill', i).w, chance(x, y, 5) < 0.3) });
    }
    const wood = wooded(map.trees, fine);
    for (const c of wood.clumps) {
      const kind = c.fir ? 'pines' : 'woods';
      const i = Math.floor(chance(c.x, c.y, 6) * 97);
      const s = ink.of(kind, i);
      standing.push({ y: c.y + c.wide * 0.16, s: ink.put(kind, i, c.x, c.y + c.wide * 0.2, c.wide / s.w, chance(c.x, c.y, 7) < 0.5, 0.86) });
    }
    for (const t of wood.singles) {
      const kind = t.fir ? 'fir' : 'tree';
      const i = Math.floor(chance(t.x, t.y, 6) * 97);
      const tall = (t.fir ? 15 : 21) * t.size * (fine ? 0.72 : 1) * (0.9 + chance(t.x, t.y, 4) * 0.2);
      standing.push({ y: t.y, s: ink.put(kind, i, t.x, t.y + 1, tall / ink.of(kind, i).h, t.fir && chance(t.x, t.y, 7) < 0.5, 0.96) });
    }
    // What lies thinly on the ground between places (1.1.9): each an engraving of its kind, small, and by its place.
    const small = fine ? 0.74 : 1;
    for (const c of map.cover) {
      const i = Math.floor(chance(c.x, c.y, 6) * 97);
      const [vary, flip] = [0.85 + chance(c.x, c.y, 4) * 0.3, chance(c.x, c.y, 7) < 0.5];
      const one = (kind: StampKind, wide: number, foot = 0.95) => standing.push({ y: c.y, s: ink.put(kind, i, c.x, c.y + 2, (wide * small * vary) / ink.of(kind, i).w, flip, foot) });
      if (c.what === 'field') one('field', 58, 0.9);
      else if (c.what === 'house') one('house', 24);
      else if (c.what === 'tree') standing.push({ y: c.y, s: ink.put('tree', i, c.x, c.y + 1, (20 * small * vary) / ink.of('tree', i).h, false, 0.96) });
      else if (c.what === 'knoll') one('hill', 46);
      else if (c.what === 'ruin') one('ruins', 34);
      else if (c.what === 'dead') standing.push({ y: c.y, s: ink.put('dead', i, c.x, c.y + 1, (19 * small * vary) / ink.of('dead', i).h, flip, 0.97) });
      else if (c.what === 'rock') one('rock', 20);
      // A drift lies on the ice, faintly: the ice is to stay pale.
      else if (c.what === 'drift') standing.push({ y: c.y - 30, s: `<g opacity="0.6">${ink.put('drift', i, c.x, c.y + 2, (66 * small * vary) / ink.of('drift', i).w, flip, 0.8)}</g>` });
      // The pit of an old blow: a ring in the ground, dark on the side away from the light.
      else {
        const [rx, ry] = [R1(8 * small * vary), R1(3.4 * small * vary)];
        standing.push({
          y: c.y - 4,
          s: `<ellipse cx="${c.x}" cy="${c.y}" rx="${rx}" ry="${ry}" fill="#e2c79d" ${pen} stroke-width="0.9" opacity="0.85"/><path d="M${R1(c.x - rx)} ${c.y}a${rx} ${ry} 0 0 1 ${R1(rx * 2)} 0" fill="none" ${pen} stroke-width="1.7" opacity="0.6"/>`,
        });
      }
    }
    // Open ground has its scrub: a line of low brush here and there.
    for (const [x, y] of map.tufts) {
      const i = Math.floor(chance(x, y, 6) * 97);
      standing.push({ y, s: ink.put('scrub', i, x, y + 2, ((fine ? 30 : 42) * (0.85 + chance(x, y, 4) * 0.4)) / ink.of('scrub', i).w, chance(x, y, 7) < 0.5, 0.95) });
    }
    // Reeds: not one for every tuft of the marsh, but enough to say what the ground is.
    const reeds: Pt[] = [];
    for (const [x, y] of [...map.reeds].sort((a, b) => chance(a[0], a[1], 11) - chance(b[0], b[1], 11) || a[0] - b[0] || a[1] - b[1]))
      if (!reeds.some((r) => ((r[0] - x) / (fine ? 62 : 80)) ** 2 + ((r[1] - y) / (fine ? 26 : 34)) ** 2 < 1)) reeds.push([x, y]);
    for (const [x, y] of reeds) {
      const i = Math.floor(chance(x, y, 6) * 97);
      standing.push({ y, s: ink.put('marsh', i, x, y + 3, ((fine ? 60 : 78) * (0.75 + chance(x, y, 4) * 0.5)) / ink.of('marsh', i).w, chance(x, y, 7) < 0.5, 0.94) });
    }
    // Cities: each chief city its own, by its region's number, so that no two are the same town.
    stood.forEach((t, n) => {
      const { kind, i, wide, foot } = townStamp(map.towns[n], n);
      const s = ink.of(kind, i);
      standing.push({ y: t.y + 24 * t.k, s: ink.put(kind, i, t.x, t.y + 24 * t.k, (wide * t.shrunk) / s.w, false, foot) });
      // Drawn large, a city has its quarters about it: two lesser towns before its walls, one to either side.
      if (kind !== 'great' && t.size === 'large')
        for (const [dx, dy, j] of [
          [-0.4, 0.05, 1],
          [0.42, 0.08, 2],
        ]) {
          const q = Math.floor(chance(t.x, t.y, 20 + j) * 97);
          const y = t.y + 24 * t.k + dy * wide;
          standing.push({ y: y + 0.5, s: ink.put('town', q, t.x + dx * wide * t.shrunk, y, (wide * 0.46 * t.shrunk) / ink.of('town', q).w, j === 2, 0.93) });
        }
    });
  } else {
    standing.push(
      ...map.peaks.map((p) => ({ y: p.y, s: mountain(p, fine) })),
      ...map.hills.map(({ x, y, w }) => ({
        y,
        s: `<path d="M${x - w} ${y}q${w} ${R(-w * 0.9)} ${w * 2} 0" fill="${PAPER}" ${pen} stroke-width="1.6"/><path d="M${R(x + w * 0.25)} ${R(y - w * 0.36)}l${R(w * 0.2)} ${R(w * 0.3)}M${R(x + w * 0.5)} ${R(y - w * 0.27)}l${R(w * 0.16)} ${R(w * 0.24)}M${R(x + w * 0.72)} ${R(y - w * 0.14)}l${R(w * 0.1)} ${R(w * 0.14)}" ${pen} stroke-width="1.1" fill="none" opacity="0.8"/>`,
      })),
      ...map.trees.map((t) => ({ y: t.y, s: t.fir ? fir(t, fine) : broadleaf(t, fine) })),
      ...map.towns.map((t) => ({ y: t.y + (t.capital ? 26 : 14), s: city(t, map.fine) })),
    );
  }
  for (const t of standing.sort((a, b) => a.y - b.y)) out.push(t.s);

  // The tones of the land, laid over what stands on it as a wash is laid over a print, darkening and hiding nothing:
  // the shade along its shores, the depth of its woods (deeper under pines), and the smudge of its barrens.
  {
    const under = (fir: boolean) =>
      map.trees
        .filter((t, i) => t.fir === fir && i % 4 === 0)
        .map((t) => `M${t.x - 15} ${t.y - 4}a15 11 0 1 0 30 0a15 11 0 1 0 -30 0`)
        .join('');
    const smudge = map.dots
      .filter((_, i) => i % 5 === 0)
      .map(([x, y]) => `M${x - 26} ${y}a26 20 0 1 0 52 0a26 20 0 1 0 -52 0`)
      .join('');
    out.push(
      `<g clip-path="url(#w-land)" style="mix-blend-mode:multiply"><path d="${coast}" fill="none" stroke="#8d6f42" stroke-width="30" opacity="0.28" filter="url(#w-soft)"/><path d="${coast}" fill="none" stroke="#7a5f38" stroke-width="9" opacity="0.3"/>` +
        (map.trees.length
          ? `<path d="${under(true)}" fill="#3d3122" opacity="${ink ? 0.42 : 0.5}" filter="url(#w-shade)"/><path d="${under(false)}" fill="#6a5539" opacity="${ink ? 0.26 : 0.34}" filter="url(#w-shade)"/>`
          : '') +
        (smudge ? `<path d="${smudge}" fill="#5d4b36" opacity="0.13" filter="url(#w-soft)"/>` : '') +
        // What is built stands on its ground: a little shade lies at its foot.
        (ink
          ? `<path d="${stood.map((t) => `M${R1(t.x - 40 * t.k)} ${R1(t.y + 24 * t.k)}a${R1(40 * t.k)} ${R1(7 * t.k)} 0 1 0 ${R1(80 * t.k)} 0a${R1(40 * t.k)} ${R1(7 * t.k)} 0 1 0 ${R1(-80 * t.k)} 0`).join('')}" fill="#4a3a28" opacity="0.2" filter="url(#w-shade)"/>`
          : '') +
        `</g>`,
    );
  }
  // The lines between regions are coloured by hand over the print: in their own red, which no ink under them dulls.
  if (o.borders)
    for (const b of map.borders)
      out.push(`<path d="${path(ink ? eased(b) : b)}" fill="none" stroke="#a8382a" stroke-width="${ink ? 1.6 : 2}" stroke-dasharray="${ink ? '9 4' : '7 5'}" opacity="${ink ? 0.88 : 0.8}"/>`);

  // Toward the frame the land thins into the paper, as where a draughtsman left the edges of the sheet unworked.
  out.push(`<g clip-path="url(#w-land)"><rect x="31" y="31" width="${W - 62}" height="${H - 62}" fill="none" stroke="${PAPER}" stroke-width="96" opacity="0.82" filter="url(#w-mist)"/></g>`);

  // Rocks off the shore (1.1.10): each a small engraving of a rock, pale on the dark of the sea, with the water at its foot.
  if (ink)
    for (const [x, y] of map.skerries) {
      const i = Math.floor(chance(x, y, 6) * 97);
      const wide = (map.fine ? 13 : 17) * (0.75 + chance(x, y, 4) * 0.7);
      out.push(
        `<path d="M${R1(x - wide * 0.7)} ${R1(y + 2.5)}q${R1(wide * 0.7)} -2.4 ${R1(wide * 1.4)} 0" fill="none" stroke="#a89878" stroke-width="1" stroke-linecap="round" opacity="0.5"/>` +
          ink.put('rock', i, x, y + 2, wide / ink.of('rock', i).w, chance(x, y, 7) < 0.5, 0.95),
      );
    }
  if (ink)
    map.ships.forEach(([x, y], n) => {
      const s = ink.of('ship', n + seed);
      out.push(ink.put('ship', n + seed, x, y + 24, (map.fine ? 66 : 84) / Math.max(s.w, s.h), chance(x, y, 7) < 0.5, 1));
    });
  else
    for (const [x, y] of map.ships)
      out.push(
        `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"><path d="M-22 4q22 12 46 -1l-5 12h-34Z" fill="#cdb98f"/><path d="M-2 4V-36M-14 2V-22M10 3V-26" fill="none"/><path d="M-2 -34q16 8 0 22q-12 -10 0 -22ZM-14 -20q10 5 0 16q-8 -8 0 -16ZM10 -24q11 5 0 18q-8 -8 0 -18Z" fill="#efe2c2"/><path d="M-2 -36l9 3l-9 3Z" fill="${INK}"/></g>`,
      );

  // Lettering: realms in capitals, lands and seas in an italic hand, each chief city on its own plate. Drawn fine, the
  // great lettering is smaller, as on a sheet with much on it.
  const halo = `stroke="${PAPER}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"`;
  const small = map.fine ? 0.76 : 1;
  for (const l of map.labels) {
    const size = R((l.kind === 'realm' ? 25 : l.kind === 'land' ? 68 : 42) * small);
    const lead = size * (l.kind === 'realm' ? 1.2 : 1.05);
    l.lines.forEach((line, i) => {
      const y = R(l.y - ((l.lines.length - 1) * lead) / 2 + i * lead);
      const at = `x="${l.x}" y="${y}" text-anchor="middle" dominant-baseline="central"`;
      if (l.kind === 'sea') out.push(`<text ${at} font-family="${HAND}" font-style="italic" font-size="${size}" letter-spacing="${R(7 * small)}" fill="#d9c9a4">${esc(line)}</text>`);
      else if (l.kind === 'land') out.push(`<text ${at} font-family="${HAND}" font-style="italic" font-size="${size}" letter-spacing="${R(10 * small)}" fill="${INK}" ${halo}>${esc(line)}</text>`);
      else out.push(`<text ${at} font-family="${CAPS}" font-size="${size}" font-weight="700" letter-spacing="2.5" fill="${INK}" ${halo}>${esc(line)}</text>`);
    });
  }
  // The small names, of lesser towns and of landmarks, are each written where there is room: under the thing, or
  // beside it, or over it, wherever they lie least on other things.
  type Box = [number, number, number, number];
  const taken: Box[] = [];
  const about = (cx: number, cy: number, w: number, h: number): Box => [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  const lies = (b: Box) => {
    let on = Math.max(0, 34 - b[0]) + Math.max(0, b[2] - (W - 34)) + Math.max(0, 34 - b[1]) + Math.max(0, b[3] - (H - 34));
    on *= 40;
    for (const t of taken) on += Math.max(0, Math.min(b[2], t[2]) - Math.max(b[0], t[0])) * Math.max(0, Math.min(b[3], t[3]) - Math.max(b[1], t[1]));
    return on;
  };
  for (const l of map.labels) taken.push(about(l.x, l.y, l.w * 0.94, l.h * 0.82));
  // The compass stands in its corner over whatever is there: no small name is written under it.
  taken.push([36, H - 250, 222, H - 36]);
  for (const t of stood) {
    const f = townFigure(t, map.fine);
    taken.push([t.x - f.wide * 0.5 * t.shrunk, f.footY - (f.footY - f.top) * t.shrunk, t.x + f.wide * 0.5 * t.shrunk, f.bottom]);
    if (t.capital && !t.quiet) taken.push(about(f.plate[0], f.plate[1], t.name.length * 13.5 + 22, 27));
  }
  const NAME_SIZE = { small: 14, medium: 19, large: 27 } as const;
  for (const l of map.landmarks) {
    const k = landmarkScale(l);
    if (l.kind === 'name') {
      // Turned, it is given the room of the square it sweeps: near enough for other names to keep off it.
      const [w, h] = [l.name.length * NAME_SIZE[l.size ?? 'medium'] * 0.86 + 12, NAME_SIZE[l.size ?? 'medium'] * 1.2];
      const a = (Math.abs(l.turn ?? 0) * Math.PI) / 180;
      if (!l.quiet) taken.push(about(l.x, l.y, w * Math.cos(a) + h * Math.sin(a), w * Math.sin(a) + h * Math.cos(a)));
    } else taken.push([l.x - 52 * k, l.y - 100 * k, l.x + 52 * k, l.y + 8 * k]);
  }
  /** A small name by a thing whose drawing reaches `half` to either side, `up` above where it stands and `down` below. */
  const name = (text: string, x: number, y: number, half: number, up: number, down: number, size: number) => {
    const [w, h] = [text.length * (size * 0.74 + 1.5) + 6, size + 5];
    const places: { box: Box; x: number; y: number; anchor: string; cost: number }[] = [
      { box: about(x, y + down, w, h), x, y: y + down, anchor: 'middle', cost: 0 },
      { box: [x + half + 5, y - up / 2 - h / 2, x + half + 5 + w, y - up / 2 + h / 2], x: x + half + 8, y: y - up / 2, anchor: 'start', cost: 40 },
      { box: [x - half - 5 - w, y - up / 2 - h / 2, x - half - 5, y - up / 2 + h / 2], x: x - half - 8, y: y - up / 2, anchor: 'end', cost: 60 },
      { box: about(x, y - up - h / 2 - 2, w, h), x, y: y - up - h / 2 - 2, anchor: 'middle', cost: 80 },
    ];
    let best = places[0];
    let least = Infinity;
    for (const p of places) {
      const on = lies(p.box) + p.cost;
      if (on < least) [best, least] = [p, on];
      if (on === 0) break;
    }
    taken.push(best.box);
    out.push(
      `<text x="${R(best.x)}" y="${R(best.y)}" font-family="${CAPS}" font-size="${size}" font-weight="700" letter-spacing="1.5" text-anchor="${best.anchor}" dominant-baseline="central" fill="${INK}" ${halo}>${esc(text.toUpperCase())}</text>`,
    );
  };
  for (const t of stood) {
    if (t.quiet) continue;
    const text = esc(t.name.toUpperCase());
    if (t.capital) {
      // Its plate: under the city, or across a great place that carries its name where the painter wrote it.
      const [w, [x, y]] = [t.name.length * 13.5 + 22, townFigure(t, map.fine).plate.map(R)];
      out.push(
        `<rect x="${R(x - w / 2)}" y="${y - 13}" width="${R(w)}" height="27" fill="#ead7ae" ${pen} stroke-width="1.6"/><rect x="${R(x - w / 2 + 3)}" y="${y - 10}" width="${R(w - 6)}" height="21" fill="none" ${pen} stroke-width="0.7"/>` +
          `<text x="${x}" y="${y + 1}" font-family="${CAPS}" font-size="16" font-weight="700" letter-spacing="1.5" text-anchor="middle" dominant-baseline="central" fill="${INK}">${text}</text>`,
      );
    } else {
      // A lesser town's name is by it, as far off as the town is large.
      const f = townFigure(t, map.fine);
      name(t.name, t.x, t.y, f.wide * 0.5 + 2, (f.footY - f.top) * 0.85, f.bottom - t.y + (map.fine ? 9 : 11), map.fine ? 11 : 13);
    }
  }
  for (const l of map.landmarks) {
    if (!l.name || l.quiet) continue;
    const k = landmarkScale(l);
    if (l.kind === 'name') {
      // A name alone: in capitals, as a region's is, where it is put, and turned to run along what it names.
      const size = NAME_SIZE[l.size ?? 'medium'];
      out.push(
        `<text x="${l.x}" y="${l.y}"${l.turn ? ` transform="rotate(${l.turn} ${l.x} ${l.y})"` : ''} font-family="${CAPS}" font-size="${size}" font-weight="700" letter-spacing="${R1(size / 6)}" text-anchor="middle" dominant-baseline="central" fill="${INK}" stroke="${PAPER}" stroke-width="${R1(size / 3.2)}" stroke-linejoin="round" paint-order="stroke">${esc(l.name.toUpperCase())}</text>`,
      );
    } else name(l.name, l.x, l.y, 54 * k, 96 * k, 12 + (l.kind === 'port' ? 26 : 12) * k, l.size === 'small' ? 11 : l.size === 'large' ? 15 : 13);
  }

  out.push(`</g>`);
  // The age of the sheet over all of it, then its frame, its title and its compass.
  out.push(
    `<g style="mix-blend-mode:multiply"><rect width="${W}" height="${H}" filter="url(#w-stain)" opacity="0.5"/><rect width="${W}" height="${H}" filter="url(#w-grain)" opacity="0.5"/><rect width="${W}" height="${H}" fill="url(#w-burn)"/></g>`,
  );
  out.push(
    `<rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" ${pen} stroke-width="3"/><rect x="31" y="31" width="${W - 62}" height="${H - 62}" fill="none" ${pen} stroke-width="1"/>`,
  );
  const title = o.title.trim().toUpperCase().slice(0, 40);
  if (title) {
    const [cx, w, h] = [W / 2, Math.max(300, title.length * 38 + 90), 74];
    const scroll = (s: number) =>
      `M${cx + s * (w / 2)} 40q${s * 46} -6 ${s * 62} 20q${s * 6} 22 ${s * -16} 26q${s * -16} 0 ${s * -12} -14M${cx + s * (w / 2)} ${40 + h - 22}q${s * 30} 16 ${s * 66} -2`;
    out.push(
      `<path d="M${cx - w / 2} 18h${w}v${h}q${-w / 2} 16 ${-w} 0Z" fill="#ead7ae" ${pen} stroke-width="3"/><path d="M${cx - w / 2 + 8} 26h${w - 16}v${h - 12}q${-(w - 16) / 2} 12 ${-(w - 16)} 0Z" fill="none" ${pen} stroke-width="1"/><path d="${scroll(1)}${scroll(-1)}" fill="none" ${pen} stroke-width="2.4"/>` +
        `<text x="${cx}" y="60" font-family="${CAPS}" font-size="46" font-weight="700" letter-spacing="9" text-anchor="middle" dominant-baseline="central" fill="${INK}">${esc(title)}</text>`,
    );
  }
  if (ink) {
    // The rose of the winds, its lily to the north.
    const s = ink.of('compass', 0);
    out.push(ink.put('compass', 0, 128, H - 44, 196 / s.h, false, 1));
  } else {
    const [cx, cy] = [128, H - 128];
    let rose = `<circle cx="${cx}" cy="${cy}" r="62" fill="${PAPER}" fill-opacity="0.75" ${pen} stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="54" fill="none" ${pen} stroke-width="0.8"/>`;
    // Sixteen points, the four winds longest; each point half dark and half light. The short ones first, under the long.
    for (const every of [1, 2, 4])
      for (let i = 0; i < 16; i++) {
        if (i % 4 === 0 ? every !== 4 : i % 2 === 0 ? every !== 2 : every !== 1) continue;
        const a = (i * Math.PI) / 8 - Math.PI / 2;
        const len = every === 4 ? 84 : every === 2 ? 56 : 36;
        const [px, py] = [R(cx + Math.cos(a) * len), R(cy + Math.sin(a) * len)];
        const side = (s: number) => `${R(cx + Math.cos(a + s * 1.57) * 7)} ${R(cy + Math.sin(a + s * 1.57) * 7)}`;
        rose += `<path d="M${px} ${py}L${side(1)}L${cx} ${cy}Z" fill="${INK}" ${pen} stroke-width="0.8"/><path d="M${px} ${py}L${side(-1)}L${cx} ${cy}Z" fill="${PAPER}" ${pen} stroke-width="0.8"/>`;
      }
    out.push(`${rose}<text x="${cx}" y="${cy - 96}" font-family="${CAPS}" font-size="20" font-weight="700" text-anchor="middle" fill="${INK}">N</text>`);
  }

  out[0] = defs(ink ? ink.defs() : '');
  const width = Math.max(400, Math.min(8000, Math.round(o.px)));
  const height = Math.round((width * H) / W);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${width}" height="${height}">${out.join('')}</svg>`, width, height };
}
