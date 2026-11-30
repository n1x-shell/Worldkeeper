/** World maps (1.1.0): made from a number and a few choices, the same every time, and drawn as a picture a browser will show. */
import { describe, expect, it } from 'vitest';
import { AMOUNTS, LAYOUTS, NEW_WORLD, NO_LINKS, NO_NAMES, SHEET, drawWorld, fillNames, makeWorld, roomFor, worldPins, type WorldRecords, type WorldSettings } from '../shared/world/index.js';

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

describe('a world map named from records, and kept (1.1.1)', () => {
  const named: WorldSettings = {
    ...NEW_WORLD,
    names: { lands: ['Aetheris', 'Kaelmar'], realms: ['The Hollow Marches', 'The Tyrant’s Dominion'], towns: ['Hollow Refuge', '', 'Varkhaal'], sea: 'The Black Tides' },
  };

  it('takes the GM’s names where they are given, makes up the rest, and stays the same map', () => {
    const [plain, own] = [makeWorld(NEW_WORLD), makeWorld(named)];
    // Naming a part moves nothing: the same shores, cities in the same places, the same heights and woods.
    expect(JSON.stringify(own.coast)).toBe(JSON.stringify(plain.coast));
    expect(own.towns.map((t) => [t.x, t.y, t.capital])).toEqual(plain.towns.map((t) => [t.x, t.y, t.capital]));
    expect(own.rivers).toEqual(plain.rivers);
    expect(own.towns[0].name).toBe('Hollow Refuge');
    expect(own.towns[1].name).toBe(plain.towns[1].name);
    expect(own.towns[2].name).toBe('Varkhaal');
    const said = (kind: string, slot: number) => own.labels.find((l) => l.kind === kind && l.slot === slot)?.lines.join(' ');
    expect(said('land', 0)).toBe('AETHERIS');
    expect(said('land', 1)).toBe('KAELMAR');
    expect(said('realm', 0)).toBe('THE HOLLOW MARCHES');
    expect(said('sea', 0)).toBe('THE BLACK TIDES');
    expect(drawWorld(own).svg).toContain('>BLACK<');
    // A name is cut to what a sheet takes, and an empty one is no name.
    expect(makeWorld({ ...NEW_WORLD, names: { ...NO_NAMES, towns: ['x'.repeat(200), '   '] } }).towns[0].name).toHaveLength(40);
    expect(makeWorld({ ...NEW_WORLD, names: { ...NO_NAMES, towns: ['', '   '] } }).towns[1].name).toBe(plain.towns[1].name);
  });

  it('says which realm each city stands in', () => {
    const map = makeWorld(NEW_WORLD);
    const realms = map.towns.filter((t) => t.capital).length;
    map.towns.forEach((t, i) => {
      expect(t.realm).toBeGreaterThanOrEqual(0);
      expect(t.realm).toBeLessThan(realms);
      if (t.capital) expect(t.realm, `${t.name} is the chief city of its own realm`).toBe(i);
    });
  });

  it('gives its parts to a world’s records: a city to the realm it is kept under', () => {
    const map = makeWorld(NEW_WORLD);
    const realms = map.towns.filter((t) => t.capital).length;
    const records: WorldRecords = {
      lands: [{ id: 'CON-1', name: 'Aetheris' }],
      realms: Array.from({ length: realms }, (_, k) => ({ id: `REG-${k}`, name: `Realm ${k}` })),
      // Listed against the grain: the last realm's cities first.
      towns: Array.from({ length: realms * 2 }, (_, i) => ({ id: `SET-${i}`, name: `Town ${i}`, under: `REG-${realms - 1 - (i % realms)}` })),
    };
    const { names, links } = fillNames(map, records);
    expect(names.lands[0]).toBe('Aetheris');
    expect(links.realms).toEqual(records.realms.map((r) => r.id));
    map.towns.forEach((t, i) => {
      const record = records.towns.find((r) => r.id === links.towns[i]);
      // Every realm has two cities on record, so each chief city is one of its own realm's.
      if (t.capital) expect(record?.under, `${names.towns[i]} in realm ${i}`).toBe(`REG-${i}`);
    });
    // No record is used twice, and none is left out while there is a place for it.
    const used = links.towns.filter(Boolean);
    expect(new Set(used).size).toBe(used.length);
    expect(used.length).toBe(Math.min(map.towns.length, records.towns.length));
    expect(roomFor(records)).toEqual({ realms, towns: Math.min(14, realms) });
    expect(roomFor({ lands: [], realms: [], towns: [] })).toEqual({ realms: 1, towns: 0 });
  });

  it('keeps a land’s realms and cities on that land', () => {
    // Two lands and a sea between: each realm's chief city stands on one of them.
    const map = makeWorld(NEW_WORLD);
    const lands = map.labels.filter((l) => l.kind === 'land').length;
    expect(lands).toBe(2);
    const realms = map.towns.filter((t) => t.capital).length;
    const records: WorldRecords = {
      lands: [
        { id: 'CON-A', name: 'Aetheris', key: 'aetheris' },
        { id: '', name: 'Kaelmar', key: 'kaelmar' },
      ],
      realms: Array.from({ length: realms }, (_, k) => ({ id: `REG-${k}`, name: `Realm ${k}`, under: k % 2 ? 'aetheris' : 'kaelmar' })),
      towns: Array.from({ length: 40 }, (_, i) => ({ id: `SET-${i}`, name: `Town ${i}`, land: i % 2 ? 'aetheris' : 'kaelmar' })),
    };
    const { names, links } = fillNames(map, records);
    // A land with no record of its own is named, and has no pin.
    expect(names.lands).toEqual(['Aetheris', 'Kaelmar']);
    expect(links.lands).toEqual(['CON-A', null]);
    const key = (slot: number) => records.lands[slot]?.key;
    let onOwnLand = 0;
    map.towns.forEach((t, i) => {
      const town = records.towns.find((r) => r.id === links.towns[i]);
      if (t.land < 0 || !town) return;
      expect(town.land, `${names.towns[i]} stands on ${key(t.land)}`).toBe(key(t.land));
      onOwnLand++;
    });
    expect(onOwnLand).toBeGreaterThan(8);
    // A realm is on its own land wherever that land has a place for it.
    const placed = links.realms.map((id, k) => [records.realms.find((r) => r.id === id)?.under, key(map.towns[k].land)]);
    expect(placed.filter(([own, stands]) => own === stands).length).toBeGreaterThanOrEqual(
      Math.min(...['aetheris', 'kaelmar'].map((l) => Math.min(records.realms.filter((r) => r.under === l).length, map.towns.filter((t, k) => k < realms && key(t.land) === l).length))) * 2,
    );
  });

  it('pins each part that is a record where it is on the sheet', () => {
    const map = makeWorld(named);
    const pins = worldPins(map, { lands: ['CON-1', null], realms: ['REG-1'], towns: ['SET-1', null, 'SET-3'], sea: 'SEA-1' });
    expect(pins.map((p) => [p.kind, p.record, p.label])).toEqual([
      ['town', 'SET-1', 'Hollow Refuge'],
      ['town', 'SET-3', 'Varkhaal'],
      ...map.labels.flatMap((l) =>
        l.kind === 'realm' && l.slot === 0
          ? [['realm', 'REG-1', 'THE HOLLOW MARCHES']]
          : l.kind === 'land' && l.slot === 0
            ? [['land', 'CON-1', 'AETHERIS']]
            : l.kind === 'sea'
              ? [['sea', 'SEA-1', 'THE BLACK TIDES']]
              : [],
      ),
    ]);
    for (const p of pins) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(1);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(1);
    }
    expect(worldPins(map, NO_LINKS)).toEqual([]);
  });
});
