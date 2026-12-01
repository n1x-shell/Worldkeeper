/**
 * What lies on the ground of a world map (1.1.5): pines and broad woods, marsh, barrens and chasms, each painted; a
 * sheet drawn fine; a name with nothing drawn; and the small names written where there is room.
 */
import { describe, expect, it } from 'vitest';
import { NEW_WORLD, OROS_WORLD, addLandmark, addTown, brushed, cleared, drawWorld, makeWorld, onLand, paint, soundChanges, type Stroke, type WorldSettings } from '../shared/world/index.js';

const first = makeWorld(NEW_WORLD);
/** A place on land far from any shore, on the first map. */
const inland = (() => {
  for (let y = 250; y < 900; y += 25) for (let x = 250; x < 1750; x += 25) if ([0, 140, -140].every((d) => onLand(first, x + d, y) && onLand(first, x, y + d))) return [x, y] as [number, number];
  throw new Error('no such place');
})();
const [x, y] = inland;
const bare = cleared(NEW_WORLD);
const near = (things: { x: number; y: number }[] | [number, number][], r: number) =>
  things.filter((t) => Math.hypot((Array.isArray(t) ? t[0] : t.x) - x, (Array.isArray(t) ? t[1] : t.y) - y) < r).length;
const touch = (what: Stroke['what'], r = 110) => brushed([[x, y]], r, what);
const plain = (svg: string) => svg.replace(/href="data:[^"]*"/g, '');

describe('the ground of a world map (1.1.5)', () => {
  it('grows pines where pines are painted and broad woods where woods are, whatever the latitude', () => {
    const pines = makeWorld(paint(bare, touch('pine')));
    const woods = makeWorld(paint(bare, touch('wood')));
    expect(pines.trees.length).toBeGreaterThan(20);
    expect(pines.trees.every((t) => t.fir)).toBe(true);
    expect(woods.trees.length).toBeGreaterThan(10);
    expect(woods.trees.some((t) => t.fir)).toBe(false);
    // The later of the two is what stands.
    expect(makeWorld(paint(paint(bare, touch('pine')), touch('wood'))).trees.some((t) => t.fir)).toBe(false);
    expect(makeWorld(paint(paint(bare, touch('wood')), touch('pine'))).trees.every((t) => t.fir)).toBe(true);
  });

  it('makes marsh and barrens, each in place of the other and of woods, and open ground of them all', () => {
    const marsh = makeWorld(paint(bare, touch('marsh')));
    expect(near(marsh.reeds, 90)).toBeGreaterThan(8);
    expect(marsh.dots).toEqual([]);
    expect(near(marsh.tufts, 60)).toBe(0);
    const waste = makeWorld(paint(bare, touch('waste')));
    expect(near(waste.dots, 90)).toBeGreaterThan(30);
    expect(waste.reeds).toEqual([]);
    // Barrens over marsh are barrens; woods over barrens are woods; open ground over anything is open.
    const over = makeWorld(paint(paint(bare, touch('marsh')), touch('waste')));
    expect(near(over.reeds, 50)).toBe(0);
    expect(near(over.dots, 90)).toBeGreaterThan(30);
    const grown = makeWorld(paint(paint(bare, touch('waste')), touch('wood')));
    expect(near(grown.dots, 50)).toBe(0);
    expect(near(grown.trees, 90)).toBeGreaterThan(10);
    const open = makeWorld(paint(paint(paint(bare, touch('marsh')), touch('wood', 60)), touch('clear')));
    expect(near(open.reeds, 50) + near(open.trees, 50) + near(open.dots, 50)).toBe(0);
    // A map with none of these has none, and is made as it always was.
    expect([first.reeds, first.dots, first.chasms]).toEqual([[], [], []]);
    expect(plain(drawWorld(over, { px: 800 }).svg)).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('opens a chasm in the land, keeps what grows out of it, and closes it when the ground is levelled', () => {
    const line: [number, number][] = [
      [x - 100, y + 30],
      [x, y],
      [x + 100, y - 30],
    ];
    const riven = paint(paint(bare, touch('wood', 200)), brushed(line, 30, 'chasm'));
    const map = makeWorld(riven);
    expect(map.chasms.length).toBeGreaterThan(0);
    const [xs, ys] = [map.chasms.flat().map((p) => p[0]), map.chasms.flat().map((p) => p[1])];
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(150);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(160);
    // No tree stands in it, though the wood is all round it.
    expect(near(map.trees, 12)).toBe(0);
    expect(map.trees.length).toBeGreaterThan(50);
    const svg = plain(drawWorld(map, { px: 800 }).svg);
    // Each chasm has a shape of its own to be drawn within (1.1.10).
    expect(svg).toContain('id="w-chasm-0"');
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    // A chasm is in land only: the sea is not riven.
    const [sx, sy] = (() => {
      for (let b = 200; b < 950; b += 25) for (let a = 200; a < 1800; a += 25) if ([0, 80, -80].every((d) => !onLand(first, a + d, b) && !onLand(first, a, b + d))) return [a, b];
      throw new Error('no sea');
    })();
    expect(makeWorld(paint(bare, brushed([[sx, sy]], 60, 'chasm'))).chasms).toEqual([]);
    expect(makeWorld(paint(riven, brushed(line, 60, 'low'))).chasms).toEqual([]);
    expect(plain(drawWorld(first, { px: 800 }).svg)).not.toContain('w-chasm');
  });

  it('is drawn fine without anything moving: smaller peaks and more of them, smaller lettering', () => {
    const fine: WorldSettings = { ...NEW_WORLD, fine: true };
    const map = makeWorld(fine);
    expect(map.fine).toBe(true);
    expect(first.fine).toBeUndefined();
    expect(map.coast).toEqual(first.coast);
    expect(map.towns).toEqual(first.towns);
    expect(map.labels.map((l) => [l.kind, l.slot, l.lines])).toEqual(first.labels.map((l) => [l.kind, l.slot, l.lines]));
    const mean = (of: number[]) => of.reduce((a, b) => a + b, 0) / of.length;
    expect(mean(map.peaks.map((p) => p.h))).toBeLessThan(mean(first.peaks.map((p) => p.h)) * 0.7);
    expect(map.peaks.length).toBeGreaterThan(first.peaks.length);
    expect(mean(map.labels.map((l) => l.w))).toBeLessThan(mean(first.labels.map((l) => l.w)));
    const size = (svg: string) => Number(/font-style="italic" font-size="(\d+)" letter-spacing="\d+" fill="#3a2d20"/.exec(svg)?.[1]);
    expect(size(drawWorld(map, { px: 800 }).svg)).toBeLessThan(size(drawWorld(first, { px: 800 }).svg));
    // It is one of the choices a kept map is made from, and read back with it.
    expect(soundChanges(JSON.parse(JSON.stringify(OROS_WORLD.settings.changes)))).toEqual(OROS_WORLD.settings.changes);
    expect(OROS_WORLD.settings.fine).toBe(true);
  });

  it('letters a name with nothing drawn, for what is painted', () => {
    const s = addLandmark(addLandmark(bare, 'name', x, y, 'The Rift')!, 'name', x, y + 200, 'The Ash Barrens', 'large')!;
    const map = makeWorld(s);
    expect(map.landmarks.map((l) => [l.kind, l.name])).toEqual([
      ['name', 'The Rift'],
      ['name', 'The Ash Barrens'],
    ]);
    const svg = plain(drawWorld(map, { px: 800 }).svg);
    // In capitals, as a region's name is, and of the size it is given.
    expect(svg).toMatch(new RegExp(`<text x="${x}" y="${y}" [^>]*font-size="19"[^>]*>THE RIFT</text>`));
    expect(svg).toMatch(/font-size="27"[^>]*>THE ASH BARRENS</);
    // Nothing is drawn for it: no landmark's drawing stands at its place.
    expect(svg).not.toContain(`<g transform="translate(${x} ${y})">`);
  });

  it('writes the small names where there is room, and none on top of another', () => {
    // Four towns close together: the names cannot all go beneath.
    let s = bare;
    for (const [dx, dy] of [
      [0, 0],
      [70, 8],
      [35, 44],
      [-40, 40],
    ])
      s = addTown(s, x + dx, y + dy, `Town of ${dx + 100}`)!;
    const svg = plain(drawWorld(makeWorld(s), { px: 2000 }).svg);
    const names = [...svg.matchAll(/<text x="(-?\d+)" y="(-?\d+)" [^>]*font-size="13"[^>]*text-anchor="(\w+)"[^>]*>(TOWN OF \d+)<\/text>/g)].map((m) => {
      const [w, h] = [m[4].length * (13 * 0.74 + 1.5) + 6, 18];
      const left = m[3] === 'middle' ? Number(m[1]) - w / 2 : m[3] === 'start' ? Number(m[1]) : Number(m[1]) - w;
      return { left, right: left + w, top: Number(m[2]) - h / 2, bottom: Number(m[2]) + h / 2, anchor: m[3] };
    });
    expect(names).toHaveLength(4);
    expect(new Set(names.map((n) => n.anchor)).size).toBeGreaterThan(1);
    for (let a = 0; a < names.length; a++)
      for (let b = a + 1; b < names.length; b++) {
        const over =
          Math.max(0, Math.min(names[a].right, names[b].right) - Math.max(names[a].left, names[b].left)) *
          Math.max(0, Math.min(names[a].bottom, names[b].bottom) - Math.max(names[a].top, names[b].top));
        expect(over, `names ${a} and ${b}`).toBeLessThan(40);
      }
    // A town alone has its name beneath it, as before.
    const alone = plain(drawWorld(makeWorld(addTown(bare, x, y, 'Lonely')!), { px: 2000 }).svg);
    expect(alone).toMatch(new RegExp(`<text x="${x}" y="${y + 24}" [^>]*text-anchor="middle"[^>]*>LONELY</text>`));
  });

  it('keeps the map within its frame, and on land swept bare sends rivers only to seas that are on the sheet', () => {
    const svg = plain(drawWorld(first, { px: 800 }).svg);
    expect(svg).toContain('<clipPath id="w-frame"><rect x="31" y="31" width="1938" height="1064"/></clipPath>');
    expect(svg.indexOf('<g clip-path="url(#w-frame)">')).toBeLessThan(svg.indexOf('filter="url(#w-stain)" opacity'));
    const map = makeWorld(OROS_WORLD.settings);
    expect(map.rivers.length).toBeGreaterThan(0);
    for (const river of map.rivers) {
      const [mx, my] = river[river.length - 1];
      expect(mx > 20 && mx < 1980 && my > 20 && my < 1106, `a river's mouth at ${mx}, ${my}`).toBe(true);
    }
  });

  it('has the Rift, the fens and the Ash Barrens on the map of Oros, and its woods of two kinds', () => {
    const map = makeWorld(OROS_WORLD.settings);
    expect(map.chasms.length).toBeGreaterThan(0);
    // The Rift lies across the north-west of Kaelmar.
    const rift = map.chasms.flat();
    expect(Math.min(...rift.map((p) => p[0]))).toBeLessThan(120);
    expect(Math.max(...rift.map((p) => p[0]))).toBeGreaterThan(330);
    expect(map.landmarks.find((l) => l.name === 'The Rift')?.kind).toBe('name');
    expect(map.reeds.filter(([a, b]) => a < 600 && b > 750).length).toBeGreaterThan(100);
    expect(map.dots.filter(([a, b]) => a > 380 && a < 680 && b < 460).length).toBeGreaterThan(200);
    // Pines down the east of Kaelmar, broad woods in the Verdant Rebirth.
    const kaelmar = map.trees.filter((t) => t.x > 540 && t.x < 760 && t.y < 660);
    const verdant = map.trees.filter((t) => t.x > 1000 && t.y > 740);
    expect(kaelmar.length).toBeGreaterThan(200);
    expect(kaelmar.filter((t) => t.fir).length / kaelmar.length).toBeGreaterThan(0.95);
    expect(verdant.length).toBeGreaterThan(300);
    expect(verdant.some((t) => t.fir)).toBe(false);
  });
});
