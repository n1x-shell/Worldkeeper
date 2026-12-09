/**
 * The live session, for links to an encounter (1.1.19, live-2): while a session is live, a fight opens on the live page.
 */
import { useEffect } from 'react';
import { useApi } from './api';
import { onLiveChanged } from './table';

/** The active campaign's live session's id (null when none is live, undefined until known). */
export function useLiveSessionId(campaignId: number | null | undefined): number | null | undefined {
  const { data, reload } = useApi<{ id: number }[]>(campaignId ? `/api/sessions?campaign_id=${campaignId}&status=live` : null);
  useEffect(() => onLiveChanged(() => void reload()), [reload]);
  if (!campaignId) return null;
  return data ? (data[0]?.id ?? null) : undefined;
}
