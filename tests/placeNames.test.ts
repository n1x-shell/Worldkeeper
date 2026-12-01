/**
 * The lists of place names (1.1.5): towns and regions, sorted by what they suit, for a world map or a plan to draw on
 * when it must make a name up. Whatever is in the two lists is checked here, so that a name added later is caught if
 * it is one the lists have already, or is too near one.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MANNER_LABELS, NAME_MANNERS, REGION_NAMES, TOWN_NAMES, alike, placeNamer, suggestPlaceName, tooClose, type NameList } from '../shared/placenames/index.js';
import { LAYOUTS, NAME_LENGTH, NEW_WORLD, OROS_WORLD, addTown, makeWorld, moveTown } from '../shared/world/index.js';
import { byHand } from '../shared/world/edit.js';

const root = path.resolve(__dirname, '..');
const all = (lists: Record<string, NameList>) => Object.values(lists).flatMap((l) => l.names);
const listOf = (lists: Record<string, NameList>, name: string) => Object.keys(lists).find((k) => lists[k].names.includes(name)) ?? '';
const LAND = ['open', 'coast', 'mountain', 'forest', 'marsh', 'waste', 'north', 'isles', 'sea'];
const PLACES = ['dungeon', 'cave', 'mine', 'temple', 'fortress', 'tavern', 'ship', 'town', 'farm', 'fields', 'river', 'walled', 'tower', 'smithy', 'house', 'ruin', 'unearthly'];

describe('the lists of place names (1.1.5)', () => {
  it('are sorted into lists, each saying what it suits in words the makers of names know', () => {
    expect(Object.keys(TOWN_NAMES)).toHaveLength(20);
    expect(Object.keys(REGION_NAMES)).toHaveLength(12);
    expect(all(TOWN_NAMES).length).toBeGreaterThanOrEqual(900);
    expect(all(REGION_NAMES).length).toBeGreaterThanOrEqual(480);
    const tags = new Set([...LAND, ...PLACES, ...NAME_MANNERS]);
    for (const [key, list] of [...Object.entries(TOWN_NAMES), ...Object.entries(REGION_NAMES)]) {
      expect(list.label, key).toMatch(/\S/);
      expect(list.names.length, key).toBeGreaterThan(0);
      expect(Object.keys(list.fits).length, key).toBeGreaterThan(0);
      for (const [tag, much] of Object.entries(list.fits)) {
        expect(tags.has(tag), `${key} fits "${tag}", which nothing asks for`).toBe(true);
        expect(much, `${key}: ${tag}`).toBeGreaterThan(0);
      }
      for (const name of list.names) {
        // As it would be written: no stray spaces, short enough to be a town's name on a map, plain marks only.
        expect(name, key).toBe(name.trim().replace(/\s+/g, ' '));
        expect(name.length, name).toBeLessThanOrEqual(NAME_LENGTH);
        expect(name, key).toMatch(/^[A-Z][A-Za-z' -]+$/);
      }
    }
    // Every manner a world's names can be in has towns of its own; and every kind of ground has towns and regions.
    for (const manner of NAME_MANNERS) {
      expect(MANNER_LABELS[manner]).toMatch(/\S/);
      if (manner !== 'land')
        expect(
          Object.values(TOWN_NAMES).some((l) => (l.fits[manner] ?? 0) >= 3),
          manner,
        ).toBe(true);
    }
    for (const ground of ['open', 'coast', 'mountain', 'forest', 'marsh', 'waste', 'north']) {
      expect(
        Object.values(TOWN_NAMES).some((l) => l.fits[ground]),
        `towns for ${ground}`,
      ).toBe(true);
      expect(
        Object.values(REGION_NAMES).some((l) => l.fits[ground]),
        `regions for ${ground}`,
      ).toBe(true);
    }
  });

  it('hold no name twice, and no two that would be taken for one another', () => {
    const clashes: string[] = [];
    for (const lists of [TOWN_NAMES, REGION_NAMES]) {
      const names = all(lists);
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++) {
          // Cheap first: only names of nearly one length can be near one another.
          if (Math.abs(names[i].replace(/^The /, '').length - names[j].replace(/^The /, '').length) > 3) continue;
          const why = tooClose(names[i], names[j]);
          if (why) clashes.push(`${names[i]} (${listOf(lists, names[i])}) and ${names[j]} (${listOf(lists, names[j])}): ${why}`);
        }
    }
    // A town and a region may be named for one another (Witchfen in the Witchfens), but not be the same name.
    const plain = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z]/g, ''); // prettier-ignore
    const regions = new Map(all(REGION_NAMES).map((n) => [plain(n), n]));
    for (const town of all(TOWN_NAMES)) if (regions.has(plain(town))) clashes.push(`${town} is a town and ${regions.get(plain(town))} a region`);
    expect(clashes).toEqual([]);
    // The rule itself.
    expect(tooClose('Hollow Crown', 'The Hollow Crown')).toBe('the same');
    expect(tooClose("Kraken's Reach", 'Krakens Reach')).toBe('the same');
    expect(tooClose('Reedhaven', 'Reefhaven')).toBe('a letter apart');
    expect(tooClose('Darathis', 'Emrathis')).toMatch(/two letters apart/);
    // Two plain words joined are not too near for sharing their second word.
    expect(tooClose('Bellhaven', 'Millhaven')).toBeNull();
    expect(tooClose('Frostford', 'Frostgate')).toBeNull();
  });

  it('hold no name of a place in the world that comes with the app', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of fs.readdirSync(dir, { withFileTypes: true })) f.isDirectory() ? walk(path.join(dir, f.name)) : files.push(f.name);
    };
    walk(path.join(root, 'packs/worldkeeper'));
    const plain = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z]/g, ''); // prettier-ignore
    const places = files.map((f) => /^(?:SET|LOC|REG|CON|REA|DOM|RLM)-\d+_(.+)\.md$/.exec(f)?.[1].replace(/_/g, ' ')).filter((n): n is string => !!n);
    expect(places.length).toBeGreaterThan(80);
    const theirs = new Set(places.map(plain));
    expect([...all(TOWN_NAMES), ...all(REGION_NAMES)].filter((n) => theirs.has(plain(n)))).toEqual([]);
  });

  it('give a name that fits what is asked, the same every time, and none like another on the same sheet', () => {
    const coast = placeNamer(7);
    const got = Array.from({ length: 30 }, (_, i) => coast.town({ coast: 2 }, i));
    expect(got.every((n) => TOWN_NAMES.coastal.names.includes(n))).toBe(true);
    expect(new Set(got).size).toBe(30);
    for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) expect(alike(got[i], got[j]), `${got[i]} and ${got[j]}`).toBeLessThan(10);
    // The same number and asks give the same names; another number, others.
    const again = placeNamer(7);
    expect(Array.from({ length: 30 }, (_, i) => again.town({ coast: 2 }, i))).toEqual(got);
    const other = placeNamer(8);
    expect(Array.from({ length: 30 }, (_, i) => other.town({ coast: 2 }, i))).not.toEqual(got);
    // A name the sheet has already is kept clear of: nothing made after begins as it does.
    const kept = placeNamer(7);
    kept.keep('Frostholme');
    expect(Array.from({ length: 15 }, (_, i) => kept.town({ north: 2 }, i)).filter((n) => n.startsWith('Frost'))).toEqual([]);
    expect(alike('Frostford', 'Frostgate')).toBe(10);
    expect(alike('Frostford', 'The Frostbound Territories')).toBe(10);
    expect(alike("Pilgrim's Rest", "Martyr's Rest")).toBe(1);
    expect(alike('Stonebrook', 'Whitecrest')).toBe(0);
    // A region whose name says what it is, is one: no coast inland, no mountains on a plain, no isles on a mainland.
    const inland = placeNamer(3);
    const plains = Array.from({ length: 60 }, (_, i) => inland.region({ open: 2 }, i));
    expect(plains.filter((n) => /Coast|Shores|Mountains|Peaks|Highlands|Isles|Islands|Archipelago|Desert|Dunes|Marsh|Fens|Frozen|Sea\b/.test(n))).toEqual([]);
    const shore = placeNamer(3);
    expect(Array.from({ length: 40 }, (_, i) => shore.region({ coast: 2 }, i)).every((n) => REGION_NAMES.coasts.names.includes(n))).toBe(true);
    // A whole land's name is one word; a sea's says it is a sea, and a frozen one is in the north.
    const lands = placeNamer(5);
    expect(Array.from({ length: 12 }, (_, i) => lands.land({ open: 1 }, i)).every((n) => /^[A-Z][a-z']+$/.test(n) && n.length <= 11)).toBe(true);
    expect(placeNamer(5).sea({}, 0)).toMatch(/\bSea\b/);
    expect(Array.from({ length: 20 }, (_, i) => placeNamer(i).sea({}, 0)).filter((n) => /Frozen/.test(n))).toEqual([]);
    expect(Array.from({ length: 20 }, (_, i) => placeNamer(i).sea({ north: 1 }, 0)).some((n) => /Frozen/.test(n))).toBe(true);
  });

  it('suggest a name for a plan to suit the kind of place it is of', () => {
    const many = (plan: Parameters<typeof suggestPlaceName>[0]) => {
      const got: string[] = [];
      for (let n = 0; n < 12; n++) got.push(suggestPlaceName(plan, 400 + n, got));
      return got;
    };
    const from = (names: string[], ...lists: string[]) => names.every((n) => lists.some((l) => TOWN_NAMES[l].names.includes(n)));
    expect(from(many({ kind: 'cave' }), 'underground')).toBe(true);
    expect(from(many({ kind: 'dungeon' }), 'underground', 'ancient', 'grimdark')).toBe(true);
    expect(from(many({ kind: 'dungeon', rough: true }), 'underground', 'dwarven')).toBe(true);
    expect(from(many({ kind: 'building', use: 'temple' }), 'religious')).toBe(true);
    expect(from(many({ kind: 'building', use: 'keep' }), 'military')).toBe(true);
    expect(from(many({ kind: 'settlement', water: 'coast', around: 'open' }), 'coastal')).toBe(true);
    expect(from(many({ kind: 'settlement', water: 'none', around: 'woods' }), 'forest', 'elven')).toBe(true);
    expect(from(many({ kind: 'settlement', water: 'none', around: 'fields' }), 'rural')).toBe(true);
    expect(from(many({ kind: 'dungeon', land: 'void' }), 'cosmic')).toBe(true);
    // An inn and a ship are called as a sign is.
    for (const plan of [{ kind: 'building', use: 'tavern' }, { kind: 'ship' }] as const) {
      const signs = many(plan);
      expect(signs.every((n) => /^The \S+ \S/.test(n))).toBe(true);
      expect(signs.every((n) => TOWN_NAMES.unusual.names.includes(n.replace(/^The /, '')))).toBe(true);
    }
    // Asked again, it is another name each time; and the same plan and number, the same name.
    expect(new Set(many({ kind: 'building', use: 'house' })).size).toBe(12);
    expect(suggestPlaceName({ kind: 'cave' }, 9)).toBe(suggestPlaceName({ kind: 'cave' }, 9));
  });
});

describe('a world map named from the lists (1.1.5)', () => {
  const listed = new Set([...all(TOWN_NAMES), ...all(REGION_NAMES)].map((n) => n.toUpperCase()));
  const said = (map: ReturnType<typeof makeWorld>, kind: string) => map.labels.filter((l) => l.kind === kind).map((l) => l.lines.join(' '));

  it('names its towns, regions and lands from them when it is asked to, and is the same map', () => {
    for (const layout of LAYOUTS) {
      const plain = makeWorld({ ...NEW_WORLD, layout, seed: 21 });
      const map = makeWorld({ ...NEW_WORLD, layout, seed: 21, manner: 'land' });
      // Nothing of the land moves: only what things are called.
      expect(map.coast, layout).toEqual(plain.coast);
      expect(
        map.towns.map((t) => [t.x, t.y, t.capital]),
        layout,
      ).toEqual(plain.towns.map((t) => [t.x, t.y, t.capital]));
      expect(map.borders, layout).toEqual(plain.borders);
      for (const t of map.towns) expect(listed.has(t.name.toUpperCase()), `${layout}: ${t.name}`).toBe(true);
      for (const name of [...said(map, 'realm'), ...said(map, 'land')]) expect(listed.has(name), `${layout}: ${name}`).toBe(true);
      // No two of its names are alike.
      const names = [...map.towns.map((t) => t.name), ...said(map, 'realm'), ...said(map, 'land')];
      expect(new Set(names).size, layout).toBe(names.length);
      for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) expect(alike(names[i], names[j]), `${layout}: ${names[i]} and ${names[j]}`).toBeLessThan(10);
      // And it is the same every time.
      expect(makeWorld({ ...NEW_WORLD, layout, seed: 21, manner: 'land' }).towns.map((t) => t.name)).toEqual(map.towns.map((t) => t.name));
    }
    // Without being asked, a map's names are made of sounds as they always were: a map kept before is the same map.
    expect(makeWorld(NEW_WORLD).towns.some((t) => listed.has(t.name.toUpperCase()))).toBe(false);
  });

  it('suits each name to the ground: a town on the shore, in a wood, in the north', () => {
    const tally = { coast: [0, 0], forest: [0, 0], north: [0, 0], open: [0, 0] };
    const lists = (name: string) => listOf(TOWN_NAMES, name);
    for (let seed = 1; seed <= 12; seed++) {
      const settings = { ...NEW_WORLD, seed, towns: 14, manner: 'land' as const };
      const map = makeWorld(settings);
      for (const t of map.towns) {
        const list = lists(t.name);
        // A coastal name is only on the shore, and a frozen one only in the north of the sheet.
        if (list === 'coastal') tally.coast[0]++;
        if (list === 'frozen') {
          tally.north[0]++;
          expect(t.y, `${t.name} on map ${seed}`).toBeLessThan(1126 * 0.22);
        }
        if (list === 'swamp' || list === 'desert') throw new Error(`${t.name}: a map with no marsh or barrens has no town named for one`);
        if (['medieval', 'rural'].includes(list)) tally.open[0]++;
        if (['forest', 'elven'].includes(list)) tally.forest[0]++;
      }
    }
    expect(tally.coast[0]).toBeGreaterThan(5);
    expect(tally.forest[0]).toBeGreaterThan(5);
    expect(tally.open[0]).toBeGreaterThan(20);
    // A manner tilts them: in a grim world most towns have grim names, and its regions too.
    const grim = makeWorld({ ...NEW_WORLD, seed: 31, towns: 14, manner: 'grim' });
    expect(grim.towns.filter((t) => lists(t.name) === 'grimdark').length).toBeGreaterThan(grim.towns.length / 3);
    expect(said(grim, 'realm').some((n) => REGION_NAMES.grimdark.names.some((g) => g.toUpperCase() === n))).toBe(true);
    // Every manner makes a sound map.
    for (const manner of NAME_MANNERS)
      expect(
        makeWorld({ ...NEW_WORLD, seed: 4, manner }).towns.every((t) => t.name.length > 1),
        manner,
      ).toBe(true);
  });

  it('leaves the names a GM gave, and makes none like them', () => {
    const named = makeWorld({ ...NEW_WORLD, seed: 21, manner: 'land', names: { lands: ['Brannmark'], realms: ['The Stone Court'], towns: ['Harrowgate'], sea: 'The Grey Water' } });
    const unnamed = makeWorld({ ...NEW_WORLD, seed: 21, manner: 'land' });
    expect(named.towns[0].name).toBe('Harrowgate');
    expect(said(named, 'realm')[0]).toBe('THE STONE COURT');
    expect(said(named, 'land')[0]).toBe('BRANNMARK');
    expect(said(named, 'sea')[0]).toBe('THE GREY WATER');
    // Naming one town renames no other, unless the other's name was like the one given.
    const moved = named.towns.slice(1).filter((t, i) => t.name !== unnamed.towns[i + 1].name);
    for (const t of moved) expect(alike(unnamed.towns[named.towns.indexOf(t)].name, 'Harrowgate') + alike(unnamed.towns[named.towns.indexOf(t)].name, 'Brannmark')).toBeGreaterThan(0);
    expect(moved.length).toBeLessThan(3);
  });

  it('fixes a name made up for a town put down by hand, so that moving the town does not rename it', () => {
    const settings = byHand({ ...NEW_WORLD, seed: 21, manner: 'land' });
    const map = makeWorld(settings);
    // Worked by hand, every name is written down.
    expect(settings.names!.towns).toEqual(map.towns.map((t) => t.name));
    const shore = map.towns[0];
    const added = addTown(settings, shore.x + 30, shore.y + 30, '')!;
    const name = added.names!.towns.at(-1)!;
    expect(listed.has(name.toUpperCase())).toBe(true);
    expect(settings.names!.towns).not.toContain(name);
    const far = moveTown(added, added.changes!.towns.length - 1, 1000, 560);
    expect(makeWorld(far).towns.at(-1)!.name).toBe(name);
    // A chief city's region is named with it.
    const chief = addTown(settings, shore.x + 40, shore.y - 40, '', true)!;
    expect(listed.has(chief.names!.realms.at(-1)!.toUpperCase())).toBe(true);
    // A map without the lists is as it was: a town put down unnamed is named when the map is made.
    expect(addTown(byHand(NEW_WORLD), 900, 500, '')!.names!.towns.at(-1)).toBe('');
    // The map of Oros names what is added to it from the lists, and is itself as it was named.
    expect(OROS_WORLD.settings.manner).toBe('land');
    const { manner: _none, ...before } = OROS_WORLD.settings;
    expect(makeWorld(OROS_WORLD.settings).towns.map((t) => t.name)).toEqual(makeWorld(before).towns.map((t) => t.name));
  });
});
