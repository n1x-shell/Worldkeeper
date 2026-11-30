/** World maps (1.1.0): made from a number and a few choices, the same every time, and drawn as a picture a browser will show. */
import { describe, expect, it } from 'vitest';
import { AMOUNTS, LAYOUTS, NEW_WORLD, SHEET, drawWorld, makeWorld, type WorldSettings } from '../shared/world/index.js';

/** A drawing a browser will show as a picture: nothing said twice in one mark, nothing left open, no name used that was never made. */
function wellFormed(svg: string, what: string) {
  for (const tag of svg.match(/<[a-zA-Z][^>]*>/g) ?? []) {
    const names = [...tag.matchAll(/\s([a-zA-Z:-]+)="/g)].map((m) => m[1]);
    expect(new Set(names).size, `${what}: ${tag.slice(0, 160)}`).toBe(names.length);
  }
  for (const t of ['g', 'svg', 'text', 'clipPath', 'defs', 'filter', 'radialGradient', 'style']) {
    const opened = (svg.match(new RegExp(`<${t}\\b[^>]*[^/]>|<${t}>`, 'g')) ?? []).length;
    expect(opened, `${what}: <${t}> left open`).toBe((svg.match(new RegExp(`</${t}>`, 'g')) ?? []).length);
  }
  const made = new Set([...svg.matchAll(/\sid="([\w-]+)"/g)].map((m) => m[1]));
  for (const [, id] of svg.matchAll(/url\(#([\w-]+)\)/g)) expect(made.has(id), `${what}: #${id} is used and never made`).toBe(true);
  expect(svg, `${what}: a number that is not one`).not.toMatch(/NaN|undefined|Infinity/);
}
const FONT = `data:font/woff2;base64,${Buffer.from('not really a font').toString('base64')}`;

describe('a world map', () => {
  it('is the same every time for the same choices, and another for another number', () => {
    const a = makeWorld(NEW_WORLD);
    expect(JSON.stringify(makeWorld({ ...NEW_WORLD }))).toBe(JSON.stringify(a));
    expect(drawWorld(a).svg).toBe(drawWorld(makeWorld(NEW_WORLD)).svg);
    expect(JSON.stringify(makeWorld({ ...NEW_WORLD, seed: NEW_WORLD.seed + 1 }).coast)).not.toBe(JSON.stringify(a.coast));
  });

  it('has land and sea, cities and lettering, in every shape, and draws as a picture', () => {
    for (const layout of LAYOUTS)
      for (const seed of [3, 12, 77]) {
        const what = `${layout} ${seed}`;
        const map = makeWorld({ ...NEW_WORLD, layout, seed });
        expect(map.coast.length, what).toBeGreaterThan(0);
        expect(map.swell.length, `${what}: no open sea`).toBeGreaterThan(50);
        expect(map.towns.length, what).toBeGreaterThanOrEqual(3);
        expect(map.towns.filter((t) => t.capital).length, what).toBeGreaterThanOrEqual(1);
        expect(
          map.labels.some((l) => l.kind === 'realm'),
          what,
        ).toBe(true);
        // Everything written or built is on the sheet.
        for (const p of [...map.towns, ...map.labels]) {
          expect(p.x, what).toBeGreaterThan(0);
          expect(p.x, what).toBeLessThan(SHEET.w);
          expect(p.y, what).toBeGreaterThan(0);
          expect(p.y, what).toBeLessThan(SHEET.h);
        }
        // No name is used twice on one map.
        const names = [...map.towns.map((t) => t.name), ...map.labels.map((l) => l.lines.join(' '))];
        expect(new Set(names).size, `${what}: ${names.join(', ')}`).toBe(names.length);
        // A realm's name and a city do not sit on one another.
        for (const l of map.labels.filter((x) => x.kind === 'realm'))
          for (const t of map.towns.filter((x) => x.capital))
            expect(Math.abs(l.x - t.x) < l.w / 2 && Math.abs(l.y - t.y) < l.h / 2, `${what}: ${l.lines.join(' ')} is written over ${t.name}`).toBe(false);
        wellFormed(drawWorld(map).svg, what);
      }
  });

  it('follows the choices: more sea is less land, more heights are more mountains, more woods more trees', () => {
    const count = (more: Partial<WorldSettings>) => makeWorld({ ...NEW_WORLD, ...more });
    for (const layout of LAYOUTS) {
      const [little, much] = [count({ layout, sea: 'few' }), count({ layout, sea: 'many' })];
      expect(much.swell.length, `${layout}: sea`).toBeGreaterThan(little.swell.length);
    }
    expect(count({ mountains: 'many' }).peaks.length).toBeGreaterThan(count({ mountains: 'few' }).peaks.length);
    expect(count({ woods: 'many' }).trees.length).toBeGreaterThan(count({ woods: 'few' }).trees.length);
    expect(count({ realms: 3, towns: 0 }).towns.every((t) => t.capital)).toBe(true);
    expect(count({ realms: 3, towns: 0 }).towns.length).toBeLessThanOrEqual(3);
    expect(count({ realms: 99, towns: 99 }).towns.length).toBeLessThanOrEqual(24);
    expect(AMOUNTS).toEqual(['few', 'some', 'many']);
  });

  it('is drawn as asked: its title, its size, what is shown', () => {
    const map = makeWorld(NEW_WORLD);
    const full = drawWorld(map, { title: 'Ost & <mark>' });
    expect(full.svg).toContain('OST &amp; &lt;MARK&gt;');
    expect(full.svg).not.toContain('<mark>');
    expect([full.width, full.height]).toEqual([2000, 1126]);
    expect(drawWorld(map, { px: 4000 })).toMatchObject({ width: 4000, height: 2252 });
    expect(drawWorld(map, { px: 99999 }).width).toBe(8000);
    expect(drawWorld(map, { title: '' }).svg).not.toContain('letter-spacing="9"');
    expect(full.svg).toContain('stroke-dasharray="7 5"');
    expect(drawWorld(map, { borders: false }).svg).not.toContain('stroke-dasharray="7 5"');
    expect(drawWorld(map, { roads: false }).svg).not.toContain('stroke-dasharray="0.1 8"');
  });

  it('is lettered in the faces it is given, and takes nothing that is not a font', () => {
    const map = makeWorld(NEW_WORLD);
    const plain = drawWorld(map).svg;
    expect(plain).not.toContain('@font-face');
    const lettered = drawWorld(map, { fonts: { caps: FONT, hand: FONT } }).svg;
    expect(lettered).toContain('@font-face{font-family:WkCaps');
    expect(lettered).toContain('@font-face{font-family:WkHand');
    wellFormed(lettered, 'lettered');
    for (const bad of ['https://example.com/a.woff2', 'data:text/html;base64,AAAA', 'data:font/woff2;base64,AAAA)}</style><script>', ''])
      expect(drawWorld(map, { fonts: { caps: bad, hand: bad } }).svg, bad).toBe(plain);
  });

  it('is made quickly enough to choose by eye', () => {
    const t = Date.now();
    for (const layout of LAYOUTS) drawWorld(makeWorld({ ...NEW_WORLD, layout, seed: 5 }));
    expect(Date.now() - t).toBeLessThan(8000);
  });
});
