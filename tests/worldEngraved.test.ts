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
  LANDMARK_GROUPS,
  MOST_LANDMARKS,
  NEW_WORLD,
  OROS_WORLD,
  addLandmark,
  addTown,
  brushed,
  changeLandmark,
  cleared,
  drawWorld,
  letterAll,
  letterTown,
  lookTown,
  looksOf,
  makeWorld,
  onLand,
  paint,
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
  ...['mountain', 'range', 'hill', 'pines', 'woods', 'grove', 'greattree', 'tree', 'fir', 'scrub', 'city', 'town', 'marsh', 'ship', 'compass'],
  ...[
    'castle',
    'tower',
    'temple',
    'ruins',
    'house',
    'stones',
    'beacon',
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
  ],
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
      // An engraving is small. A great place (1.1.6) is one large picture of a city, and may be three times the weight.
      expect(file.length, s.file).toBeLessThan(s.file.startsWith('great-') ? 160_000 : 60_000);
      total += file.length;
      expect(said, s.file).toContain(`\`${s.file}\``);
    }
    expect(total).toBeLessThan(2_200_000);
    // There are many of each, so that a sheet need not repeat itself: some four hundred in all.
    expect(listed.length).toBeGreaterThan(350);
    for (const kind of ['mountain', 'hill', 'city', 'town', 'tree', 'dead']) expect(sizes[kind].length, kind).toBeGreaterThan(20);
    // Nothing is in the folder that is not accounted for.
    expect(fs.readdirSync(dir).sort()).toEqual([...listed.map((s) => s.file), 'SOURCES.md', 'stamps.json'].sort());
    // Only what its maker has given away outright is taken, and it is said so where a reader will look.
    expect(said).toMatch(/K\. M\. Alexander/);
    expect(said).toMatch(/CC0/);
    // The great trees are from a book two hundred years old, and are said to be.
    expect(said).toMatch(/Strutt/);
    expect(said).toMatch(/Sylva Britannica/);
    expect(said).toMatch(/public domain/);
    const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    expect(readme).toMatch(/K\. M\. Alexander/);
    expect(readme).toMatch(/Alexander's sets[^\n]*\(CC0\)/);
    expect(readme).toMatch(/Strutt[^\n]*public domain by age/);
    expect(readme).toContain('client/src/assets/world/SOURCES.md');
  });

  it('make the sheet: every mountain, wood, city and ship a picture, each written into the drawing once', () => {
    const svg = bare(drawWorld(oros, { title: OROS_WORLD.title, px: 2000, art: ART }).svg);
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    for (const kind of ['mountain', 'pines', 'woods', 'tree', 'fir', 'scrub', 'great', 'town', 'marsh', 'ship', 'compass']) expect(uses(svg, kind).length, kind).toBeGreaterThan(0);
    expect(uses(svg, 'mountain')).toHaveLength(oros.peaks.length);
    // Every city is one picture: an engraving of a city or of a town, or (1.1.6) a great place, as a landmark may be too.
    expect(uses(svg, 'city').length + uses(svg, 'town').length + uses(svg, 'great').length).toBe(oros.towns.length + oros.landmarks.filter((l) => l.kind === 'wonder').length);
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
    // The rocks that lie off the shores of the sheet (1.1.10) are engravings of rocks too, and are not the landmark's.
    const offshore = makeWorld(cleared(NEW_WORLD)).skerries.length;
    const count = (svg: string) =>
      Object.fromEntries(
        KINDS.filter((k) => !['scrub', 'ship', 'compass'].includes(k))
          .map((k) => [k, uses(svg, k).length - (k === 'rock' ? offshore : 0)] as const)
          .filter(([, n]) => n),
      );
    // One engraving each: what is built, and the country a piece at a time.
    const single = Object.entries({
      ...{ tree: 'greattree', arena: 'arena', ruins: 'ruins', tower: 'tower', castle: 'castle', stones: 'stones', lighthouse: 'beacon', battlefield: 'battle' },
      ...{ gate: 'gate', tomb: 'tomb', vault: 'cave', skeleton: 'fallen', temple: 'temple', sunken: 'sunken', house: 'house' },
      ...{ mountain: 'mountain', range: 'range', hill: 'hill', wood: 'woods', pinewood: 'pines', grove: 'grove', onetree: 'tree' },
    }) as [LandmarkKind, string][];
    for (const [kind, stamp] of single) {
      expect(count(sheet(kind).svg), kind).toEqual({ [stamp]: 1 });
      expect(looksOf(kind), kind).toBe(stamp);
    }
    expect(uses(sheet('ship').svg, 'ship')).toHaveLength(first.ships.length + 1);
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
    // A great tree is an etching of one, far larger than anything else that can be put down, with its shade under it.
    const tree = sheet('tree').svg;
    expect(tree).toMatch(/<ellipse [^>]*filter="url\(#w-shade\)"\/><use href="#w-greattree-/);
    const wide = (svg: string, kind: string) => {
      const m = new RegExp(`<use href="#w-${kind}-(\\d+)" transform="translate\\([-\\d.]+ [-\\d.]+\\) scale\\(([\\d.]+)\\)"`).exec(svg)!;
      return sizes[kind][Number(m[1])].w * Number(m[2]);
    };
    expect(wide(tree, 'greattree')).toBeGreaterThan(wide(sheet('castle').svg, 'castle') * 2);
    expect(sizes.greattree.length).toBeGreaterThan(1);
    // A rift is drawn as a chasm is: a lit wall, a dark floor, broken edges (broken as lines, through no filter: 1.1.12);
    // and it is the same rift every time.
    const rift = sheet('rift').svg;
    expect(count(rift)).toEqual({});
    expect(rift).toContain('<clipPath id="w-rift-0">');
    expect(rift).toMatch(/<g clip-path="url\(#w-rift-0\)"><path d="M[^"]+Z" fill="#ecd3ab"\/>/);
    expect(rift).toMatch(/<path d="M[^"]+Z" fill="#2b2520" data-floor=""\/>/);
    expect(rift).not.toContain('w-crag');
    expect(sheet('rift').svg).toBe(rift);
    expect(looksOf('rift')).toBeNull();
    // Every kind there is has been through here, and with the engravings none of them is the old drawing by lines.
    const all = [...single.map(([k]) => k), 'ship', 'volcano', 'port', 'forge', 'stacks', 'deadwood', 'isle', 'rift', 'wonder'] as LandmarkKind[];
    expect([...all, 'name'].sort()).toEqual([...LANDMARKS].sort());
    for (const kind of all) {
      const { svg, lines } = sheet(kind);
      expect(svg, kind).not.toContain(`<g transform="translate(${x} ${y})`);
      expect(svg, kind).not.toMatch(/NaN|Infinity|undefined/);
      // Without the engravings it is drawn by lines, as before.
      expect(lines, kind).toContain(`<g transform="translate(${x} ${y})`);
    }
    // And every kind is in one group for choosing among them, and one only.
    expect(LANDMARK_GROUPS.flatMap((g) => g.kinds).sort()).toEqual([...LANDMARKS].sort());
    expect(LANDMARK_GROUPS.every((g) => g.label && g.kinds.length)).toBe(true);
  });

  it('let the country be put down a piece at a time, each piece keeping only its own ground', () => {
    const [x, y] = inland;
    const wood = paint(cleared(NEW_WORLD), brushed([[x, y]], 110, 'wood'));
    const trees = (s: typeof wood) => makeWorld(s).trees.length;
    const before = trees(wood);
    expect(before).toBeGreaterThan(40);
    // A single tree set in a wood takes a tree's room, where a castle clears a castle's ground.
    const forTree = before - trees(addLandmark(wood, 'onetree', x, y, '')!);
    const forCastle = before - trees(addLandmark(wood, 'castle', x, y, '')!);
    expect(forTree).toBeLessThan(12);
    expect(forCastle).toBeGreaterThan(forTree * 2);
    // A sheet takes many such pieces, and each is a landmark like any other: moved, sized, given its engraving, taken away.
    expect(MOST_LANDMARKS).toBeGreaterThanOrEqual(200);
    let s = cleared(NEW_WORLD);
    for (const [i, kind] of (['mountain', 'range', 'hill', 'wood', 'pinewood', 'grove', 'onetree', 'ship'] as const).entries()) s = addLandmark(s, kind, x - 140 + i * 40, y, '')!;
    const svg = bare(drawWorld(makeWorld(s), { art: ART }).svg);
    for (const kind of ['mountain', 'range', 'hill', 'woods', 'pines', 'grove', 'tree']) expect(uses(svg, kind), kind).toHaveLength(1);
    expect(soundChanges(JSON.parse(JSON.stringify(s.changes)))).toEqual(s.changes);
  });

  it('draw a city, a town or a landmark with the engraving chosen for it, and otherwise with the one its place gives', () => {
    const [x, y] = inland;
    const id = (svg: string, kind: string) => Number(new RegExp(`<use href="#w-${kind}-(\\d+)"`).exec(svg)![1]);
    let s = addTown(cleared(NEW_WORLD), x, y, 'Chosen')!;
    const byPlace = id(bare(drawWorld(makeWorld(s), { art: ART }).svg), 'town');
    const other = (byPlace + 7) % sizes.town.length;
    s = lookTown(s, 0, other);
    expect(s.changes!.towns[0]).toEqual({ x, y, capital: false, look: other });
    expect(makeWorld(s).towns[0].look).toBe(other);
    expect(id(bare(drawWorld(makeWorld(s), { art: ART }).svg), 'town')).toBe(other);
    // Given none, it is by its place again; and what could not be an engraving's number is not taken.
    expect(lookTown(s, 0, null).changes!.towns[0]).toEqual({ x, y, capital: false });
    for (const bad of [-1, 1.5, 1000, Number.NaN]) expect(lookTown(s, 0, bad).changes!.towns[0], String(bad)).not.toHaveProperty('look');
    expect(looksOf('town')).toBe('town');
    expect(looksOf('city')).toBe('city');
    // A landmark the same; and one made another kind of thing forgets the engraving chosen for the old kind.
    s = changeLandmark(addLandmark(s, 'castle', x + 200, y, 'The Keep')!, 0, { look: 9 });
    expect(s.changes!.landmarks![0]).toEqual({ kind: 'castle', x: x + 200, y, name: 'The Keep', look: 9 });
    expect(id(bare(drawWorld(makeWorld(s), { art: ART }).svg), 'castle')).toBe(9);
    expect(changeLandmark(s, 0, { kind: 'tower', look: undefined }).changes!.landmarks![0]).toEqual({ kind: 'tower', x: x + 200, y, name: 'The Keep' });
    expect(changeLandmark(s, 0, { look: 2.5 }).changes!.landmarks![0]).not.toHaveProperty('look');
    // Both are among the things a kept map remembers.
    expect(soundChanges(JSON.parse(JSON.stringify(s.changes)))).toEqual(s.changes);
  });

  it('draw no city on another: those put on top of one another are moved apart, and each keeps the place it was given', () => {
    const [x, y] = inland;
    let s = cleared(NEW_WORLD);
    // A chief city, and four towns put down on it and on one another.
    s = addTown(s, x, y, 'Crown', true)!;
    for (const [dx, dy] of [[4, 2], [-10, 6], [12, -4], [0, 10]]) s = addTown(s, x + dx, y + dy, `Town ${dx}`)!; // prettier-ignore
    const map = makeWorld(s);
    const boxes = [...bare(drawWorld(map, { art: ART }).svg).matchAll(/<use href="#w-(city|town)-(\d+)" transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)"\/>/g)].map((m) => {
      const stamp = sizes[m[1]][Number(m[2])];
      const [left, top, k] = [Number(m[3]), Number(m[4]), Number(m[5])];
      return { kind: m[1], x0: left, y0: top, x1: left + stamp.w * k, y1: top + stamp.h * k * 0.93 };
    });
    expect(boxes).toHaveLength(5);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const over = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
        expect(over, `${i} on ${j}`).toBe(false);
      }
    // The chief city gave way least: it is still about where it was put.
    const crown = boxes.find((b) => b.kind === 'city')!;
    expect(Math.abs((crown.x0 + crown.x1) / 2 - x)).toBeLessThan(20);
    // Where each was put is unchanged: only the drawing moves them.
    expect(map.towns.map((t) => [t.x, t.y])).toEqual(s.changes!.towns.map((t) => [t.x, t.y]));
    // Towns that stand clear of one another are drawn where they stand.
    const clear = makeWorld(addTown(addTown(cleared(NEW_WORLD), x - 150, y, 'West')!, x + 150, y, 'East')!);
    const mids = [...bare(drawWorld(clear, { art: ART }).svg).matchAll(/<use href="#w-town-(\d+)" transform="translate\(([-\d.]+) [-\d.]+\) scale\(([\d.]+)\)"\/>/g)].map(
      (m) => Number(m[2]) + (sizes.town[Number(m[1])].w * Number(m[3])) / 2,
    );
    expect(mids.sort((p, q) => p - q).map(Math.round)).toEqual([x - 150, x + 150]);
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
    expect(oros.landmarks.find((l) => l.name === 'The Rift')).toMatchObject({ kind: 'name', turn: -31 });
  });
});
