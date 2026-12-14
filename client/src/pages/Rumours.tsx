import { useRealms } from '../components/realms';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api, qs, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import { usePacks } from '../lib/packs';
import { Card, Check, Empty, EntityLink, ErrorBox, Field, Folded, Loading, PageHeader, Segmented, toast } from '../components/ui';
import { EntityPicker } from '../components/EntityPicker';
import { Markdown } from '../components/Markdown';

export type Truth = 'true' | 'false' | 'partly' | 'unknown';
export interface Rumour {
  id: number;
  text: string;
  truth: Truth;
  gm_note: string;
  source_id: string | null;
  source_name: string | null;
  about: string[];
  origin: 'handbook' | 'user';
  stale: boolean;
  heard: boolean;
  heard_at: string | null;
}

export const TRUTH_LABELS: Record<Truth, string> = { true: 'True', false: 'False', partly: 'Partly true', unknown: 'Not decided' };
/** Truth picker: four small buttons, so a GM can sweep through rumours quickly. */
export function TruthPicker({ value, onChange }: { value: Truth; onChange: (t: Truth) => void }) {
  return <Segmented size="sm" label="Is it true?" value={value} onChange={onChange} options={(['true', 'partly', 'false', 'unknown'] as Truth[]).map((t) => ({ value: t, label: TRUTH_LABELS[t] }))} />;
}

export function RumourRow({ r, campaignId, onChange, showSource = true }: { r: Rumour; campaignId: number | null; onChange: () => void; showSource?: boolean }) {
  const [note, setNote] = useState(r.gm_note);
  const [noteOpen, setNoteOpen] = useState(false);
  const patch = async (body: Partial<Rumour>) => {
    await api.patch(`/api/rumours/${r.id}`, body);
    onChange();
  };
  return (
    <div className={`border-b border-line/60 py-2.5 ${r.stale ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-start gap-3">
        <span className="shrink-0 pt-0.5" title={campaignId ? 'Heard by the party in this campaign' : 'Choose a campaign to track what the party has heard'}>
          <Check
            className="text-xs text-dim"
            checked={r.heard}
            disabled={!campaignId}
            onChange={async (heard) => {
              await api.post(`/api/rumours/${r.id}/heard`, { campaign_id: campaignId, heard });
              onChange();
            }}
          >
            Heard
          </Check>
        </span>
        <div className="flex-1 min-w-[16rem]">
          <Markdown text={r.text} className="prose-lore text-[15px] [&_p]:my-0" />
          <div className="text-xs text-dim mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {showSource && r.source_id && (
              <span>
                From <EntityLink id={r.source_id}>{r.source_name ?? r.source_id}</EntityLink>
              </span>
            )}
            {r.about.filter((a) => a !== r.source_id).length > 0 && (
              <span>
                About{' '}
                {r.about
                  .filter((a) => a !== r.source_id)
                  .map((a, i) => (
                    <span key={a}>
                      {i > 0 && ', '}
                      <EntityLink id={a} />
                    </span>
                  ))}
              </span>
            )}
            {r.origin === 'user' && <span>Your rumour</span>}
            {r.stale && <span>No longer in the handbook text</span>}
          </div>
        </div>
        <TruthPicker value={r.truth} onChange={(truth) => void patch({ truth })} />
        {(r.origin === 'user' || r.stale) && (
          <button
            className="btn-ghost"
            aria-label="Delete rumour"
            onClick={async () => {
              await api.del(`/api/rumours/${r.id}`);
              onChange();
            }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
      {/* The note box only once there is a note, or the GM asks for one (1.1.32, campaign-13, layout-14). */}
      {noteOpen || r.gm_note ? (
        <input
          className="input mt-1.5 text-sm"
          placeholder="GM note: what's really going on"
          aria-label="GM note"
          autoFocus={noteOpen && !r.gm_note}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => {
            if (note !== r.gm_note) void patch({ gm_note: note });
            else if (!note) setNoteOpen(false);
          }}
        />
      ) : (
        <button type="button" className="btn-ghost text-xs text-dim mt-0.5 min-h-6" onClick={() => setNoteOpen(true)}>
          <Plus size={12} /> Add a GM note
        </button>
      )}
    </div>
  );
}

/** How many rumours the page shows at first, and how many more each press of "Show more" adds (layout-14, campaign-13). */
const RUMOURS_PAGE = 50;

export function RumoursPage() {
  const wk = usePacks().has('worldkeeper');
  const { activeCampaignId } = useAppState();
  const [truth, setTruth] = useState<'' | Truth>('');
  const [heard, setHeard] = useState<'' | 'heard' | 'unheard'>('');
  const [about, setAbout] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [newAbout, setNewAbout] = useState<string | null>(null);
  const url = `/api/rumours${qs({ truth: truth || undefined, heard: heard || undefined, entity: about ?? undefined, q: q || undefined, campaign_id: activeCampaignId ?? undefined })}`;
  const { data, error, reload } = useApi<Rumour[]>(url);
  // A page at a time: the whole library's rumours at once made a page 140,000 px tall. A new search starts again at the top.
  const [shown, setShown] = useState(RUMOURS_PAGE);
  useEffect(() => setShown(RUMOURS_PAGE), [url]);
  const counts = useMemo(() => {
    const c = { true: 0, false: 0, partly: 0, unknown: 0 } as Record<Truth, number>;
    for (const r of data ?? []) c[r.truth]++;
    return c;
  }, [data]);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Rumours"
        subtitle="Everything people say, from the handbook and your own. Decide what's true, and track what the party has heard."
        note="Players only ever see rumours as rumours on handbook pages. Whether a rumour is true never leaves this page."
        actions={
          wk && (
            <button
              className="btn"
              title="Looks through the handbook text for rumours not yet on this page. Nothing of yours changes: your own rumours, what you decided is true, your notes and what the party heard all stay."
              onClick={async () => {
                const r = await api.post<{ found: number; added: number }>('/api/rumours/sync', {});
                toast(r.added ? `${r.added} new ${r.added === 1 ? 'rumour' : 'rumours'} brought in from the records.` : 'No new rumours in the records.');
                void reload();
              }}
            >
              <RefreshCw size={14} /> Bring in new rumours from the records
            </button>
          )
        }
      />
      {!activeCampaignId && (
        <p className="text-sm text-dim">
          To track what the party has heard, <Link to="/campaigns" className="text-arcane underline">choose a campaign</Link>.
        </p>
      )}
      <Card className="grid gap-2 md:grid-cols-[1fr_200px_180px_240px] items-end">
        <Field label="Search">
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Words in the rumour or your note" />
        </Field>
        <Field label="Truth">
          <select className="input" value={truth} onChange={(e) => setTruth(e.target.value as '' | Truth)}>
            <option value="">Any</option>
            <option value="unknown">Not decided ({counts.unknown})</option>
            <option value="true">True ({counts.true})</option>
            <option value="partly">Partly true ({counts.partly})</option>
            <option value="false">False ({counts.false})</option>
          </select>
        </Field>
        <Field label="Party">
          <select className="input" value={heard} onChange={(e) => setHeard(e.target.value as '' | 'heard' | 'unheard')} disabled={!activeCampaignId}>
            <option value="">Heard or not</option>
            <option value="heard">Heard</option>
            <option value="unheard">Not heard yet</option>
          </select>
        </Field>
        <Field label="About">
          <EntityPicker value={about} onChange={setAbout} />
        </Field>
      </Card>
      <Card className="grid gap-2 md:grid-cols-[1fr_240px_auto] items-end">
        <Field label="New rumour">
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="What are people saying? Use @[Name] to link." />
        </Field>
        <Field label="About">
          <EntityPicker value={newAbout} onChange={setNewAbout} />
        </Field>
        <button
          className="btn-primary"
          disabled={!text.trim()}
          onClick={async () => {
            await api.post('/api/rumours', { text, source_id: newAbout, about: newAbout ? [newAbout] : [] });
            setText('');
            void reload();
          }}
        >
          <Plus size={14} /> Add
        </button>
      </Card>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <Card>
          <div className="text-xs text-dim mb-1">
            {data.length > shown ? (
              <>
                Showing <span className="num">{shown}</span> of <span className="num">{data.length.toLocaleString()}</span> rumours. Search, or choose a place under About, to find the ones you want.
              </>
            ) : (
              <>
                <span className="num">{data.length.toLocaleString()}</span> {data.length === 1 ? 'rumour' : 'rumours'}
              </>
            )}
          </div>
          {data.slice(0, shown).map((r, i, list) => (
            <Fragment key={`${r.id}-${r.truth}-${r.heard}`}>
              {/* The GM's own come first (the list is in that order): a heading where the records' begin. */}
              {r.origin !== 'user' && (i === 0 ? data.some((x) => x.origin === 'user') : list[i - 1].origin === 'user') && <h2 className="label mt-3 mb-0">From the records</h2>}
              {r.origin === 'user' && i === 0 && <h2 className="label mt-1 mb-0">Your rumours</h2>}
              <RumourRow r={r} campaignId={activeCampaignId} onChange={reload} />
            </Fragment>
          ))}
          {data.length > shown && (
            <div className="pt-3 flex flex-wrap items-center gap-3">
              <button className="btn" onClick={() => setShown((n) => n + RUMOURS_PAGE)}>
                Show {Math.min(RUMOURS_PAGE, data.length - shown)} more
              </button>
              <span className="text-xs text-dim">{(data.length - shown).toLocaleString()} not shown yet</span>
            </div>
          )}
          {!data.length &&
            (truth || heard || about || q.trim() ? (
              <Empty compact title="No rumours match.">
                Change the search or the filters above.
              </Empty>
            ) : (
              // Only the button that is there (1.1.27, firstrun-11).
              <Empty compact title="No rumours yet.">
                {wk ? 'Add your first one above, or press "Bring in new rumours from the records" to bring in the handbook\'s rumours.' : 'Add your first one above, under New rumour.'}
              </Empty>
            ))}
        </Card>
      )}
    </div>
  );
}

/** Rumours about one record, for its page. */
export function RumoursPanel({ entityId }: { entityId: string }) {
  const { activeCampaignId } = useAppState();
  const { data, reload } = useApi<Rumour[]>(`/api/rumours${qs({ entity: entityId, campaign_id: activeCampaignId ?? undefined })}`);
  if (!data?.length) return null;
  // Under the record's text, folded, with the count (codex-4).
  return (
    <Folded
      title="Rumours"
      count={data.length}
      actions={
        <Link to="/rumours" className="text-xs text-arcane">
          All rumours
        </Link>
      }
    >
      {data.map((r) => (
        <RumourRow key={`${r.id}-${r.truth}-${r.heard}`} r={r} campaignId={activeCampaignId} onChange={reload} showSource={r.source_id !== entityId} />
      ))}
    </Folded>
  );
}

// ------------------------------------------------------------------ Faction stances matrix
interface Stances {
  groups: { id: string; name: string; type: string; realm: string }[];
  links: { source_id: string; target_id: string; type: string; label: string; description: string }[];
}
const STANCE_STYLE: Record<string, string> = {
  Allied: 'bg-ok/40',
  Friendly: 'bg-ok/20',
  Uneasy: 'bg-raised',
  Rival: 'bg-gold/30',
  'At war': 'bg-danger/50',
};
/** How factions and cults feel about each other, one grid per realm. */
export function StanceMatrix() {
  const realmInfo = useRealms();
  const { data } = useApi<Stances>('/api/faction-stances');
  const [pick, setPick] = useState<{ a: string; b: string; label: string; description: string } | null>(null);
  if (!data) return null;
  const stance = new Map<string, { label: string; description: string }>();
  for (const l of data.links) {
    const v = { label: l.label || (l.type === 'opposes' ? 'Rival' : l.type === 'allied_with' ? 'Allied' : 'Uneasy'), description: l.description };
    stance.set(`${l.source_id}|${l.target_id}`, v);
    stance.set(`${l.target_id}|${l.source_id}`, v);
  }
  const realms = [...new Set(data.groups.map((g) => g.realm))];
  const name = (id: string) => data.groups.find((g) => g.id === id)?.name ?? id;
  return (
    <Card title="How factions feel about each other" className="space-y-4">
      <div>
        <div className="flex flex-wrap gap-3 text-xs text-dim">
          {Object.entries(STANCE_STYLE).map(([k, c]) => (
            <span key={k} className="flex items-center gap-1">
              <span className={`inline-block w-3 h-3 rounded-xs ${c}`} /> {k}
            </span>
          ))}
          <span>Choose a square to read why. Edit a stance from either faction's Relationships tab.</span>
        </div>
      </div>
      {realms.map((realm) => {
        const gs = data.groups.filter((g) => g.realm === realm && data.links.some((l) => l.source_id === g.id || l.target_id === g.id));
        if (gs.length < 2) return null;
        return (
          <div key={realm} className="overflow-x-auto">
            <div className="text-sm font-display text-gold mb-1">{realmInfo.name(realm)}</div>
            <table className="text-xs border-collapse">
              <thead>
                <tr>
                  <th />
                  {gs.map((g) => (
                    <th key={g.id} className="px-0.5 align-bottom">
                      <div className="[writing-mode:vertical-rl] rotate-180 whitespace-nowrap text-dim font-normal py-1">{g.name}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gs.map((a) => (
                  <tr key={a.id}>
                    <th className="text-right pr-2 font-normal text-dim whitespace-nowrap">{a.name}</th>
                    {gs.map((b) => {
                      const s = a.id === b.id ? null : stance.get(`${a.id}|${b.id}`);
                      return (
                        <td key={b.id} className="p-0.5">
                          {a.id === b.id ? (
                            <span className="block w-5 h-5" />
                          ) : (
                            <button
                              className={`block w-5 h-5 rounded-xs border border-line/40 ${s ? STANCE_STYLE[s.label] ?? 'bg-raised' : ''}`}
                              title={s ? `${a.name} and ${b.name}: ${s.label}. ${s.description}` : `${a.name} and ${b.name}: not set`}
                              aria-label={s ? `${a.name} and ${b.name}: ${s.label}` : `${a.name} and ${b.name}: not set`}
                              onClick={() => s && setPick({ a: a.id, b: b.id, ...s })}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      {pick && (
        <p className="text-sm">
          <EntityLink id={pick.a} /> and <EntityLink id={pick.b} />: <strong>{pick.label}</strong>. {pick.description}{' '}
          <span className="text-dim">(Changes here would go in {name(pick.a)}'s Relationships tab.)</span>
        </p>
      )}
    </Card>
  );
}
