/**
 * A world map drawn with engravings (1.1.5): mountains, woods, cities and the rest as small pictures cut from old
 * maps, each with the paper's colour under its shape, put on the sheet from the north down; and the names a GM leaves
 * off the sheet or turns.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LANDMARKS,
  NEW_WORLD,
  OROS_WORLD,
  addLandmark,
  changeLandmark,
  cleared,
  drawWorld,
  letterAll,
  letterTown,
  makeWorld,
  onLand,
  soundChanges,
  type LandmarkKind,
  type WorldArt,
  type WorldMap,
} from '../shared/world/index.js';

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'client/src/assets/world');
const sizes = JSON.parse(fs.readFileSync(path.join(dir, 'stamps.json'), 'utf8')) as Record<string, { file: string; w: number; h: number }[]>;
const ART = Object.fromEntries(
  Object.entries(sizes).map(([kind, list]) => [kind, list.map((s) => ({ src: `data:image/png;base64,${fs.readFileSync(path.join(dir, s.file)).toString('base64')}`, w: s.w, h: s.h }))]),
) as WorldArt;
/** A drawing without the pictures written into it, which are long. */
const bare = (svg: string) => svg.replace(/href="data:[^"]*"/g, 'href=""');
const KINDS = [
  ...['mountain', 'hill', 'pines', 'woods', 'tree', 'fir', 'scrub', 'city', 'town', 'marsh', 'ship', 'compass'],
  ...['castle', 'tower', 'temple', 'ruins', 'house', 'stones', 'beacon', 'greattree', 'arena', 'isle', 'gate', 'tomb', 'cave', 'fallen', 'rock', 'dead', 'battle', 'smoke', 'anchor', 'sunken'],
];
const first = makeWorld(NEW_WORLD);
const oros = makeWorld(OROS_WORLD.settings);
const inland = (() => {
  for (let y = 250; y < 900; y += 25) for (let x = 250; x < 1750; x += 25) if ([0, 140, -140].every((d) => onLand(first, x + d, y) && onLand(first, x, y + d))) return [x, y] as [number, number];
  throw new Error('no such place');
})();
const uses = (svg: string, kind: string) => [...svg.matchAll(new RegExp(`<use href="#w-${kind}-\\d+" transform="([^"]*)"/>`, 'g'))].map((m) => m[1]);

describe('the engravings of a world map (1.1.5)', () => {
  it('are in the app as small pictures, each said where it is from, and all of them free to use', () => {
    expect(Object.keys(sizes).sort()).toEqual([...KINDS].sort());
    const listed = Object.values(sizes).flat();
    const said = fs.readFileSync(path.join(dir, 'SOURCES.md'), 'utf8');
    let total = 0;
    for (const s of listed) {
      const file = fs.readFileSync(path.join(dir, s.file));
      // A PNG, of the size the list gives for it.
      expect(file.subarray(0, 8).toString('hex'), s.file).toBe('89504e470d0a1a0a');
      expect([file.readUInt32BE(16), file.readUInt32BE(20)], s.file).toEqual([s.w, s.h]);
      expect(file.length, s.file).toBeLessThan(40_000);
      total += file.length;
      expect(said, s.file).toContain(`\`${s.file}\``);
    }
    expect(total).toBeLessThan(700_000);
    // Nothing is in the folder that is not accounted for.
    expect(fs.readdirSync(dir).sort()).toEqual([...listed.map((s) => s.file), 'SOURCES.md', 'stamps.json'].sort());
    // Only what its maker has given away outright is taken, and it is said so where a reader will look.
    expect(said).toMatch(/K\. M\. Alexander/);
    expect(said).toMatch(/CC0/);
    const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    expect(readme).toMatch(/K\. M\. Alexander/);
    expect(readme).toMatch(/engravings[^.]*CC0|CC0[^.]*engravings/i);
  });

  it('make the sheet: every mountain, wood, city and ship a picture, each written into the drawing once', () => {
    const svg = bare(drawWorld(oros, { title: OROS_WORLD.title, px: 2000, art: ART }).svg);
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    for (const kind of ['mountain', 'pines', 'woods', 'tree', 'fir', 'scrub', 'city', 'town', 'marsh', 'ship', 'compass']) expect(uses(svg, kind).length, kind).toBeGreaterThan(0);
    expect(uses(svg, 'mountain')).toHaveLength(oros.peaks.length);
    expect(uses(svg, 'city').length + uses(svg, 'town').length).toBe(oros.towns.length);
    // A picture is in the drawing once however often it is used, and none that is not used.
    const ids = [...svg.matchAll(/<image id="(w-[a-z]+-\d+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(svg, id).toContain(`<use href="#${id}"`);
    expect([...svg.matchAll(/<use href="#(w-[a-z]+-\d+)"/g)].every((m) => ids.includes(m[1]))).toBe(true);
    // Nothing of the drawing by lines is left: not its mountains, nor its trees, nor its cities.
    expect(svg).not.toContain('fill="#f3e7c8"');
    expect(svg).not.toContain('fill="#d9c08f"');
    // And the same map is always the same drawing.
    expect(bare(drawWorld(makeWorld(OROS_WORLD.settings), { title: OROS_WORLD.title, px: 2000, art: ART }).svg)).toBe(svg);
  });

  it('gather a wood into clumps where it is thick, and leave single trees at its edges', () => {
    const svg = bare(drawWorld(oros, { px: 2000, art: ART }).svg);
    const [pines, woods, firs, trees] = ['pines', 'woods', 'fir', 'tree'].map((k) => uses(svg, k).length);
    expect(pines).toBeGreaterThan(40);
    expect(woods).toBeGreaterThan(100);
    expect(firs + trees).toBeGreaterThan(50);
    // Far fewer pictures than there are trees.
    expect(pines + woods + firs + trees).toBeLessThan(oros.trees.length / 3);
    // A clump faces either way, by chance; a mountain never, so that the light falls on all of them from one side.
    const turned = (list: string[]) => list.filter((t) => /scale\(-/.test(t)).length;
    expect(turned(uses(svg, 'mountain'))).toBe(0);
    const clumps = [...uses(svg, 'pines'), ...uses(svg, 'woods')];
    expect(turned(clumps)).toBeGreaterThan(clumps.length * 0.3);
    expect(turned(clumps)).toBeLessThan(clumps.length * 0.7);
    // And they are not all one size: a tenth larger or smaller.
    const scales = uses(svg, 'woods').map((t) => Math.abs(Number(/scale\((-?[\d.]+)/.exec(t)![1])));
    expect(new Set(scales).size).toBeGreaterThan(10);
  });

  it('are put on from the north down, so that what is nearer hides what is behind it', () => {
    // Two mountains given southern first: the northern is still drawn first.
    const map: WorldMap = { ...first, peaks: [{ x: 600, y: 700, w: 80, h: 60, seed: 1 }, { x: 600, y: 300, w: 80, h: 60, seed: 2 }], hills: [], trees: [], tufts: [], reeds: [], towns: [], landmarks: [] }; // prettier-ignore
    const tops = uses(bare(drawWorld(map, { art: ART }).svg), 'mountain').map((t) => Number(/translate\([-\d.]+ ([-\d.]+)\)/.exec(t)![1]));
    expect(tops).toHaveLength(2);
    expect(tops[0]).toBeLessThan(tops[1]);
    // On the whole sheet: the tones of the land are laid over everything that stands on it and darken it; the red lines
    // between regions are drawn after that, in their own colour; the lettering after them; and the age of the paper last.
    const svg = bare(drawWorld(oros, { title: 'Oros', px: 2000, art: ART }).svg);
    const last = (re: RegExp) => Math.max(...[...svg.matchAll(re)].map((m) => m.index));
    const firstOf = (text: string, from = 0) => svg.indexOf(text, from);
    const tones = firstOf('style="mix-blend-mode:multiply"');
    const paper = firstOf('style="mix-blend-mode:multiply"', tones + 1);
    const border = firstOf('stroke="#a8382a"');
    expect(last(/<use href="#w-(mountain|pines|woods|town|city)-/g)).toBeLessThan(tones);
    expect(tones).toBeLessThan(border);
    expect(border).toBeLessThan(firstOf('<text '));
    expect(last(/<text x="\d+" y="\d+" text-anchor="middle"/g)).toBeLessThan(paper);
    expect(svg.slice(paper, paper + 400)).toContain('w-stain');
  });

  it('take nothing that is not a picture: a sheet is then drawn by lines, as it is without them', () => {
    const plain = drawWorld(first).svg;
    const with1 = (change: (a: WorldArt) => WorldArt) => drawWorld(first, { art: change(JSON.parse(JSON.stringify(ART)) as WorldArt) }).svg;
    for (const bad of ['data:image/svg+xml;base64,PHN2Zy8+', 'data:image/png;base64,AAAA"/><script>', 'https://example.com/x.png', ''])
      expect(
        with1((a) => ({ ...a, tree: [{ ...a.tree[0], src: bad }] })),
        bad,
      ).toBe(plain);
    expect(with1((a) => ({ ...a, ship: [] }))).toBe(plain);
    expect(with1((a) => ({ ...a, hill: [{ ...a.hill[0], w: -1 }] }))).toBe(plain);
    expect(with1((a) => ({ ...a, hill: [{ ...a.hill[0], h: Number.NaN }] }))).toBe(plain);
    expect(drawWorld(first, { art: {} as WorldArt }).svg).toBe(plain);
    // With them it is another drawing altogether, and a sound one.
    const engraved = drawWorld(first, { art: ART }).svg;
    expect(engraved).not.toBe(plain);
    expect(bare(engraved)).not.toMatch(/NaN|Infinity|undefined/);
    expect(bare(engraved)).not.toMatch(/<script|onload=/);
  });

  it('give every kind of landmark an engraving, or put one together of several: none is drawn by lines', () => {
    const [x, y] = inland;
    const sheet = (kind: LandmarkKind) => {
      const s = addLandmark(cleared(NEW_WORLD), kind, x, y, '')!;
      return { svg: bare(drawWorld(makeWorld(s), { art: ART }).svg), lines: drawWorld(makeWorld(s)).svg };
    };
    // What stands on the sheet for the landmark: the scrub of the open ground, the ships and the compass are there besides.
    const count = (svg: string) =>
      Object.fromEntries(
        KINDS.filter((k) => !['scrub', 'ship', 'compass'].includes(k))
          .map((k) => [k, uses(svg, k).length] as const)
          .filter(([, n]) => n),
      );
    // One engraving each.
    const single = Object.entries({
      ...{ tree: 'greattree', arena: 'arena', ruins: 'ruins', tower: 'tower', castle: 'castle', stones: 'stones', lighthouse: 'beacon', battlefield: 'battle' },
      ...{ gate: 'gate', tomb: 'tomb', vault: 'cave', skeleton: 'fallen', temple: 'temple', sunken: 'sunken', house: 'house' },
    }) as [LandmarkKind, string][];
    for (const [kind, stamp] of single) expect(count(sheet(kind).svg), kind).toEqual({ [stamp]: 1 });
    // Put together of several.
    expect(count(sheet('volcano').svg)).toEqual({ mountain: 1, smoke: 1 });
    expect(count(sheet('port').svg)).toEqual({ town: 1, anchor: 1 });
    expect(count(sheet('forge').svg)).toEqual({ house: 1, smoke: 1 });
    expect(count(sheet('stacks').svg)).toEqual({ rock: 3 });
    expect(count(sheet('deadwood').svg)).toEqual({ dead: 6 });
    // A floating isle has its shadow on the ground under it.
    const isle = sheet('isle').svg;
    expect(count(isle)).toEqual({ isle: 1 });
    expect(isle).toMatch(/<ellipse [^>]*filter="url\(#w-shade\)"\/><use href="#w-isle-/);
    // A rift is drawn as a chasm is: a lit wall, a dark floor, broken edges; and it is the same rift every time.
    const rift = sheet('rift').svg;
    expect(count(rift)).toEqual({});
    expect(rift).toContain('<clipPath id="w-rift-0">');
    expect(rift).toMatch(/<g filter="url\(#w-crag\)"><g clip-path="url\(#w-rift-0\)">/);
    expect(sheet('rift').svg).toBe(rift);
    // Every kind there is has been through here, and with the engravings none of them is the old drawing by lines.
    const all = [...single.map(([k]) => k), 'volcano', 'port', 'forge', 'stacks', 'deadwood', 'isle', 'rift'] as LandmarkKind[];
    expect([...all, 'name'].sort()).toEqual([...LANDMARKS].sort());
    for (const kind of all) {
      const { svg, lines } = sheet(kind);
      expect(svg, kind).not.toContain(`<g transform="translate(${x} ${y})`);
      expect(svg, kind).not.toMatch(/NaN|Infinity|undefined/);
      // Without the engravings it is drawn by lines, as before.
      expect(lines, kind).toContain(`<g transform="translate(${x} ${y})`);
    }
  });
});

describe('names left off the sheet, and names turned (1.1.5)', () => {
  it('leaves a city on the map and its name off the sheet, one at a time or all at once', () => {
    const town = first.towns.findIndex((t) => !t.capital);
    const quiet = letterTown(NEW_WORLD, town, false);
    const map = makeWorld(quiet);
    expect(map.towns[town]).toMatchObject({ x: first.towns[town].x, y: first.towns[town].y, name: first.towns[town].name, quiet: true });
    expect(map.towns.filter((t) => t.quiet)).toHaveLength(1);
    const name = first.towns[town].name.toUpperCase();
    expect(drawWorld(first).svg).toContain(`>${name}<`);
    expect(drawWorld(map).svg).not.toContain(`>${name}<`);
    // Lettered again, it is as it was.
    expect(makeWorld(letterTown(quiet, town, true)).towns.some((t) => t.quiet)).toBe(false);
    // All of them, chief cities too; and all back.
    const none = letterAll(NEW_WORLD, 'towns', false);
    expect(makeWorld(none).towns.every((t) => t.quiet)).toBe(true);
    const svg = drawWorld(makeWorld(none)).svg;
    for (const t of first.towns) expect(svg, t.name).not.toContain(`>${t.name.toUpperCase()}<`);
    expect(makeWorld(letterAll(none, 'towns', true)).towns.some((t) => t.quiet)).toBe(false);
    // It is one of the things a kept map remembers.
    expect(soundChanges(JSON.parse(JSON.stringify(quiet.changes)))).toEqual(quiet.changes);
  });

  it('leaves a landmark’s name off, and turns a name alone to run along what it names', () => {
    const [x, y] = inland;
    let s = addLandmark(addLandmark(cleared(NEW_WORLD), 'tower', x, y, 'The Spire')!, 'name', x, y + 150, 'The Rift')!;
    expect(drawWorld(makeWorld(s)).svg).toContain('>THE SPIRE<');
    s = changeLandmark(s, 0, { quiet: true });
    expect(s.changes!.landmarks![0]).toEqual({ kind: 'tower', x, y, name: 'The Spire', quiet: true });
    expect(drawWorld(makeWorld(s)).svg).not.toContain('>THE SPIRE<');
    expect(makeWorld(letterAll(s, 'landmarks', true)).landmarks.some((l) => l.quiet)).toBe(false);
    expect(makeWorld(letterAll(s, 'landmarks', false)).landmarks.every((l) => l.quiet)).toBe(true);
    // Turned: by whole degrees, a quarter turn at most either way, and only a name alone is.
    s = changeLandmark(s, 1, { turn: -33.4 });
    expect(s.changes!.landmarks![1]).toEqual({ kind: 'name', x, y: y + 150, name: 'The Rift', turn: -33 });
    expect(drawWorld(makeWorld(s)).svg).toMatch(new RegExp(`<text x="${x}" y="${y + 150}" transform="rotate\\(-33 ${x} ${y + 150}\\)"[^>]*>THE RIFT</text>`));
    expect(changeLandmark(s, 1, { turn: 400 }).changes!.landmarks![1].turn).toBe(90);
    expect(changeLandmark(s, 1, { turn: 0 }).changes!.landmarks![1]).not.toHaveProperty('turn');
    expect(changeLandmark(s, 0, { turn: 40 }).changes!.landmarks![0]).not.toHaveProperty('turn');
    expect(soundChanges(JSON.parse(JSON.stringify(s.changes)))).toEqual(s.changes);
    // The map of Oros is made so: most of its small names are left off, and the Rift's runs along the Rift.
    expect(oros.towns.filter((t) => t.quiet).length).toBeGreaterThan(oros.towns.length / 2);
    expect(oros.landmarks.find((l) => l.name === 'The Rift')).toMatchObject({ kind: 'name', turn: -33 });
  });
});
