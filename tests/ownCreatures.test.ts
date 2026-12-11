/**
 * The GM's own monsters (1.1.26, UX review homebrew-1, -2, -8, -15, -16): listed with the books' creatures (marked
 * "Your own"), in the tracker's add box once, in encounter ideas when they have a Challenge Rating; search's "Make a
 * creature" row; the nearest names for a misspelt book creature; the encounter builder's starting party.
 */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { encounterCreatureData } from '../server/src/repo/bookData.js';
import { suggestEncounters } from '../server/src/repo/encounters.js';
import { exactCombatant, findCombatants, nearestNames } from '../shared/combatantSearch.js';
import { partyForEncounters } from '../shared/encounters.js';
import { goToMatches, type GoToEntry } from '../shared/goTo.js';
import { GO_TO_WORDS } from '../shared/goTo.js';

interface Row {
  id: string;
  name: string;
  kind: string;
  cr: string | null;
  ac: number | null;
  hp: number | null;
  source: string;
  own?: boolean;
}

async function world() {
  const ctx = tempContext();
  const gm = createApp(ctx);
  const add = async (name: string, type: string) => (await request(gm).post('/api/entities').send({ name, type, realm: 'world', body: '' })).body as { id: string };
  return { ctx, gm, add };
}

const LURKER = {
  kind: 'creature',
  meta: 'Large Monstrosity, Unaligned',
  ac: 13,
  hp: '6d10+12',
  speed: '30 ft., Swim 40 ft.',
  ab: [16, 12, 14, 3, 12, 5],
  cr: '2',
  actions: [{ name: 'Bite', text: 'Melee Attack Roll: +5.' }],
};

describe('the GM’s own stat blocks in Your Books', () => {
  it('lists them with the books’ creatures, marked as the GM’s own, and alone with ?own=1', async () => {
    const { gm, add } = await world();
    const before = (await request(gm).get('/api/books')).body.creatures as number;
    const lurker = await add('Mire Lurker', 'creature');
    await request(gm).put(`/api/statblocks/${lurker.id}`).send(LURKER).expect(200);
    const all = (await request(gm).get('/api/books/creatures')).body as Row[];
    expect(all[0]).toMatchObject({ id: lurker.id, name: 'Mire Lurker', kind: 'creature', cr: '2', ac: 13, hp: 45, source: 'Your own', own: true });
    expect(all.filter((c) => c.id === lurker.id)).toHaveLength(1);
    expect((await request(gm).get('/api/books/creatures?q=mire')).body.map((c: Row) => c.name)).toEqual(['Mire Lurker']);
    expect((await request(gm).get('/api/books/creatures?own=1')).body.map((c: Row) => c.id)).toEqual([lurker.id]);
    expect((await request(gm).get('/api/books')).body.creatures).toBe(before + 1);
    // Its stat block opens by the record's id; the stat block index marks it too, and lists it once.
    expect((await request(gm).get(`/api/statblocks/${lurker.id}`)).body).toMatchObject({ name: 'Mire Lurker', hpAvg: 45 });
    const index = (await request(gm).get('/api/statblocks')).body as Row[];
    expect(index.filter((s) => s.id === lurker.id)).toEqual([expect.objectContaining({ own: true })]);
  });

  it('files the books’ hazards as hazards, not creatures (homebrew-16)', async () => {
    const { gm } = await world();
    const all = (await request(gm).get('/api/books/creatures')).body as Row[];
    expect(all.find((c) => c.name === 'Cackle Fever')).toMatchObject({ kind: 'hazard', cr: null });
    expect(all.find((c) => c.name === 'Aboleth')).toMatchObject({ kind: 'creature' });
  });

  it('gives a short card the numbers of the book creature it names', async () => {
    const { gm, add } = await world();
    const frog = await add('Spitting Frog', 'creature');
    await request(gm).put(`/api/statblocks/${frog.id}`).send({ kind: 'creature', base: 'Giant Frog', changes: 'Spits acid.' }).expect(200);
    const row = ((await request(gm).get('/api/books/creatures?own=1')).body as Row[])[0];
    const book = ((await request(gm).get('/api/books/creatures?q=giant frog')).body as Row[]).find((c) => c.name === 'Giant Frog')!;
    expect(row).toMatchObject({ name: 'Spitting Frog', cr: book.cr, ac: book.ac, hp: book.hp });
  });
});

describe('the GM’s own creatures in encounter ideas (homebrew-2)', () => {
  it('draws on the GM’s own creatures with a Challenge Rating, not people or blocks without one', async () => {
    const { ctx, gm, add } = await world();
    const lurker = await add('Mire Lurker', 'creature');
    await request(gm).put(`/api/statblocks/${lurker.id}`).send(LURKER);
    const nameless = await add('Bog Thing', 'creature');
    await request(gm)
      .put(`/api/statblocks/${nameless.id}`)
      .send({ ...LURKER, cr: undefined });
    const captain = await add('Captain Vey', 'npc');
    await request(gm)
      .put(`/api/statblocks/${captain.id}`)
      .send({ ...LURKER, kind: 'npc' });
    // A block kept before 1.1.26 on a Creature record, filed as a person, still counts as a creature.
    const old = await add('Old Lurker', 'creature');
    await request(gm)
      .put(`/api/statblocks/${old.id}`)
      .send({ ...LURKER, kind: 'npc' });
    const own = encounterCreatureData(ctx.db).filter((c) => c.own);
    expect(own.map((c) => String(c.name)).sort((a, b) => a.localeCompare(b))).toEqual(['Mire Lurker', 'Old Lurker']);
    expect(own[0]).toMatchObject({ xp: 450, environment: ['any'], source: 'Your own' });
    // An idea that picks one marks it as the GM's own (the client links it to its record).
    let found = false;
    for (let seed = 0; seed < 40 && !found; seed++) {
      let x = seed / 40;
      const rng = () => ((x = (x * 9301 + 0.49297) % 1), x);
      const { ideas } = suggestEncounters(ctx.db, { level: 3, size: 4, rng });
      const hit = ideas.flatMap((i) => i.creatures).find((c) => c.id === lurker.id);
      if (hit) (expect(hit).toMatchObject({ own: true, cr: '2' }), (found = true));
    }
    expect(found).toBe(true);
  });
});

describe('the tracker’s add box (homebrew-2)', () => {
  const books = [
    { id: 'srd:goblin', name: 'Goblin', cr: '1/4', source: 'SRD 5.2.1' },
    { id: 'CRE-900', name: 'Mire Lurker', cr: '2', source: 'Your own' },
  ];
  const records = [{ id: 'CRE-900', name: 'Mire Lurker', type: 'creature' }];
  it('lists one of the GM’s own once, as the record', () => {
    expect(findCombatants('mire', books, records)).toEqual([{ from: 'record', id: 'CRE-900', name: 'Mire Lurker', type: 'creature' }]);
  });
  it('links Add on a name typed in full to the one creature of that name', () => {
    expect(exactCombatant('mire lurker ', findCombatants('mire lurker', books, records))).toMatchObject({ id: 'CRE-900' });
    expect(exactCombatant('mire', findCombatants('mire', books, records))).toBeNull();
    const two = findCombatants('goblin', [...books, { id: 'book:goblin', name: 'Goblin', cr: '1/4', source: 'A book' }], records);
    expect(exactCombatant('Goblin', two)).toBeNull();
  });
});

describe('a misspelt book creature (homebrew-8)', () => {
  const names = ['Giant Frog', 'Giant Goat', 'Frog', 'Goblin', 'Bandit Captain', 'Aboleth'];
  it('offers the nearest names', () => {
    expect(nearestNames('Gaint Frog', names)[0]).toBe('Giant Frog');
    expect(nearestNames('bandit captian', names)).toEqual(['Bandit Captain']);
    expect(nearestNames('frog', names)).toEqual(['Frog', 'Giant Frog']);
    expect(nearestNames('Tarrasque', names)).toEqual([]);
    expect(nearestNames('xy', names)).toEqual([]);
  });
});

describe('the encounter builder’s party (homebrew-15)', () => {
  it('starts from the level most characters have and their number', () => {
    expect(
      partyForEncounters([
        { kind: 'pc', level: 2 },
        { kind: 'pc', level: 2 },
        { kind: 'pc', level: 2 },
        { kind: 'pc', level: 1 },
        { kind: 'npc', level: 9 },
      ]),
    ).toEqual({ level: 2, size: 4 });
    // A tie: the average, rounded down.
    expect(
      partyForEncounters([
        { kind: 'pc', level: 1 },
        { kind: 'companion', level: 4 },
      ]),
    ).toEqual({ level: 2, size: 2 });
    expect(partyForEncounters([{ kind: 'pc', level: null }])).toEqual({ level: 1, size: 1 });
    expect(partyForEncounters([{ kind: 'npc', level: 3 }])).toBeNull();
  });
});

describe('search’s “Make a creature with a stat block” (homebrew-1)', () => {
  const entries: GoToEntry[] = [
    { to: '/books', label: 'Creatures and Items', where: 'Characters', words: GO_TO_WORDS['/books'].words },
    { to: '/atlas', label: 'Maps', where: 'World', words: GO_TO_WORDS['/atlas'].words },
    { to: '/books?tab=own&new=creature', label: GO_TO_WORDS['/books?tab=own&new=creature'].label!, where: 'Characters', words: GO_TO_WORDS['/books?tab=own&new=creature'].words, first: true },
  ];
  it('comes first for monster, stat block and creature', () => {
    for (const q of ['monster', 'stat block', 'new creature', 'homebrew']) expect(goToMatches(entries, q)[0].to, q).toBe('/books?tab=own&new=creature');
  });
  it('does not jump ahead on two letters', () => {
    expect(goToMatches(entries, 'ma')[0].to).toBe('/atlas');
  });
});
