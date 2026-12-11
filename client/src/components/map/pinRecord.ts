/**
 * "Make a record of it" (1.1.29, ownmap-5): a pin that is only a name on the map becomes one of the GM's records,
 * called what the pin is called, for the GM only, in the map's realm, and the pin is joined to it.
 */
import type { TypeRegistry } from '@shared/recordTypes';
import { api, useApi } from '../../lib/api';
import { useAppState } from '../../lib/store';
import type { Entity } from '../../lib/types';

/** The kind of record a pin of this category becomes in this library: a settlement, a dungeon, else a landmark (or the nearest place type it has). */
export function placeTypeFor(category: string | undefined, reg: TypeRegistry): string | null {
  const has = (k: string) => !!reg.get(k);
  const wanted = category === 'settlement' ? 'settlement' : category === 'dungeon' ? 'dungeon' : 'landmark';
  if (has(wanted)) return wanted;
  if (has('landmark')) return 'landmark';
  return reg.list.find((t) => t.traits.place && !t.traits.regionLike)?.key ?? null;
}

/** The active campaign's world (a realm), for a map or a record that has none of its own. */
export function useCampaignWorld(): string | null {
  const { activeCampaignId } = useAppState();
  const { data } = useApi<{ world_id: string | null }>(activeCampaignId != null ? `/api/campaigns/${activeCampaignId}` : null);
  return data?.world_id ?? null;
}

/** Make the record and join the pin to it (in the map's realm, else the campaign's world). Returns the record, or throws with a sentence to show. */
export async function makePinRecord(o: {
  pinId: number;
  name: string;
  category?: string;
  realm: string | null;
  world?: string | null;
  reg: TypeRegistry;
  realms: { id: string; archived?: boolean }[];
}): Promise<Entity> {
  const name = o.name.trim();
  if (!name) throw new Error('Give the pin a name first.');
  const type = placeTypeFor(o.category, o.reg);
  if (!type) throw new Error('This library has no kind of record for a place.');
  const known = (id: string | null | undefined) => (id && o.realms.some((r) => r.id === id) ? id : null);
  const realm = known(o.realm) ?? known(o.world) ?? known('world') ?? o.realms.find((r) => !r.archived)?.id ?? 'world';
  const e = await api.post<Entity>('/api/entities', {
    name,
    type,
    realm,
    aliases: [],
    source_raw: 'DM entry (The Worldkeeper)',
    tags: [`realm/${realm}`, 'vis/gm'],
    fields: [],
    body: '',
    notes: '',
  });
  // A label pin takes the look of the place it now is.
  await api.patch(`/api/markers/${o.pinId}`, {
    entity_id: e.id,
    ...(o.category === 'label' ? { category: type === 'settlement' || type === 'dungeon' || type === 'landmark' ? type : 'location' } : {}),
  });
  return e;
}
