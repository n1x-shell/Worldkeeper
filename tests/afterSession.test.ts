import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { fixtureFiles, tempContext, zipOf } from './helpers.js';
import { readZip } from '../server/src/import/scan.js';
import { buildPlan, commitPlan } from '../server/src/import/importer.js';
import { createApp } from '../server/src/app.js';
import { adventures, campaigns, createNextSession, encounters, listCampaignState, proposePromotion, recapDraft, recordState, sessionLog, sessions } from '../server/src/repo/campaigns.js';
import { bastions } from '../server/src/repo/bastions.js';
import { adoptPlainSearchText, indexAux, plainText, search } from '../server/src/repo/search.js';
import { newCombatant, sortKeepingTurn } from '../shared/play.js';

function seeded() {
  const ctx = tempContext();
  const files = readZip(zipOf(fixtureFiles()));
  commitPlan(ctx.db, files, buildPlan(ctx.db, files, 'fixture.zip'));
  return ctx;
}

describe('the recap draft (after-1)', () => {
  it('leaves out what is for the GM alone and gives it back separately', () => {
    const ctx = seeded();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const s = createNextSession(ctx.db, c.id, 'First') as { id: number };
    const log = (kind: string, text: string, entity_id: string | null = null) => sessionLog.create(ctx.db, { session_id: s.id, kind, text, entity_id });
    log('npc', 'Spoke with the keeper', 'NPC-001');
    log('note', 'On the road to Old Tower, day 1 (Encounters: The Wilds): **Fight.** Two wolves');
    log('combat', 'Combat begins: Thugs in the alley');
    log('combat', 'Round 2 begins in Thugs in the alley.');
    log('combat', 'Thugs in the alley ended after 2 round(s).');
    log('reveal', 'Revealed to players: record made known to players', 'SET-001');
    log('reveal', 'Revealed to players: record made known to players; fact: The gate is barred at night.', 'SET-001');
    log('treasure', 'A silver key');
    encounters.create(ctx.db, {
      campaign_id: c.id,
      session_id: s.id,
      title: 'Thugs in the alley',
      status: 'finished',
      round: 0,
      combatants: [{ ...newCombatant({ name: 'Ilse', isPC: true }) }, { ...newCombatant({ name: 'Bandit 1' }), defeated: true }, { ...newCombatant({ name: 'Watcher in the dark' }), hidden: true }],
    });
    encounters.create(ctx.db, { campaign_id: c.id, session_id: s.id, title: 'Never fought' });
    recordState(ctx.db, { campaign_id: c.id, entity_id: 'LOC-002', field: 'State', value: 'Burned', session_id: s.id, status: 'proposed' });

    const { draft, entries, forGm } = recapDraft(ctx.db, s.id);
    expect(entries).toBe(8);
    expect(draft).toContain('Spoke with the keeper (@[Test Keeper])');
    expect(draft).not.toMatch(/^# Session/m);
    expect(draft).not.toContain('Draft generated');
    expect(draft).not.toContain('Played on');
    expect(draft).not.toContain('On the road');
    expect(draft).not.toContain('Combat begins');
    expect(draft).not.toContain('Round 2 begins');
    expect(draft).not.toContain('ended after');
    expect(draft).not.toContain('made known');
    expect(draft).not.toContain('Burned');
    expect(draft).not.toContain('Watcher in the dark');
    expect(draft).not.toContain('Never fought');
    expect(draft).toContain('- Thugs in the alley (2 rounds): Ilse, Bandit 1 (defeated).');
    expect(draft).toContain('The gate is barred at night.');
    expect(draft).toMatch(/## Treasure and items\n- A silver key/);
    expect(forGm.join('\n')).toContain('1 encounter roll on the road');
    expect(forGm.join('\n')).toContain('Old Tower: State: Burned');
  });
});

describe('world changes from a session (after-6)', () => {
  it('lists the record by name and refuses a second proposal to canon', () => {
    const ctx = seeded();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const st = recordState(ctx.db, { campaign_id: c.id, entity_id: 'SET-001', field: 'Ruler', value: 'Old Vara' }) as { id: number };
    expect(listCampaignState(ctx.db, { campaign_id: c.id })[0]).toMatchObject({ entity_name: 'Test Town', awaiting_canon: false });
    proposePromotion(ctx.db, st.id, 'canon');
    expect(listCampaignState(ctx.db, { campaign_id: c.id })[0]).toMatchObject({ awaiting_canon: true });
    expect(() => proposePromotion(ctx.db, st.id, 'again')).toThrow(/already waiting/);
    expect((ctx.db.prepare(`SELECT COUNT(*) n FROM proposals WHERE kind = 'campaign_promotion'`).get() as { n: number }).n).toBe(1);
  });
});

describe('Prepare next session pressed again (trouble-9)', () => {
  it('answers a repeated press with the session just made', () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const a = createNextSession(ctx.db, c.id) as { id: number };
    const b = createNextSession(ctx.db, c.id) as { id: number };
    const d = createNextSession(ctx.db, c.id) as { id: number };
    expect(b.id).toBe(a.id);
    expect(d.id).toBe(a.id);
    expect(sessions.list(ctx.db, { campaign_id: c.id })).toHaveLength(1);
    // A session that has been played (or started) is not taken for the next one.
    sessions.update(ctx.db, a.id, { status: 'completed' });
    expect((createNextSession(ctx.db, c.id) as { number: number }).number).toBe(2);
  });
});

describe('search shows words, not stored data (campaign-14)', () => {
  it('indexes an adventure and session prep as plain text, and corrects an older index once', () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const adv = adventures.create(ctx.db, { campaign_id: c.id, title: 'The Long Way Out', data: { premise: 'The Lamplighter is himself again.', clues: [{ text: 'A burnt wick' }] } }) as {
      id: number;
    };
    const hit = search(ctx.db, 'Lamplighter').find((h) => h.kind === 'adventure');
    expect(hit?.snippet).toContain('Lamplighter');
    expect(hit?.snippet).not.toMatch(/[{"]/);
    expect(plainText(JSON.stringify({ premise: 'One', clues: [{ text: 'Two', found: false }] }))).toBe('One\nTwo');
    // An index written by an earlier version: the stored JSON.
    indexAux(ctx.db, 'adventure', adv.id, 'The Long Way Out', JSON.stringify({ premise: 'The Lamplighter is himself again.' }));
    ctx.db.prepare(`DELETE FROM settings WHERE key = 'search_plain_text'`).run();
    adoptPlainSearchText(ctx.db);
    expect(search(ctx.db, 'Lamplighter').find((h) => h.kind === 'adventure')?.snippet).not.toMatch(/[{"]/);
  });
});

describe('a bastion with no host (layout-10)', () => {
  it('answers { host: null }', async () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const b = bastions.create(ctx.db, { campaign_id: c.id, name: 'Keep' }) as { id: number };
    const res = await request(createApp(ctx)).get(`/api/bastions/${b.id}/host`);
    expect(res.body).toEqual({ host: null });
  });
});

describe('reinforcements mid-fight (live-6)', () => {
  it('keeps the turn on whoever had it when the order is sorted again', () => {
    const tomas = newCombatant({ name: 'Tomas', initiative: 19 });
    const kit = newCombatant({ name: 'Kit', initiative: 10 });
    const brakka = newCombatant({ name: 'Brakka', initiative: 6 });
    const goblin = newCombatant({ name: 'Goblin', initiative: 15 });
    const s = sortKeepingTurn([tomas, kit, brakka, goblin], kit.id, 1);
    expect(s.combatants.map((c) => c.name)).toEqual(['Tomas', 'Goblin', 'Kit', 'Brakka']);
    expect(s.combatants[s.turnIndex].name).toBe('Kit');
    expect(sortKeepingTurn([tomas, kit], null, 0).turnIndex).toBe(0);
  });
});
