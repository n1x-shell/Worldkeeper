/**
 * Your books (GM only): the creatures and items imported from the GM's own books (rules packs, see
 * docs/RULES_PACKS.md), to browse and search. Creatures go into the encounter tracker and NPC cards; items show their
 * rules in treasure and on character sheets. Nothing here is published or exported.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../lib/api';
import { Card, Empty, PageHeader, Segmented } from '../components/ui';
import { BookPlus } from 'lucide-react';
import { StatBlockById } from '../components/StatBlock';
import { ItemCard, type BookItem } from '../components/ItemRules';
import { EncounterIdeas } from '../components/EncounterIdeas';
import { useAppState } from '../lib/store';
import { YourOwn } from '../components/Homebrew';

interface Creature {
  id: string;
  name: string;
  cr: string | null;
  meta: string;
  source: string;
}
const crNum = (cr: string | null) => (!cr ? -1 : cr.includes('/') ? Number(cr.split('/')[0]) / Number(cr.split('/')[1]) : Number(cr));
const RARITIES = ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact'];

const TABS = ['creatures', 'items', 'encounters', 'own'] as const;
type Tab = (typeof TABS)[number];

export function BooksPage() {
  // The tab is in the address (/books?tab=encounters), so Back from an encounter comes back to it (1.1.19, homebrew-4).
  const [params, setParams] = useSearchParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'creatures';
  const setTab = (t: Tab) =>
    setParams(
      (p) => {
        if (t === 'creatures') p.delete('tab');
        else p.set('tab', t);
        return p;
      },
      { replace: true },
    );
  const { data: counts } = useApi<{ creatures: number; items: number }>('/api/books');
  // Whether any rules pack is on (the SRD among them): with none, the lists are empty for that reason (homebrew-14).
  const { data: packs } = useApi<{ enabled: boolean }[]>('/api/rules/packs');
  const noneOn = !!packs && !packs.some((p) => p.enabled);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Creatures and Items"
        subtitle="Creatures, items and hazards from the SRD 5.2.1 and the books you imported, and the items and spells you made. Only you see these."
        actions={
          <Link to="/settings#rules-packs" className="btn" title="Settings, Rules packs: import your books, or switch them on and off">
            <BookPlus size={14} /> Add books
          </Link>
        }
      />
      {noneOn && (
        <p className="panel border-warn/50 bg-warn/5 px-3 py-2 text-sm" role="status" data-testid="no-packs-on">
          No rules packs are switched on, so only what you made yourself is here.{' '}
          <Link to="/settings#rules-packs" className="text-gold underline underline-offset-2">
            Switch one on in Settings, Rules packs.
          </Link>
        </p>
      )}
      {counts && !counts.creatures && !counts.items && !noneOn ? (
        <Empty
          title="Nothing imported yet"
          action={
            <Link to="/settings#rules-packs" className="btn-primary">
              Settings → Rules packs
            </Link>
          }
        >
          Bring in your books in Settings → Rules packs.
        </Empty>
      ) : (
        <>
          <Segmented
            label="Book section"
            value={tab}
            onChange={setTab}
            options={TABS.map((t) => ({
              value: t,
              label: (
                <span className="capitalize">
                  {t === 'own' ? 'Your own' : t} {counts && (t === 'creatures' || t === 'items') && <span className="text-xs num">({t === 'creatures' ? counts.creatures : counts.items})</span>}
                </span>
              ),
            }))}
          />
          {tab === 'creatures' ? <Creatures /> : tab === 'items' ? <Items /> : tab === 'own' ? <YourOwn /> : <Encounters />}
        </>
      )}
    </div>
  );
}

function Creatures() {
  const { data } = useApi<Creature[]>('/api/books/creatures');
  const [q, setQ] = useState('');
  const [cr, setCr] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const crs = useMemo(() => [...new Set((data ?? []).map((c) => c.cr ?? ''))].filter(Boolean).sort((a, b) => crNum(a) - crNum(b)), [data]);
  const list = (data ?? []).filter((c) => (!q || `${c.name} ${c.meta}`.toLowerCase().includes(q.toLowerCase())) && (!cr || c.cr === cr)).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(16rem,22rem)_1fr]">
      <div className="space-y-2">
        <div className="flex gap-2">
          <input className="input" placeholder="Find a creature or type" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a creature" />
          <select className="input w-24" value={cr} onChange={(e) => setCr(e.target.value)} aria-label="Challenge rating">
            <option value="">Any CR</option>
            {crs.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <Card flush className="max-h-[70vh] overflow-auto">
          <ul className="divide-y divide-line/60">
            {list.slice(0, 400).map((c) => (
              <li key={c.id}>
                <button className={`w-full text-left px-3 py-1.5 text-sm ${open === c.id ? 'bg-gold/10' : ''}`} onClick={() => setOpen(c.id)}>
                  <span className="font-medium">{c.name}</span> <span className="text-xs text-dim num">CR {c.cr}</span>
                  <span className="block text-xs text-dim truncate">{c.meta}</span>
                </button>
              </li>
            ))}
            {list.length > 400 && <li className="px-3 py-1.5 text-xs text-dim">{list.length - 400} more: narrow the search.</li>}
            {data && !list.length && (
              <li className="px-3 py-2 text-sm text-dim">
                {q.trim() || cr ? `No creature matches${q.trim() ? ` “${q.trim()}”` : ''}${cr ? ` at CR ${cr}` : ''}.` : 'No creatures in the rules packs that are on.'}
              </li>
            )}
          </ul>
        </Card>
      </div>
      <Card>{open ? <StatBlockById id={open} /> : <Empty compact title="Choose a creature to see its stat block." />}</Card>
    </div>
  );
}

function Items() {
  const { data } = useApi<BookItem[]>('/api/books/items');
  const [q, setQ] = useState('');
  const [rarity, setRarity] = useState('');
  const list = (data ?? [])
    .filter((i) => (!q || `${i.name} ${i.type}`.toLowerCase().includes(q.toLowerCase())) && (!rarity || (rarity === 'mundane' ? !i.rarity : i.rarity === rarity)))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="space-y-2 max-w-3xl">
      <div className="flex gap-2">
        <input className="input" placeholder="Find an item or kind (potion, ring…)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find an item" />
        <select className="input w-36" value={rarity} onChange={(e) => setRarity(e.target.value)} aria-label="Rarity">
          <option value="">Any rarity</option>
          <option value="mundane">Not magic</option>
          {RARITIES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        {list.slice(0, 300).map((i) => (
          <ItemCard key={i.name} item={i} />
        ))}
        {list.length > 300 && <p className="text-xs text-dim">{list.length - 300} more: narrow the search.</p>}
        {data && !list.length && (
          <p className="py-2 text-sm text-dim">
            {q.trim() || rarity ? `No item matches${q.trim() ? ` “${q.trim()}”` : ''}${rarity ? ` of that rarity` : ''}.` : 'No items in the rules packs that are on.'}
          </p>
        )}
      </div>
    </div>
  );
}

/** Encounter ideas for a party: its level, and a terrain or one of the world's regions. */
/** The encounter builder's level and where, kept for this browser tab with its suggestions (EncounterIdeas). */
const WHERE_KEY = 'wk.books.encounters';
function readWhere(): { level: number; terrain: string[]; region: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem(WHERE_KEY) ?? 'null') as { level: number; terrain: string[]; region: string } | null;
  } catch {
    return null;
  }
}

function Encounters() {
  const { activeCampaignId } = useAppState();
  const { data } = useApi<{ terrains: string[]; regions: { id: string; label: string; terrain: string[] }[] }>('/api/books/terrains');
  const [kept] = useState(readWhere);
  const [level, setLevel] = useState(kept?.level ?? 3);
  const [terrain, setTerrain] = useState<string[]>(kept?.terrain ?? []);
  const [region, setRegion] = useState(kept?.region ?? '');
  useEffect(() => {
    try {
      sessionStorage.setItem(WHERE_KEY, JSON.stringify({ level, terrain, region }));
    } catch {
      /* kept for this tab only when the browser lets it */
    }
  }, [level, terrain, region]);
  const toggle = (t: string) => {
    setRegion('');
    setTerrain(terrain.includes(t) ? terrain.filter((x) => x !== t) : [...terrain, t]);
  };
  return (
    <div className="space-y-3 max-w-3xl">
      <p className="text-sm text-dim">
        Groups of creatures from your books for the party&apos;s level, within the Dungeon Master&apos;s Guide (2024) XP budget. Choose where: a terrain, or one of your world&apos;s regions.
      </p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-1">
          Level
          <input type="number" min={1} max={20} className="input w-16 py-1" value={level} onChange={(e) => setLevel(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} aria-label="Party level" />
        </label>
        {(data?.regions.length ?? 0) > 0 && (
          <select className="input w-auto py-1" value={region} onChange={(e) => (setRegion(e.target.value), setTerrain([]))} aria-label="Region">
            <option value="">Any region</option>
            {data!.regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(data?.terrains ?? []).map((t) => (
          <button
            key={t}
            className={`chip capitalize ${terrain.includes(t) ? 'border-gold text-gold bg-gold/10' : 'border-line text-dim'}`}
            aria-pressed={terrain.includes(t)}
            onClick={() => toggle(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <EncounterIdeas level={level} terrain={terrain} region={region || undefined} campaignId={activeCampaignId} />
      {!activeCampaignId && <p className="text-xs text-dim">Choose an active campaign to put an encounter in the tracker.</p>}
    </div>
  );
}
