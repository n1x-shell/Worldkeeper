/**
 * The order of the top-bar search (UX review jobs-7): a thing called exactly what was typed comes first, and a place or
 * a person comes before a rule that matches as well.
 */
import { describe, expect, it } from 'vitest';
import { createEntity } from '../server/src/repo/entities.js';
import { search } from '../server/src/repo/search.js';
import { tempContext } from './helpers.js';

describe('search order', () => {
  it('puts a record called exactly what was typed first, before one whose name only holds the word', () => {
    const { db } = tempContext();
    // The rule names the town in its name, another name, its tags and its text, so on words alone it would come first.
    const rule = createEntity(db, {
      type: 'rule',
      realm: 'world',
      name: 'Standing with Brightwater',
      aliases: ['Brightwater standing'],
      tags: ['brightwater'],
      body: 'Brightwater. '.repeat(5),
    } as never);
    const town = createEntity(db, { type: 'settlement', realm: 'world', name: 'Brightwater', body: 'A river town with mills and boats and a long market street. '.repeat(10) } as never);
    const hits = search(db, 'brightwater');
    expect(hits.map((h) => h.ref)).toEqual([town.id, rule.id]);
    // Spaces and capitals do not matter.
    expect(search(db, '  BRIGHTWATER ')[0].ref).toBe(town.id);
  });

  it('among records called the same, puts the place before the group', () => {
    const { db } = tempContext();
    const faction = createEntity(db, { type: 'faction', realm: 'world', name: 'Brightwater', body: 'The river guild of Brightwater, Brightwater, Brightwater.' } as never);
    const town = createEntity(db, { type: 'settlement', realm: 'world', name: 'Brightwater', body: 'A river town.' } as never);
    expect(search(db, 'Brightwater').map((h) => h.ref)).toEqual([town.id, faction.id]);
  });

  it('puts a person before a rule that matches as well', () => {
    const { db } = tempContext();
    // The rule says the word twice, so on words alone it would come first, but not by much.
    const rule = createEntity(db, { type: 'rule', realm: 'world', name: 'Dice of the ferry', body: 'Rolled at the crossing, at the crossing.' } as never);
    const npc = createEntity(db, { type: 'npc', realm: 'world', name: 'Ferry keeper', body: 'Rolled at the crossing.' } as never);
    expect(search(db, 'crossing').map((h) => h.ref)).toEqual([npc.id, rule.id]);
  });

  it('still puts records before session notes', () => {
    const { db } = tempContext();
    const npc = createEntity(db, { type: 'npc', realm: 'world', name: 'Oswin', body: 'A miller.' } as never);
    db.prepare(`INSERT INTO search_index (ref, kind, title, aliases, tags, body) VALUES ('1', 'note', 'Miller notes', '', '', 'miller miller miller')`).run();
    expect(search(db, 'miller')[0].ref).toBe(npc.id);
  });

  it('among things called exactly that, puts the record before a note or a source document of the same name', () => {
    const { db } = tempContext();
    db.prepare(`INSERT INTO search_index (ref, kind, title, aliases, tags, body) VALUES ('Lib/Brightwater.md', 'doc', 'Brightwater', '', '', 'Brightwater Brightwater Brightwater')`).run();
    const town = createEntity(db, { type: 'settlement', realm: 'world', name: 'Brightwater', body: 'A river town with mills and boats and a long market street. '.repeat(10) } as never);
    expect(search(db, 'Brightwater').map((h) => h.ref)).toEqual([town.id, 'Lib/Brightwater.md']);
  });
});
