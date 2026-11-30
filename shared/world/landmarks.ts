/**
 * Landmarks for a world map (1.1.3): the single places a map is remembered by, each drawn in the engraving's own manner
 * and put where the GM puts it. Each is drawn about the place it stands, its foot at (0, 0), and is some 70 to 110 high.
 */
import type { LandmarkKind } from './model.js';

const INK = '#3a2d20';
const PAPER = '#e9d3a7';
const SHADE = '#bfa377';
const LIT = '#f1e0b8';
const pen = `stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"`;
const line = (d: string, w = 1.1, o = 0.8) => `<path d="${d}" ${pen} stroke-width="${w}" fill="none" opacity="${o}"/>`;
const shape = (d: string, fill = PAPER, w = 1.5) => `<path d="${d}" fill="${fill}" ${pen} stroke-width="${w}"/>`;
/** Strokes down a shaded side, from (x, y0) to (x, y1), every `gap` across `n` times. */
const hatch = (x: number, y0: number, y1: number, n: number, gap: number, lean = 0) => {
  let d = '';
  for (let i = 0; i < n; i++) d += `M${x + i * gap} ${y0 + i * lean}V${y1}`;
  return line(d, 1, 0.7);
};
const ground = (w: number) => line(`M${-w} 2q${w * 0.5} 5 ${w} 1t${w} -1`, 1.2, 0.6);

const DRAWN: Record<LandmarkKind, () => string> = {
  /** A tree far greater than any wood's: a trunk with its roots spread, and a crown in three tiers. */
  tree: () => {
    const crown = 'M-46 -50q-16 -12 -4 -28q-8 -20 14 -26q4 -18 26 -14q14 -14 32 -2q20 -6 28 12q20 4 12 26q14 14 -2 30q-6 14 -26 10q-10 12 -28 4q-14 10 -30 0q-18 2 -22 -12Z';
    return (
      ground(46) +
      shape('M-11 0q6 -22 2 -50h20q-4 28 4 50q10 2 20 8q-16 -2 -24 0q-6 4 -12 0q-10 -2 -24 2q8 -8 14 -10Z', '#d2b684') +
      hatch(4, -46, -6, 3, 3.5) +
      shape(crown, '#dcc592', 1.7) +
      line(
        'M-30 -72q8 8 20 2M-6 -98q10 6 22 0M22 -76q10 6 20 -2M-20 -52q10 6 22 0M10 -54q12 6 22 -4M-38 -60q4 6 10 6M34 -94q6 4 12 0M-22 -90q6 6 14 2M2 -76q8 6 16 0M-44 -74q4 4 8 2M40 -58q6 2 10 -4',
        1.1,
        0.75,
      ) +
      line('M34 -110q22 12 16 36M50 -70q10 14 -4 28M24 -44q14 6 24 -6M44 -100q8 10 4 22M38 -64q4 8 -2 16', 1, 0.6)
    );
  },
  /** An arena: an oval of two tiers of arches round a floor of sand. */
  arena: () => {
    let arches = '';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI - ((i + 0.5) / 9) * Math.PI;
      const [x, y] = [Math.cos(a) * 44, Math.sin(a) * 15];
      arches += `M${(x - 3).toFixed(1)} ${(y - 6).toFixed(1)}v-5a3 3 0 0 1 6 0v5M${(x - 3).toFixed(1)} ${(y - 20).toFixed(1)}v-4a3 3 0 0 1 6 0v4`;
    }
    return (
      ground(56) +
      shape('M-50 -30a50 17 0 0 1 100 0v26a50 17 0 0 1 -100 0Z', '#dcc592') +
      shape('M-50 -30a50 17 0 0 0 100 0a50 17 0 0 0 -100 0Z', SHADE) +
      shape('M-36 -30a36 11 0 0 0 72 0a36 11 0 0 0 -72 0Z', LIT, 1.2) +
      line('M-50 -17a50 17 0 0 0 100 0', 1.2, 0.8) +
      line(arches, 1.1, 0.85) +
      line('M-43 -34a43 14 0 0 1 86 0', 0.9, 0.6) +
      hatch(30, -22, 4, 5, 4, 1.5)
    );
  },
  /** An isle that hangs in the air: rock that narrows to a point beneath, green on top, and its shadow on the ground. */
  isle: () =>
    `<ellipse cx="0" cy="2" rx="34" ry="7" fill="${INK}" opacity="0.22"/>` +
    line('M-58 -30q8 -6 16 0q8 -6 14 0M40 -22q8 -6 16 0q6 -4 12 0M-70 -52q6 -4 12 0', 1.2, 0.55) +
    shape('M-46 -74q4 10 12 22q2 12 12 20q4 12 14 22q4 -14 14 -22q12 -6 14 -20q10 -8 14 -22Z', '#cfb383') +
    line('M-28 -70q4 14 12 24M-8 -72q0 20 8 34M12 -72q-2 16 4 26M30 -72q-4 10 -8 18M-18 -44q8 8 14 22M14 -40q-4 10 -8 18', 1, 0.7) +
    shape('M-48 -74q22 -12 46 -8q26 -6 50 8q-24 8 -48 6q-24 2 -48 -6Z', '#dcc592') +
    shape('M-20 -80l6 -16l6 16ZM-34 -76l5 -12l5 12Z', '#b79b6c', 1.2) +
    shape('M8 -80v-18l7 -9l7 9v18Z') +
    line('M15 -107v-9l8 3l-8 3', 1.2, 1) +
    line('M17 -96v10M19.5 -94v8', 0.9, 0.7),
  /** Ruins: columns standing and broken, an arch that has lost its fellow, and fallen stone. */
  ruins: () =>
    ground(52) +
    shape('M-44 0v-40h9v40ZM-46 -40h13v-5h-13Z') +
    shape('M-24 0v-22l4 -5l5 3v24Z') +
    shape('M-4 0v-58h10v58ZM-7 -58h16v-6h-16ZM26 0v-58h10v58ZM23 -58h16v-6h-16Z') +
    shape('M-7 -64h46v-9l-10 -2l-6 4l-12 -5l-18 3Z', '#dcc592') +
    line('M6 -58a10 12 0 0 1 20 0', 1.4, 1) +
    hatch(1.5, -54, -3, 2, 3) +
    hatch(31.5, -54, -3, 2, 3) +
    hatch(-39, -37, -3, 2, 2.5) +
    shape('M42 0l4 -10l12 -2l6 12ZM-62 0l3 -7l10 -1l4 8ZM8 0l2 -6l9 0l3 6Z', '#cfb383', 1.2) +
    line('M-44 -24h9M-4 -30h10M-4 -44h10M26 -22h10M26 -40h10', 0.9, 0.55),
  /** A tower alone: tall, on a rock, with a pointed roof and a flag. */
  tower: () =>
    ground(40) +
    shape('M-30 0q6 -14 16 -16q8 -8 18 -2q14 0 26 18Z', '#cfb383') +
    line('M-16 -6q8 -6 14 0M8 -8q8 -2 12 6', 1, 0.6) +
    shape('M-9 -14l2 -62h14l2 62Z') +
    shape('M-13 -76h26v-9h-5v4h-5v-4h-6v4h-5v-4h-5Z', '#dcc592') +
    shape('M-10 -85l10 -24l10 24Z', '#b79b6c') +
    line('M0 -109v-12l11 4l-11 4', 1.3, 1) +
    line('M-2 -62v8M-2 -40v8M3 -52v7', 1.6, 0.9) +
    hatch(2.5, -74, -16, 2, 3),
  /** A port: a quay with its houses, two piers out into the water, and a ship lying off. */
  port: () =>
    shape('M-56 -8h76v8h-76Z', '#cfb383') +
    line('M-46 -8v8M-34 -8v8M-22 -8v8M-10 -8v8M2 -8v8M12 -8v8', 0.9, 0.6) +
    shape('M-52 -8v-16l9 -9l9 9v16ZM-32 -8v-22l8 -8l8 8v22ZM-14 -8v-14l9 -8l9 8v14Z') +
    shape('M6 -8v-30h8v30ZM3 -38h14v-5h-14Z', '#dcc592') +
    line('M10 -43v-9l8 3l-8 3', 1.2, 1) +
    hatch(-38, -22, -9, 2, 2.5) +
    hatch(-20, -28, -9, 2, 2.5) +
    hatch(-1, -20, -9, 2, 2.5) +
    shape('M-46 0h8v18h-8ZM-14 0h8v24h-8Z', '#cfb383', 1.3) +
    line('M-46 6h8M-46 12h8M-14 6h8M-14 12h8M-14 18h8', 0.9, 0.6) +
    `<g ${pen} stroke-width="1.3"><path d="M32 12q16 9 34 -1l-4 10h-26Z" fill="#cdb98f"/><path d="M48 12V-20M40 10V-8M57 11V-12" fill="none"/><path d="M48 -18q12 6 2 22ZM40 -6q8 4 1 14ZM57 -10q8 4 1 16Z" fill="${LIT}"/></g>`,
  /** A castle on its mound: a keep between two towers, the wall between them, and a gate. */
  castle: () =>
    ground(56) +
    shape('M-56 0q14 -20 34 -22h46q22 2 34 22Z', '#cfb383') +
    line('M-36 -8q10 -8 22 -8M22 -16q12 0 22 10', 1, 0.6) +
    shape('M-12 -22v-50h-3v-8h6v4h5v-4h8v4h5v-4h6v8h-3v50Z') +
    shape('M-9 -80l9 -18l9 18Z', '#b79b6c') +
    line('M0 -98v-11l10 4l-10 4', 1.3, 1) +
    shape('M-40 -20v-34h-3v-7h5v3h4v-3h6v3h4v-3h5v7h-3v34ZM23 -20v-34h-3v-7h5v3h4v-3h6v3h4v-3h5v7h-3v34Z') +
    shape('M-23 -18v-20h3v-4h4v4h5v-4h4v4h14v-4h4v4h5v-4h4v4h3v20Z', '#dcc592') +
    `<path d="M-5 -18v-9a5 5 0 0 1 10 0v9Z" fill="${INK}"/>` +
    line('M-31 -46v7M32 -46v7M0 -66v8M-5 -54v6M5 -54v6', 1.6, 0.9) +
    hatch(4, -70, -40, 2, 3) +
    hatch(34, -52, -22, 2, 3) +
    hatch(-29, -52, -22, 2, 3),
  /** Standing stones: a ring of them, and two with a third laid across. */
  stones: () =>
    ground(54) +
    `<ellipse cx="0" cy="-6" rx="46" ry="12" fill="none" ${pen} stroke-width="0.9" stroke-dasharray="2 5" opacity="0.6"/>` +
    shape('M-40 -12l2 -22l7 -3l3 25ZM-22 -17l1 -18l6 -2l3 20ZM16 -17l2 -20l6 1l2 19ZM32 -12l1 -20l8 -1l2 21Z', '#cfb383') +
    shape('M-12 4l2 -40l9 -2l2 42ZM10 4l1 -40l9 2l2 38Z') +
    shape('M-16 -38l2 -9l38 2l1 9Z', '#dcc592') +
    shape('M-48 6l3 -24l8 -2l3 26ZM36 8l2 -24l9 -1l2 25Z') +
    hatch(-4, -34, 2, 1, 0) +
    hatch(17, -34, 2, 1, 0) +
    hatch(-39, -14, 4, 1, 0) +
    hatch(44, -13, 6, 1, 0),
  /** A lighthouse on its rock, its lantern lit. */
  lighthouse: () =>
    shape('M-34 4q4 -14 14 -16q10 -8 20 -2q16 0 30 18Z', '#cfb383') +
    line('M-18 -4q8 -6 14 0M10 -6q8 -2 12 6M-44 8q6 -4 12 0M34 10q6 -4 12 0', 1, 0.6) +
    shape('M-11 -12l4 -56h14l4 56Z') +
    line('M-9.5 -32h19M-8 -50h16', 5, 0.35) +
    shape('M-11 -68h22v-4h-22ZM-7 -72v-12h14v12Z', LIT) +
    shape('M-9 -84l9 -11l9 11Z', '#b79b6c') +
    line('M-2 -72v-12M3 -72v-12', 0.9, 0.7) +
    `<path d="M-14 -80l-22 -8M-14 -76l-24 2M14 -80l22 -8M14 -76l24 2" stroke="#d9c9a4" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.8"/>` +
    hatch(3, -66, -14, 2, 3.5) +
    `<path d="M-2 -12v-8a2.5 2.5 0 0 1 5 0v8Z" fill="${INK}"/>`,
  /** A mountain that burns: a cone with its crown broken open, and smoke standing over it. */
  volcano: () =>
    ground(60) +
    shape('M-62 0l14 -18l8 -4l12 -26l8 -6l6 -16h28l6 14l10 8l8 22l10 6l14 20Z', '#d2b684') +
    shape('M-14 -70q14 8 28 0q-2 8 -14 9q-10 0 -14 -9Z', INK, 1) +
    line('M-6 -62q-4 16 -14 22M2 -61q0 18 6 30M10 -62q8 14 6 26M-22 -40q-6 14 -16 22M12 -30q6 12 4 22', 1.2, 0.8) +
    line('M18 -56l14 44M24 -50l14 40M14 -40l10 32M30 -32l10 24M36 -22l6 16', 1, 0.6) +
    `<path d="M-8 -72q-12 -10 -2 -20q-10 -12 4 -20q2 -12 16 -8q12 -8 20 4q14 0 10 14q10 8 -2 16q-4 10 -16 6q-8 8 -18 2q-8 2 -12 6Z" fill="${LIT}" ${pen} stroke-width="1.3" opacity="0.92"/>` +
    line('M0 -84q8 4 14 -2M10 -100q8 4 14 -2M-4 -98q4 4 8 2', 1, 0.6),
};

/** A landmark drawn where it stands. */
export function drawLandmark(kind: LandmarkKind, x: number, y: number): string {
  return `<g transform="translate(${Math.round(x)} ${Math.round(y)})">${DRAWN[kind]()}</g>`;
}
