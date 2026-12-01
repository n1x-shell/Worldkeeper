/**
 * A part of a world map made again (1.1.11): other places for its towns, on the whole map or in one region, with the
 * chief cities and their regions or without; and other names in a manner. Whatever is not asked for stays as it was.
 */
import { describe, expect, it } from 'vitest';
import {
  NAME_MANNERS,
  NEW_WORLD,
  OROS_WORLD,
  addLandmark,
  brushed,
  makeWorld,
  moveTown,
  onLand,
  otherNames,
  otherPlaces,
  paint,
  soundChanges,
  type WorldMap,
  type WorldSettings,
} from '../shared/world/index.js';

const first = makeWorld(NEW_WORLD);
const chiefs = first.towns.filter((t) => t.capital).length;
const at = (m: WorldMap) => m.towns.map((t) => `${t.x},${t.y}`);
const names = (m: WorldMap) => m.towns.map((t) => t.name);
const lettering = (m: WorldMap, kind: string) => m.labels.filter((l) => l.kind === kind).map((l) => `${l.slot}: ${l.lines.join(' ')} at ${Math.round(l.x)},${Math.round(l.y)}`);
/** The land and the water of a map. (Its mountains and woods give way to names and cities, so they are not counted here.) */
const land = (m: WorldMap) => ({ coast: m.coast, cliffs: m.cliffs, chasms: m.chasms });

describe('a part of a world map made again (1.1.11)', () => {
  it('finds other places for the lesser towns: each on land, in its own region, apart from the rest; the chief cities and the land are left', () => {
    const { settings, count } = otherPlaces(NEW_WORLD, 5);
    const map = makeWorld(settings);
    expect(count).toBe(first.towns.length - chiefs);
    expect(map.towns).toHaveLength(first.towns.length);
    map.towns.forEach((t, i) => {
      const was = first.towns[i];
      expect(t.name).toBe(was.name);
      expect(t.capital).toBe(was.capital);
      expect(t.realm).toBe(was.realm);
      expect(onLand(map, t.x, t.y)).toBe(true);
      if (t.capital) expect([t.x, t.y]).toEqual([was.x, was.y]);
      else expect([t.x, t.y]).not.toEqual([was.x, was.y]);
      for (const o of map.towns) if (o !== t) expect(Math.hypot(o.x - t.x, o.y - t.y)).toBeGreaterThan(100);
    });
    expect(land(map)).toEqual(land(first));
    expect(lettering(map, 'realm')).toEqual(lettering(first, 'realm'));
    expect(lettering(map, 'sea')).toEqual(lettering(first, 'sea'));
    // What it gives is a map changed by hand like any other: its changes are sound, and it is made the same again.
    expect(soundChanges(JSON.parse(JSON.stringify(settings.changes)))).toEqual(settings.changes);
    expect(makeWorld(settings)).toEqual(map);
    // The same number gives the same places, and another number others.
    expect(at(makeWorld(otherPlaces(NEW_WORLD, 5).settings))).toEqual(at(map));
    expect(at(makeWorld(otherPlaces(NEW_WORLD, 6).settings))).not.toEqual(at(map));
  });

  it('keeps to one region when asked, and leaves the towns it is told to leave', () => {
    const region = first.towns.find((t) => !t.capital)!.realm;
    const inIt = first.towns.map((t, i) => (!t.capital && t.realm === region ? i : -1)).filter((i) => i >= 0);
    const one = otherPlaces(NEW_WORLD, 7, { region });
    const map = makeWorld(one.settings);
    expect(one.count).toBe(inIt.length);
    map.towns.forEach((t, i) => {
      if (inIt.includes(i)) expect([t.x, t.y]).not.toEqual([first.towns[i].x, first.towns[i].y]);
      else expect([t.x, t.y]).toEqual([first.towns[i].x, first.towns[i].y]);
      expect(t.realm).toBe(first.towns[i].realm);
    });
    // Told to leave some, it leaves them.
    const lesser = first.towns.map((t, i) => (t.capital ? -1 : i)).filter((i) => i >= 0);
    const stay = lesser.slice(0, 3);
    const some = otherPlaces(NEW_WORLD, 7, { stay });
    expect(some.count).toBe(lesser.length - stay.length);
    const kept = makeWorld(some.settings);
    for (const i of stay) expect([kept.towns[i].x, kept.towns[i].y]).toEqual([first.towns[i].x, first.towns[i].y]);
    // A region with no lesser town has nothing to move, and the map is as it was.
    const empty = Array.from({ length: chiefs }, (_, k) => k).find((k) => !first.towns.some((t) => !t.capital && t.realm === k));
    if (empty !== undefined) {
      const none = otherPlaces(NEW_WORLD, 7, { region: empty });
      expect(none.count).toBe(0);
      expect(at(makeWorld(none.settings))).toEqual(at(first));
    }
  });

  it('moves the chief cities too when asked: each on the land it was on, its region and its towns with it, and its name across its new ground', () => {
    const { settings, count } = otherPlaces(NEW_WORLD, 9, { chiefs: true });
    const map = makeWorld(settings);
    expect(count).toBe(first.towns.length);
    map.towns.forEach((t, i) => {
      const was = first.towns[i];
      expect(t.capital).toBe(was.capital);
      expect(t.name).toBe(was.name);
      expect(onLand(map, t.x, t.y)).toBe(true);
      // A chief city is still its own region's, on the land it was on; a lesser town is still of the region it was of.
      expect(t.realm).toBe(was.capital ? i : was.realm);
      if (t.capital) expect(t.land).toBe(was.land);
      for (const o of map.towns) if (o !== t) expect(Math.hypot(o.x - t.x, o.y - t.y)).toBeGreaterThan(100);
    });
    expect(land(map)).toEqual(land(first));
    // Every region is still lettered, each name what it was, and on land.
    const [now, then] = [map.labels.filter((l) => l.kind === 'realm'), first.labels.filter((l) => l.kind === 'realm')];
    expect(now.map((l) => l.lines.join(' ')).sort()).toEqual(then.map((l) => l.lines.join(' ')).sort());
    expect(now.some((l) => !then.some((o) => o.slot === l.slot && Math.round(o.x) === l.x && Math.round(o.y) === l.y))).toBe(true);
    for (const l of now) expect(onLand(map, l.x, l.y)).toBe(true);
    // Lands and the sea are lettered where they were.
    expect(lettering(map, 'land')).toEqual(lettering(first, 'land'));
    expect(lettering(map, 'sea')).toEqual(lettering(first, 'sea'));
    expect(makeWorld(settings)).toEqual(map);
  });

  it('works on a map changed by hand: on land that was painted, never on a landmark, and with what was done by hand kept', () => {
    // A town dragged, a landmark put down, and the sea painted over the south of the sheet.
    const lesser = first.towns.findIndex((t) => !t.capital);
    let s: WorldSettings = moveTown(NEW_WORLD, lesser, first.towns[lesser].x + 12, first.towns[lesser].y);
    s = addLandmark(s, 'castle', first.towns[0].x + 90, first.towns[0].y + 10)!;
    s = paint(
      s,
      brushed(
        [
          [200, 1000],
          [1800, 1000],
        ],
        110,
        'sea',
      ),
    );
    const before = makeWorld(s);
    const again = otherPlaces(s, 11);
    const map = makeWorld(again.settings);
    expect(again.count).toBeGreaterThan(0);
    expect(again.settings.changes!.strokes).toEqual(s.changes!.strokes);
    expect(again.settings.changes!.landmarks).toEqual(s.changes!.landmarks);
    expect(map.coast).toEqual(before.coast);
    // A lesser town the sea had been painted over is on land again; a chief city is not moved, wherever it is.
    for (const t of map.towns) {
      if (t.capital) continue;
      expect(onLand(map, t.x, t.y)).toBe(true);
      expect(Math.hypot(t.x - map.landmarks[0].x, t.y - map.landmarks[0].y)).toBeGreaterThanOrEqual(64);
    }
    map.towns.forEach((t, i) => t.capital && expect([t.x, t.y]).toEqual([before.towns[i].x, before.towns[i].y]));
    // Oros, which is all by hand: every lesser town finds a place, each in its region.
    const oros = makeWorld(OROS_WORLD.settings);
    const moved = otherPlaces(OROS_WORLD.settings, 4);
    const next = makeWorld(moved.settings);
    expect(moved.count).toBe(oros.towns.filter((t) => !t.capital).length);
    next.towns.forEach((t, i) => expect(t.realm).toBe(oros.towns[i].realm));
    expect(moved.settings.changes!.lines).toEqual(OROS_WORLD.settings.changes!.lines);
  });

  it('names a region and its towns again in a manner, and nothing else', () => {
    const region = first.towns.find((t) => !t.capital)!.realm;
    const { settings, count } = otherNames(NEW_WORLD, 3, { manner: 'dwarven', region });
    const map = makeWorld(settings);
    const inIt = first.towns.map((t, i) => (t.realm === region ? i : -1)).filter((i) => i >= 0);
    expect(count).toBe(inIt.length + 1);
    // Nothing has moved.
    expect(at(map)).toEqual(at(first));
    expect(land(map)).toEqual(land(first));
    map.towns.forEach((t, i) => {
      if (inIt.includes(i)) expect(t.name).not.toBe(first.towns[i].name);
      else expect(t.name).toBe(first.towns[i].name);
      expect(t.name.trim()).not.toBe('');
    });
    const said = (m: WorldMap, slot: number) => m.labels.find((l) => l.kind === 'realm' && l.slot === slot)!.lines.join(' ');
    for (let k = 0; k < chiefs; k++) {
      if (k === region) expect(said(map, k)).not.toBe(said(first, k));
      else expect(said(map, k)).toBe(said(first, k));
    }
    expect(lettering(map, 'land')).toEqual(lettering(first, 'land'));
    expect(lettering(map, 'sea')).toEqual(lettering(first, 'sea'));
    // No two things on the map are called the same.
    expect(new Set(names(map)).size).toBe(map.towns.length);
    // The map's own manner, for what is added to it later, is what it was.
    expect(settings.manner).toBe(NEW_WORLD.manner);
    // The same number and manner give the same names; another number, or another manner, others.
    expect(names(makeWorld(otherNames(NEW_WORLD, 3, { manner: 'dwarven', region }).settings))).toEqual(names(map));
    expect(names(makeWorld(otherNames(NEW_WORLD, 4, { manner: 'dwarven', region }).settings))).not.toEqual(names(map));
    expect(names(makeWorld(otherNames(NEW_WORLD, 3, { manner: 'elven', region }).settings))).not.toEqual(names(map));
    expect(NAME_MANNERS).toContain('dwarven');
  });

  it('names the whole map again, but for what it is told to leave: the parts tied to records', () => {
    const stay = { towns: [0, chiefs], realms: [0], sea: true };
    const { settings, count } = otherNames(NEW_WORLD, 8, { manner: 'grim', stay });
    const map = makeWorld(settings);
    const lands = first.labels.filter((l) => l.kind === 'land').length;
    expect(count).toBe(first.towns.length - 2 + (chiefs - 1) + lands);
    expect(at(map)).toEqual(at(first));
    map.towns.forEach((t, i) => {
      if (stay.towns.includes(i)) expect(t.name).toBe(first.towns[i].name);
      else expect(t.name).not.toBe(first.towns[i].name);
    });
    const said = (m: WorldMap, kind: string, slot: number) => m.labels.find((l) => l.kind === kind && l.slot === slot)?.lines.join(' ');
    expect(said(map, 'realm', 0)).toBe(said(first, 'realm', 0));
    for (let k = 1; k < chiefs; k++) expect(said(map, 'realm', k)).not.toBe(said(first, 'realm', k));
    for (let j = 0; j < lands; j++) expect(said(map, 'land', j)).not.toBe(said(first, 'land', j));
    expect(said(map, 'sea', 0)).toBe(said(first, 'sea', 0));
    // Lettering is where it was, whatever it now says.
    const where = (m: WorldMap) => m.labels.map((l) => `${l.kind}${l.slot}@${Math.round(l.x)},${Math.round(l.y)}`).sort();
    expect(where(map)).toEqual(where(first));
    // Without being told to leave it, the sea is named again as well.
    const all = makeWorld(otherNames(NEW_WORLD, 8, { manner: 'grim' }).settings);
    expect(said(all, 'sea', 0)).not.toBe(said(first, 'sea', 0));
  });
});
