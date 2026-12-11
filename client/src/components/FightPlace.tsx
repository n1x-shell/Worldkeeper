/**
 * Where a fight is (1.1.30, planhand-4): the place's name as a link to its record, and the way to its battle map, so
 * the tracker, the live page and the place's battle map are one click apart.
 */
import { Link } from 'react-router-dom';
import { Grid3x3, MapPin } from 'lucide-react';
import { useApi } from '../lib/api';
import { useAppState } from '../lib/store';

interface PlanState {
  place: boolean;
  saved: unknown;
}

export function FightPlace({ placeId, named = false }: { placeId: string; named?: boolean }) {
  const { index } = useAppState();
  const { data } = useApi<PlanState>(`/api/entities/${encodeURIComponent(placeId)}/plan`);
  const name = index.get(placeId)?.name ?? 'the place';
  const plan = `/e/${encodeURIComponent(placeId)}/plan`;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" data-testid="fight-place">
      {named && (
        <Link className="inline-flex min-h-6 items-center gap-1 text-arcane hover:underline" to={`/e/${encodeURIComponent(placeId)}`} title={`Open ${name}`}>
          <MapPin size={13} aria-hidden /> At {name}
        </Link>
      )}
      {data?.saved ? (
        <Link className="inline-flex min-h-6 items-center gap-1 text-arcane hover:underline" to={plan} title={`The battle map of ${name}: change it, or show it on the table display`}>
          <Grid3x3 size={13} aria-hidden /> Open its battle map
        </Link>
      ) : (
        data?.place && (
          <Link className="inline-flex min-h-6 items-center gap-1 text-dim hover:text-arcane hover:underline" to={plan} title={`Draw a battle map of ${name}`}>
            <Grid3x3 size={13} aria-hidden /> Draw its battle map
          </Link>
        )
      )}
    </span>
  );
}
