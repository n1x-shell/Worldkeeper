import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { useApi } from '../lib/api';
import { Empty, Loading, PageHeader } from '../components/ui';
import { suggestPlaceName, type PlanAsk } from '@shared/placenames/index';

/** Names of places (plans-15), from the same lists as Suggest on a battle map: chosen as `place:<key>`. */
const PLACES: { key: string; label: string; ask: PlanAsk }[] = [
  { key: 'tavern', label: 'Inns and taverns', ask: { kind: 'building', use: 'tavern' } },
  { key: 'village', label: 'Villages and towns', ask: { kind: 'settlement', around: 'fields' } },
  { key: 'port', label: 'Ports and river towns', ask: { kind: 'settlement', water: 'coast' } },
  { key: 'temple', label: 'Temples and shrines', ask: { kind: 'building', use: 'temple' } },
  { key: 'keep', label: 'Keeps and towers', ask: { kind: 'building', use: 'keep' } },
  { key: 'dungeon', label: 'Dungeons and ruins', ask: { kind: 'dungeon' } },
  { key: 'cave', label: 'Caves', ask: { kind: 'cave' } },
  { key: 'ship', label: 'Ships', ask: { kind: 'ship' } },
];
const COUNT = 16;
/** Sixteen names of one kind of place, none like another. */
function placeNames(ask: PlanAsk, seed: number): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < COUNT && i < COUNT * 3; i++) {
    const n = suggestPlaceName(ask, (seed % 100000) * 131 + i, out);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

/**
 * The name generator: new names in a people's style, made from the common names on its page. A first name or a
 * surname that anyone in the world already has is never offered.
 */
export function NamesPage() {
  const { data: peoples } = useApi<{ id: string; name: string; builtIn: boolean }[]>('/api/names/peoples');
  const [people, setPeople] = useState('');
  const [seed, setSeed] = useState(() => Date.now());
  const chosen = people || peoples?.find((p) => p.name === 'Humans')?.id || peoples?.[0]?.id || '';
  const place = PLACES.find((p) => `place:${p.key}` === chosen);
  const { data: peopleNames } = useApi<{ people: string; names: string[] }>(chosen && !place ? `/api/names?people=${encodeURIComponent(chosen)}&count=${COUNT}&seed=${seed}` : null);
  const data = useMemo(() => (place ? { people: place.label, names: placeNames(place.ask, seed) } : peopleNames), [place, seed, peopleNames]);
  const [copied, setCopied] = useState('');
  // The row copied says so beside its name for two seconds (plans-15); the line under the list stays, for screen readers.
  const [justCopied, setJustCopied] = useState('');
  useEffect(() => {
    if (!justCopied) return;
    const t = window.setTimeout(() => setJustCopied(''), 2000);
    return () => window.clearTimeout(t);
  }, [justCopied]);
  const copy = (n: string) => {
    void navigator.clipboard?.writeText(n);
    setCopied(n);
    setJustCopied(n);
  };
  if (!peoples) return <Loading />;
  if (!peoples.length)
    return (
      <div className="space-y-4 max-w-3xl">
        <PageHeader title="Names" subtitle="New names in a people's style. Nobody in the world already has any of these first names or surnames." />
        <Empty
          title="No peoples with names yet"
          action={
            <Link className="btn-primary" to="/new?type=people">
              New people
            </Link>
          }
        >
          Give a People or Species record its <b>Common names</b> (eight or so) and the generator makes new ones in that style.
        </Empty>
      </div>
    );
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Names" subtitle="New names in a people's style, or for a place. Nobody in the world already has any of these first names or surnames." />
      <div className="flex flex-wrap items-center gap-2">
        <select className="input max-w-xs" value={chosen} onChange={(e) => setPeople(e.target.value)} aria-label="People">
          {peoples.some((p) => !p.builtIn) && (
            <optgroup label="This world's peoples">
              {peoples
                .filter((p) => !p.builtIn)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </optgroup>
          )}
          <optgroup label="Built-in styles">
            {peoples
              .filter((p) => p.builtIn)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </optgroup>
          <optgroup label="Places">
            {PLACES.map((p) => (
              <option key={p.key} value={`place:${p.key}`}>
                {p.label}
              </option>
            ))}
          </optgroup>
        </select>
        <button className="btn" onClick={() => setSeed(Date.now())}>
          <RefreshCw size={14} /> More names
        </button>
      </div>
      {!place && !peoples.some((p) => !p.builtIn) && (
        <p className="text-xs text-dim">
          These are built-in styles. Give a People or Species record its <b>Common names</b> (eight or so) and it appears here, with new names in its own style.
        </p>
      )}
      {data ? (
        data.names.length ? (
          <ul className="grid gap-1 sm:grid-cols-2">
            {data.names.map((n) => (
              <li key={n}>
                <button className="w-full text-left panel px-3 py-2 flex items-center gap-2 hover:border-gold/60" onClick={() => copy(n)} title="Copy">
                  <span className="flex-1 font-display">{n}</span>
                  {justCopied === n ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-ok" aria-hidden>
                      <Check size={13} /> Copied
                    </span>
                  ) : (
                    <Copy size={13} className={copied === n ? 'text-gold' : 'text-dim'} />
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No new names left in this style.">Try another people.</Empty>
        )
      ) : (
        <Loading />
      )}
      {copied && (
        <p className="text-xs text-dim" role="status">
          Copied {copied}.
        </p>
      )}
    </div>
  );
}
