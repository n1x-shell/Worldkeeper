/**
 * Travel to here (GM map view): the distance from where the party is, the days on the road at a 2024 pace, and the
 * choice to move the campaign's calendar on and roll the region's encounter table once a day. After the trip it
 * shows each day's roll; the journey is one line in a live session's log, and a roll goes there only when the GM logs
 * it as played (after-14).
 */
import { useMemo, useState } from 'react';
import { Flag } from 'lucide-react';
import { api } from '../../lib/api';
import { Check, Modal, Section } from '../ui';
import { Markdown } from '../Markdown';
import { CreatureLinks } from '../CreatureLinks';
import { PACES, formatMiles, milesBetween, travelDays, type Pace } from '../../../../shared/travel';

export interface JourneyTarget {
  entity_id?: string | null;
  x: number;
  y: number;
  label: string;
}
interface Result {
  exploration: unknown;
  miles: number | null;
  days: number;
  date: string | null;
  region: { id: string; name: string | null } | null;
  table: { id: number; name: string } | null;
  rolls: { day: number; result: string; creatures: { id: string; name: string }[] }[];
  /** The live session the journey was logged in, if one is running. */
  session_id: number | null;
}

export function JourneyDialog({
  campaignId,
  map,
  from,
  to,
  onClose,
  onDone,
  onSetScale,
}: {
  /** Set the map's scale here, while it has none, so the distance can be measured (ownmap-6). */
  onSetScale?: (miles: number) => Promise<void>;
  campaignId: number;
  map: { id: number; width: number; scale_miles?: number | null };
  from: { x: number; y: number; label: string } | null;
  to: JourneyTarget;
  onClose: () => void;
  onDone: (exploration: unknown) => void;
}) {
  const miles = useMemo(() => (from ? milesBetween(from, to, map) : null), [from, to, map]);
  const [pace, setPace] = useState<Pace>('normal');
  const auto = miles != null ? travelDays(miles, pace) : 0;
  const [days, setDays] = useState<string>('');
  const n = days === '' ? auto : Math.max(0, Math.min(365, Math.round(Number(days)) || 0));
  const [label, setLabel] = useState(to.label);
  const [advance, setAdvance] = useState(true);
  const [roll, setRoll] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [logged, setLogged] = useState<number[]>([]);
  const [scale, setScale] = useState('');
  const logRoll = async (r: Result['rolls'][number]) => {
    if (!result?.session_id) return;
    try {
      await api.post('/api/session-log', { session_id: result.session_id, kind: 'note', text: `Day ${r.day} on the road to ${label || 'a new place'}: ${r.result}` });
      setLogged((l) => [...l, r.day]);
    } catch (x) {
      setErr((x as Error).message);
    }
  };

  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post<Result>('/api/exploration/journey', {
        campaign_id: campaignId,
        map_id: map.id,
        entity_id: to.entity_id ?? null,
        x: to.entity_id ? undefined : to.x,
        y: to.entity_id ? undefined : to.y,
        label,
        pace,
        days: n,
        advance,
        roll,
      });
      onDone(r.exploration);
      if (r.rolls.length || r.date) setResult(r);
      else onClose();
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (result)
    return (
      <Modal title={`On the road to ${label || 'a new place'}`} onClose={onClose}>
        <div className="space-y-3 text-sm">
          <p>
            {result.days} {result.days === 1 ? 'day' : 'days'} on the road
            {result.miles != null ? ` (${formatMiles(result.miles)})` : ''}.{result.date ? ` It is now ${result.date}.` : ''}
          </p>
          {result.table && result.rolls.length > 0 && (
            <Section title={result.table.name}>
              <p className="text-xs text-dim mb-2">{result.session_id ? 'Rolled for you, not logged. Log the ones that were played.' : 'Rolled for you. No session is live, so nothing was logged.'}</p>
              <ol className="space-y-2">
                {result.rolls.map((r) => (
                  <li key={r.day} className="rounded-sm border border-line px-2 py-1">
                    <div className="mb-0.5 flex items-center gap-2 text-xs text-dim">
                      <span className="flex-1">Day {r.day}</span>
                      {result.session_id != null &&
                        (logged.includes(r.day) ? (
                          <span className="text-ok">Logged</span>
                        ) : (
                          <button type="button" className="btn-ghost text-xs" onClick={() => void logRoll(r)}>
                            Log this one
                          </button>
                        ))}
                    </div>
                    <Markdown text={r.result} />
                    {r.creatures.length > 0 && <CreatureLinks creatures={r.creatures} label="From your books" />}
                  </li>
                ))}
              </ol>
              {result.days > result.rolls.length && <p className="text-xs text-dim mt-1">Only the first {result.rolls.length} days were rolled.</p>}
            </Section>
          )}
          {err && <p className="text-danger text-xs">{err}</p>}
          <div className="flex justify-end">
            <button className="btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </Modal>
    );

  return (
    <Modal title="Travel to here" onClose={onClose} dirty={label !== to.label || days !== '' || scale !== ''} discardWhat="this journey">
      <div className="space-y-3 text-sm">
        <label className="block">
          <span className="label">Where</span>
          <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="A short name for this spot" disabled={!!to.entity_id} />
        </label>
        <p className="text-dim">
          {!from
            ? 'The party has no position on this map yet, so there is no distance to measure.'
            : miles == null
              ? `From ${from.label || 'where the party is'}. ${onSetScale ? 'This map has no scale yet, so the distance cannot be measured.' : "Set the map's scale (Map settings) to measure the distance."}`
              : `From ${from.label || 'where the party is'}: ${formatMiles(miles)} as the crow flies.`}
        </p>
        {from && miles == null && onSetScale && (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const v = Number(scale);
              if (!(v > 0)) return setErr('The scale is a number of miles, more than 0.');
              try {
                setErr(null);
                await onSetScale(v);
              } catch (x) {
                setErr((x as Error).message);
              }
            }}
          >
            <label>
              <span className="label">Miles across the map, edge to edge</span>
              <input className="input w-28 num" type="number" min={1} value={scale} onChange={(e) => setScale(e.target.value)} />
            </label>
            <button type="submit" className="btn">
              Set the scale
            </button>
          </form>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="label">Pace</span>
            <select className="input w-auto" value={pace} onChange={(e) => (setPace(e.target.value as Pace), setDays(''))}>
              {(Object.keys(PACES) as Pace[]).map((k) => (
                <option key={k} value={k}>
                  {PACES[k].label} ({PACES[k].milesPerDay} miles a day)
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Days on the road</span>
            <input className="input w-24 num" type="number" min={0} max={365} value={days === '' ? String(auto) : days} onChange={(e) => setDays(e.target.value)} />
          </label>
        </div>
        {PACES[pace].note && <p className="text-xs text-dim">{PACES[pace].note}.</p>}
        <Check className="flex" checked={advance} onChange={setAdvance} disabled={!n}>
          Move the calendar on {n} {n === 1 ? 'day' : 'days'}
        </Check>
        <Check className="flex" checked={roll} onChange={setRoll} disabled={!n}>
          Roll the region&apos;s encounter table for each day
        </Check>
        {err && <p className="text-danger text-xs">{err}</p>}
        <div className="flex justify-end gap-2">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy} onClick={() => void go()}>
            <Flag size={14} /> {busy ? 'Travelling…' : 'Travel'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
