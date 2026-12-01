/**
 * Shores, sea and chasms given relief (1.1.10): a shore that is cliff where high ground meets the sea or the cliff's
 * brush has been, with its face drawn and rocks off it; water ruled as a hand rules it; and a chasm whose wall is as
 * deep as the chasm is wide.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRUSHES, NEW_WORLD, OROS_WORLD, SHEET, brushed, cleared, drawWorld, makeWorld, onLand, paint, soundChanges, type Pt, type WorldArt } from '../shared/world/index.js';

const dir = path.resolve(__dirname, '../client/src/assets/world');
const sizes = JSON.parse(fs.readFileSync(path.join(dir, 'stamps.json'), 'utf8')) as Record<string, { file: string; w: number; h: number }[]>;
const ART = Object.fromEntries(
  Object.entries(sizes).map(([kind, list]) => [kind, list.map((s) => ({ src: `data:image/png;base64,${fs.readFileSync(path.join(dir, s.file)).toString('base64')}`, w: s.w, h: s.h }))]),
) as WorldArt;
const bare = (svg: string) => svg.replace(/href="data:[^"]*"/g, 'href=""');
const land = cleared(NEW_WORLD);
const plain = makeWorld(land);
/** A place on the shore of the bare land: land, with sea a little way south of it. */
const shore = ((): Pt => {
  for (let y = 300; y < 900; y += 8) for (let x = 300; x < 1700; x += 8) if (onLand(plain, x, y) && onLand(plain, x, y - 30) && !onLand(plain, x, y + 14) && !onLand(plain, x, y + 60)) return [x, y];
  throw new Error('no such shore');
})();
/** A place well inland. */
const inland = ((): Pt => {
  for (let y = 300; y < 850; y += 25) for (let x = 300; x < 1700; x += 25) if ([0, 190, -190].every((d) => onLand(plain, x + d, y) && onLand(plain, x, y + d))) return [x, y];
  throw new Error('no such place');
})();

describe('the shores of a world map (1.1.10)', () => {
  it('makes a shore a cliff where the cliff’s brush has been, with rocks off it; and Lowland takes it away', () => {
    expect(BRUSHES).toContain('cliff');
    // A land swept bare has no heights, and so no cliffs of its own; and few rocks off its shores.
    expect(plain.cliffs).toEqual([]);
    const s = paint(land, brushed([shore], 60, 'cliff'));
    expect(soundChanges(s.changes)).toEqual(s.changes);
    const map = makeWorld(s);
    expect(map.cliffs.length).toBeGreaterThan(3);
    // Every place of the cliff is on the shore, by the brush: land, with the sea beside it.
    for (const [x, y, r] of map.cliffs) {
      expect(Math.hypot(x - shore[0], y - shore[1]), `cliff at ${x},${y}`).toBeLessThan(75);
      expect(onLand(map, x, y) || onLand(map, x - 6, y) || onLand(map, x + 6, y) || onLand(map, x, y - 6)).toBe(true);
      expect([8, -8, 16, -16].some((d) => !onLand(map, x + d, y) || !onLand(map, x, y + d))).toBe(true);
      expect(r).toBeGreaterThan(8);
    }
    // The land is the same land: a cliff is how the shore is drawn, not where it is.
    expect(map.coast).toEqual(plain.coast);
    // Rocks lie thick under it, in the water, and the sheet has more of them than it had.
    const near = (p: Pt) => Math.hypot(p[0] - shore[0], p[1] - shore[1]) < 150;
    expect(map.skerries.filter(near).length).toBeGreaterThan(plain.skerries.filter(near).length);
    for (const [x, y] of map.skerries) expect(onLand(map, x, y), `a rock at ${x},${y}`).toBe(false);
    expect(map.skerries.length).toBeLessThanOrEqual(160);
    // No two lie on one another, and none under the sea's name.
    for (let a = 0; a < map.skerries.length; a++)
      for (let b = a + 1; b < map.skerries.length; b++) expect(Math.hypot(map.skerries[a][0] - map.skerries[b][0], map.skerries[a][1] - map.skerries[b][1])).toBeGreaterThanOrEqual(23);
    // Lowland over it, and it is a plain shore again.
    expect(makeWorld(paint(s, brushed([shore], 80, 'low'))).cliffs).toEqual([]);
    // The same every time.
    expect(makeWorld(s).cliffs).toEqual(map.cliffs);
    expect(makeWorld(s).skerries).toEqual(map.skerries);
  });

  it('makes a shore a cliff of itself where mountains come down to the sea', () => {
    // Mountains painted by the shore: the shore under them is cliff, with no cliff's brush.
    const s = paint(land, brushed([[shore[0], shore[1] - 30]], 60, 'high'));
    const map = makeWorld(s);
    expect(map.peaks.length).toBeGreaterThan(0);
    expect(map.cliffs.length).toBeGreaterThan(2);
    for (const [x, y] of map.cliffs) expect(Math.hypot(x - shore[0], y - shore[1])).toBeLessThan(120);
    // Mountains far inland make none.
    expect(makeWorld(paint(land, brushed([inland], 60, 'high'))).cliffs).toEqual([]);
    // A world the map makes keeps its ships where they were, whatever lies off its shores now.
    const made = makeWorld(NEW_WORLD);
    expect(made.ships).toHaveLength(3);
    expect(made.skerries.length).toBeGreaterThan(3);
    for (const [x, y] of made.skerries) expect(onLand(made, x, y)).toBe(false);
  });

  it('draws a cliff’s face below the shore, rocks in the water, and the sea ruled as a hand rules it', () => {
    const s = paint(land, brushed([shore], 60, 'cliff'));
    const map = makeWorld(s);
    const svg = bare(drawWorld(map, { art: ART }).svg);
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    // The face: within the sea, within the stretches that are cliff, the land let fall a little south and west.
    expect(svg).toContain('<clipPath id="w-cliffs">');
    expect(svg).toMatch(
      /<g clip-path="url\(#w-sea\)"><g clip-path="url\(#w-cliffs\)"><g transform="translate\(-9\.5 17\.1\)"><path d="[^"]+" fill="#ecd3ab"\/><path d="[^"]+" fill="url\(#w-cliff\)"\/>/,
    );
    // A sheet with no cliff has none of it.
    const without = bare(drawWorld(plain, { art: ART }).svg);
    expect(without).not.toContain('w-cliffs');
    // Each rock is an engraving of one, with the water at its foot.
    const rocks = (text: string) => [...text.matchAll(/<use href="#w-rock-\d+"/g)].length;
    expect(rocks(svg)).toBe(map.skerries.length);
    expect(rocks(without)).toBe(plain.skerries.length);
    // Engraved, the ruling of the sea wavers and the lines about the shore are broken; drawn by lines, they are as they were.
    expect(svg).toContain('fill="url(#w-ruled)" filter="url(#w-rough)"');
    expect(svg).toMatch(/stroke-width="24" stroke-linejoin="round" opacity="0\.16" stroke-dasharray="74 9 37 6"/);
    const lines = drawWorld(map).svg;
    expect(lines).not.toContain('url(#w-ruled)');
    expect(lines).not.toContain('stroke-dasharray="74 9 37 6"');
    expect(lines).toContain('<clipPath id="w-cliffs">');
    expect(lines).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('gives every chasm a wall as deep as the chasm is wide: a canyon is a canyon, and a crack a dark line', () => {
    const wide = paint(land, brushed([[inland[0] - 60, inland[1]], [inland[0] + 60, inland[1]]], 60, 'chasm')); // prettier-ignore
    const both = paint(wide, brushed([[inland[0] - 60, inland[1] + 150], [inland[0] + 60, inland[1] + 150]], 30, 'chasm').map((t) => ({ ...t, r: 13 }))); // prettier-ignore
    const map = makeWorld(both);
    expect(map.chasms.length).toBeGreaterThanOrEqual(2);
    const svg = drawWorld(map).svg;
    // Each has a shape of its own to be drawn within.
    map.chasms.forEach((_, n) => expect(svg).toContain(`<clipPath id="w-chasm-${n}">`));
    // How far down its floor begins: the walls' depths, one for each chasm.
    const depths = [...svg.matchAll(/<g transform="translate\(0 (\d+)\)" filter="url\(#w-crag\)"><path d="[^"]+" fill="#2b2520"\/>/g)].map((m) => Number(m[1]));
    expect(depths).toHaveLength(map.chasms.length);
    expect(Math.max(...depths)).toBeGreaterThan(Math.min(...depths) * 2);
    expect(Math.max(...depths)).toBeLessThanOrEqual(58);
    expect(Math.min(...depths)).toBeGreaterThanOrEqual(5);
    // The near lip catches the light.
    expect(svg).toMatch(/transform="translate\(0 -1\.6\)" fill="none" stroke="#f3d9b5"/);
  });

  it('has the cliffs of Oros: under the mountains of both shores of the Black Tides and down the west of Aetheris; and the Rift a canyon', () => {
    const oros = makeWorld(OROS_WORLD.settings);
    expect(OROS_WORLD.settings.changes!.strokes.filter((t) => t.what === 'cliff').length).toBeGreaterThan(5);
    expect(oros.cliffs.length).toBeGreaterThan(100);
    // The west shore of Aetheris, from the Nexus down toward Noctis.
    expect(oros.cliffs.filter(([x, y]) => x > 1000 && x < 1130 && y > 330 && y < 640).length).toBeGreaterThan(10);
    // Kaelmar's ridge comes down to the sea on its east.
    expect(oros.cliffs.filter(([x]) => x > 760 && x < 900).length).toBeGreaterThan(10);
    expect(oros.skerries.length).toBeGreaterThan(10);
    for (const [x, y] of oros.skerries) expect(x > 30 && x < SHEET.w - 30 && y > 30 && y < SHEET.h - 30).toBe(true);
    // The Rift's wall is deep: its floor begins far down the canyon.
    const svg = drawWorld(oros, { title: OROS_WORLD.title }).svg;
    const depths = [...svg.matchAll(/<g transform="translate\(0 (\d+)\)" filter="url\(#w-crag\)"><path d="[^"]+" fill="#2b2520"\/>/g)].map((m) => Number(m[1]));
    expect(Math.max(...depths)).toBeGreaterThanOrEqual(34);
  });
});
