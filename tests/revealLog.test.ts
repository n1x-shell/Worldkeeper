/** Taking a reveal back on the live page (1.1.20, live-15): the log's lines, and the recap reading them. */
import { describe, expect, it } from 'vitest';
import { readRevealLine, revealLine, revealWho } from '../shared/revealLog';
import { tempContext } from './helpers.js';
import { campaigns, createNextSession, recapDraft, sessionLog } from '../server/src/repo/campaigns.js';
import { revealDuringPlay } from '../server/src/repo/reveal.js';
import { createEntity } from '../server/src/repo/entities.js';

describe('the reveal lines', () => {
  it('say who learned what, in plain words', () => {
    expect(revealLine(revealWho(null, false), 'Millbrook', [])).toBe('Players learned of Millbrook');
    expect(revealLine(revealWho(null, false), 'Millbrook', ['A first look'])).toBe('Players learned: Millbrook, A first look');
    expect(revealLine(revealWho('Table B', true), 'Millbrook', ['A first look'], true)).toBe('Players of Table B no longer know: Millbrook, A first look');
    expect(revealLine(revealWho(null, true), 'Millbrook', [], true)).toBe('All players no longer know of Millbrook');
  });

  it('are read back, the new lines and the old', () => {
    expect(readRevealLine('Players learned of Millbrook', 'Millbrook')).toEqual({ takenBack: false, recordOnly: true, told: [] });
    expect(readRevealLine('Players of Table B, North learned: Mill, brook, A first look; The well is dry.', 'Mill, brook')).toEqual({
      takenBack: false,
      recordOnly: false,
      told: ['A first look', 'The well is dry.'],
    });
    expect(readRevealLine('All players no longer know: Millbrook, A first look', 'Millbrook')).toEqual({ takenBack: true, recordOnly: false, told: ['A first look'] });
    // The record renamed since: what comes after the first comma.
    expect(readRevealLine('Players learned: Millbrook, A first look', 'Millbrook Town')?.told).toEqual(['A first look']);
    expect(readRevealLine('Revealed to players: record made known to players; fact: The gate is barred.', null)).toEqual({ takenBack: false, recordOnly: false, told: ['The gate is barred.'] });
    expect(readRevealLine('Met the keeper', null)).toBeNull();
  });
});

describe('the recap and a reveal taken back', () => {
  it('leaves out what was taken back, and keeps the rest', () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const s = createNextSession(ctx.db, c.id, 'One') as { id: number };
    const town = createEntity(ctx.db, {
      name: 'Millbrook',
      type: 'settlement',
      realm: 'world',
      body: '## A first look\n\nMills.\n\n## What people say\n\nThat the miller lies.',
      aliases: [],
      tags: [],
      fields: [],
      notes: '',
    });
    revealDuringPlay(ctx.db, town.id, { revealed: true, session_id: s.id });
    revealDuringPlay(ctx.db, town.id, { section: 'A first look', session_id: s.id });
    revealDuringPlay(ctx.db, town.id, { section: 'What people say', session_id: s.id });
    const log = sessionLog.list(ctx.db, { session_id: s.id }) as { text: string }[];
    expect(log.map((l) => l.text)).toEqual(['Players learned of Millbrook', 'Players learned: Millbrook, A first look', 'Players learned: Millbrook, What people say']);
    // The live page takes "What people say" back and logs it so.
    sessionLog.create(ctx.db, { session_id: s.id, kind: 'reveal', text: revealLine('Players', 'Millbrook', ['What people say'], true), entity_id: town.id });
    const { draft } = recapDraft(ctx.db, s.id);
    expect(draft).toContain('- A first look');
    expect(draft).not.toContain('What people say');
    // Hidden again altogether: nothing of it is left in the recap.
    sessionLog.create(ctx.db, { session_id: s.id, kind: 'reveal', text: revealLine('Players', 'Millbrook', [], true), entity_id: town.id });
    expect(recapDraft(ctx.db, s.id).draft).not.toContain('A first look');
  });
});
