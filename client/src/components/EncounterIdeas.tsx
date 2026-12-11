/**
 * Encounter ideas from the GM's books: groups of creatures for the party's level and the terrain, within the 2024
 * Dungeon Master's Guide's XP budget, each opening its stat blocks and ready to be prepared as an encounter. Preparing one
 * keeps the GM here (1.1.19, homebrew-4), and the suggestions stay for this browser tab when the GM comes back.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Dices, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { useLiveSessionId } from '../lib/encounters';
import { encounterHref } from '@shared/encounters';
import { newCombatant } from '../../../shared/play';
import { CreatureLinks } from './CreatureLinks';
import { Empty } from './ui';

interface Idea {
  label: string;
  /** `own`: one of the GM's own stat blocks, by its record's id (homebrew-2). */
  creatures: { id: string; name: string; cr: string; xp: number; count: number; own?: boolean }[];
  xp: number;
  budget: number;
}
type Difficulty = 'low' | 'moderate' | 'high';
interface Prepared {
  id: number;
  title: string;
  status: string;
  session_id: number | null;
}
interface Held {
  difficulty: Difficulty;
  size: number;
  res: { budget: number; ideas: Idea[]; terrain: string[]; level: number } | null;
  /** The encounters prepared from the ideas shown, by the idea's place in the list. */
  prepared: Record<number, Prepared>;
}
const heldKey = (compact: boolean) => `wk.encounterIdeas.${compact ? 'live' : 'books'}`;
function readHeld(compact: boolean): Held | null {
  try {
    return JSON.parse(sessionStorage.getItem(heldKey(compact)) ?? 'null') as Held | null;
  } catch {
    return null;
  }
}

/** A new encounter in the campaign, with no session, and each creature's HP, AC and initiative from its stat block. */
async function makeEncounter(idea: Idea, campaignId: number) {
  const blocks = await Promise.all(idea.creatures.map((c) => api.get<{ hpAvg?: number; ac?: number; init?: number } | null>(`/api/statblocks/${encodeURIComponent(c.id)}`)));
  const combatants = idea.creatures.flatMap((c, i) =>
    Array.from({ length: c.count }, (_, n) =>
      newCombatant({
        name: c.count > 1 ? `${c.name} ${n + 1}` : c.name,
        // One of the GM's own is linked to its record, as the tracker's add box links it.
        ...(c.own ? { entityId: c.id } : { statblockId: c.id }),
        hp: blocks[i]?.hpAvg ?? 0,
        maxHp: blocks[i]?.hpAvg ?? 0,
        ac: blocks[i]?.ac ?? null,
        initiativeBonus: blocks[i]?.init ?? 0,
      }),
    ),
  );
  return api.post<Prepared>('/api/encounters', {
    campaign_id: campaignId,
    title: idea.creatures.map((c) => `${c.count > 1 ? `${c.count} ` : ''}${c.name}`).join(' and '),
    combatants,
  });
}

export function EncounterIdeas({
  level,
  size: partySize,
  terrain,
  region,
  campaignId,
  compact = false,
}: {
  level: number;
  /** The party's size, when the page asks for it beside the level (Your Books, homebrew-15); else asked here. */
  size?: number;
  terrain?: string[];
  region?: string;
  campaignId?: number | null;
  compact?: boolean;
}) {
  const [held] = useState(() => readHeld(compact));
  const [difficulty, setDifficulty] = useState<Difficulty>(held?.difficulty ?? 'moderate');
  const [ownSize, setSize] = useState(held?.size ?? 4);
  const size = partySize ?? ownSize;
  const [res, setRes] = useState<Held['res']>(held?.res ?? null);
  const [prepared, setPrepared] = useState<Held['prepared']>(held?.prepared ?? {});
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const liveId = useLiveSessionId(campaignId);
  useEffect(() => {
    try {
      sessionStorage.setItem(heldKey(compact), JSON.stringify({ difficulty, size, res, prepared } satisfies Held));
    } catch {
      /* kept for this tab only when the browser lets it */
    }
  }, [compact, difficulty, size, res, prepared]);
  const go = async () => {
    setErr('');
    const q = new URLSearchParams({ level: String(level), size: String(size), difficulty });
    if (region) q.set('region', region);
    else if (terrain?.length) q.set('terrain', terrain.join(','));
    try {
      const r = await api.get<Omit<NonNullable<Held['res']>, 'level'>>(`/api/books/encounters?${q}`);
      setRes({ ...r, level });
      setPrepared({});
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  const prepare = async (idea: Idea, i: number) => {
    if (!campaignId) return;
    setErr('');
    setBusy(i);
    try {
      const e = await makeEncounter(idea, campaignId);
      setPrepared((p) => ({ ...p, [i]: e }));
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className="input w-auto py-1" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} aria-label="Difficulty">
          <option value="low">Low</option>
          <option value="moderate">Moderate</option>
          <option value="high">High</option>
        </select>
        {!compact && partySize === undefined && (
          <label className="flex items-center gap-1">
            Party of
            <input type="number" min={1} max={10} className="input w-16 py-1" value={size} onChange={(e) => setSize(Number(e.target.value) || 4)} aria-label="Party size" />
          </label>
        )}
        <button className="btn" onClick={go}>
          <Dices size={14} /> Suggest from your books
        </button>
        {res && (
          <span className="text-xs text-dim">
            Level <span className="num">{res.level ?? level}</span>, budget <span className="num">{res.budget.toLocaleString()}</span> XP{res.terrain.length ? `, ${res.terrain.join(', ')}` : ''}
          </span>
        )}
      </div>
      {err && <p className="text-danger text-sm">{err}</p>}
      {res && !res.ideas.length && (
        <Empty compact title="Nothing in your books fits.">
          Try another difficulty or terrain, or import a monster book.
        </Empty>
      )}
      {res?.ideas.map((idea, i) => (
        <div key={i} className="rounded-sm border border-line p-2 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{idea.label}</span>
            <span className="text-xs text-dim num">
              {idea.xp.toLocaleString()} XP of {idea.budget.toLocaleString()}
            </span>
            {campaignId && !prepared[i] && (
              <button className="btn-ghost text-xs ml-auto" disabled={busy != null} onClick={() => void prepare(idea, i)}>
                <Plus size={12} /> Prepare this encounter
              </button>
            )}
          </div>
          <CreatureLinks creatures={idea.creatures.map((c) => ({ id: c.id, name: `${c.name} (CR ${c.cr}${c.own ? ', your own' : ''})`, count: c.count }))} label="Creatures" />
          {prepared[i] && (
            <p className="flex flex-wrap items-center gap-1 text-xs" role="status">
              <Check size={12} className="text-ok" aria-hidden /> Prepared: {prepared[i].title}.
              <Link className="text-arcane underline hover:text-gold" to={encounterHref(prepared[i], liveId)}>
                Open it
              </Link>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
