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

/** The chasms of a drawing: the shape of each, its floor, and how tall its wall is at each point of the shape. */
const chasmsDrawn = (svg: string) => {
  const ring = (d: string) =>
    d
      .slice(1, -1)
      .split('L')
      .map((p) => p.split(' ').map(Number) as Pt);
  const shapes = [...svg.matchAll(/<clipPath id="w-chasm-\d+"><path d="([^"]+)"\/><\/clipPath>/g)].map((m) => ring(m[1]));
  const floors = [...svg.matchAll(/<path d="([^"]+)" fill="#2b2520" data-floor=""\/>/g)].map((m) => ring(m[1]));
  return { shapes, floors, walls: floors.map((floor, n) => floor.map((p, i) => p[1] - shapes[n][i][1])) };
};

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
    // Each ruled line is drawn as it wavers (1.1.12), and not ruled straight and bent by a filter, which some browsers
    // draw coarsely once the sheet is drawn larger.
    const ruled = /<path d="(M-8 [^"]+)" fill="none" stroke="#8d7c62" stroke-width="0\.7" opacity="0\.3" data-ruled=""\/>/.exec(svg);
    expect(ruled).not.toBeNull();
    const rows = ruled![1]
      .split('M')
      .filter(Boolean)
      .map((row) => row.split('L').map((p) => Number(p.split(' ')[1])));
    expect(rows.length).toBeGreaterThan(150);
    rows.forEach((ys, n) => {
      // No line is straight; none strays far; and none crosses the one below it.
      expect(Math.max(...ys) - Math.min(...ys), `line ${n}`).toBeGreaterThan(0.4);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(12);
      if (n) ys.forEach((y, k) => expect(y, `line ${n} at ${k}`).toBeGreaterThan(rows[n - 1][k]));
    });
    expect(svg).not.toContain('w-rough');
    expect(svg).not.toContain('w-ruled');
    expect(svg).toMatch(/stroke-width="24" stroke-linejoin="round" opacity="0\.16" stroke-dasharray="74 9 37 6"/);
    const lines = drawWorld(map).svg;
    expect(lines).not.toContain('data-ruled');
    expect(lines).not.toContain('stroke-dasharray="74 9 37 6"');
    expect(lines).toContain('<clipPath id="w-cliffs">');
    expect(lines).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('gives a chasm a wall as tall, at each place, as the chasm is wide there: a canyon is a canyon, and a crack a dark line', () => {
    const wide = paint(land, brushed([[inland[0] - 60, inland[1]], [inland[0] + 60, inland[1]]], 60, 'chasm')); // prettier-ignore
    const both = paint(wide, brushed([[inland[0] - 60, inland[1] + 150], [inland[0] + 60, inland[1] + 150]], 30, 'chasm').map((t) => ({ ...t, r: 13 }))); // prettier-ignore
    const map = makeWorld(both);
    expect(map.chasms.length).toBeGreaterThanOrEqual(2);
    const svg = drawWorld(map).svg;
    // Each has a shape of its own to be drawn within, and a floor: that shape with its far lip let down by the wall.
    const { shapes, floors, walls } = chasmsDrawn(svg);
    expect(shapes).toHaveLength(map.chasms.length);
    expect(floors).toHaveLength(map.chasms.length);
    floors.forEach((floor, n) =>
      floor.forEach((p, i) => {
        expect(p[0]).toBe(shapes[n][i][0]);
        expect(p[1]).toBeGreaterThanOrEqual(shapes[n][i][1]);
      }),
    );
    // The broad one's wall is far taller than the narrow one's, and neither is taller than a wall is drawn.
    const tallest = walls.map((w) => Math.max(...w));
    expect(Math.max(...tallest)).toBeGreaterThan(Math.min(...tallest) * 2);
    expect(Math.max(...tallest)).toBeLessThanOrEqual(58);
    expect(Math.min(...tallest)).toBeGreaterThan(1.5);
    // The wall is hatched by strokes hanging from its lip, each drawn; nothing of a chasm passes through a filter.
    expect(svg).toMatch(/<path d="(M[\d.-]+ [\d.-]+v[\d.]+)+" fill="none" stroke="#[0-9a-f]{6}" stroke-width="1\.05" opacity="0\.78"\/>/);
    expect(svg).not.toContain('w-crag');
    expect(svg).not.toMatch(/filter="[^"]*"[^>]*data-floor/);
    // The near lip catches the light.
    expect(svg).toMatch(/transform="translate\(0 -1\.6\)" fill="none" stroke="#f3d9b5"/);
  });

  it('draws a chasm that narrows as one: its wall tall where it is broad, and gone where it ends in a crack', () => {
    // A canyon painted with a brush that narrows from west to east.
    const strokes = Array.from({ length: 22 }, (_, n) => ({ x: inland[0] - 150 + n * 14, y: inland[1] + ((n * 7) % 5) * 3, r: Math.round(56 - n * 2.1), what: 'chasm' as const }));
    const map = makeWorld(paint(land, strokes));
    expect(map.chasms).toHaveLength(1);
    const { shapes, walls } = chasmsDrawn(drawWorld(map).svg);
    const at = (from: number, to: number) => Math.max(0, ...walls[0].filter((_, i) => shapes[0][i][0] >= inland[0] + from && shapes[0][i][0] < inland[0] + to));
    expect(at(-150, -90)).toBeGreaterThan(24);
    expect(at(110, 200)).toBeLessThan(at(-150, -90) / 2.5);
    // It is one shape from end to end, broader in the west than in the east.
    const tall = (from: number, to: number) => {
      const ys = shapes[0].filter((p) => p[0] >= inland[0] + from && p[0] < inland[0] + to).map((p) => p[1]);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(tall(-120, -100)).toBeGreaterThan(tall(110, 130) * 2);
  });

  it('draws no cliff’s face in a narrow inlet, where it would fill the water from side to side', () => {
    // A cliff on the open shore has its face drawn, where the shore looks south.
    const open = makeWorld(paint(land, brushed([shore], 60, 'cliff')));
    expect(open.cliffs.length).toBeGreaterThan(0);
    // A small water shut in by cliffs has none: there is no open water below its shores for a face to fall to.
    const pool = paint(paint(land, brushed([inland], 30, 'sea')), brushed([inland], 110, 'cliff'));
    const shut = makeWorld(pool);
    expect(onLand(shut, inland[0], inland[1])).toBe(false);
    expect(shut.cliffs.filter(([x, y]) => Math.hypot(x - inland[0], y - inland[1]) < 120)).toEqual([]);
    expect(drawWorld(shut, { art: ART }).svg).not.toContain('w-cliffs');
  });

  it('passes no line work through a filter (1.1.12): only washes, shades and the age of the paper', () => {
    // What passes through a filter, some browsers draw coarsely once the sheet is drawn larger: on a phone a chasm was
    // a grey smear. So nothing with an edge goes through one: not a chasm, not a cliff, not the ruling of the sea.
    const worked = paint(paint(land, brushed([inland], 60, 'chasm')), brushed([[inland[0], inland[1] - 160]], 110, 'ice'));
    for (const [name, settings] of Object.entries({ oros: OROS_WORLD.settings, made: NEW_WORLD, worked })) {
      const svg = bare(drawWorld(makeWorld(settings), { art: ART }).svg);
      const used = new Set([...svg.matchAll(/filter="url\(#([a-z-]+)\)"/g)].map((m) => m[1]));
      for (const f of used) expect(['w-wash', 'w-shade', 'w-soft', 'w-mist', 'w-stain', 'w-grain'], `${name}: ${f}`).toContain(f);
      // No filter that moves what it is given.
      expect(svg, name).not.toContain('feDisplacementMap');
      // And every mark that goes through one is a plain tone: a filled shape or a broad soft stroke, with no pattern.
      for (const m of svg.matchAll(/<(path|rect|ellipse)\b[^>]*filter="url\(#[a-z-]+\)"[^>]*>/g)) expect(m[0], name).not.toMatch(/fill="url\(#w-(cliff|cliff2|pool)\)"|stroke-dasharray/);
    }
  });

  it('has the cliffs of Oros down the west of Aetheris, none in the inlets of Kaelmar, and the Rift one canyon that narrows to a crack', () => {
    const oros = makeWorld(OROS_WORLD.settings);
    expect(OROS_WORLD.settings.changes!.strokes.filter((t) => t.what === 'cliff').length).toBeGreaterThan(5);
    // The faces that are drawn are those with open water south-west of them (1.1.12): the west shore of Aetheris, from
    // the Nexus down toward Noctis.
    expect(oros.cliffs.length).toBeGreaterThan(20);
    expect(oros.cliffs.filter(([x, y]) => x > 1000 && x < 1130 && y > 330 && y < 640).length).toBeGreaterThanOrEqual(8);
    // Kaelmar's ridge comes down to the sea on its east, and looks east: no face of it is drawn, and none in the inlet
    // behind its northern end, which 1.1.10 filled with one.
    expect(oros.cliffs.filter(([x, y]) => x > 720 && x < 795 && y > 110 && y < 210)).toEqual([]);
    expect(oros.skerries.length).toBeGreaterThan(10);
    for (const [x, y] of oros.skerries) expect(x > 30 && x < SHEET.w - 30 && y > 30 && y < SHEET.h - 30).toBe(true);
    // The Rift is one canyon, broad in the south-west and a crack where it ends in the north-east: its wall is tall at
    // the one end and all but gone at the other.
    const { shapes, walls } = chasmsDrawn(drawWorld(oros, { title: OROS_WORLD.title }).svg);
    expect(shapes).toHaveLength(1);
    const wall = (from: number, to: number) => Math.max(0, ...walls[0].filter((_, i) => shapes[0][i][0] >= from && shapes[0][i][0] < to));
    expect(wall(40, 160)).toBeGreaterThanOrEqual(30);
    expect(wall(410, 480)).toBeLessThan(wall(40, 160) / 2.5);
  });
});
