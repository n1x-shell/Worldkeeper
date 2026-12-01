/**
 * Drawing a world map as an old engraving: a parchment sheet, a dark sea with lighter lines running round every shore,
 * mountains with their shaded sides hatched, woods tree by tree, cities within their walls, realms lettered across
 * them, and a title, a frame and a compass. Everything on the land is drawn from the north down, so that what is
 * nearer stands in front of what is farther.
 */
import { SHEET, landmarkScale, type Peak, type Pt, type Town, type Tree, type WorldMap } from './model.js';
import { chances } from './make.js';
import { drawLandmark } from './landmarks.js';

const { w: W, h: H } = SHEET;
const INK = '#3a2d20';
const PAPER = '#e9d3a7';
const SEA = '#2b2520';
const R = Math.round;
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
}
export const WORLD_DRAW_DEFAULTS: WorldDrawOptions = { title: 'The World', px: 2000, borders: true, roads: true };
/** Only a font written out as letters is taken: nothing that could close the mark it is put in. */
const FONT = /^data:font\/woff2;base64,[A-Za-z0-9+/=]+$/;

export interface WorldDrawing {
  svg: string;
  width: number;
  height: number;
}

function mountain(p: Peak): string {
  const r = chances(p.seed);
  const { x: cx, y: by, w, h } = p;
  const peak: Pt = [cx + (r() - 0.5) * w * 0.16, by - h];
  const jagged = (a: Pt, b: Pt, n: number, amp: number): Pt[] => {
    const pts: Pt[] = [a];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push([R(a[0] + (b[0] - a[0]) * t + (r() - 0.5) * amp), R(a[1] + (b[1] - a[1]) * t + (r() - 0.5) * amp * 0.7)]);
    }
    return [...pts, b];
  };
  const left = jagged(peak, [cx - w / 2, by], 6, w * 0.07);
  const right = jagged(peak, [cx + w / 2, by + h * 0.04], 6, w * 0.07);
  const ridge = jagged(peak, [cx + w * 0.06 + (r() - 0.5) * w * 0.1, by - h * 0.06], 6, w * 0.1);
  // The shaded side: strokes from the ridge down towards the eastern slope.
  let hatch = '';
  const n = Math.max(6, R(h / 4.4));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const a = ridge[Math.min(ridge.length - 1, Math.floor(t * (ridge.length - 1)))];
    const b = right[Math.min(right.length - 1, Math.floor(t * (right.length - 1)) + 1)];
    const len = 0.3 + r() * 0.45;
    hatch += `M${R(a[0] + 2)} ${R(a[1] + (r() - 0.5) * 4)}L${R(a[0] + (b[0] - a[0]) * len)} ${R(a[1] + (b[1] - a[1]) * len + h * 0.05)}`;
  }
  let lit = '';
  for (let i = 0; i < 3; i++) {
    const a = left[1 + Math.floor(r() * (left.length - 2))];
    lit += `M${R(a[0] + w * 0.08)} ${R(a[1] + 3)}l${R(w * 0.07)} ${R(h * 0.13)}`;
  }
  const outline = [...left.slice().reverse(), ...right.slice(1)];
  return (
    `<path d="${path(outline, true)}" fill="${PAPER}"/>` +
    `<path d="${path([...ridge, ...right.slice().reverse()], true)}" fill="#bfa377" opacity="0.75"/>` +
    `<path d="${hatch}" ${pen} stroke-width="1.1" fill="none" opacity="0.9"/><path d="${lit}" ${pen} stroke-width="1.2" fill="none" opacity="0.6"/>` +
    `<path d="${path(outline)}" ${pen} stroke-width="2.4" fill="none"/><path d="${path(ridge)}" ${pen} stroke-width="1.8" fill="none"/>`
  );
}

function fir(t: Tree): string {
  const [w, h] = [9 * t.size, 20 * t.size];
  const { x, y } = t;
  return (
    `<path d="M${x} ${R(y - h)}l${R(w * 0.5)} ${R(h * 0.4)}l${R(-w * 0.2)} 0l${R(w * 0.45)} ${R(h * 0.35)}l${R(-w * 0.25)} 0l${R(w * 0.35)} ${R(h * 0.25)}h${R(-w * 1.7)}l${R(w * 0.35)} ${R(-h * 0.25)}l${R(-w * 0.25)} 0l${R(w * 0.45)} ${R(-h * 0.35)}l${R(-w * 0.2)} 0Z" fill="#4c4133" ${pen} stroke-width="1.1"/>` +
    `<path d="M${x - 1} ${R(y - h * 0.85)}l${R(-w * 0.45)} ${R(h * 0.7)}" stroke="${PAPER}" stroke-width="1" opacity="0.45" fill="none"/>`
  );
}
function broadleaf(t: Tree): string {
  const rad = 7.5 * t.size;
  const { x, y } = t;
  const cy = y - rad * 1.15;
  let crown = '';
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI * 1.15 + (i / 6) * Math.PI * 2.3;
    const [px, py] = [R(x + Math.cos(a) * rad), R(cy + Math.sin(a) * rad * 0.9)];
    crown += i ? `A${R(rad * 0.55)} ${R(rad * 0.55)} 0 0 1 ${px} ${py}` : `M${px} ${py}`;
  }
  let shade = '';
  for (let i = 0; i < 3; i++) shade += `M${R(x + rad * (0.1 + i * 0.28))} ${R(cy - rad * (0.35 - i * 0.2))}l${R(rad * 0.16)} ${R(rad * 0.6)}`;
  return `<path d="M${x} ${R(y - rad * 0.4)}v${R(rad * 0.4)}" ${pen} stroke-width="1.5"/><path d="${crown}Z" fill="#dcc592" ${pen} stroke-width="1.2"/><path d="${shade}" ${pen} stroke-width="1" fill="none" opacity="0.7"/>`;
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

export function drawWorld(map: WorldMap, options: Partial<WorldDrawOptions> = {}): WorldDrawing {
  const o = { ...WORLD_DRAW_DEFAULTS, ...options };
  const seed = map.seed % 1000;
  const [caps, hand] = [o.fonts?.caps, o.fonts?.hand].map((f) => (f && FONT.test(f) ? f : null));
  const CAPS = caps ? 'WkCaps, Georgia, serif' : "Georgia, 'Times New Roman', serif";
  const HAND = hand ? 'WkHand, Georgia, serif' : "Georgia, 'Times New Roman', serif";
  const coast = map.coast.map((l) => path(l, true)).join('');
  const chasm = map.chasms.map((l) => path(l, true)).join('');
  const out: string[] = [];

  out.push(
    `<defs>` +
      (caps || hand ? `<style>${caps ? `@font-face{font-family:WkCaps;src:url(${caps})}` : ''}${hand ? `@font-face{font-family:WkHand;font-style:italic;src:url(${hand})}` : ''}</style>` : '') +
      // The age of the paper: stains, grain, and a wash of unevenness over the sea.
      `<filter id="w-stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 0.36  0 0 0 0 0.24  0 0 0 0 0.1  0 0 0 1.5 -0.62"/></filter>` +
      `<filter id="w-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="${seed + 1}"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.17  0 0 0 0 0.08  0 0 0 0.5 -0.17"/></filter>` +
      `<filter id="w-wash" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="${seed + 2}"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.43  0 0 0 0 0.33  0 0 0 0.9 -0.34"/></filter>` +
      `<filter id="w-soft"><feGaussianBlur stdDeviation="9"/></filter>` +
      `<radialGradient id="w-burn" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#5a3c1a" stop-opacity="0"/><stop offset="1" stop-color="#5a3c1a" stop-opacity="0.5"/></radialGradient>` +
      `<clipPath id="w-land"><path d="${coast}" clip-rule="evenodd"/></clipPath>` +
      `<clipPath id="w-frame"><rect x="31" y="31" width="${W - 62}" height="${H - 62}"/></clipPath>` +
      (chasm
        ? `<clipPath id="w-chasm"><path d="${chasm}" clip-rule="evenodd"/></clipPath><pattern id="w-cliff" width="6" height="18" patternUnits="userSpaceOnUse"><path d="M1.5 0V11M4.5 5V18" stroke="${INK}" stroke-width="1.1" opacity="0.8"/></pattern>`
        : '') +
      `<clipPath id="w-sea"><path d="M-99 -99H${W + 99}V${H + 99}H-99Z${coast}" clip-rule="evenodd"/></clipPath>` +
      `</defs>`,
  );
  out.push(`<rect width="${W}" height="${H}" fill="${PAPER}"/>`);
  // The map itself is within its frame; the margin outside is bare paper.
  out.push(`<g clip-path="url(#w-frame)">`);

  // The sea: a dark wash, lighter lines running round every shore, short strokes of swell.
  let sea = `<rect width="${W}" height="${H}" fill="${SEA}"/><rect width="${W}" height="${H}" filter="url(#w-wash)" opacity="0.5"/>`;
  for (const [wide, colour, opacity] of [
    [58, '#8a7b63', 0.2],
    [44, SEA, 1],
    [36, '#9c8c70', 0.3],
    [26, SEA, 1],
    [19, '#b5a382', 0.42],
    [12, SEA, 1],
    [7, '#cdbb96', 0.55],
  ] as const)
    sea += `<path d="${coast}" fill="none" stroke="${colour}" stroke-width="${wide}" stroke-linejoin="round" opacity="${opacity}"/>`;
  const swell = map.swell.map((s) => `M${s.x} ${s.y}q${R(s.len / 2)} -4 ${s.len} 0`).join('');
  out.push(`<g clip-path="url(#w-sea)">${sea}<path d="${swell}" fill="none" stroke="#a89878" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/></g>`);

  // The land: shaded along its shores on the landward side, then the line of the coast.
  out.push(
    `<g clip-path="url(#w-land)"><path d="${coast}" fill="none" stroke="#8d6f42" stroke-width="30" opacity="0.28" filter="url(#w-soft)"/><path d="${coast}" fill="none" stroke="#7a5f38" stroke-width="9" opacity="0.3"/></g>`,
  );
  out.push(`<path d="${coast}" fill="none" ${pen} stroke-width="2.6"/>`);
  // Chasms: the far wall lit and hatched, the floor dark below it.
  if (chasm) {
    const deep = map.fine ? 17 : 22;
    out.push(
      `<g clip-path="url(#w-chasm)"><path d="${chasm}" fill="#dcc79d"/><path d="${chasm}" fill="url(#w-cliff)"/><g transform="translate(0 ${deep})"><path d="${chasm}" fill="${SEA}"/><path d="${chasm}" fill="none" ${pen} stroke-width="2"/></g></g>` +
        `<path d="${chasm}" fill="none" ${pen} stroke-width="2.4"/>`,
    );
  }
  if (map.dots.length) out.push(`<path d="${map.dots.map(([x, y]) => `M${x} ${y}h0.1`).join('')}" fill="none" ${pen} stroke-width="2.3" opacity="0.62"/>`);
  if (map.reeds.length)
    out.push(
      `<path d="${map.reeds.map(([x, y]) => `M${x - 9} ${y + 3}h11M${x + 5} ${y + 6}h9`).join('')}" fill="none" ${pen} stroke-width="1.1" opacity="0.5"/>` +
        `<path d="${map.reeds.map(([x, y]) => `M${x} ${y}l-3 -9M${x + 3} ${y}l0 -13M${x + 6} ${y}l3 -10M${x + 3} ${y - 13}l1 -3`).join('')}" fill="none" ${pen} stroke-width="1.2" opacity="0.8"/>`,
    );
  out.push(`<path d="${map.tufts.map(([x, y]) => `M${x} ${y}l-3 -7M${x + 3} ${y}l0 -9M${x + 6} ${y}l3 -7`).join('')}" fill="none" ${pen} stroke-width="1.1" opacity="0.7"/>`);
  for (const river of map.rivers)
    out.push(`<path d="${path(river)}" fill="none" ${pen} stroke-width="4.2" opacity="0.9"/><path d="${path(river)}" fill="none" stroke="#cdb98f" stroke-width="1.6" stroke-linecap="round"/>`);
  if (o.borders) for (const b of map.borders) out.push(`<path d="${path(b)}" fill="none" stroke="#a8382a" stroke-width="2" stroke-dasharray="7 5" opacity="0.8"/>`);
  if (o.roads)
    for (const road of map.roads)
      out.push(
        `<path d="M${road.from[0]} ${road.from[1]}Q${road.by[0]} ${road.by[1]} ${road.to[0]} ${road.to[1]}" fill="none" stroke="${road.sea ? '#d8c8a2' : INK}" stroke-width="2.6" stroke-dasharray="0.1 8" stroke-linecap="round" opacity="0.85"/>`,
      );

  // Everything that stands on the land, from the north down.
  const standing: { y: number; s: string }[] = [
    ...map.peaks.map((p) => ({ y: p.y, s: mountain(p) })),
    ...map.hills.map(({ x, y, w }) => ({
      y,
      s: `<path d="M${x - w} ${y}q${w} ${R(-w * 0.9)} ${w * 2} 0" fill="${PAPER}" ${pen} stroke-width="1.6"/><path d="M${R(x + w * 0.25)} ${R(y - w * 0.36)}l${R(w * 0.2)} ${R(w * 0.3)}M${R(x + w * 0.5)} ${R(y - w * 0.27)}l${R(w * 0.16)} ${R(w * 0.24)}M${R(x + w * 0.72)} ${R(y - w * 0.14)}l${R(w * 0.1)} ${R(w * 0.14)}" ${pen} stroke-width="1.1" fill="none" opacity="0.8"/>`,
    })),
    ...map.trees.map((t) => ({ y: t.y, s: t.fir ? fir(t) : broadleaf(t) })),
    ...map.towns.map((t) => ({ y: t.y + (t.capital ? 26 : 14), s: city(t, map.fine) })),
    ...map.landmarks.filter((l) => l.kind !== 'name').map((l) => ({ y: l.y + 8, s: drawLandmark(l.kind, l.x, l.y, landmarkScale(l)) })),
  ];
  for (const t of standing.sort((a, b) => a.y - b.y)) out.push(t.s);

  for (const [x, y] of map.ships)
    out.push(
      `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"><path d="M-22 4q22 12 46 -1l-5 12h-34Z" fill="#cdb98f"/><path d="M-2 4V-36M-14 2V-22M10 3V-26" fill="none"/><path d="M-2 -34q16 8 0 22q-12 -10 0 -22ZM-14 -20q10 5 0 16q-8 -8 0 -16ZM10 -24q11 5 0 18q-8 -8 0 -18Z" fill="#efe2c2"/><path d="M-2 -36l9 3l-9 3Z" fill="${INK}"/></g>`,
    );

  // Lettering: realms in capitals, lands and seas in an italic hand, each chief city on its own plate. Drawn fine, the
  // great lettering is smaller, as on a sheet with much on it.
  const halo = `stroke="${PAPER}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"`;
  const fine = map.fine ? 0.76 : 1;
  for (const l of map.labels) {
    const size = R((l.kind === 'realm' ? 25 : l.kind === 'land' ? 68 : 42) * fine);
    const lead = size * (l.kind === 'realm' ? 1.2 : 1.05);
    l.lines.forEach((line, i) => {
      const y = R(l.y - ((l.lines.length - 1) * lead) / 2 + i * lead);
      const at = `x="${l.x}" y="${y}" text-anchor="middle" dominant-baseline="central"`;
      if (l.kind === 'sea') out.push(`<text ${at} font-family="${HAND}" font-style="italic" font-size="${size}" letter-spacing="${R(7 * fine)}" fill="#d9c9a4">${esc(line)}</text>`);
      else if (l.kind === 'land') out.push(`<text ${at} font-family="${HAND}" font-style="italic" font-size="${size}" letter-spacing="${R(10 * fine)}" fill="${INK}" ${halo}>${esc(line)}</text>`);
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
  for (const t of map.towns) {
    const k = t.capital ? 1 : map.fine ? 0.45 : 0.55;
    taken.push([t.x - 62 * k, t.y - 74 * k, t.x + 62 * k, t.y + 24 * k]);
    if (t.capital) taken.push(about(t.x, t.y + 48, t.name.length * 13.5 + 22, 27));
  }
  const NAME_SIZE = { small: 20, medium: 28, large: 40 } as const;
  for (const l of map.landmarks) {
    const k = landmarkScale(l);
    if (l.kind === 'name') taken.push(about(l.x, l.y, l.name.length * NAME_SIZE[l.size ?? 'medium'] * 0.6 + 12, NAME_SIZE[l.size ?? 'medium'] * 1.1));
    else taken.push([l.x - 52 * k, l.y - 100 * k, l.x + 52 * k, l.y + 8 * k]);
  }
  /** A small name by a thing whose drawing reaches `half` to either side, `up` above where it stands and `down` below. */
  const small = (text: string, x: number, y: number, half: number, up: number, down: number, size: number) => {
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
  for (const t of map.towns) {
    const text = esc(t.name.toUpperCase());
    if (t.capital) {
      const [w, y] = [t.name.length * 13.5 + 22, t.y + 48];
      out.push(
        `<rect x="${R(t.x - w / 2)}" y="${y - 13}" width="${R(w)}" height="27" fill="#ead7ae" ${pen} stroke-width="1.6"/><rect x="${R(t.x - w / 2 + 3)}" y="${y - 10}" width="${R(w - 6)}" height="21" fill="none" ${pen} stroke-width="0.7"/>` +
          `<text x="${t.x}" y="${y + 1}" font-family="${CAPS}" font-size="16" font-weight="700" letter-spacing="1.5" text-anchor="middle" dominant-baseline="central" fill="${INK}">${text}</text>`,
      );
    } else if (map.fine) small(t.name, t.x, t.y, 30, 33, 20, 11);
    else small(t.name, t.x, t.y, 36, 40, 24, 13);
  }
  for (const l of map.landmarks) {
    if (!l.name) continue;
    const k = landmarkScale(l);
    if (l.kind === 'name') {
      // A name alone: in the italic hand of lands and seas, where it is put.
      const size = NAME_SIZE[l.size ?? 'medium'];
      out.push(
        `<text x="${l.x}" y="${l.y}" font-family="${HAND}" font-style="italic" font-size="${size}" letter-spacing="${R(size / 9)}" text-anchor="middle" dominant-baseline="central" fill="${INK}" stroke="${PAPER}" stroke-width="${R(size / 4)}" stroke-linejoin="round" paint-order="stroke">${esc(l.name)}</text>`,
      );
    } else small(l.name, l.x, l.y, 54 * k, 96 * k, 12 + (l.kind === 'port' ? 26 : 12) * k, l.size === 'small' ? 11 : l.size === 'large' ? 15 : 13);
  }

  out.push(`</g>`);
  // The age of the sheet over all of it, then its frame, its title and its compass.
  out.push(
    `<rect width="${W}" height="${H}" filter="url(#w-stain)" opacity="0.55"/><rect width="${W}" height="${H}" filter="url(#w-grain)" opacity="0.5"/><rect width="${W}" height="${H}" fill="url(#w-burn)"/>`,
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
  {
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

  const width = Math.max(400, Math.min(8000, Math.round(o.px)));
  const height = Math.round((width * H) / W);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${width}" height="${height}">${out.join('')}</svg>`, width, height };
}
