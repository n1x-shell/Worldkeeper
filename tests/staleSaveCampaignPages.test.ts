import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { adventures, campaigns, quests, scenes } from '../server/src/repo/campaigns.js';
import { bastions, takeBastionTurn } from '../server/src/repo/bastions.js';
import { StaleSaveError } from '../server/src/repo/crud.js';

// 1.1.18 (UX review 2.15): the campaign pages save field by field, as the session page does. What they send, and
// what the server must do with it.
describe('campaign pages saved from two windows', () => {
  const setup = () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number; title: string; notes: string; premise: string };
    return { ctx, c };
  };

  it('two windows each write their own part of an adventure plan; the same part from an older copy is refused', () => {
    const { ctx, c } = setup();
    const a = adventures.create(ctx.db, { campaign_id: c.id, title: 'The Mill' }) as { id: number; data: Record<string, unknown> };
    adventures.update(ctx.db, a.id, { 'data.hook': 'A miller vanished', _was: { 'data.hook': a.data.hook } });
    const clues = [{ text: 'Flour on the boots', found: false }];
    const after = adventures.update(ctx.db, a.id, { 'data.clues': clues, _was: { 'data.clues': a.data.clues } }) as { data: Record<string, unknown> };
    expect(after.data.hook).toBe('A miller vanished');
    expect(after.data.clues).toEqual(clues);
    expect(() => adventures.update(ctx.db, a.id, { 'data.hook': 'Older', _was: { 'data.hook': a.data.hook } })).toThrow(StaleSaveError);
    expect((adventures.get(ctx.db, a.id) as { data: Record<string, unknown> }).data.hook).toBe('A miller vanished');
  });

  it('campaign notes typed in an older window leave a new title alone', () => {
    const { ctx, c } = setup();
    campaigns.update(ctx.db, c.id, { title: 'The Loose Thread', _was: { title: c.title } });
    const after = campaigns.update(ctx.db, c.id, { notes: 'Session zero on Friday', _was: { notes: c.notes } }) as { title: string; notes: string };
    expect(after).toMatchObject({ title: 'The Loose Thread', notes: 'Session zero on Friday' });
  });

  it('a quest and a scene answer 409 with what is stored', async () => {
    const { ctx, c } = setup();
    const app = createApp(ctx);
    const q = quests.create(ctx.db, { campaign_id: c.id, title: 'Find the miller' }) as { id: number; description: string };
    await request(app)
      .patch(`/api/quests/${q.id}`)
      .send({ description: 'One', _was: { description: q.description } })
      .expect(200);
    const res = await request(app)
      .patch(`/api/quests/${q.id}`)
      .send({ description: 'Two', _was: { description: q.description } })
      .expect(409);
    expect(res.body).toMatchObject({ fields: ['description'], current: { description: 'One' } });
    const a = adventures.create(ctx.db, { campaign_id: c.id, title: 'The Mill' }) as { id: number };
    const s = scenes.create(ctx.db, { adventure_id: a.id, title: 'The mill at night' }) as { id: number; body: string; read_aloud: string };
    await request(app)
      .patch(`/api/scenes/${s.id}`)
      .send({ body: 'Rats', _was: { body: s.body } })
      .expect(200);
    const both = await request(app)
      .patch(`/api/scenes/${s.id}`)
      .send({ read_aloud: 'The wheel creaks.', _was: { read_aloud: s.read_aloud } })
      .expect(200);
    expect(both.body).toMatchObject({ body: 'Rats', read_aloud: 'The wheel creaks.' });
  });

  it('a Bastion turn clears the orders; a save from the copy read after it is not refused', () => {
    const { ctx, c } = setup();
    const facilities = [{ id: 'f1', name: 'Garden', kind: 'special', space: 'Roomy', hirelings: 1, order: 'Harvest', notes: '' }];
    const b = bastions.create(ctx.db, { campaign_id: c.id, name: 'Keep', facilities }) as { id: number; gold: number };
    takeBastionTurn(ctx.db, b.id, {});
    const fresh = bastions.get(ctx.db, b.id) as { facilities: { order: string }[] };
    expect(fresh.facilities[0].order).toBe('');
    const next = [{ ...fresh.facilities[0], order: 'Craft' }];
    expect(() => bastions.update(ctx.db, b.id, { facilities: next, _was: { facilities: fresh.facilities } })).not.toThrow();
    // From the copy before the turn, it would have been refused.
    expect(() => bastions.update(ctx.db, b.id, { facilities: next.map((f) => ({ ...f, order: 'Trade' })), _was: { facilities } })).toThrow(StaleSaveError);
  });
});
