import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus, Trash2, BookOpen } from 'lucide-react';
import { INFLUENCE_LEVELS, type ProfileData, type ProfileField, type ProfileKind, type ProfileValue } from '@shared/profiles';
import { api, useApi, useAutosave } from '../lib/api';
import { useAppState } from '../lib/store';
import { AutoTextarea, Card, Empty, EntityLink, ErrorBox, GmOnly, Loading, SaveStatus } from '../components/ui';
import { EntityMultiPicker, EntityPicker } from '../components/EntityPicker';
import { Markdown } from '../components/Markdown';
import { Dev } from '../components/Dev';

export interface SourceValue {
  text: string;
  from: string;
  refs: string[];
}
export interface ProfileResponse {
  entityId: string;
  kind: ProfileKind;
  fields: ProfileField[];
  source: Record<string, SourceValue[]>;
  world: ProfileData;
  campaignId: number | null;
  campaign: ProfileData | null;
  lastLogged: { text: string; session_number: number; session_title: string; played_on: string; created_at: string } | null;
}

/** Best available value for compact displays: campaign → the GM's world value → source text. */
export function profileValue(p: ProfileResponse, key: string): { text: string; origin: 'campaign' | 'dm' | 'source' } | null {
  const show = (v: ProfileValue | undefined) => {
    if (v == null) return null;
    if (typeof v === 'string') return v || null;
    if (!v.length) return null;
    return v.map((x) => (typeof x === 'string' ? x : `${x.region}: ${x.level}`)).join(', ');
  };
  const c = show(p.campaign?.[key]);
  if (c) return { text: c, origin: 'campaign' };
  const w = show(p.world[key]);
  if (w) return { text: w, origin: 'dm' };
  const s = p.source[key]?.[0];
  if (s) return { text: s.text, origin: 'source' };
  return null;
}

export function ProfilePanel({ entityId, entityName }: { entityId: string; entityName: string }) {
  const { activeCampaignId } = useAppState();
  const { data, error, reload } = useApi<ProfileResponse>(`/api/profiles/${encodeURIComponent(entityId)}${activeCampaignId ? `?campaign=${activeCampaignId}` : ''}`);
  const { data: campaign } = useApi<{ title: string }>(activeCampaignId ? `/api/campaigns/${activeCampaignId}` : null);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const world = data.fields.filter((f) => f.scope === 'world');
  const camp = data.fields.filter((f) => f.scope === 'campaign');
  return (
    <div className="space-y-6">
      <p className="text-sm text-dim max-w-[72ch]">What your lore says about {entityName} sits beside your own notes. Your notes never change the record itself.</p>
      <ScopeEditor key={`w-${entityId}`} title="In every campaign" subtitle="Your notes about who they are." fields={world} data={data} scope="world" campaignId={null} />
      {activeCampaignId ? (
        <ScopeEditor
          key={`c-${entityId}-${activeCampaignId}`}
          title={`This campaign: ${campaign?.title ?? '…'}`}
          subtitle="How things stand in this campaign."
          fields={camp}
          data={data}
          scope="campaign"
          campaignId={activeCampaignId}
        />
      ) : (
        <Card>
          <Empty
            compact
            title="No active campaign"
            action={
              <Link to="/campaigns" className="btn">
                Choose an active campaign
              </Link>
            }
          >
            Choose one to record attitude, status, promises, debts and what the party knows.
          </Empty>
        </Card>
      )}
    </div>
  );
}

function ScopeEditor({
  title,
  subtitle,
  fields,
  data,
  scope,
  campaignId,
}: {
  title: string;
  subtitle: string;
  fields: ProfileField[];
  data: ProfileResponse;
  scope: 'world' | 'campaign';
  campaignId: number | null;
}) {
  const initial = (scope === 'world' ? data.world : data.campaign) ?? {};
  const [values, setValues] = useState<ProfileData>(initial);
  const auto = useAutosave(async (v: ProfileData) => {
    // Send every field of this scope; empty values remove a key on the server.
    const patch: Record<string, ProfileValue> = {};
    for (const f of fields) patch[f.key] = v[f.key] ?? (['refs', 'list', 'influence'].includes(f.type) ? [] : '');
    await api.put(`/api/profiles/${encodeURIComponent(data.entityId)}`, { scope, campaign_id: campaignId, data: patch });
  });
  useEffect(() => setValues(initial), [data.entityId]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (key: string, v: ProfileValue) => {
    const next = { ...values, [key]: v };
    setValues(next);
    auto.schedule(next);
  };
  // The world scope shows the lore beside the GM's notes; the campaign scope has only the GM's notes.
  const cols = scope === 'world' ? 'lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1fr)]' : 'lg:grid-cols-[180px_minmax(0,1fr)]';
  return (
    <Card flush title={title} aside={subtitle} actions={<SaveStatus state={auto.state} error={auto.error} />}>
      {scope === 'world' && (
        <div className={`hidden lg:grid gap-3 ${cols} border-t border-line bg-raised/40 px-4 py-1.5 text-[11px] uppercase tracking-wider text-dim`} aria-hidden>
          <span />
          <span>From your lore</span>
          <span>Your notes</span>
        </div>
      )}
      <div className="divide-y divide-line/60 border-t border-line">
        {fields.map((f) => {
          const row = (
            <div className={`grid gap-x-4 gap-y-2 ${cols} ${f.secret ? 'py-2 pr-1' : 'px-4 py-3.5'}`}>
              <div>
                <div className="text-sm font-medium">{f.label}</div>
                {f.hint && <div className="text-[11px] text-dim mt-0.5">{f.hint}</div>}
              </div>
              {scope === 'world' && <SourceCell values={data.source[f.key] ?? []} />}
              <div>
                <FieldEditor
                  field={f}
                  value={values[f.key]}
                  onChange={(v) => set(f.key, v)}
                />
                {f.key === 'lastEncountered' && data.lastLogged && (
                  <div className="text-xs text-dim mt-1">
                    Last seen in session {data.lastLogged.session_number}
                    {data.lastLogged.played_on && ` (${data.lastLogged.played_on})`}: “{data.lastLogged.text}”
                  </div>
                )}
              </div>
            </div>
          );
          return f.secret ? (
            <div key={f.key} className="px-2 py-1.5">
              <GmOnly
                inline
                className="pl-3.5!"
                label={
                  <span className="inline-flex items-center gap-1">
                    <Lock size={10} aria-hidden /> GM only
                  </span>
                }
              >
                {row}
              </GmOnly>
            </div>
          ) : (
            <div key={f.key}>{row}</div>
          );
        })}
      </div>
    </Card>
  );
}

function SourceCell({ values }: { values: SourceValue[] }) {
  const { index } = useAppState();
  if (!values.length)
    return (
      <div className="text-xs text-dim self-start lg:pt-2" title="Your lore does not say">
        <span className="lg:hidden">From your lore: </span>
        <span aria-hidden>—</span>
        <span className="sr-only">Your lore does not say</span>
      </div>
    );
  // A bare reference ("[SET-001]") reads as the record's name.
  const named = (t: string) => t.replace(/(^|[^\w\]])\[([A-Z]{2,5}-[\w-]+)\]/g, (_m, pre: string, id: string) => `${pre}[${(index.get(id)?.name ?? id).replace(/([\\[\]])/g, '\\$1')}](wk:${id})`);
  return (
    <div className="space-y-2 min-w-0">
      {values.map((v, i) => (
        <div key={i} className="parchment px-3 py-2">
          <Dev>
            <div className="text-[10px] uppercase tracking-wider opacity-60 flex items-center gap-1">
              <BookOpen size={10} /> {v.from}
            </div>
          </Dev>
          <Markdown text={named(v.text.length > 900 ? v.text.slice(0, 900) + '…' : v.text)} className="prose-lore text-[14px] text-parchink [&_p]:my-1 [&_a]:text-parchlink! [&_strong]:text-parchink!" />
        </div>
      ))}
    </div>
  );
}

function FieldEditor({
  field,
  value,
  onChange,
}: {
  field: ProfileField;
  value: ProfileValue | undefined;
  onChange: (v: ProfileValue) => void;
}) {
  const placeholder = 'Your note';
  switch (field.type) {
    case 'short':
      return <input className="input" value={(value as string) ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-label={field.label} />;
    case 'text':
    case 'stats':
      return <AutoTextarea minRows={2} className="font-sans text-sm" value={(value as string) ?? ''} placeholder={`${placeholder}. Type @ to link a record.`} onChange={(e) => onChange(e.target.value)} aria-label={field.label} />;
    case 'ref':
      return <EntityPicker value={(value as string) || null} types={field.refTypes} onChange={(id) => onChange(id ?? '')} />;
    case 'refs':
      return <EntityMultiPicker value={(value as string[]) ?? []} types={field.refTypes} onChange={(ids) => onChange(ids)} />;
    case 'list': {
      const list = (value as string[]) ?? [];
      return (
        <div className="space-y-1">
          {list.map((item, i) => (
            <div key={i} className="flex gap-1">
              <input className="input" value={item} onChange={(e) => onChange(list.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`${field.label} ${i + 1}`} />
              <button className="btn-ghost" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label="Remove">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button className="btn-ghost text-xs" onClick={() => onChange([...list, ''])}>
            <Plus size={12} /> Add
          </button>
        </div>
      );
    }
    case 'influence': {
      const rows = (value as { region: string; level: string; note: string }[]) ?? [];
      const upd = (i: number, p: Partial<{ region: string; level: string; note: string }>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
      return (
        <div className="space-y-1.5">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_120px_1fr_auto] gap-1 items-center">
              <EntityPicker value={r.region || null} types={['@place']} onChange={(id) => upd(i, { region: id ?? '' })} />
              <select className="input" value={r.level} onChange={(e) => upd(i, { level: e.target.value })} aria-label="Influence level">
                {INFLUENCE_LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
              <input className="input" value={r.note} placeholder="Note" onChange={(e) => upd(i, { note: e.target.value })} />
              <button className="btn-ghost" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Remove region">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button className="btn-ghost text-xs" onClick={() => onChange([...rows, { region: '', level: 'Present', note: '' }])}>
            <Plus size={12} /> Add region
          </button>
        </div>
      );
    }
  }
}

/**
 * Compact read-only profile summary (used by NPC quick cards). Only what is written is shown; the facts nobody has
 * written yet are named on one faint line, with the way to the record (characters-13).
 */
export function ProfileSummary({ p, keys, entityId }: { p: ProfileResponse; keys: string[]; entityId: string }) {
  const fields = keys.flatMap((k) => p.fields.filter((x) => x.key === k));
  const missing = fields.filter((f) => !profileValue(p, f.key));
  return (
    <>
      {fields.map((f) => {
        const k = f.key;
        const v = profileValue(p, k);
        if (!v) return null;
        const refs = f.type === 'ref' || f.type === 'refs' ? v.text.split(/,\s*/).filter((x) => /^[A-Z]{2,4}-/.test(x)) : [];
        const body = (
          <>
            <span className={`text-[10px] uppercase tracking-wider ${f.secret ? 'text-danger' : 'text-dim'}`}>{f.label}: </span>
            {refs.length ? (
              refs.map((id) => <EntityLink key={id} id={id} className="mr-1" />)
            ) : (
              <span>
                {v.text.replace(/\n+/g, ' ').slice(0, 240)}
                {v.origin !== 'source' && <span className="text-[10px] text-arcane ml-1">({v.origin === 'campaign' ? 'campaign' : 'GM'})</span>}
              </span>
            )}
          </>
        );
        return f.secret ? (
          <GmOnly key={k} inline label={null}>
            {body}
          </GmOnly>
        ) : (
          <div key={k}>{body}</div>
        );
      })}
      {missing.length > 0 && (
        <div className="text-[11px] text-dim">
          Not written yet: {missing.map((f) => f.label.toLowerCase()).join(', ')}.{' '}
          <Link to={`/e/${encodeURIComponent(entityId)}`} className="text-arcane hover:text-gold">
            Write them on the record
          </Link>
        </div>
      )}
    </>
  );
}
