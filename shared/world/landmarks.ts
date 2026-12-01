/**
 * Landmarks for a world map (1.1.3): the single places a map is remembered by, each drawn in the engraving's own manner
 * and put where the GM puts it. Each is drawn about the place it stands, its foot at (0, 0), and is some 70 to 110 high.
 */
import type { LandmarkKind } from './model.js';

const INK = '#3a2d20';
const PAPER = '#f3d9b5';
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
    // The crown: lobes from the back of it forward, each a round of leaf with its shade on the side away from the light.
    const lobes: [number, number, number][] = [
      [-2, -98, 21],
      [-30, -90, 19],
      [26, -92, 19],
      [-50, -70, 17],
      [48, -72, 17],
      [-14, -80, 19],
      [14, -78, 19],
      [-36, -62, 17],
      [36, -60, 17],
      [-58, -50, 13],
      [58, -50, 12],
      [-8, -60, 17],
      [18, -56, 15],
      [-26, -46, 13],
    ];
    // Drawn twice: first every lobe with a heavy line, then every lobe again with none, so that only the outline of
    // the whole crown is left; then the shade within it.
    const tone = (x: number, i: number) => (x > 4 || i % 3 === 0 ? '#cdb47f' : '#dcc592');
    const crown =
      lobes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dcc592" ${pen} stroke-width="3.4"/>`).join('') +
      lobes.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tone(x, i)}"/>`).join('') +
      lobes
        .map(([x, y, r]) =>
          line(
            `M${x - r * 0.55} ${y - r * 0.1}q${r * 0.3} ${r * 0.36} ${r * 0.66} ${r * 0.12}M${x + r * 0.15} ${y + r * 0.34}q${r * 0.3} ${r * 0.22} ${r * 0.54} -${r * 0.08}M${x + r * 0.5} ${y - r * 0.55}q${r * 0.3} ${r * 0.4} ${r * 0.12} ${r * 0.82}`,
            1,
            0.62,
          ),
        )
        .join('');
    return (
      ground(50) +
      // Roots spread on the ground, the trunk, and the boughs it parts into.
      shape('M-13 0q-14 2 -30 10q14 -1 24 -2q-4 6 -6 10q10 -8 18 -10q4 4 6 10q2 -6 8 -10q8 2 18 10q-2 -6 -6 -10q12 1 26 4q-16 -10 -32 -12q-6 -20 -2 -40l-22 0q4 22 -2 40Z', '#cfb383', 1.6) +
      shape('M-12 -38q-6 -10 -24 -22l6 -6q14 8 22 20ZM-4 -40q0 -14 -2 -30l10 0q0 16 2 30ZM10 -38q8 -12 24 -20l6 6q-14 8 -22 20Z', '#cfb383', 1.5) +
      line('M-4 -34q2 16 -2 30M4 -36q0 18 6 34M-9 -22q-1 10 -4 18', 1, 0.6) +
      hatch(3, -36, -4, 3, 3.2) +
      crown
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
  /** A battlefield: blades and spears left standing in the ground, a torn banner, a shield. */
  battlefield: () =>
    ground(56) +
    line('M-50 2q6 -6 14 -2M24 4q8 -6 16 -2M-12 6q8 -5 14 0', 1.1, 0.6) +
    line('M-34 0l10 -54M-37 -44l16 3M-6 2l-14 -46M-27 -36l14 -5', 2.2, 1) +
    line('M-23 -56l-2 8M-21 -46l-3 -9', 1.4, 0.9) +
    line('M34 0l10 -72M48 -2l-16 -60M56 0l4 -44', 1.5, 1) +
    shape('M44 -72l-3 -12l7 10ZM32 -62l-6 -10l9 7ZM60 -44l-1 -11l5 9Z', '#b79b6c', 1.1) +
    line('M8 2V-84', 1.8, 1) +
    shape('M8 -84q14 6 26 0q-4 8 2 14q-8 2 -10 10q-8 -6 -18 -2Z', '#dcc592', 1.4) +
    line('M14 -76q8 3 14 0M13 -68q6 2 10 0', 0.9, 0.6) +
    shape('M-56 -2q0 -20 12 -24q12 4 12 24q-12 8 -24 0Z', '#cfb383', 1.4) +
    line('M-44 -24v24M-54 -12h20', 1, 0.7) +
    `<circle cx="-44" cy="-12" r="3" fill="${INK}"/>`,
  /** A rift: the ground split open, dark within, and something rising from it. */
  rift: () =>
    `<g transform="translate(0 -14) scale(1 1.7)">` +
    `<path d="M-64 -4l14 -8l10 4l12 -12l10 6l14 -10l8 8l14 -6l12 8l14 -2l-12 12l-12 -2l-10 10l-12 -6l-12 12l-10 -8l-14 8l-8 -8l-14 4Z" fill="none" stroke="#d9c9a4" stroke-width="5" stroke-linejoin="round" opacity="0.75"/>` +
    shape('M-64 -4l14 -8l10 4l12 -12l10 6l14 -10l8 8l14 -6l12 8l14 -2l-12 12l-12 -2l-10 10l-12 -6l-12 12l-10 -8l-14 8l-8 -8l-14 4Z', '#2b2520', 1.4) +
    line('M-56 -4l10 -5l8 4l10 -10l10 6l12 -8l8 7l12 -5l10 6', 1, 0.45) +
    `</g>` +
    line('M-70 4l10 2M-44 22l8 3M-12 28l10 2M24 20l10 4M52 2l12 2M-60 -36l8 -3M-28 -50l8 -2M10 -54l10 0M42 -40l10 -3M-66 -16l6 -1M62 -18l8 -1', 1.1, 0.6) +
    `<path d="M-22 -20q-8 -18 2 -30q8 -12 0 -26M4 -16q8 -16 -2 -30q-8 -14 4 -32M26 -22q-6 -14 4 -24q6 -8 0 -18" stroke="${LIT}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.9"/>` +
    line('M-22 -20q-8 -18 2 -30q8 -12 0 -26M4 -16q8 -16 -2 -30q-8 -14 4 -32M26 -22q-6 -14 4 -24q6 -8 0 -18', 0.8, 0.5),
  /** A great gate: an arch standing alone on its steps, with light in it. */
  gate: () =>
    ground(52) +
    shape('M-44 0h88v-6h-8v-6h-72v6h-8Z', '#cfb383') +
    `<path d="M-20 -12v-46a20 20 0 0 1 40 0v46Z" fill="${LIT}"/>` +
    line('M0 -76V-14M-12 -72l4 58M12 -72l-4 58M-18 -60l8 46M18 -60l-8 46', 0.9, 0.35) +
    shape('M-34 -12v-50a34 34 0 0 1 68 0v50h-14v-46a20 20 0 0 0 -40 0v46Z') +
    shape('M-38 -62h18v-6h-18ZM20 -62h18v-6h-18Z', '#dcc592', 1.3) +
    shape('M-6 -100h12l3 10h-18Z', '#dcc592', 1.3) +
    line('M-33 -74l12 6M-26 -86l10 8M-14 -94l6 10M33 -74l-12 6M26 -86l-10 8M14 -94l-6 10', 0.9, 0.6) +
    hatch(24, -58, -14, 3, 3),
  /** A tomb: a barrow with its stone door, and markers leaning in the grass before it. */
  tomb: () =>
    ground(56) +
    shape('M-52 0q8 -34 30 -42q22 -10 44 0q22 8 30 42Z', '#d2b684') +
    line('M-36 -12q6 -14 18 -20M34 -14q-4 -10 -12 -16M-10 -40q10 -4 20 0', 1, 0.55) +
    shape('M-18 0v-30h36v30Z', '#dcc592') +
    shape('M-24 -30h48v-8h-48Z') +
    `<path d="M-9 0v-20h18v20Z" fill="${INK}"/>` +
    line('M-18 -12h9M9 -12h9M-18 -22h36', 0.9, 0.6) +
    shape('M-46 6v-14a5 5 0 0 1 10 0v14ZM38 8l-2 -15a5 5 0 0 1 10 -2l2 16ZM-66 4l1 -11a4 4 0 0 1 8 0l1 11Z', '#cfb383', 1.2) +
    line('M-41 -6v8M-44 -2h6M42 -6l1 8', 0.9, 0.7) +
    hatch(26, -26, -2, 5, 4, 3),
  /** A vault door: a round door of rings and glyphs, sealed, set in the living rock. */
  vault: () =>
    ground(56) +
    shape('M-56 0l6 -30l12 -10l6 -22l16 -10l14 4l12 -8l14 10l8 22l12 12l8 32Z', '#cfb383') +
    line('M-44 -24l10 -6M-34 -52l10 2M30 -58l8 10M44 -30l6 12M-6 -74l10 2', 1, 0.6) +
    `<circle cx="0" cy="-30" r="27" fill="#dcc592" ${pen} stroke-width="1.7"/><circle cx="0" cy="-30" r="20" fill="${PAPER}" ${pen} stroke-width="1.2"/><circle cx="0" cy="-30" r="8" fill="${INK}"/>` +
    line('M0 -50v12M0 -22v12M-20 -30h12M8 -30h12M-14 -44l8 8M6 -24l8 8M14 -44l-8 8M-6 -24l-8 8', 1.2, 0.85) +
    line('M-25 -40l4 2M-27 -30h4M-25 -20l4 -2M25 -40l-4 2M27 -30h-4M25 -20l-4 -2M-10 -55l2 4M10 -55l-2 4M-10 -5l2 -4M10 -5l-2 -4', 1.1, 0.8) +
    hatch(36, -24, -2, 4, 4, 2),
  /** A great skeleton: the ribs of a behemoth standing out of the ground, and its skull. */
  skeleton: () =>
    ground(60) +
    line('M-40 -14q30 -10 86 6', 3.4, 1) +
    `<path d="M-30 -16q-10 -40 6 -58M-16 -19q-8 -44 10 -64M-2 -20q-6 -44 12 -62M12 -19q-4 -38 12 -54M26 -16q-2 -30 10 -42M38 -12q0 -20 8 -28" stroke="${INK}" stroke-width="5.4" stroke-linecap="round" fill="none"/>` +
    `<path d="M-30 -16q-10 -40 6 -58M-16 -19q-8 -44 10 -64M-2 -20q-6 -44 12 -62M12 -19q-4 -38 12 -54M26 -16q-2 -30 10 -42M38 -12q0 -20 8 -28" stroke="${LIT}" stroke-width="2.8" stroke-linecap="round" fill="none"/>` +
    line('M-34 -6l-4 8M-20 -9l-3 10M-6 -10l-2 11M8 -9l-1 10M22 -6l0 8', 2, 0.8) +
    shape('M-66 -2q-4 -16 8 -24q12 -6 22 2q6 6 4 14l-8 2l2 8l-10 -2q-12 6 -18 0Z', LIT, 1.6) +
    `<circle cx="-50" cy="-14" r="4" fill="${INK}"/>` +
    line('M-58 -2v5M-52 -1v5M-46 0v4M-64 -22q-8 -10 -2 -18M-44 -26q2 -10 10 -12', 1.3, 0.9),
  /** A cathedral: a nave with its great window, and a spire on each side. */
  temple: () =>
    ground(54) +
    shape('M-24 0v-44l24 -22l24 22v44Z') +
    shape('M-40 0v-66h16v66ZM24 0v-66h16v66Z') +
    shape('M-42 -66l10 -34l10 34ZM22 -66l10 -34l10 34Z', '#b79b6c') +
    line('M-32 -100v-9M-36 -105h8M32 -100v-9M28 -105h8M0 -66v-10M-4 -72h8', 1.4, 1) +
    `<circle cx="0" cy="-40" r="9" fill="${LIT}" ${pen} stroke-width="1.3"/>` +
    line('M0 -49v18M-9 -40h18M-6 -46l12 12M6 -46l-12 12', 0.8, 0.7) +
    `<path d="M-7 0v-14a7 7 0 0 1 14 0v14Z" fill="${INK}"/>` +
    line('M-32 -54v10M-32 -34v10M32 -54v10M32 -34v10', 1.8, 0.9) +
    line('M-18 -26v12M18 -26v12', 1.6, 0.8) +
    hatch(31, -62, -2, 3, 2.5) +
    hatch(12, -42, -2, 4, 3, -1) +
    hatch(-31, -62, -2, 2, 2.5),
  /** A sunken city: towers and domes standing out of the water, and the swell about them. */
  sunken: () =>
    `<g opacity="0.95">` +
    shape('M-40 0v-22a10 10 0 0 1 20 0v22Z', '#cfb383') +
    shape('M-14 0v-52l8 -12l8 12v52Z') +
    shape('M8 0v-18l-4 -4l14 -12l14 12l-4 4v18Z', '#dcc592') +
    shape('M36 0v-34h10v34ZM34 -34h14v-5h-14Z', '#cfb383') +
    line('M-30 -32v-8M-6 -64v-9M-8 -40v10M-3 -30v10M14 -10v6M22 -10v6M41 -26v8', 1.4, 0.9) +
    hatch(-2, -50, -2, 2, 2.5) +
    hatch(-26, -20, -2, 2, 2.5) +
    `</g>` +
    `<path d="M-58 0q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0M-48 10q8 -6 16 0t16 0t16 0t16 0t16 0t16 0M-30 20q8 -5 16 0t16 0t16 0t16 0" stroke="#d9c9a4" stroke-width="1.8" stroke-linecap="round" fill="none"/>` +
    line('M-58 0q8 -7 16 0t16 0t16 0t16 0t16 0t16 0t16 0', 0.8, 0.5),
  /** Sea stacks: a ring of black rocks standing out of the water, bowed like figures at prayer. */
  stacks: () =>
    shape('M-52 4q-4 -26 4 -40q6 -8 12 -2q4 8 0 18q4 12 2 24ZM-22 -6q-6 -22 2 -36q6 -8 10 0q2 8 -2 14q4 10 2 22Z', '#8f7b5e') +
    shape('M10 -8q-4 -20 2 -32q6 -6 10 0q2 8 -2 12q4 10 2 20ZM34 2q-2 -26 8 -38q8 -4 10 4q0 8 -6 14q6 10 4 20Z', '#8f7b5e') +
    shape('M-12 12q-8 -30 2 -50q8 -12 16 -2q4 10 -4 20q8 14 6 32Z', '#75644c') +
    line('M-46 -28q4 -4 8 0M-18 -34q4 -4 6 0M14 -32q4 -4 6 0M40 -28q4 -4 8 0M-6 -34q6 -6 10 0', 1, 0.6) +
    `<path d="M-62 6q6 -5 12 0t12 0M-28 -4q6 -5 12 0M6 -6q6 -5 12 0t10 0M28 6q6 -5 12 0t12 0M-22 14q6 -5 12 0t12 0t12 0M-60 16q5 -4 10 0M44 14q5 -4 10 0" stroke="#d9c9a4" stroke-width="1.7" stroke-linecap="round" fill="none"/>`,
  /** A dead wood: bare trees, and mist lying among them. */
  deadwood: () => {
    const tree = (x: number, h: number) =>
      `M${x} 0q-2 ${-h * 0.5} 2 ${-h}M${x} ${-h * 0.45}q-8 -6 -12 -18M${x - 8} ${-h * 0.6}l-6 -2M${x + 1} ${-h * 0.6}q8 -6 10 -18M${x + 8} ${-h * 0.75}l7 -1M${x + 1} ${-h * 0.8}q-6 -6 -6 -14M${x + 2} ${-h}l5 -9M${x + 2} ${-h}l-3 -10`;
    return (
      ground(56) +
      line(tree(-36, 62) + tree(-8, 86) + tree(22, 70) + tree(46, 50), 2.1, 1) +
      line('M-40 0q4 -3 8 0M-12 0q4 -3 8 0M18 0q4 -3 8 0', 1.4, 0.8) +
      `<path d="M-62 -16q10 -6 20 0t20 0t20 0M-30 -30q10 -6 20 0t20 0t20 0t16 0M-56 -4q10 -5 20 0t20 0t20 0t20 0t18 0" stroke="${LIT}" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.8"/>` +
      line('M-62 -16q10 -6 20 0t20 0t20 0M-30 -30q10 -6 20 0t20 0t20 0t16 0M-56 -4q10 -5 20 0t20 0t20 0t20 0t18 0', 0.8, 0.45)
    );
  },
  /** A forge: an anvil on its block, the hammer laid on it, and the fire behind. */
  forge: () =>
    ground(50) +
    shape('M-6 -44q-14 -12 -6 -30q4 10 10 8q-2 -14 8 -24q0 14 8 18q4 -6 2 -14q14 14 4 34q-4 10 -16 10q-8 0 -10 -2Z', LIT, 1.4) +
    line('M2 -50q-4 -10 2 -18M10 -48q4 -8 0 -14', 1, 0.6) +
    shape('M-22 0l4 -18h36l4 18Z', '#cfb383') +
    shape('M-40 -40h62q8 0 12 8h-20q-6 6 -6 14h-34q0 -8 -6 -14q-6 0 -8 -8Z', '#b79b6c', 1.7) +
    line('M-30 -34h44M-18 -22h24', 0.9, 0.6) +
    line('M-30 -46l42 -12', 3, 1) +
    shape('M8 -64l12 -4l4 12l-12 4Z', '#6b5a44', 1.3) +
    line('M-44 -58l-4 -6M-36 -66l-2 -8M36 -52l6 -6M30 -70l4 -8M-22 -74l-4 -6', 1.2, 0.7) +
    hatch(8, -16, -2, 3, 3.5),
  /** A lone house: a cottage with smoke from its chimney, and a fence about it. */
  house: () =>
    ground(48) +
    shape('M-24 0v-26h48v26Z') +
    shape('M-30 -26l12 -22h40l12 22Z', '#b79b6c') +
    shape('M10 -40v-16h9v16Z', '#dcc592', 1.3) +
    `<path d="M-5 0v-13a5 5 0 0 1 10 0v13Z" fill="${INK}"/>` +
    line('M-16 -18h6v6h-6ZM10 -18h6v6h-6Z', 1.3, 0.9) +
    line('M-24 -36h44M-21 -42h40M-14 -48l-6 22M-2 -48l-3 22M10 -48l0 22', 0.8, 0.5) +
    `<path d="M14 -58q-8 -8 0 -16q8 -8 -2 -18q-6 -8 4 -14" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.6"/>` +
    line('M-46 2v-12M-38 2v-12M-30 2v-12M30 2v-12M38 2v-12M46 2v-12M-48 -7h20M28 -7h20', 1.3, 0.85) +
    hatch(15, -22, -2, 3, 3),
  /** The country a piece at a time, drawn by lines: seen only if the engravings are not to be had. */
  mountain: () => shape('M-44 2L-8 -62L6 -40L16 -52L46 2Z') + hatch(2, -40, -4, 6, 6, 5) + ground(48),
  range: () => shape('M-80 2L-52 -44L-34 -18L-8 -62L14 -24L40 -50L80 2Z') + hatch(-2, -44, -4, 5, 6, 6) + hatch(46, -36, -4, 4, 6, 6) + ground(84),
  hill: () => shape('M-36 2Q0 -34 36 2Z') + hatch(8, -12, -1, 4, 6, 2) + ground(40),
  wood: () => [-22, 0, 22].map((x) => line(`M${x} 2v-12`, 1.4, 0.9) + shape(`M${x - 14} -14a14 13 0 1 1 28 0a14 13 0 1 1 -28 0Z`)).join('') + ground(40),
  pinewood: () => [-20, 0, 20].map((x) => shape(`M${x} -44l12 22h-6l10 22h-32l10 -22h-6Z`)).join('') + ground(38),
  grove: () => [-12, 12].map((x) => line(`M${x} 2v-10`, 1.3, 0.9) + shape(`M${x - 11} -11a11 10 0 1 1 22 0a11 10 0 1 1 -22 0Z`)).join('') + ground(28),
  onetree: () => line('M0 2v-12', 1.4, 0.9) + shape('M-13 -14a13 12 0 1 1 26 0a13 12 0 1 1 -26 0Z') + ground(18),
  ship: () => shape('M-24 -4q24 12 48 -1l-6 12h-36Z', '#cdb98f') + line('M0 -4V-46M-14 -6V-30M12 -5V-34', 1.3, 0.9) + shape('M0 -44q18 9 0 26q-13 -12 0 -26Z', LIT),
  /** A name alone: nothing is drawn; its lettering is the whole of it. */
  /** A great place is a picture and has no drawing by lines: without the engravings it is a castle, drawn larger. */
  wonder: (): string => `<g transform="scale(1.3)">${DRAWN.castle()}</g>`,
  name: () => '',
};

/** A landmark drawn where it stands. */
export function drawLandmark(kind: LandmarkKind, x: number, y: number, scale = 1): string {
  return `<g transform="translate(${Math.round(x)} ${Math.round(y)})${scale === 1 ? '' : ` scale(${scale})`}">${DRAWN[kind]()}</g>`;
}
