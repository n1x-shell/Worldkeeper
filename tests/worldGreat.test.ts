/**
 * The chief places of a world map (1.1.6): cities drawn at a size of their own, a chief city larger than it was; and
 * the great places, each a single picture of one city or one wonder, lifted from the painted map of Oros, which a city,
 * a town or a landmark can be drawn as.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GREAT_PLACES,
  NEW_WORLD,
  OROS_WORLD,
  TOWN_SIZES,
  addLandmark,
  brushed,
  changeLandmark,
  cleared,
  drawWorld,
  greatTown,
  landmarkRoom,
  letterTown,
  lookTown,
  looksOf,
  makeWorld,
  onLand,
  paint,
  sizeTown,
  soundChanges,
  townFigure,
  townScale,
  type WorldArt,
} from '../shared/world/index.js';

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'client/src/assets/world');
const sizes = JSON.parse(fs.readFileSync(path.join(dir, 'stamps.json'), 'utf8')) as Record<string, { file: string; w: number; h: number }[]>;
const ART = Object.fromEntries(
  Object.entries(sizes).map(([kind, list]) => [kind, list.map((s) => ({ src: `data:image/png;base64,${fs.readFileSync(path.join(dir, s.file)).toString('base64')}`, w: s.w, h: s.h }))]),
) as WorldArt;
const bare = (svg: string) => svg.replace(/href="data:[^"]*"/g, 'href=""');
/** Each use of a kind of picture in a drawing: which, where its left and top are, and how many units to its pixel. */
const uses = (svg: string, kind: string) =>
  [...svg.matchAll(new RegExp(`<use href="#w-${kind}-(\\d+)" transform="translate\\(([-\\d.]+) ([-\\d.]+)\\) scale\\((-?[\\d.]+)(?: [\\d.]+)?\\)"/>`, 'g'))].map((m) => ({
    n: Number(m[1]),
    x: Number(m[2]),
    y: Number(m[3]),
    wide: sizes[kind][Number(m[1])].w * Math.abs(Number(m[4])),
    tall: sizes[kind][Number(m[1])].h * Math.abs(Number(m[4])),
  }));
const first = makeWorld(NEW_WORLD);
const draw = (s: typeof NEW_WORLD) => bare(drawWorld(makeWorld(s), { art: ART }).svg);

describe('the chief places of a world map (1.1.6)', () => {
  it('has the great places in the app, each the size the app takes it to be, and says where they are from', () => {
    expect(sizes.great).toHaveLength(GREAT_PLACES.length);
    expect(GREAT_PLACES.length).toBeGreaterThanOrEqual(8);
    sizes.great.forEach((s, n) => {
      const g = GREAT_PLACES[n];
      // The app's own measure of it agrees with the picture: as wide as on the painted map, and of the same shape.
      expect(g.tall / g.wide, s.file).toBeCloseTo(s.h / s.w, 1);
      expect(s.w / g.wide, s.file).toBeGreaterThan(1.4);
      expect(g.label, s.file).toMatch(/^A|^Spires/);
      expect(g.foot).toBeGreaterThan(0.7);
    });
    expect(new Set(GREAT_PLACES.map((g) => g.label)).size).toBe(GREAT_PLACES.length);
    const said = fs.readFileSync(path.join(dir, 'SOURCES.md'), 'utf8');
    expect(said).toMatch(/great places \(the app's own\)/);
    expect(said).toContain('packs/worldkeeper/maps/world-map.webp');
    for (const s of sizes.great) expect(said).toContain(`\`${s.file}\``);
    expect(fs.existsSync(path.join(root, 'packs/worldkeeper/maps/world-map.webp'))).toBe(true);
    expect(looksOf('wonder')).toBe('great');
  });

  it('draws a chief city larger than it was, and any city smaller or larger as it is asked', () => {
    expect(townScale({ capital: true })).toBeCloseTo(1.3);
    expect(townScale({ capital: false })).toBeCloseTo(0.55);
    expect(townScale({ capital: true }, true)).toBeLessThan(townScale({ capital: true }));
    expect(TOWN_SIZES.small).toBeLessThan(1);
    expect(TOWN_SIZES.large).toBeGreaterThan(1.3);
    // The first chief city of a made world, at each size: the same engraving, wider each time.
    const one = (svg: string) => uses(svg, 'city').find((u) => u.n === 0)!;
    const [small, middle, large] = [draw(sizeTown(NEW_WORLD, 0, 'small')), draw(NEW_WORLD), draw(sizeTown(NEW_WORLD, 0, 'large'))].map(one);
    expect(middle.wide).toBeGreaterThan(125);
    expect(small.wide).toBeLessThan(middle.wide * 0.8);
    expect(large.wide).toBeGreaterThan(middle.wide * 1.3);
    // Drawn large it has its quarters about it: two lesser towns more than the map has towns.
    const lesser = first.towns.filter((t) => !t.capital).length;
    expect(uses(draw(NEW_WORLD), 'town')).toHaveLength(lesser);
    expect(uses(draw(sizeTown(NEW_WORLD, 0, 'large')), 'town')).toHaveLength(lesser + 2);
    // A size is kept only where it is not the usual, and a made-up one is not kept at all.
    const kept = sizeTown(NEW_WORLD, 0, 'large').changes!;
    expect(kept.towns[0].size).toBe('large');
    expect(sizeTown(sizeTown(NEW_WORLD, 0, 'large'), 0, 'medium').changes!.towns[0]).not.toHaveProperty('size');
    expect(soundChanges({ ...kept, towns: kept.towns.map((t, i) => (i === 0 ? { ...t, size: 'vast' } : t)) })!.towns[0]).not.toHaveProperty('size');
  });

  it('draws a city as a great place: one picture, as wide as it is on the painted map, in place of its engraving', () => {
    const cities = uses(draw(NEW_WORLD), 'city').length;
    for (let n = 0; n < GREAT_PLACES.length; n++) {
      const s = greatTown(NEW_WORLD, 0, n);
      expect(s.changes!.towns[0]).toMatchObject({ great: n });
      const svg = draw(s);
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
      const put = uses(svg, 'great');
      expect(put, GREAT_PLACES[n].label).toHaveLength(1);
      expect(put[0].n).toBe(n);
      expect(put[0].wide).toBeCloseTo(GREAT_PLACES[n].wide, 0);
      expect(uses(svg, 'city')).toHaveLength(cities - 1);
      // Its handle is the size of its picture.
      const t = makeWorld(s).towns[0];
      const f = townFigure(t);
      expect(f.wide).toBeCloseTo(GREAT_PLACES[n].wide, 0);
      expect(put[0].y).toBeCloseTo(f.top, 0);
    }
    // Smaller and larger, as any city.
    expect(uses(draw(sizeTown(greatTown(NEW_WORLD, 0, 0), 0, 'small')), 'great')[0].wide).toBeCloseTo(GREAT_PLACES[0].wide * TOWN_SIZES.small, 0);
    // An engraving chosen for it takes the great place away, and a great place takes the engraving away.
    const back = lookTown(greatTown(lookTown(NEW_WORLD, 0, 3), 0, 1), 0, 4).changes!.towns[0];
    expect(back).toMatchObject({ look: 4 });
    expect(back).not.toHaveProperty('great');
    expect(greatTown(lookTown(NEW_WORLD, 0, 3), 0, 1).changes!.towns[0]).not.toHaveProperty('look');
    expect(lookTown(greatTown(NEW_WORLD, 0, 1), 0, null).changes!.towns[0]).toEqual({ x: first.towns[0].x, y: first.towns[0].y, capital: true });
    // A lesser town can be one too; and one that is no great place is not kept.
    const town = first.towns.findIndex((t) => !t.capital);
    expect(uses(draw(greatTown(NEW_WORLD, town, 3)), 'great')[0].n).toBe(3);
    const made = greatTown(NEW_WORLD, 0, 1).changes!;
    expect(soundChanges({ ...made, towns: made.towns.map((t, i) => (i === 0 ? { ...t, great: 99 } : t)) })!.towns[0]).not.toHaveProperty('great');
    // Without the engravings it is drawn by lines, as any city is.
    expect(drawWorld(makeWorld(greatTown(NEW_WORLD, 0, 0))).svg).not.toMatch(/NaN|Infinity|undefined|w-great/);
  });

  it('writes the name of a chief city on its plate: under the city, or across a great place that carries its name', () => {
    const plate = (svg: string, name: string) => {
      const m = new RegExp(`<text x="(-?\\d+)" y="(-?\\d+)" [^>]*font-size="16"[^>]*>${name.toUpperCase()}</text>`).exec(svg)!;
      return [Number(m[1]), Number(m[2]) - 1];
    };
    const t = first.towns[0];
    // Under an engraving: below its foot.
    const [, under] = plate(draw(NEW_WORLD), t.name);
    expect(under).toBeGreaterThan(townFigure(t).footY);
    // The harbour city has its name across it, where the painter wrote it; the walled city has it beneath.
    const harbour = GREAT_PLACES.findIndex((g) => g.plate);
    expect(harbour).toBeGreaterThanOrEqual(0);
    const h = makeWorld(greatTown(NEW_WORLD, 0, harbour)).towns[0];
    const [hx, hy] = plate(draw(greatTown(NEW_WORLD, 0, harbour)), t.name);
    const f = townFigure(h);
    expect(f.onIt).toBe(true);
    expect(hy).toBeGreaterThan(f.top);
    expect(hy).toBeLessThan(f.bottom);
    expect(Math.abs(hx - h.x)).toBeLessThan(f.wide / 2);
    const walled = makeWorld(greatTown(NEW_WORLD, 0, 0)).towns[0];
    expect(plate(draw(greatTown(NEW_WORLD, 0, 0)), t.name)[1]).toBeGreaterThan(townFigure(walled).bottom);
    // Left unlettered it has no plate at all.
    expect(draw(letterTown(greatTown(NEW_WORLD, 0, 0), 0, false))).not.toContain(`>${t.name.toUpperCase()}</text>`);
  });

  it('puts a great place down as a landmark, and keeps the wood off it as far as its picture reaches', () => {
    const [x, y] = (() => {
      for (let py = 300; py < 850; py += 25) for (let px = 300; px < 1700; px += 25) if ([0, 190, -190].every((d) => onLand(first, px + d, py) && onLand(first, px, py + d))) return [px, py];
      throw new Error('no such place');
    })();
    const base = cleared(NEW_WORLD);
    for (let n = 0; n < GREAT_PLACES.length; n++) {
      const s = changeLandmark(addLandmark(base, 'wonder', x, y, 'A wonder')!, 0, { look: n });
      const svg = draw(s);
      const put = uses(svg, 'great');
      expect(put, GREAT_PLACES[n].label).toHaveLength(1);
      expect(put[0].n).toBe(n);
      expect(put[0].wide).toBeCloseTo(GREAT_PLACES[n].wide, 0);
      expect(landmarkRoom({ kind: 'wonder', look: n })![0]).toBe(GREAT_PLACES[n].wide);
    }
    // One that is not said is the first; what hangs in the air has its shadow under it.
    expect(uses(draw(addLandmark(base, 'wonder', x, y, '')!), 'great')[0].n).toBe(0);
    const floats = GREAT_PLACES.findIndex((g) => g.foot > 1);
    expect(draw(changeLandmark(addLandmark(base, 'wonder', x, y, '')!, 0, { look: floats }))).toMatch(/<ellipse [^>]*filter="url\(#w-shade\)"\/><use href="#w-great-/);
    // In a wood, the tree with a city in its boughs clears more than a castle does, and not the whole of its picture.
    const wood = paint(base, brushed([[x, y - 60]], 210, 'wood'));
    const trees = (s: typeof wood) => makeWorld(s).trees.length;
    const tree = GREAT_PLACES.length - 1;
    const forCastle = trees(wood) - trees(addLandmark(wood, 'castle', x, y, '')!);
    const forTree = trees(wood) - trees(changeLandmark(addLandmark(wood, 'wonder', x, y, '')!, 0, { look: tree }));
    expect(forTree).toBeGreaterThan(forCastle);
  });

  it('draws the chief cities of Oros as themselves, each where the painted map has it', () => {
    const oros = makeWorld(OROS_WORLD.settings);
    const chiefs = oros.towns.filter((t) => t.capital);
    // Eight chief cities (Ashvale is one from 1.1.12, at the owner's word). Seven are great places, no two the same;
    // Ashvale is an engraved city like any other, for the painted map's Ashvale is part of the Rift's own wall.
    expect(chiefs).toHaveLength(8);
    const great = chiefs.filter((t) => t.great !== undefined);
    expect(great).toHaveLength(7);
    expect(new Set(great.map((t) => t.great)).size).toBe(7);
    expect(chiefs.filter((t) => t.great === undefined).map((t) => t.name)).toEqual(['Ashvale']);
    const by = (name: string) => GREAT_PLACES[oros.towns.find((t) => t.name === name)!.great!].label;
    expect(by('Kaelholm')).toMatch(/harbour/);
    expect(by('Hollow Refuge')).toMatch(/ruins/);
    // The gate of light is a landmark; the great tree, the arena and the citadel are their cities now, and not landmarks beside them.
    const wonders = oros.landmarks.filter((l) => l.kind === 'wonder');
    expect(wonders).toHaveLength(1);
    expect(GREAT_PLACES[wonders[0].look!].label).toMatch(/gate of light/);
    expect(oros.landmarks.some((l) => l.kind === 'tree' || l.kind === 'arena')).toBe(false);
    const svg = bare(drawWorld(oros, { title: OROS_WORLD.title, art: ART }).svg);
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    expect(uses(svg, 'great')).toHaveLength(8);
    expect(uses(svg, 'city')).toHaveLength(1);
    // The walled city is the largest thing built on the sheet, and the tree with its city the largest of all.
    const wide = uses(svg, 'great').sort((a, b) => b.wide - a.wide);
    expect(wide[0].n).toBe(GREAT_PLACES.length - 1);
    expect(wide[0].wide).toBeGreaterThan(280);
    // None lies on another.
    const boxes = uses(svg, 'great').map((u) => [u.x + u.wide * 0.15, u.y + u.tall * 0.15, u.x + u.wide * 0.85, u.y + u.tall * 0.85]);
    for (let a = 0; a < boxes.length; a++)
      for (let b = a + 1; b < boxes.length; b++)
        expect(
          Math.max(0, Math.min(boxes[a][2], boxes[b][2]) - Math.max(boxes[a][0], boxes[b][0])) * Math.max(0, Math.min(boxes[a][3], boxes[b][3]) - Math.max(boxes[a][1], boxes[b][1])),
          `${a} on ${b}`,
        ).toBe(0);
  });
});
