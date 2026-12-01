/**
 * The way down from a world map (1.1.7): a region, or the country about a city, drawn closer as a sheet of its own;
 * what a town's plan is like for the ground the town stands on; and the records made of a map's parts.
 */
import { describe, expect, it } from 'vitest';
import {
  CLOSER,
  CLOSER_TIMES,
  NEW_WORLD,
  NO_LINKS,
  OROS_WORLD,
  SHEET,
  addLandmark,
  closerSheet,
  closerWindow,
  drawWorld,
  greatTown,
  makeWorld,
  onLand,
  planOfTown,
  soundChanges,
  soundView,
  terrainOf,
  unrecorded,
  type KeptWorld,
} from '../shared/world/index.js';
import { readTerrain } from '../shared/places.js';

const NEW: KeptWorld = { settings: NEW_WORLD, title: 'The World', borders: true, roads: true, links: NO_LINKS };
const first = makeWorld(NEW_WORLD);
/** How often a part and the map it is a part of agree on what is land, over the part's sheet (away from its very edge). */
function agreement(over: KeptWorld, part: KeptWorld): number {
  const [a, b] = [makeWorld(over.settings), makeWorld(part.settings)];
  const [was, v] = [over.settings.view ?? { x: 0, y: 0, k: 1 }, part.settings.view!];
  let [same, all] = [0, 0];
  for (let y = 60; y < SHEET.h - 60; y += 23)
    for (let x = 60; x < SHEET.w - 60; x += 31) {
      // Where this place of the part is on the larger sheet.
      const [px, py] = [(v.x + x / v.k - was.x) * was.k, (v.y + y / v.k - was.y) * was.k];
      all++;
      if (onLand(a, px, py) === onLand(b, x, y)) same++;
    }
  return same / all;
}

describe('a part of a world map drawn closer (1.1.7)', () => {
  it('draws a region as a sheet of its own: the same land seen closer, its cities where they were', () => {
    const slot = 0;
    const part = closerSheet(NEW, { region: slot }, 3)!;
    expect(part).not.toBeNull();
    const v = part.settings.view!;
    expect(v.k).toBe(3);
    expect(v.x).toBeGreaterThanOrEqual(0);
    expect(v.x + SHEET.w / 3).toBeLessThanOrEqual(SHEET.w + 1e-6);
    expect(v.y + SHEET.h / 3).toBeLessThanOrEqual(SHEET.h + 1e-6);
    // The window is about the region's ground.
    const room = first.rooms[slot]!;
    const middle = [(Math.max(0, room[0]) + Math.min(SHEET.w, room[2])) / 2, (Math.max(0, room[1]) + Math.min(SHEET.h, room[3])) / 2];
    expect(Math.abs(v.x + SHEET.w / 6 - middle[0])).toBeLessThan(SHEET.w / 3);
    // Its land is the larger map's: the two agree nearly everywhere (a shore seen closer has small turns of its own).
    expect(agreement(NEW, part)).toBeGreaterThan(0.97);
    // It is a map like any other: it is made, and drawn, and nothing in it is out of place.
    const map = makeWorld(part.settings);
    expect(drawWorld(map, { title: part.title }).svg).not.toMatch(/NaN|Infinity|undefined/);
    expect(part.title).toBe(first.labels.find((l) => l.kind === 'realm' && l.slot === slot)!.lines.join(' '));
    // Its chief city is the region's, first and alone; every other city in the window is a town, each where it was.
    const chief = first.towns[slot];
    expect(map.towns[0]).toMatchObject({ capital: true, name: chief.name });
    expect(Math.abs(map.towns[0].x - (chief.x - v.x) * 3)).toBeLessThan(62);
    expect(part.settings.realms).toBe(1);
    expect(part.settings.names?.realms).toEqual([part.title]);
    // Whichever region it is and however close, the region's chief city is on its sheet: also where the region is larger than the window.
    first.rooms.forEach((_, k) => {
      for (const times of [2, 4, 6]) {
        const one = closerSheet(NEW, { region: k }, times)!;
        expect(makeWorld(one.settings).towns[0], `region ${k}, ${times} times`).toMatchObject({ capital: true, name: first.towns[k].name });
      }
    });
    expect(map.towns.filter((t) => t.capital).length).toBeLessThanOrEqual(1);
    for (const t of map.towns) expect(first.towns.some((o) => o.name === t.name)).toBe(true);
    // The larger map's rivers and roads run as they did: laid on it as lines, and it finds none of its own.
    expect(part.settings.changes?.only).toEqual(['rivers', 'roads']);
    expect(map.roads).toEqual([]);
    const lines = part.settings.changes?.lines ?? [];
    expect(map.rivers.length).toBe(lines.filter((l) => l.kind === 'river').length);
    expect(map.ways.length).toBe(lines.filter((l) => !['river', 'border'].includes(l.kind)).length);
    // It has one region, so no border but those laid on it from the larger map.
    expect(map.borders.length).toBe(lines.filter((l) => l.kind === 'border').length);
    // It is the same every time.
    expect(closerSheet(NEW, { region: slot }, 3)).toEqual(part);
  });

  it('draws the country about a city, on Oros: the painted land seen closer, with the brushwork that made it', () => {
    const oros = makeWorld(OROS_WORLD.settings);
    const town = oros.towns.findIndex((t) => t.name === 'Kaelholm');
    const part = closerSheet(OROS_WORLD, { town }, 4, 7)!;
    expect(part.under).toBe(7);
    expect(part.title).toBe('Kaelholm');
    const v = part.settings.view!;
    expect(v.k).toBe(4);
    // Oros is painted with the brush: the touches that reach the window come with it, where they are on Oros.
    expect(v.strokes!.length).toBeGreaterThan(50);
    expect(v.strokes!.length).toBeLessThan(OROS_WORLD.settings.changes!.strokes.length);
    expect(part.settings.changes!.strokes).toEqual([]);
    expect(part.settings.changes!.bare).toBe(true);
    expect(agreement(OROS_WORLD, part)).toBeGreaterThan(0.97);
    const map = makeWorld(part.settings);
    // Kaelholm is Kaelmar's chief city and is still the harbour city, in the middle of its sheet.
    const k = map.towns[0];
    expect(k).toMatchObject({ name: 'Kaelholm', capital: true, great: oros.towns[town].great });
    expect(Math.abs(k.x - SHEET.w / 2)).toBeLessThan(SHEET.w / 4);
    // Seen closer there is more of everything: more mountains and trees than the window had on the larger sheet.
    const inWindow = (list: { x: number; y: number }[]) => list.filter((p) => p.x > v.x && p.x < v.x + SHEET.w / 4 && p.y > v.y && p.y < v.y + SHEET.h / 4).length;
    expect(map.trees.length).toBeGreaterThan(inWindow(oros.trees) * 1.5);
    expect(drawWorld(map, { title: part.title }).svg).not.toMatch(/NaN|Infinity|undefined/);
    // The record of each thing goes with it.
    const linked: KeptWorld = {
      ...OROS_WORLD,
      links: { ...NO_LINKS, towns: oros.towns.map((_, i) => `SET-${i}`), realms: oros.towns.filter((t) => t.capital).map((_, i) => `REG-${i}`), sea: 'SEA-1' },
    };
    const with1 = closerSheet(linked, { town }, 4)!;
    expect(with1.links.towns[0]).toBe(`SET-${town}`);
    expect(with1.links.realms).toEqual([`REG-${oros.towns[town].realm}`]);
    expect(with1.links.sea).toBe('SEA-1');
    // And it says what it is a sheet of: the city's record, or the region's.
    expect(with1.of).toBe(`SET-${town}`);
    expect(closerSheet(linked, { region: 2 }, 3)!.of).toBe('REG-2');
    expect(part).not.toHaveProperty('of');
  });

  it('names the regions about it, carries landmarks and great places, and has no chief city when the region’s is off the sheet', () => {
    // A landmark and a great place on the larger map are on the part, where they were.
    const [x, y] = [first.towns[0].x + 30, first.towns[0].y - 70];
    const marked: KeptWorld = { ...NEW, settings: greatTown(addLandmark(NEW_WORLD, 'tower', x, y, 'The Watch')!, 0, 0) };
    const part = closerSheet(marked, { town: 0 }, 4)!;
    const map = makeWorld(part.settings);
    const v = part.settings.view!;
    expect(map.towns[0]).toMatchObject({ great: 0, capital: true });
    const tower = map.landmarks.find((l) => l.name === 'The Watch')!;
    expect(tower.kind).toBe('tower');
    expect(Math.abs(tower.x - (x - v.x) * 4)).toBeLessThan(1);
    // About a lesser town far from its chief city, the sheet has no chief city, and the region is a name on it if its lettering is there.
    const far = first.towns
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => !t.capital && t.realm >= 0)
      .sort((a, b) => Math.hypot(b.t.x - first.towns[b.t.realm].x, b.t.y - first.towns[b.t.realm].y) - Math.hypot(a.t.x - first.towns[a.t.realm].x, a.t.y - first.towns[a.t.realm].y))[0];
    const lone = closerSheet(NEW, { town: far.i }, 6)!;
    expect(lone.title).toBe(far.t.name);
    const chief = first.towns[far.t.realm];
    const lv = lone.settings.view!;
    const shown = chief.x > lv.x + 4 && chief.x < lv.x + SHEET.w / 6 - 4 && chief.y > lv.y + 4 && chief.y < lv.y + SHEET.h / 6 - 4;
    expect(makeWorld(lone.settings).towns.some((t) => t.capital)).toBe(shown);
    if (!shown) expect(lone.settings.realms).toBe(0);
  });

  it('goes closer by steps and no closer than a sheet is drawn; and is read back only if it makes sense', () => {
    expect(CLOSER_TIMES.every((n) => n >= CLOSER.least && n <= CLOSER.most)).toBe(true);
    const once = closerSheet(NEW, { town: 0 }, 4)!;
    const twice = closerSheet(once, { town: 0 }, 4)!;
    // Twice four is more than a sheet is drawn at: it is drawn as close as one is.
    expect(twice.settings.view!.k).toBe(CLOSER.most);
    expect(agreement(once, twice)).toBeGreaterThan(0.95);
    expect(closerSheet(twice, { town: 0 }, 2)).toBeNull();
    expect(closerWindow(first, { region: 99 }, 3)).toBeNull();
    expect(closerWindow(first, { town: 99 }, 3)).toBeNull();
    // A view and laid lines are kept when they are sound, and not when they are not.
    const c = once.settings.changes!;
    expect(soundChanges(c)).toEqual(c);
    expect(soundView(once.settings.view)).toEqual(once.settings.view);
    expect(soundView({ x: 10, y: 10, k: 40 })).toBeUndefined();
    expect(soundView({ x: -5, y: 10, k: 3 })).toBeUndefined();
    expect(soundView({ x: 10, y: 10, k: 3, strokes: [{ x: 1, y: 1, r: 500, what: 'land' }] })).toBeUndefined();
    const bad = (lines: unknown) => soundChanges({ ...c, lines });
    expect(bad([{ kind: 'canal', pts: [[0, 0], [5, 5]] }])).toBeUndefined(); // prettier-ignore
    expect(bad([{ kind: 'river', pts: [[0, 0]] }])).toBeUndefined();
    expect(bad([{ kind: 'river', pts: [[0, 0], [1e9, 5]] }])).toBeUndefined(); // prettier-ignore
    expect(soundChanges({ ...c, only: ['rivers', 'weather'] })!.only).toEqual(['rivers']);
  });

  it('draws lines laid on a map: rivers and borders beside those it finds, and roads, tracks, sea ways and walls', () => {
    const lines = [
      { kind: 'river' as const, pts: [[300, 300], [360, 380], [420, 420]] as [number, number][] }, // prettier-ignore
      { kind: 'road' as const, pts: [[500, 300], [600, 340]] as [number, number][] }, // prettier-ignore
      { kind: 'track' as const, pts: [[500, 400], [600, 440]] as [number, number][] }, // prettier-ignore
      { kind: 'seaway' as const, pts: [[900, 300], [1000, 340]] as [number, number][] }, // prettier-ignore
      { kind: 'wall' as const, pts: [[700, 500], [800, 500]] as [number, number][] }, // prettier-ignore
      { kind: 'border' as const, pts: [[100, 600], [200, 640], [300, 600]] as [number, number][] }, // prettier-ignore
    ];
    const hand = makeWorld(greatTown(NEW_WORLD, 0, 0)).towns.length;
    const s = greatTown(NEW_WORLD, 0, 0);
    const laid = makeWorld({ ...s, changes: { ...s.changes!, lines } });
    const plain = makeWorld(s);
    expect(laid.towns).toHaveLength(hand);
    expect(laid.rivers).toHaveLength(plain.rivers.length + 1);
    expect(laid.borders).toHaveLength(plain.borders.length + 1);
    expect(laid.ways.map((w) => w.kind)).toEqual(['road', 'track', 'seaway', 'wall']);
    // Each is drawn in its own manner; roads and sea ways can be left off, and a wall stays.
    const svg = drawWorld(laid).svg;
    expect(svg).toMatch(/stroke-width="2" opacity="0\.82"/);
    expect(svg).toMatch(/stroke-width="3\.4" stroke-dasharray="9 2\.5"/);
    const off = drawWorld(laid, { roads: false }).svg;
    expect(off).not.toMatch(/stroke-width="2" opacity="0\.82"/);
    expect(off).toMatch(/stroke-width="3\.4" stroke-dasharray="9 2\.5"/);
    // Asked to find none of its own, a map has only what is laid on it.
    const only = makeWorld({ ...s, changes: { ...s.changes!, lines, only: ['rivers', 'roads'] } });
    expect(only.rivers).toHaveLength(1);
    expect(only.roads).toEqual([]);
  });
});

describe('the way down from a world map (1.1.7)', () => {
  it('knows the ground each city stands on and each region mostly is, and the room each region takes', () => {
    expect(first.ground.towns).toHaveLength(first.towns.length);
    expect(first.ground.realms).toHaveLength(first.towns.filter((t) => t.capital).length);
    for (const g of [...first.ground.towns, ...first.ground.realms]) expect(g.length).toBeGreaterThan(0);
    // Open ground is said only of what is nothing else.
    for (const g of first.ground.towns) if (g.includes('open')) expect(g.filter((x) => x !== 'river')).toEqual(['open']);
    expect(first.rooms).toHaveLength(first.ground.realms.length);
    first.rooms.forEach((r, k) => {
      expect(r, `region ${k}`).not.toBeNull();
      // Its chief city stands in it, or hard by: a region is the ground nearest its city, give or take.
      expect(first.towns[k].x).toBeGreaterThan(r![0] - 300);
      expect(first.towns[k].x).toBeLessThan(r![2] + 300);
    });
    // Oros: Kaelholm is on its shore, and the Verdant Rebirth is a wood.
    const oros = makeWorld(OROS_WORLD.settings);
    expect(oros.ground.towns[oros.towns.findIndex((t) => t.name === 'Kaelholm')]).toContain('coast');
    const verdant = oros.labels.find((l) => l.kind === 'realm' && /VERDANT/.test(l.lines.join(' ')))!.slot;
    expect(oros.ground.realms[verdant]).toContain('forest');
  });

  it('lays a town’s plan out to suit where the town stands, and says a record’s terrain in words the tables read', () => {
    const oros = makeWorld(OROS_WORLD.settings);
    const at = (name: string) => oros.towns.findIndex((t) => t.name === name);
    // A chief city on its shore: a walled city with a harbour, in districts.
    expect(planOfTown(oros, at('Kaelholm'))).toMatchObject({ kind: 'settlement', town: 'city', water: 'coast', walled: true, districts: true });
    // A lesser town is a town, and walled only among mountains.
    const lesser = oros.towns.findIndex((t, i) => !t.capital && !oros.ground.towns[i].includes('mountain') && !oros.ground.towns[i].includes('coast') && !oros.ground.towns[i].includes('river'));
    expect(planOfTown(oros, lesser)).toMatchObject({ town: 'town', water: 'none', walled: false, districts: false });
    const wooded = oros.towns.findIndex((_, i) => oros.ground.towns[i].includes('forest'));
    if (wooded >= 0) expect(planOfTown(oros, wooded)!.around).toBe('woods');
    const open = oros.towns.findIndex((_, i) => oros.ground.towns[i].includes('open'));
    expect(planOfTown(oros, open)!.around).toBe('fields');
    // Drawn small it is a village; drawn large, a city.
    expect(planOfTown({ ...oros, towns: oros.towns.map((t, i) => (i === lesser ? { ...t, size: 'small' } : t)) }, lesser)!.town).toBe('village');
    expect(planOfTown({ ...oros, towns: oros.towns.map((t, i) => (i === lesser ? { ...t, size: 'large' } : t)) }, lesser)).toMatchObject({ town: 'city', walled: true });
    expect(planOfTown(oros, 999)).toBeNull();
    expect(terrainOf(['coast', 'river', 'mountain'])).toBe('coast, mountains');
    expect(terrainOf(['forest'])).toBe('forest');
    expect(terrainOf(['marsh', 'waste', 'north', 'open'])).toBe('marsh, barrens, frozen, plains');
    expect(terrainOf(['river'])).toBe('');
    // Every word it writes is one the encounter tables read as a terrain.
    expect(readTerrain(terrainOf(['coast', 'mountain', 'forest', 'marsh', 'waste', 'north', 'open'])).sort()).toEqual(['arctic', 'coastal', 'desert', 'forest', 'grassland', 'mountain', 'swamp']);
  });

  it('lists what on a map has no record: regions first, then cities, then named landmarks', () => {
    const map = makeWorld(addLandmark(addLandmark(addLandmark(NEW_WORLD, 'tower', 600, 400, 'The Watch')!, 'castle', 700, 400, '')!, 'name', 800, 400, 'The Long Fells')!);
    const none = unrecorded(map, NO_LINKS);
    const regions = map.labels.filter((l) => l.kind === 'realm').length;
    expect(none.filter((p) => p.what === 'region')).toHaveLength(regions);
    expect(none.filter((p) => p.what === 'town')).toHaveLength(map.towns.length);
    // A landmark with no name, and a name alone, are not places to make records of.
    expect(none.filter((p) => p.what === 'landmark').map((p) => p.name)).toEqual(['The Watch']);
    expect(none.map((p) => p.what).join(' ')).toMatch(/^(region )+(town )+landmark$/);
    for (const p of none.filter((q) => q.what !== 'landmark')) expect(p.terrain, p.name).toMatch(/\w/);
    // A town says which region it stands in, so that its record can be kept under that region's.
    const town = none.find((p) => p.what === 'town' && p.i === 0)!;
    expect(town.region).toBe(map.towns[0].realm);
    // What is a record already is left out.
    const some = unrecorded(map, { ...NO_LINKS, realms: ['REG-1'], towns: ['SET-1', null, 'SET-3'], landmarks: ['LOC-1'] });
    expect(some.filter((p) => p.what === 'region')).toHaveLength(regions - 1);
    expect(some.filter((p) => p.what === 'town')).toHaveLength(map.towns.length - 2);
    expect(some.some((p) => p.what === 'landmark')).toBe(false);
  });
});
