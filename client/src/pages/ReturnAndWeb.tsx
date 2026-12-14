import { useRealms } from '../components/realms';
import { useModules } from '../lib/modules';
import { useRole } from '../lib/packs';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import { Badge, Card, Empty, EntityLink, ErrorBox, GmOnly, Loading, PageHeader, Segmented, Toggle } from '../components/ui';
import { Markdown } from '../components/Markdown';
import { WebDiagram } from '../player/WebAndOmens';
import { StanceMatrix } from './Rumours';
import { INFLUENCE_LEVELS } from '@shared/profiles';
import { FactionPagesNote } from '../components/FactionPagesNote';

interface ReturnData {
  /** The clock's name and its jump, from the setting pack. */
  name: string;
  jump: { label: string; to: number; hint?: string } | null;
  stage: number;
  heldUntil: string;
  stages: { stage: number; title: string; gm: string; omen: string; rumours: string[] }[];
  log: { from_stage: number; to_stage: number; reason: string; created_at: string }[];
}

/**
 * The clock module (the setting's Return): a clock only the GM sees, whose stages come from the setting pack. Each
 * stage it reaches shows its omen and rumours to the players, on their Signs and Omens page. The pack's jump (for the
 * Return, forming any Orb) moves it straight to a stage.
 */
export function ReturnPage() {
  const { activeCampaignId } = useAppState();
  const stagesRecord = useRole('clock.stages');
  const { data, error, setData } = useApi<ReturnData>(activeCampaignId ? `/api/return?campaign_id=${activeCampaignId}` : null);
  const [reason, setReason] = useState('');
  const [held, setHeld] = useState('');
  const mech = useModules();
  if (mech.loaded && !mech.has('the-return'))
    return (
      <Empty title="The Return is switched off">
        This library doesn&apos;t use the Return. Switch it on in <Link to="/settings#modules">Settings, Modules</Link>.
      </Empty>
    );
  if (!activeCampaignId) return <Empty title="No active campaign">Choose a campaign first.</Empty>;
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const move = async (body: Record<string, unknown>) => {
    setData(await api.post<ReturnData>('/api/return', { campaign_id: activeCampaignId, reason: reason || undefined, held_until: held || data.heldUntil, ...body }));
    setReason('');
  };
  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader title={data.name} subtitle="A clock only you see. Each stage it reaches shows its omen to the players, on their Signs and Omens page." />
      {stagesRecord && (
        <p className="text-sm text-dim">
          What moves it, what holds it and what each stage means: <EntityLink id={stagesRecord} />.
        </p>
      )}
      <Card featured className="space-y-3">
        <div className="flex items-center gap-1" aria-label={`Stage ${data.stage} of ${data.stages.length}`}>
          {data.stages.map((s) => (
            <div key={s.stage} title={s.title} className={`flex-1 h-3 rounded-sm ${s.stage <= data.stage ? 'bg-danger/80' : 'bg-raised border border-line'}`} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-gold text-lg">{data.stage ? `Stage ${data.stage}: ${data.stages[data.stage - 1]?.title}` : 'Not yet begun'}</span>
          <div className="ml-auto flex gap-1">
            <button className="btn" disabled={data.stage <= 0 || !reason.trim()} title="Going back needs a reason" onClick={() => void move({ stage: data.stage - 1 })}>
              <Minus size={14} /> Back
            </button>
            <button className="btn" disabled={data.stage >= data.stages.length} onClick={() => void move({ stage: data.stage + 1 })}>
              <Plus size={14} /> Advance
            </button>
            {data.jump && (
              <button className="btn" disabled={data.stage >= data.jump.to} onClick={() => void move({ orb: true })} title={data.jump.hint}>
                {data.jump.label}
              </button>
            )}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="input" placeholder="Why it moved (for the log)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <input className="input" placeholder="Held until (a season, if something holds it)" defaultValue={data.heldUntil} onChange={(e) => setHeld(e.target.value)} />
        </div>
      </Card>
      <ol className="space-y-2">
        {data.stages.map((s) => (
          <li key={s.stage}>
            <Card className={`space-y-1 ${s.stage <= data.stage ? 'border-danger/50' : 'opacity-80'}`}>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-gold">
                  <span className="num">{s.stage}</span>. {s.title}
                </span>
                {s.stage <= data.stage && <Badge tone="danger">reached: players have seen this</Badge>}
              </div>
              {s.gm && (
                <GmOnly inline>
                  <Markdown text={s.gm} />
                </GmOnly>
              )}
              <p className="text-sm">
                <span className="text-dim">Players see:</span> {s.omen}
              </p>
              <p className="text-xs text-dim">Rumours: {s.rumours.map((r) => `"${r}"`).join(' ')}</p>
            </Card>
          </li>
        ))}
      </ol>
      {data.log.length > 0 && (
        <Card title="History">
          <ul className="text-sm space-y-1">
            {data.log.map((l, i) => (
              <li key={i}>
                Stage <span className="num">{l.from_stage}</span> → <span className="num">{l.to_stage}</span>
                {l.reason && <span className="text-dim">: {l.reason}</span>} <span className="text-xs text-dim">{new Date(l.created_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

interface Tie {
  a: string;
  b: string;
  aName: string;
  bName: string;
  kind: 'allied' | 'opposed';
  public: boolean;
  revealed: boolean;
}
interface Group {
  id: string;
  name: string;
  realm: string;
  revealed: number;
}

/**
 * The faction web for the GM: every tie from the library's links. Public ties (named in a faction's "Who opposes
 * them" line) players always see; reveal any other tie when the party learns it.
 */
export function FactionWebPage() {
  const realms = useRealms();
  const { activeCampaignId } = useAppState();
  const { data, error, setData } = useApi<{ groups: Group[]; ties: Tie[] }>(`/api/faction-web${activeCampaignId ? `?campaign_id=${activeCampaignId}` : ''}`);
  const [picked, setRealm] = useState('');
  const [focus, setFocus] = useState<string | null>(null);
  // The diagram, or the grids of how factions feel about each other and their influence by region (campaign-11).
  const [view, setView] = useState<'diagram' | 'grid'>('diagram');
  const realmOf = useMemo(() => new Map((data?.groups ?? []).map((g) => [g.id, g.realm])), [data]);
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  // The realms that have ties, in the library's order; the first one until another is picked.
  const realmsHere = realms.list.filter((r) => data.ties.some((t) => realmOf.get(t.a) === r.id || realmOf.get(t.b) === r.id));
  const realm = realmsHere.some((r) => r.id === picked) ? picked : (realmsHere[0]?.id ?? '');
  const ties = data.ties.filter((t) => (realmOf.get(t.a) === realm || realmOf.get(t.b) === realm) && (!focus || t.a === focus || t.b === focus));
  const reveal = async (t: Tie, on: boolean) => {
    if (!activeCampaignId) return;
    setData(await api.post('/api/faction-web/reveal', { campaign_id: activeCampaignId, a: t.a, b: t.b, on }));
  };
  return (
    <div className="space-y-4 max-w-5xl">
      <PageHeader title="Faction Web" subtitle="Every alliance and enmity in the library. Players see the public ones, and any you reveal." />
      <FactionPagesNote here="web" />
      <p className="text-sm text-dim">
        Ties come from the factions' links (allied with, opposes): change them on each faction's page. Players see it under <Link to="/player/factions-web">Faction Web</Link>.
      </p>
      <Segmented
        label="Faction Web view"
        value={view}
        onChange={setView}
        options={[
          { value: 'diagram', label: 'Diagram' },
          { value: 'grid', label: 'Grid' },
        ]}
      />
      {view === 'grid' ? (
        <>
          <StanceMatrix />
          {activeCampaignId ? <InfluenceMatrix campaignId={activeCampaignId} /> : null}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented size="sm" label="Realm" value={realm} onChange={(k) => (setRealm(k), setFocus(null))} options={realmsHere.map((r) => ({ value: r.id, label: r.name }))} />
            {focus && (
              <button className="btn-ghost text-xs" onClick={() => setFocus(null)}>
                Show all
              </button>
            )}
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <Card flush className="p-2">
              <WebDiagram ties={ties.map((t) => ({ ...t, dashed: !t.public && !t.revealed }))} onPick={setFocus} />
              <p className="text-xs text-dim px-2">Gold: allies. Red: enemies. Dashed: players don't know yet. Click a faction to see only its ties.</p>
            </Card>
            <ul className="space-y-1 text-sm">
              {ties.map((t) => (
                <li key={`${t.a}-${t.b}`}>
                  <Card flush className="px-3 py-2 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${t.kind === 'opposed' ? 'bg-danger' : 'bg-gold'}`} />
                    <span className="flex-1">
                      <EntityLink id={t.a} /> {t.kind === 'opposed' ? 'vs' : 'with'} <EntityLink id={t.b} />
                    </span>
                    {t.public ? (
                      <Badge>public</Badge>
                    ) : (
                      <span title={activeCampaignId ? '' : 'Choose a campaign first'}>
                        <Toggle className="text-xs" checked={t.revealed} disabled={!activeCampaignId} onChange={(on) => void reveal(t, on)}>
                          Revealed
                        </Toggle>
                      </span>
                    )}
                  </Card>
                </li>
              ))}
              {!ties.length && (
                <li>
                  <Empty compact title="No ties here." />
                </li>
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

/** Competing influence by region, from each faction's campaign profile (Influence by region). */
function InfluenceMatrix({ campaignId }: { campaignId: number }) {
  const { data } = useApi<{ faction_id: string; faction_name: string; region: string; level: string; note: string }[]>(`/api/profiles/influence?campaign=${campaignId}`);
  if (!data) return null;
  const regions = [...new Set(data.map((d) => d.region).filter(Boolean))];
  const factions = [...new Map(data.map((d) => [d.faction_id, d.faction_name])).entries()];
  const strength = (l: string) => Math.max(0, INFLUENCE_LEVELS.indexOf(l as (typeof INFLUENCE_LEVELS)[number]));
  return (
    <Card title="Influence by region">
      <p className="text-xs text-dim mb-2">Set on each faction's profile. Regions where several factions are strong are marked as conflicts.</p>
      {!regions.length ? (
        <Empty compact title="No influence recorded yet." />
      ) : (
        <div className="overflow-x-auto">
          <table className="table data-table">
            <thead>
              <tr>
                <th>Region</th>
                {factions.map(([id, name]) => (
                  <th key={id}>
                    <EntityLink id={id}>{name}</EntityLink>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {regions.map((r) => {
                const cells = factions.map(([id]) => data.find((d) => d.faction_id === id && d.region === r));
                const contested = cells.filter((c) => c && (strength(c.level) >= 3 || c.level === 'Contested')).length > 1;
                return (
                  <tr key={r} className={contested ? 'bg-danger/10' : ''}>
                    <td>
                      <EntityLink id={r} />{' '}
                      {contested && (
                        <Badge tone="danger" className="ml-1">
                          conflict
                        </Badge>
                      )}
                    </td>
                    {cells.map((c, i) => (
                      <td key={i} title={c?.note}>
                        {c ? c.level : <span className="text-dim">—</span>}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
