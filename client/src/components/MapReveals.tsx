/**
 * Maps, pins and outlines shown per campaign (docs/LIBRARIES_PLAN.md §2.1): with two or more campaigns in the
 * library, the Atlas offers each campaign beside the "everyone" switch.
 */
import { api, useApi } from '../lib/api';
import { Check, toast } from './ui';

export type MapPart = 'map' | 'marker' | 'shape';

export interface MapReveals {
  map: Record<number, number[]>;
  marker: Record<number, number[]>;
  shape: Record<number, number[]>;
  choices: { id: number; title: string }[];
  default: number | null;
}

export function useMapReveals(mapId: number | null | undefined) {
  return useApi<MapReveals>(mapId ? `/api/maps/${mapId}/reveals` : null);
}

/**
 * Tick boxes to show a map part to some campaigns only, when it is not shown to everyone (1.1.29, ownmap-14: the
 * campaigns are ticked, not listed as if they saw it). Nothing with fewer than two campaigns.
 */
export function CampaignChips({ reveals, kind, refId, everyone, onChange }: { reveals: MapReveals | undefined; kind: MapPart; refId: number; everyone: boolean; onChange: () => void }) {
  if (!reveals || reveals.choices.length < 2 || everyone) return null;
  const shown = new Set(reveals[kind][refId] ?? []);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" role="group" aria-label="Show only to these campaigns">
      <span className="text-dim">Show only to:</span>
      {reveals.choices.map((c) => {
        const on = shown.has(c.id);
        return (
          <Check
            key={c.id}
            className="min-h-6 items-center text-xs"
            checked={on}
            onChange={async () => {
              try {
                await api.post('/api/map-reveals', { kind, ref_id: refId, campaign_id: c.id, on: !on });
                onChange();
              } catch (x) {
                toast((x as Error).message, 'danger');
              }
            }}
          >
            {c.title}
          </Check>
        );
      })}
    </div>
  );
}

/**
 * A pin's, an outline's or a map's state for players in words (ownmap-14). With one campaign: hidden or shown. With two
 * or more: hidden from all, shown to some campaigns (ticked below), or shown to all.
 */
export function shownWords(hidden: boolean, reveals: MapReveals | undefined, kind: MapPart, refId: number): string {
  const many = (reveals?.choices.length ?? 0) >= 2;
  if (!hidden) return many ? 'Shown to all players' : 'Shown to players';
  if (!many) return 'Hidden from players';
  return (reveals?.[kind][refId] ?? []).length ? 'Shown to some campaigns' : 'Hidden from all players';
}
