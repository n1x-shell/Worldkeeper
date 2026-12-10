/** Where a handbook map opens (players-8): the party, else the places the player can see, else the map's middle. */
import { describe, expect, it } from 'vitest';
import { mapStart } from '../client/src/player/mapStart';

const pin = (id: number, x: number, y: number, entity_id: string | null = `P-${id}`) => ({ id, label: `Pin ${id}`, x, y, entity_id, child_map_id: null });

describe('where a handbook map opens', () => {
  it('opens on the middle of the places the player can see', () => {
    expect(mapStart({ markers: [pin(1, 100, 200), pin(2, 300, 600), pin(3, 200, 400)], exploration: null })).toEqual([200, 400]);
  });

  it('opens on the party during a live session, else on the places discovered', () => {
    const markers = [pin(1, 100, 100), pin(2, 900, 900), pin(3, 50, 50, null)];
    expect(mapStart({ markers, exploration: { discovered: ['P-2'], trail: [] } })).toEqual([900, 900]);
    expect(
      mapStart({
        markers,
        exploration: {
          discovered: ['P-2'],
          trail: [
            { x: 10, y: 20, label: 'A' },
            { x: 500, y: 520, label: '' },
          ],
        },
      }),
    ).toEqual([500, 520]);
  });

  it('leaves the map on its middle with nothing to show', () => {
    expect(mapStart({ markers: [], exploration: null })).toBeNull();
    expect(mapStart({ markers: [pin(1, 100, 100)], exploration: { discovered: [], trail: [] } })).toBeNull();
  });
});
