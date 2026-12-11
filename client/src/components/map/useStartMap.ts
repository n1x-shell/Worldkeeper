import { useState } from 'react';
import { useApi } from '../../lib/api';
import { useAppState } from '../../lib/store';
import { lastMap, startMap } from '../../lib/atlasMaps';

/**
 * The map the Atlas opens on when the address names none (1.1.28, atlas-10): the last one opened on this device, else
 * one of the active campaign's world, else the first top-level map. `waiting` while the campaign's world is asked for.
 */
export function useStartMap(maps: { id: number; parent_map_id: number | null; realm_id?: string | null }[] | undefined): { id: number | undefined; waiting: boolean } {
  const { activeCampaignId } = useAppState();
  const [last] = useState(lastMap);
  const known = last != null && !!maps?.some((m) => m.id === last);
  const ask = !!maps?.length && !known && activeCampaignId != null;
  const { data: campaign, error } = useApi<{ world_id: string | null }>(ask ? `/api/campaigns/${activeCampaignId}` : null);
  if (!maps) return { id: undefined, waiting: true };
  if (ask && !campaign && !error) return { id: undefined, waiting: true };
  return { id: startMap(maps, last, campaign?.world_id ?? null), waiting: false };
}
