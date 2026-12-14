import { useRealms } from '../components/realms';
import { useModules } from '../lib/modules';
import { briefingFill, type Briefing } from './Briefing';
import { formatDay, prepChecklist, prepProgress } from '@shared/sessionPrep';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ReactFlow, Background, Controls, MarkerType, type Connection, type Edge, type Node, type NodeChangeset } from '@xyflow/react';
import { BookOpen, CalendarDays, Check, Compass, Copy, Dices, Download, Eye, FileText, Flag, Hourglass, MapPin, Play, Plus, ScrollText, Search, Shield as ShieldIcon, Sun, Swords, Trash2, Upload, Users, Wand2, ArrowUp, ArrowDown, Undo2, X } from 'lucide-react';
import { api, useApi, useAutosave } from '../lib/api';
import { useFieldSave, type FieldSaveOptions } from '../lib/saving';
import { useAppState } from '../lib/store';
import { parseRefs } from '@shared/mentions';
import type { Campaign, Session, StateRow } from '../lib/types';
import { ask, askDelete, askText, AutoTextarea, Badge, Card, Check as CheckBox, DataTable, Empty, EntityLink, ErrorBox, Field, Folded, GmOnly, HpBar, KeyValue, Loading, LoadProblem, Modal, PageHeader, SaveStatus, Section, Skeleton, Tabs, Toggle, toast as flash, toastDeleted, useToast, type Tone } from '../components/ui';
import { DatePicker } from '../components/DatePicker';
import { GettingStarted, SetupUnfinished } from '../components/GettingStarted';
import { HandbookAddress } from '../components/HandbookAddress';
import { PlayerLinkBar, PlayersLinksCard, RecapPublishedLine, TableClosedNotice } from '../components/TableLinks';
import { sayLiveChanged } from '../lib/table';
import { RecentChanges } from '../components/RecentChanges';
import { EncounterList } from '../components/EncounterList';
import { useLiveSessionId } from '../lib/encounters';
import { encounterHref, listedEncounters, pickerGroups } from '@shared/encounters';
import { lastPlayed, nextSession, plannedDayWords, sessionName } from '@shared/sessions';
import { afterSessionProgress, afterSessionRows } from '@shared/afterSession';
import { formatDate, type CalendarDef, type WDate } from '../../../shared/calendar';
import { EntityMultiPicker, EntityPicker } from '../components/EntityPicker';
import { Markdown } from '../components/Markdown';
import { FullSheet } from '../player/sheet/FullSheet';
import { Attendance, PartyProgress } from './PartyProgress';
import { onServerChange } from '../player/changes';
import { applySheetDiff, noChange, sheetDiff } from '@shared/sheetDiff';
import { NotesTab, ThinningTab } from '../player/sheet/ThinningTab';
import { useHpElsewhere } from '../player/sheet/hpElsewhere';
import type { LogEntry } from '../player/sheet/LogTab';
import { passive, type Sheet } from '@shared/sheet';

// ------------------------------------------------------------------ shared helpers
export interface Overview {
  campaign: Campaign;
  characters: Character[];
  quests: Quest[];
  sessions: Session[];
  adventures: Adventure[];
  plans: unknown[];
  state: StateRow[];
  encounters: { id: number; title: string; status: string; session_id: number | null; round: number; combatants: unknown[] }[];
}
export interface Character {
  id: number;
  campaign_id: number;
  name: string;
  player: string;
  kind: string;
  species: string;
  class_name: string;
  level: number;
  sheet: Record<string, unknown> & {
    abilities?: Record<string, number>;
    ac?: number;
    maxHp?: number;
    hp?: number;
    initiativeBonus?: number;
    saves?: string[];
    skills?: string[];
    spellSlots?: Record<string, { max: number; used: number }>;
    concentration?: string | null;
    conditions?: string[];
    exhaustion?: number;
    equipment?: string;
    hometown?: string | null;
    ties?: { entity_id: string; kind: string; note: string }[];
    lastRest?: string;
    speed?: string;
    shardscarred?: string;
  };
  notes: string;
  /** When it was last changed, by anyone (ISO, so later is greater). */
  updated_at: string;
}
export interface Quest {
  id: number;
  campaign_id: number;
  title: string;
  status: string;
  description: string;
  giver_id: string | null;
  location_id: string | null;
  player_visible: boolean;
  notes: string;
}
export interface Adventure {
  id: number;
  campaign_id: number | null;
  title: string;
  status: string;
  arc: string;
  source_hook_id: string | null;
  data: Record<string, string> & { clues: { text: string; found: boolean }[] };
  linked_ids: string[];
}

export function useActiveOverview() {
  const { activeCampaignId } = useAppState();
  const res = useApi<Overview>(activeCampaignId ? `/api/campaigns/${activeCampaignId}/overview` : null);
  return { activeCampaignId, ...res };
}

/**
 * A thing a page edits and saves by itself, field by field (1.1.18; UX review 2.15, trouble-1): the page's own copy,
 * `set` to change it, and the saving (`useFieldSave`, with Keep mine and Take theirs). `base` is the thing exactly as
 * the server gave it. A newer `base` (the list it sits in was read again) is shown when nothing of this window's is
 * waiting to be saved, so the page never shows an older copy than the one its saves are measured from.
 */
export function useEditedCopy<T extends { id: number }>(base: T | null | undefined, o: Omit<FieldSaveOptions<T>, 'base' | 'adopt'>) {
  const [value, setValue] = useState<T | null>(base ?? null);
  const auto = useFieldSave<T>({ ...o, base, adopt: (fn) => setValue((cur) => (cur ? fn(cur) : cur)) });
  const quiet = useRef(true);
  quiet.current = auto.state === 'idle' || auto.state === 'saved';
  const shownId = useRef(base?.id);
  useEffect(() => {
    if (!base) return;
    if (quiet.current || base.id !== shownId.current) setValue(base);
    shownId.current = base.id;
  }, [base]);
  const set = (p: Partial<T>) => {
    if (!value) return;
    const n = { ...value, ...p };
    setValue(n);
    auto.schedule(n);
  };
  return { value, set, auto };
}

/**
 * A page that needs a campaign, with none active (1.1.27, nav-14, firstrun-17): what a campaign is for, and the making
 * of one in the card itself (it becomes active and the page opens); or the choice of one already made.
 */
export function NeedCampaign() {
  const { setActiveCampaignId } = useAppState();
  const { data: list } = useApi<Campaign[]>('/api/campaigns');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const some = !!list?.length;
  const create = async () => {
    if (!title.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const c = await api.post<Campaign>('/api/campaigns', { title: title.trim() });
      await setActiveCampaignId(c.id);
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <SetupUnfinished />
      <Empty title={some ? 'No campaign chosen' : 'No campaign yet'}>
        <p>A campaign holds your sessions, party and quests for one group of players.</p>
        <form
          className="mt-4 flex flex-wrap items-end justify-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label className="text-left">
            <span className="label">Name your campaign</span>
            <input className="input w-64" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The Iron Crown" aria-label="Name your campaign" />
          </label>
          <button type="submit" className="btn-primary" disabled={busy || !title.trim()}>
            <Plus size={14} /> {busy ? 'Creating…' : 'New campaign'}
          </button>
        </form>
        {err && <p className="mt-2 text-danger">{err}</p>}
        {some && (
          <p className="mt-3">
            or{' '}
            <Link to="/campaigns" className="text-arcane underline">
              choose one in All Campaigns
            </Link>
          </p>
        )}
      </Empty>
    </div>
  );
}

// ------------------------------------------------------------------ campaigns list
export function CampaignsPage() {
  const { data, reload, error } = useApi<Campaign[]>('/api/campaigns');
  const { activeCampaignId, setActiveCampaignId } = useAppState();
  const [form, setForm] = useState({ title: '', premise: '', starting_location_id: null as string | null });
  const [err, setErr] = useState<string | null>(null);
  const nav = useNavigate();
  return (
    <div className="space-y-4">
      <PageHeader
        title="All Campaigns"
        subtitle="Several campaigns can run in the same world, each with its own history." note="Each keeps its own state; promote developments to canon only through Canon Review."
        actions={
          <label className="btn cursor-pointer">
            <Upload size={14} /> Import campaign
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  await api.upload('/api/import/json', 'file', f);
                  void reload();
                } catch (x) {
                  setErr((x as Error).message);
                }
              }}
            />
          </label>
        }
      />
      {(err || error) && <ErrorBox error={(err ?? error?.message)!} />}
      <Card title="Start a new campaign">
      <div className="grid gap-2 md:grid-cols-[1fr_1fr_220px_180px_auto] items-end">
        <Field label="Title">
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Premise">
          <input className="input" value={form.premise} onChange={(e) => setForm({ ...form, premise: e.target.value })} />
        </Field>
        <Field label="Starting location">
          <EntityPicker value={form.starting_location_id} onChange={(id) => setForm({ ...form, starting_location_id: id })} />
        </Field>
        <button
          className="btn-primary"
          disabled={!form.title.trim()}
          onClick={async () => {
            try {
              // It starts on the first day of its world's starting year; set the date on the campaign's page.
              const c = await api.post<Campaign>('/api/campaigns', form);
              await setActiveCampaignId(c.id);
              void nav('/campaign');
            } catch (x) {
              setErr((x as Error).message);
            }
          }}
        >
          <Plus size={14} /> New campaign
        </button>
      </div>
      </Card>
      {!data ? (
        <Loading />
      ) : !data.length ? (
        <Empty title="No campaigns yet">Give your first campaign a title above and press New campaign.</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.map((c) => (
            <Card key={c.id} className={c.id === activeCampaignId ? 'border-gold' : ''}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-gold text-lg">{c.title}</div>
                  <div className="text-xs text-dim">
                    {c.status} · {c.current_date}
                  </div>
                </div>
                {c.id === activeCampaignId ? (
                  <Badge tone="gold">Active</Badge>
                ) : (
                  <button className="btn" onClick={() => setActiveCampaignId(c.id)}>
                    Make active
                  </button>
                )}
              </div>
              <div className="text-sm mt-2 line-clamp-3">{c.premise ? <LogText text={c.premise} /> : <span className="text-dim">No premise yet.</span>}</div>
              <div className="flex gap-2 mt-3">
                <button
                  className="btn"
                  onClick={async () => {
                    await setActiveCampaignId(c.id);
                    void nav('/campaign');
                  }}
                >
                  Open
                </button>
                <a className="btn" href={`/api/export/campaign/${c.id}`}>
                  <Download size={14} /> Export
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ active campaign overview
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The top of the campaign's front page (1.1.21, UX review 2.6, campaign-4, nav-9, jobs-11): the next session (the live
 * one, else the lowest-numbered planned one; shared/sessions.ts), its planned day, how much of its prep is written,
 * and the ways on: its prep, and the live page.
 */
function NextSessionBand({ campaignId, sessions, encounters }: { campaignId: number; sessions: Session[]; encounters: Overview['encounters'] }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const next = nextSession(sessions);
  const last = lastPlayed(sessions);
  const live = next?.status === 'live';
  const run = async (f: () => Promise<void>) => {
    // Locked until the answer: a second press in a slow moment would start or make a second one.
    setBusy(true);
    try {
      await f();
    } catch (x) {
      flash((x as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  };
  const lastLine = last && (
    <span>
      Last played:{' '}
      <Link to={`/session/${last.id}`} className="text-arcane hover:text-gold">
        {sessionName(last)}
      </Link>
    </span>
  );
  if (!next)
    return (
      <section aria-label="Next session" className="title-band gilt-corners elev-1 px-5 py-5 sm:px-7">
        <div className="section-title">Next session</div>
        <h2 className="mt-1 text-2xl text-ink leading-tight">No session planned</h2>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-dim">{lastLine ?? <span>Nothing has been played yet.</span>}</div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="btn-primary"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const s = await api.post<Session>('/api/sessions/next', { campaignId });
                void nav(`/session/${s.id}`);
              })
            }
          >
            <Plus size={14} /> {busy ? 'Preparing…' : sessions.length ? 'Prepare the next session' : 'Prepare the first session'}
          </button>
        </div>
      </section>
    );
  const day = plannedDayWords(next.planned_for);
  // Counted as the session page counts it: a date, an adventure in play, an encounter, the goals (campaign-7).
  const checklist = prepChecklist(next, encounters);
  const ready = prepProgress(checklist);
  return (
    <section aria-label="Next session" className="title-band gilt-corners elev-1 px-5 py-5 sm:px-7">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="section-title flex items-center gap-2">
            {live && <span className="h-1.5 w-1.5 rounded-full bg-danger motion-safe:animate-pulse" aria-hidden />}
            {live ? 'Live now' : 'Next session'}
          </div>
          <h2 className="mt-1 text-2xl text-ink leading-tight">
            <Link to={`/session/${next.id}`} className="hover:text-gold">
              Session <span className="num">{next.number}</span>
              {next.title.trim() && <> · {next.title.trim()}</>}
            </Link>
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-dim">
            {day && (
              <span className="flex items-center gap-1 text-ink/90">
                <CalendarDays size={13} aria-hidden /> {day}
              </span>
            )}
            <span className="flex items-center gap-1" title={checklist.map((c) => c.label).join(' · ')}>
              <ScrollText size={13} aria-hidden /> prep <span className="num text-ink/90">{ready.done}</span> of <span className="num">{ready.total}</span> ready
              <span className="sr-only">: {checklist.map((c) => c.label).join(', ')}</span>
            </span>
            {lastLine}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/session/${next.id}`} className={live ? 'btn' : 'btn-primary'}>
            <FileText size={14} /> Open prep
          </Link>
          {live ? (
            <Link to="/campaign/live" className="btn-primary">
              <Play size={14} /> Back to the live session
            </Link>
          ) : (
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api.post(`/api/sessions/${next.id}/start`);
                  sayLiveChanged();
                  void nav('/campaign/live');
                })
              }
            >
              <Play size={14} /> Start live session
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function ActiveCampaign() {
  const realms = useRealms();
  const { data, error, reload, activeCampaignId } = useActiveOverview();
  const { reloadMeta } = useAppState();
  const nav = useNavigate();
  // Only what this window changed is sent (1.1.18): notes typed in an older window no longer put back a title or a
  // premise changed in another.
  const { value: c, set, auto } = useEditedCopy<Campaign>(data?.campaign, {
    url: (x) => `/api/campaigns/${x.id}`,
    fields: ['title', 'world_id', 'premise', 'starting_location_id', 'status', 'players', 'active_factions', 'notes'],
  });
  if (!activeCampaignId) return <NeedCampaign />;
  if (!data || !c) return error ? <LoadProblem error={error} retry={reload} what="campaign" back={{ to: '/campaigns', label: 'Campaigns' }} /> : <Loading />;
  const worlds = realms.list.filter((r) => r.kind === 'world' && (!r.archived || r.id === c.world_id));
  const remove = async () => {
    const counted = [
      [data.sessions.length, 'session'],
      [data.characters.length, 'character'],
      [data.quests.length, 'quest'],
      [data.adventures.length, 'adventure'],
      [listedEncounters(data.encounters).length, 'encounter'],
    ] as const;
    const parts = counted.filter(([n]) => n > 0).map(([n, w]) => plural(n, w));
    const goes = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
    const one = parts.length === 1 && counted.some(([n]) => n === 1);
    const sure = await ask({
      title: `Delete the campaign “${c.title}”?`,
      body: (
        <div className="space-y-2">
          <p>
            {goes ? `Its ${goes} ${one ? 'goes' : 'go'} with it, with everything recorded in it` : 'Everything recorded in it goes with it'} (session logs, handouts, treasure, notes, changes to the world), for good. Its
            players’ handbook and character links stop working.
          </p>
          <p>The world’s own records are not touched. A backup of the whole library is made first, so it can be brought back from Backups.</p>
        </div>
      ),
      confirmLabel: 'Delete the campaign',
      danger: true,
    });
    if (!sure) return;
    try {
      await auto.flush();
      await api.del(`/api/campaigns/${c.id}`);
      await reloadMeta();
      flash(`Deleted the campaign “${c.title}”. A backup from just before is in Backups.`, 'ok', { label: 'Backups', run: () => void nav('/backups') });
      void nav('/campaigns');
    } catch (x) {
      flash((x as Error).message, 'danger');
    }
  };
  return (
    <div className="space-y-4">
      <PageHeader title={c.title} subtitle={<SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />} />
      <NextSessionBand campaignId={c.id} sessions={data.sessions} encounters={data.encounters} />
      {/* The first-run checklist, here too: the app opens on the campaign once there is one. */}
      <GettingStarted />
      {/* The players' handbook, under the band where it reads as part of getting the table ready; beside it the
          counts and each player's own link. */}
      <div className="grid gap-4 md:grid-cols-2 items-start">
        <HandbookAddress campaignId={c.id} title={c.title} />
        <div className="space-y-4">
          <Card title="At a glance" featured>
            <KeyValue
              items={[
                [<Link key="s" to="/campaign/sessions" className="hover:text-gold">Sessions</Link>, data.sessions.length],
                [<Link key="c" to="/campaign/party" className="hover:text-gold">Characters</Link>, data.characters.length],
                [<Link key="q" to="/campaign/quests" className="hover:text-gold">Open quests</Link>, data.quests.filter((q) => ['open', 'active'].includes(q.status)).length],
                [<Link key="a" to="/campaign/adventures" className="hover:text-gold">Adventures</Link>, data.adventures.length],
                [<Link key="e" to="/campaign/encounters" className="hover:text-gold">Encounters</Link>, listedEncounters(data.encounters).length],
                [<Link key="p" to="/agendas" className="hover:text-gold">Faction plans</Link>, data.plans.length],
              ]}
            />
          </Card>
          <PlayersLinksCard campaignId={c.id} characters={data.characters.filter((x) => x.kind !== 'dead' && x.kind !== 'retired')} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_380px] items-start">
        <section aria-labelledby="campaign-details" className="space-y-2">
          <h2 id="campaign-details" className="title-rule text-lg">
            Campaign details
          </h2>
        <Card className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Title">
              <input className="input" value={c.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className="input" value={c.status} onChange={(e) => set({ status: e.target.value })}>
                {['planning', 'active', 'paused', 'completed', 'archived'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <CampaignDates campaignId={c.id} />
            <Field label="Starting location">
              <EntityPicker value={c.starting_location_id} onChange={(id) => set({ starting_location_id: id })} />
            </Field>
            {worlds.length > 1 && (
              <Field label="World" hint="The world this campaign is set in.">
                <select className="input" value={c.world_id ?? ''} onChange={(e) => set({ world_id: e.target.value || null })}>
                  {worlds.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
          <Field label="Premise">
            <AutoTextarea minRows={3} value={c.premise} onChange={(e) => set({ premise: e.target.value })} className="font-sans" />
          </Field>
          <EntityMultiPicker label="Active factions" value={c.active_factions} types={['@group']} onChange={(ids) => set({ active_factions: ids })} />
          <div>
            <span className="label">Players</span>
            {c.players.map((p, i) => (
              <div key={i} className="flex gap-2 mb-1">
                <input className="input" value={p.name} placeholder="Player name" onChange={(e) => set({ players: c.players.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                <input className="input" value={p.contact} placeholder="Contact / notes" onChange={(e) => set({ players: c.players.map((x, j) => (j === i ? { ...x, contact: e.target.value } : x)) })} />
                <button className="btn-ghost" onClick={() => set({ players: c.players.filter((_, j) => j !== i) })} aria-label="Remove player">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button className="btn-ghost" onClick={() => set({ players: [...c.players, { name: '', contact: '' }] })}>
              <Plus size={14} /> Add player
            </button>
          </div>
          <Field label="Campaign notes">
            <AutoTextarea minRows={4} value={c.notes} onChange={(e) => set({ notes: e.target.value })} />
          </Field>
          <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
            <a className="btn-ghost text-xs" href={`/api/export/campaign/${c.id}`}>
              <Download size={13} /> Export this campaign
            </a>
            <button className="btn-ghost text-xs text-danger ml-auto" onClick={remove}>
              <Trash2 size={13} /> Delete this campaign…
            </button>
          </div>
        </Card>
        </section>
        <div className="space-y-3">
          <StateTable rows={data.state} onChange={reload} campaignId={c.id} />
        </div>
      </div>
    </div>
  );
}

/**
 * `rowUndo`: each decided row carries its own Undo instead of the "Recent changes" list above them (the session's
 * Review tab, where the list only repeated the rows).
 */
export function StateTable({
  rows,
  onChange,
  title = 'Changes in play',
  campaignId,
  rowUndo = false,
  empty,
}: {
  rows: StateRow[];
  onChange: () => void;
  title?: string;
  campaignId?: number;
  rowUndo?: boolean;
  /** What an empty list says (default "Nothing recorded yet."). */
  empty?: React.ReactNode;
}) {
  const cid = campaignId ?? rows[0]?.campaign_id;
  const { data: undo, reload: reloadUndo } = useApi<{ id: number; label: string; can_undo: boolean }[]>(rowUndo && cid != null ? `/api/undo?campaign_id=${cid}` : null);
  useEffect(() => {
    if (rowUndo) void reloadUndo();
  }, [rows, rowUndo, reloadUndo]);
  // The step that decided this row (its label is the one the server gave it), newest first.
  const undoFor = (r: StateRow) => (undo ?? []).find((a) => a.label === `${r.status === 'rejected' ? 'Rejected' : 'Accepted'} ${r.field} → ${r.value}`);
  const [busy, setBusy] = useState<number | null>(null);
  return (
    <Card title={title} className="text-sm">
      <p className="text-xs text-dim mb-2">Only true in this campaign.</p>
      {cid != null && !rowUndo && (
        <div className="mb-2">
          <RecentChanges campaignId={cid} watch={rows} onUndone={onChange} limit={3} />
        </div>
      )}
      <ul className="space-y-1.5 max-h-96 overflow-auto">
        {rows
          .filter((r) => r.status !== 'superseded')
          .map((r) => (
            <li key={r.id} className="border-b border-line/40 pb-1">
              {r.entity_id ? <EntityLink id={r.entity_id}>{r.entity_name ?? r.entity_id}</EntityLink> : <span>World</span>}: {r.field} → <strong>{r.value}</strong>
              {' '}
              <Badge tone={r.status === 'proposed' ? 'arcane' : r.status === 'active' || r.status === 'promoted' ? 'ok' : 'dim'}>{r.status}</Badge>
              <div className="flex gap-1 mt-0.5">
                {r.status === 'proposed' && (
                  <>
                    <button className="btn-ghost text-xs" onClick={async () => (await api.post(`/api/campaign-state/${r.id}/decide`, { accept: true }), onChange())}>
                      Accept
                    </button>
                    <button className="btn-ghost text-xs" onClick={async () => (await api.post(`/api/campaign-state/${r.id}/decide`, { accept: false }), onChange())}>
                      Reject
                    </button>
                  </>
                )}
                {r.status === 'active' && r.entity_id && !r.awaiting_canon && (
                  <button
                    className="btn-ghost text-xs"
                    disabled={busy === r.id}
                    onClick={async () => {
                      setBusy(r.id);
                      try {
                        await api.post(`/api/campaign-state/${r.id}/promote`, { reason: 'Proposed from campaign' });
                        onChange();
                      } catch (x) {
                        flash((x as Error).message, 'danger');
                      } finally {
                        setBusy(null);
                      }
                    }}
                  >
                    Propose as world canon
                  </button>
                )}
                {r.status === 'active' && r.awaiting_canon && (
                  <Link to="/review" className="text-xs text-arcane underline">
                    Awaiting your approval in Canon Review
                  </Link>
                )}
                {rowUndo &&
                  ((r.status === 'active' && !r.awaiting_canon) || r.status === 'rejected') &&
                  (() => {
                    const a = undoFor(r);
                    return a?.can_undo ? (
                      <button
                        className="btn-ghost text-xs"
                        onClick={async () => {
                          try {
                            await api.post(`/api/undo/${a.id}`, {});
                            onChange();
                          } catch (x) {
                            flash((x as Error).message, 'danger');
                          }
                        }}
                      >
                        <Undo2 size={12} /> Undo
                      </button>
                    ) : null;
                  })()}
              </div>
            </li>
          ))}
      </ul>
      {!rows.length && (empty ?? <Empty compact title="Nothing recorded yet." />)}
    </Card>
  );
}

// ------------------------------------------------------------------ party
const ABILS = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const KIND_LABEL: Record<string, string> = { pc: 'PC', companion: 'Companion', retired: 'Retired', dead: 'Dead' };
/** A character's status in plain words, for the GM's choice (characters-16). */
const STATUS_LABEL: Record<string, string> = { pc: 'Player character', companion: 'Companion', retired: 'Retired', dead: 'Dead' };
const KIND_TONE: Record<string, Tone> = { pc: 'gold', companion: 'arcane', retired: 'dim', dead: 'danger' };

/** The numbers the roster and the summary strip show, where the sheet has them. */
function vitals(c: Character) {
  const sh = c.sheet as Sheet;
  const has = (k: string) => (c.sheet as Record<string, unknown>)[k] != null;
  return {
    ac: has('ac') ? (sh.ac ?? null) : null,
    hp: has('hp') ? (sh.hp ?? 0) : null,
    maxHp: has('maxHp') ? (sh.maxHp ?? 0) : null,
    tempHp: (sh as { tempHp?: number }).tempHp ?? 0,
    perception: sh.abilities ? passive(sh, c.level || 1, 'Perception') : null,
    portrait: sh.portrait ? `/api/uploads/${encodeURIComponent(sh.portrait)}` : null,
  };
}

function Medallion({ name, url, size = 48 }: { name: string; url: string | null; size?: number }) {
  return (
    <span className="shrink-0 rounded-full border border-gold/60 bg-gold/10 p-0.5 elev-1" style={{ width: size, height: size }}>
      {url ? (
        <img src={url} alt="" className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full border border-gold/30 font-display text-gold" style={{ fontSize: size * 0.42 }} aria-hidden>
          {(name.trim()[0] ?? '?').toUpperCase()}
        </span>
      )}
    </span>
  );
}

function PartySummary({ chars }: { chars: Character[] }) {
  const active = chars.filter((c) => c.kind !== 'retired' && c.kind !== 'dead');
  const list = active.length ? active : chars;
  const levels = list.map((c) => c.level || 1);
  const lo = Math.min(...levels);
  const hi = Math.max(...levels);
  const v = list.map((c) => ({ c, ...vitals(c) }));
  const withHp = v.filter((x) => x.maxHp);
  const hp = withHp.reduce((n, x) => n + (x.hp ?? 0), 0);
  const maxHp = withHp.reduce((n, x) => n + (x.maxHp ?? 0), 0);
  const acs = v.filter((x) => x.ac != null).map((x) => x.ac!);
  const pps = v.filter((x) => x.perception != null).sort((a, b) => b.perception! - a.perception!);
  const stat = (label: string, value: React.ReactNode, sub?: React.ReactNode, wide = false) => (
    <div className={`min-w-0 bg-panel px-4 py-3 ${wide ? 'col-span-2 md:col-span-1' : ''}`}>
      <div className="text-[11px] uppercase tracking-wider text-dim truncate">{label}</div>
      <div className="num text-xl text-ink leading-tight mt-0.5">{value}</div>
      {sub && <div className="text-xs text-dim truncate">{sub}</div>}
    </div>
  );
  const others = chars.length - active.length;
  return (
    <section aria-label="Party summary" className="panel elev-1 overflow-hidden grid grid-cols-2 md:grid-cols-5 gap-px bg-line">
      {stat('Party', list.length, others > 0 && active.length ? `and ${others} retired or fallen` : list.length === 1 ? 'adventurer' : 'adventurers')}
      {stat('Level', lo === hi ? lo : `${lo}–${hi}`, lo === hi ? (list.length > 1 ? 'everyone' : undefined) : `average ${(levels.reduce((a, b) => a + b, 0) / levels.length).toFixed(1)}`)}
      {stat(
        'Hit points',
        maxHp ? (
          <>
            {hp}
            <span className="text-dim text-base"> / {maxHp}</span>
          </>
        ) : (
          '—'
        ),
        maxHp ? <HpBar hp={hp} max={maxHp} className="mt-1.5 max-w-40" /> : 'not on the sheets yet',
      )}
      {stat('Armour Class', acs.length ? (Math.min(...acs) === Math.max(...acs) ? acs[0] : `${Math.min(...acs)}–${Math.max(...acs)}`) : '—', acs.length > 1 ? 'lowest to highest' : undefined)}
      {stat('Passive Perception', pps.length ? pps[0].perception : '—', pps.length > 1 ? `best: ${pps[0].c.name}` : pps.length ? pps[0].c.name : undefined, true)}
    </section>
  );
}

function RosterCard({ c, selected, onSelect }: { c: Character; selected: boolean; onSelect: () => void }) {
  const v = vitals(c);
  // A blank sheet (the first-run wizard's party) can be built step by step, into this character (firstrun-8).
  const blank = !c.class_name;
  return (
    <div className={`panel elev-1 flex flex-col transition-colors ${selected ? 'border-gold bg-gold/10 ring-1 ring-gold/40' : 'hover:border-gold/50 hover:bg-raised'}`}>
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="w-full grow p-3 text-left focus-visible:outline-gold"
    >
      <div className="flex items-start gap-3">
        <Medallion name={c.name} url={v.portrait} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className={`font-display text-base leading-tight truncate ${selected ? 'text-gold' : 'text-ink'}`}>{c.name || 'Unnamed'}</div>
            <Badge tone={KIND_TONE[c.kind] ?? 'dim'}>{KIND_LABEL[c.kind] ?? c.kind}</Badge>
          </div>
          <div className="text-xs text-ink/80 truncate mt-0.5">
            {c.class_name || 'No class'} <span className="num">{c.level}</span>
            {c.species && <span className="text-dim"> · {c.species}</span>}
          </div>
          <div className="text-xs text-dim truncate">{c.player ? `Played by ${c.player}` : 'No player yet'}</div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto_auto] items-end gap-3">
        {v.maxHp ? <HpBar hp={v.hp ?? 0} max={v.maxHp} temp={v.tempHp} label /> : <span className="text-xs text-dim">No hit points yet</span>}
        <span className="flex items-center gap-1 text-sm num" title="Armour Class">
          <ShieldIcon size={13} className="text-dim" aria-hidden />
          <span className="sr-only">Armour Class</span>
          {v.ac ?? '—'}
        </span>
        <span className="flex items-center gap-1 text-sm num" title="Passive Perception">
          <Eye size={13} className="text-dim" aria-hidden />
          <span className="sr-only">Passive Perception</span>
          {v.perception ?? '—'}
        </span>
      </div>
    </button>
    {blank && (
      <Link to={`/player/builder?character=${c.id}`} className="flex items-center gap-1.5 border-t border-line px-3 py-2 text-sm text-arcane hover:underline" aria-label={`Build ${c.name || 'this character'} step by step`}>
        <Wand2 size={13} aria-hidden /> Build step by step
      </Link>
    )}
    </div>
  );
}

/**
 * "New character" as two choices (characters-3): the step-by-step builder first, opening in this window with a way
 * back, then a blank sheet to fill in here.
 */
function AddCharacter({ onBlank, busy }: { onBlank: () => void; busy: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as HTMLElement) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const item = 'flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm text-ink hover:bg-raised hover:text-gold focus:bg-raised focus:text-gold focus:outline-hidden';
  return (
    <div ref={box} className="relative">
      <button className="btn-primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} disabled={busy}>
        <Plus size={14} /> New character
      </button>
      {open && (
        <div role="menu" aria-label="New character" className="absolute right-0 top-full z-50 mt-1 w-72 panel elev-2 py-1">
          <Link role="menuitem" to="/player/builder" className={item} autoFocus>
            <Wand2 size={14} className="mt-0.5 text-dim" aria-hidden />
            <span>
              <span className="block">Build step by step</span>
              <span className="block text-xs text-dim">Species, class, background and the rest, with the sheet filled in as you go.</span>
            </span>
          </Link>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              onBlank();
            }}
          >
            <Plus size={14} className="mt-0.5 text-dim" aria-hidden />
            <span>
              <span className="block">Blank sheet</span>
              <span className="block text-xs text-dim">A sheet named “New character” to fill in here.</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export function PartyPage() {
  const { data, reload, activeCampaignId } = useActiveOverview();
  // "?character=" opens that character (the builder's "Save to the party" comes here).
  const [sp, setSp] = useSearchParams();
  const [sel, setSelState] = useState<number | null>(Number(sp.get('character')) || null);
  // Edits made on the sheet, so the roster and the summary follow them before the next reload.
  const [edited, setEdited] = useState<Record<number, Character>>({});
  const [adding, setAdding] = useState(false);
  // An award changes characters on the server: the open sheet saves what's on its way first, then is read afresh.
  const flushSheet = useRef<() => Promise<void>>(async () => {});
  const [fresh, setFresh] = useState(0);
  // Choosing a character, adding one or arriving with one chosen brings its sheet into view (characters-2, layout-6);
  // a blank sheet just added puts the cursor in its name.
  const sheetTop = useRef<HTMLDivElement>(null);
  const [jump, setJump] = useState<{ focus?: boolean } | null>(sp.get('character') ? {} : null);
  const location = useLocation();
  const navigate = useNavigate();
  // Players change their own sheets: the party is read again when the server says something changed.
  useEffect(() => onServerChange('/api/events', () => void reload()), [reload]);
  useEffect(() => {
    const el = sheetTop.current;
    if (!jump || !el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.45) el.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    if (jump.focus) {
      const name = el.querySelector<HTMLInputElement>('input[aria-label="Character name"]');
      name?.focus({ preventScroll: true });
      name?.select();
    }
    setJump(null);
  }, [jump, data]);
  // Back from the builder with a character saved: said once, here (characters-4).
  useEffect(() => {
    const st = location.state as { built?: string; filled?: boolean } | null;
    if (!st?.built) return;
    flash(st.filled ? `${st.built}'s sheet is filled in.` : `${st.built} was added to the party.`, 'ok');
    void navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);
  const setSel = (id: number, focus = false) => {
    setSelState(id);
    setJump({ focus });
    setSp(
      (cur) => {
        const n = new URLSearchParams(cur);
        n.set('character', String(id));
        return n;
      },
      { replace: true },
    );
  };
  if (!activeCampaignId) return <NeedCampaign />;
  if (!data) return <Loading />;
  // An edit made here shows until the server's copy is newer (the player changed their sheet).
  const chars = data.characters.map((c) => {
    const e = edited[c.id];
    return e && e.updated_at >= c.updated_at ? e : c;
  });
  const ch = chars.find((c) => c.id === sel) ?? chars[0];
  const add = async () => {
    setAdding(true);
    try {
      const c = await api.post<Character>('/api/characters', { campaign_id: activeCampaignId, name: 'New character', sheet: { abilities: Object.fromEntries(ABILS.map((a) => [a, 10])) } });
      await reload();
      setSel(c.id, true);
    } finally {
      setAdding(false);
    }
  };
  return (
    <div className="space-y-5">
      <PageHeader
        title="Party and Characters"
        subtitle={data.campaign.title}
        note="D&D 2024 basics. Modifiers and proficiency bonus are calculated; everything else is what you enter."
        actions={
          <>
            {/* The players' page of what they know (characters-18), as the Campaign sidebar names it. */}
            <Link to="/campaign/party-export" className="btn">
              <FileText size={14} /> What the Party Knows
            </Link>
            {chars.length > 0 && <AddCharacter onBlank={() => void add()} busy={adding} />}
          </>
        }
      />
      {!chars.length ? (
        <Empty
          icon={<Users size={28} />}
          title="No characters yet"
          action={
            <>
              <Link className="btn-primary" to="/player/builder">
                <Wand2 size={14} /> Build step by step
              </Link>
              <button className="btn" onClick={() => void add()} disabled={adding}>
                <Plus size={14} /> Blank sheet
              </button>
            </>
          }
        >
          Build a character step by step, with the sheet filled in as you go, or start a blank sheet and fill it in here.
        </Empty>
      ) : (
        <>
          <PartySummary chars={chars} />
          <section aria-label="The party">
            <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
              {chars.map((c) => (
                <RosterCard key={c.id} c={c} selected={ch?.id === c.id} onSelect={() => setSel(c.id)} />
              ))}
            </div>
          </section>
          {ch && (
            <div ref={sheetTop} className="scroll-mt-4">
              <CharacterSheet
                key={`${ch.id}:${fresh}`}
                ch={ch}
                server={data.characters.find((c) => c.id === ch.id)}
                flushRef={flushSheet}
                onEdited={(c) => setEdited((m) => ({ ...m, [c.id]: c }))}
                onDeleted={() => {
                  setSelState(null);
                  void reload();
                }}
              />
            </div>
          )}
          {/* Used once every few sessions: below the sheet, not above it (layout-6). */}
          <PartyProgress
            campaign={data.campaign}
            chars={chars}
            sessions={data.sessions}
            beforeChange={() => flushSheet.current()}
            onChanged={async () => {
              await reload();
              setEdited({});
              setFresh((n) => n + 1);
            }}
          />
        </>
      )}
    </div>
  );
}

function CharacterSheet({
  ch: initial,
  server,
  onDeleted,
  onEdited,
  flushRef,
}: {
  ch: Character;
  /** The character as the server has it now (the list is read again when something changes). */
  server: Character | undefined;
  onDeleted: () => void;
  onEdited: (c: Character) => void;
  flushRef: React.MutableRefObject<() => Promise<void>>;
}) {
  const mech = useModules();
  const [ch, setChState] = useState(initial);
  // What the party's treasure says this character carries, for the sheet's Inventory tab (homebrew-5).
  const { data: treasure } = useApi<{ name: string; quantity: number; holder: string; status: string; kind: string }[]>(`/api/party-treasure?campaign_id=${initial.campaign_id}`);
  const carried = (treasure ?? []).filter((t) => t.holder === ch.name && t.status === 'carried' && t.kind !== 'coins');
  const setCh = (f: Character | ((c: Character) => Character)) =>
    setChState((cur) => {
      const n = typeof f === 'function' ? f(cur) : f;
      onEdited(n);
      return n;
    });
  // The character as the server last gave it. A save sends only what changed since (shared/sheetDiff.ts), so what
  // the player changed on their own sheet meanwhile stays; the answer brings everyone's changes back.
  const known = useRef(initial);
  // Hit points set here and, in the same moment, elsewhere (the player's phone): said under the bar (trouble-7).
  const hpElsewhere = useHpElsewhere();
  const auto = useAutosave(async (c: Character) => {
    const from = known.current;
    const d = sheetDiff(from.sheet, c.sheet);
    const body: Record<string, unknown> = Object.fromEntries((['name', 'player', 'kind', 'species', 'class_name', 'level', 'notes'] as const).filter((k) => c[k] !== from[k]).map((k) => [k, c[k]]));
    if (!noChange(d)) body.sheet_patch = d;
    if (!Object.keys(body).length) return;
    const saved = await api.patch<Character>(`/api/characters/${c.id}`, body);
    known.current = saved;
    hpElsewhere.arrived(saved.sheet, c.sheet);
    // Anything typed since this was sent is laid back on top of the answer.
    setCh((cur) => (cur === c ? saved : { ...cur, updated_at: saved.updated_at, sheet: applySheetDiff(saved.sheet, sheetDiff(c.sheet, cur.sheet)) }));
  });
  const set = (p: Partial<Character>) => {
    const n = { ...ch, ...p };
    hpElsewhere.setHere(ch.sheet, n.sheet);
    setCh(n);
    auto.schedule(n);
  };
  useEffect(() => {
    flushRef.current = auto.flush;
  }, [flushRef, auto.flush]);
  // A change made elsewhere (the player on their own sheet) is taken in when nothing of the GM's is waiting to be saved
  // (also not while a save is being tried again, or one failed: what it sends is measured from the copy it started on).
  const dirty = auto.state !== 'idle' && auto.state !== 'saved';
  const { arrived } = hpElsewhere;
  useEffect(() => {
    if (dirty || !server || server.updated_at <= known.current.updated_at) return;
    known.current = server;
    setChState(server);
    arrived(server.sheet);
  }, [server, dirty, arrived]);
  const sh = ch.sheet;
  const setSheet = (p: Partial<Character['sheet']>) => set({ sheet: { ...sh, ...p } });
  const page = useCharacterPage(ch.id);
  const loadLog = useCallback(() => api.get<LogEntry[]>(`/api/characters/${ch.id}/log`), [ch.id]);
  const portrait = (sh as Sheet).portrait;
  return (
    <section className="space-y-3" aria-label={`${ch.name}'s sheet`}>
      <div className="title-band flex flex-wrap items-end gap-x-4 gap-y-3 py-3!">
        <div className="min-w-0 basis-full sm:basis-auto sm:mr-2 self-center">
          {/* The sheet's own header names the character; this band holds the GM's settings for it. */}
          <h2 className="text-[11px] uppercase tracking-wider opacity-80">
            For the GM<span className="sr-only">: {ch.name || 'Unnamed'}</span>
          </h2>
        </div>
        <div className="w-full sm:w-56">
          <Field label="Player">
            <input className="input" value={ch.player} onChange={(e) => set({ player: e.target.value })} />
          </Field>
        </div>
        <div className="w-44">
          <Field label="Status">
            <select className="input" value={ch.kind} onChange={(e) => set({ kind: e.target.value })}>
              {Object.entries(STATUS_LABEL).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {page.data && <PlayerLinkBar campaignId={ch.campaign_id} code={page.data.code} name={ch.name} />}
        <div className="pb-2">
          <SaveStatus state={auto.state === 'idle' ? page.state : auto.state} error={auto.error ?? page.error} />
        </div>
        <button
          className="btn-danger ml-auto"
          aria-label={`Delete ${ch.name}`}
          onClick={async () => {
            // Named, with what goes, and the safer way beside it (trouble-14).
            const who = ch.name.trim() || 'this character';
            const k = await askDelete({
              name: who,
              goes: `${ch.name.trim() ? `${ch.name.trim()}’s` : 'The'} sheet, its log and the player’s link are deleted. To keep the sheet, set Status to Retired instead.`,
              instead: 'Retire instead',
            });
            if (k === 'instead') {
              set({ kind: 'retired' });
              flash(`${who.charAt(0).toUpperCase()}${who.slice(1)} is retired. The sheet is kept.`, 'ok');
              return;
            }
            if (k !== 'delete') return;
            await api.del(`/api/characters/${ch.id}`);
            toastDeleted(who);
            onDeleted();
          }}
        >
          <Trash2 size={14} /> <span className="hidden sm:inline">Delete</span>
        </button>
        {/* What is shared and what is the GM's alone, said once on the sheet (characters-16). */}
        <p className="basis-full text-xs opacity-80">The player sees and edits this sheet too. Only this band and the GM only tab are yours alone.</p>
      </div>
      <FullSheet
        value={{ name: ch.name, species: ch.species, class_name: ch.class_name, level: ch.level, sheet: sh }}
        onChange={(next) => set({ name: next.name, species: next.species, class_name: next.class_name, level: next.level, sheet: next.sheet as Character['sheet'] })}
        onRoll={(ask) => api.post(`/api/campaigns/${ch.campaign_id}/rolls`, { ...ask, character_id: ch.id })}
        storeKey="wk.gm.sheet.tab"
        portraitUrl={portrait ? `/api/uploads/${encodeURIComponent(portrait)}` : null}
        onPortrait={async (image) => {
          const saved = image ? await api.post<Character>(`/api/characters/${ch.id}/portrait`, { image }) : await api.del<Character>(`/api/characters/${ch.id}/portrait`);
          setCh((cur) => {
            const sheet = { ...cur.sheet } as Sheet;
            const p = (saved.sheet as Sheet).portrait;
            if (p) sheet.portrait = p;
            else delete sheet.portrait;
            return { ...cur, sheet: sheet as Character['sheet'] };
          });
        }}
        loadLog={loadLog}
        hpNote={hpElsewhere.note}
        carried={carried}
        extraTabs={[
          ...(page.data && mech.has('thinning') ? [{ id: 'thinning', label: 'Thinning', content: <ThinningTab gm page={page.data} onChange={(t, now) => page.set(t, now)} /> }] : []),
          ...(page.data ? [{ id: 'notes', label: "Player's notes", content: <NotesTab gm notes={page.data.notes} onChange={(notes) => page.set({ ...page.data!, notes })} /> }] : []),
          {
            id: 'gm',
            label: 'GM only',
            content: (
              <GmOnly className="space-y-6">
                {page.data && <PlayerLink characterId={ch.id} code={page.data.code} updatedAt={page.data.updated_at} onNewCode={page.reload} />}
                <Field label="Your rulings for this character (house rules, setting effects)">
                  <AutoTextarea minRows={2} value={sh.shardscarred ?? ''} onChange={(e) => setSheet({ shardscarred: e.target.value })} />
                </Field>
                <WorldTies hometown={sh.hometown ?? null} ties={sh.ties ?? []} onChange={(p) => setSheet(p)} />
                <Field label="Notes (GM only)">
                  <AutoTextarea minRows={3} value={ch.notes} onChange={(e) => set({ notes: e.target.value })} />
                </Field>
                <p className="text-xs text-dim">Nothing on this tab is shown to the player, on their sheet or in its log.</p>
              </GmOnly>
            ),
          },
        ]}
      />
    </section>
  );
}

interface CharacterPageData {
  code: string;
  true_name: string;
  memories: { id?: number; text: string; struck: boolean }[];
  known_by: string[];
  thinning: number;
  shardscarred: boolean;
  notes: string;
  updated_at: string;
}

/** The character's page (memories, true name, Thinning), saved as the GM edits it. */
function useCharacterPage(characterId: number) {
  const { data, reload } = useApi<CharacterPageData>(`/api/characters/${characterId}/page`);
  const [page, setPage] = useState<CharacterPageData | null>(null);
  useEffect(() => setPage(data ?? null), [data]);
  const auto = useAutosave((p: CharacterPageData) =>
    api.patch(`/api/characters/${characterId}/page`, { true_name: p.true_name, memories: p.memories, known_by: p.known_by, thinning: p.thinning, shardscarred: p.shardscarred, notes: p.notes }),
  );
  return {
    data: page,
    reload,
    state: auto.state,
    error: auto.error,
    set: (p: Partial<CharacterPageData>, now = false) => {
      if (!page) return;
      const n = { ...page, ...p };
      setPage(n);
      auto.schedule(n);
      if (now) void auto.flush?.();
    },
  };
}

/** The player's private code: the link itself is in the "For the GM" band above the sheet; a new code is made here. */
function PlayerLink({ characterId, code, updatedAt, onNewCode }: { characterId: number; code: string; updatedAt: string; onNewCode: () => void }) {
  return (
    <Section title="The player's link" className="space-y-2">
      <p className="text-sm text-dim">
        The player keeps this sheet on the table, with the code <b className="text-gold tracking-widest">{code}</b>. Copy their link or show its QR code from &ldquo;Player&apos;s link&rdquo; above the
        sheet. Only they and you can see it. Updated {new Date(updatedAt).toLocaleString()}.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className="btn text-xs"
          onClick={async () => {
            if (!(await ask({ body: 'Give this sheet a new code? The old link stops working.', danger: true, confirmLabel: 'New code' }))) return;
            await api.post(`/api/characters/${characterId}/page/new-code`, {});
            onNewCode();
          }}
        >
          New code
        </button>
      </div>
    </Section>
  );
}

export const TIE_KINDS = ['Faction', 'Family', 'Friend', 'Rival', 'Enemy', 'Patron', 'Mentor', 'Owes them', 'Owed by them', 'Secret', 'Other'];

/** A character's ties to the world: where they come from, and the people, factions and places in their story. */
function WorldTies({
  hometown,
  ties,
  onChange,
}: {
  hometown: string | null;
  ties: { entity_id: string; kind: string; note: string }[];
  onChange: (p: { hometown?: string | null; ties?: { entity_id: string; kind: string; note: string }[] }) => void;
}) {
  const [entity, setEntity] = useState<string | null>(null);
  const [kind, setKind] = useState('Friend');
  const [note, setNote] = useState('');
  return (
    <Section title="Ties to the world" className="space-y-2">
      <div className="grid gap-2 md:grid-cols-[1fr_2fr] items-end">
        <Field label="Hometown">
          <EntityPicker value={hometown} onChange={(v) => onChange({ hometown: v })} types={['@place']} />
        </Field>
      </div>
      {ties.length > 0 && (
        <ul className="divide-y divide-line/50">
          {ties.map((t, i) => (
            <li key={`${t.entity_id}-${i}`} className="flex flex-wrap items-center gap-2 py-1.5 text-sm">
              <Badge>{t.kind}</Badge>
              <EntityLink id={t.entity_id} />
              <input
                className="input flex-1 min-w-48 text-sm"
                value={t.note}
                placeholder="What's between them"
                onChange={(e) => onChange({ ties: ties.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)) })}
              />
              <button className="btn-ghost" aria-label="Remove tie" onClick={() => onChange({ ties: ties.filter((_, j) => j !== i) })}>
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-2 md:grid-cols-[140px_1fr_1fr_auto] items-end">
        <Field label="Tie">
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
            {TIE_KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
        <Field label="To">
          <EntityPicker value={entity} onChange={setEntity} />
        </Field>
        <Field label="Note">
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
        </Field>
        <button
          className="btn"
          disabled={!entity}
          onClick={() => {
            if (!entity) return;
            onChange({ ties: [...ties, { entity_id: entity, kind, note }] });
            setEntity(null);
            setNote('');
          }}
        >
          <Plus size={14} /> Add tie
        </button>
      </div>
    </Section>
  );
}

/** Party members tied to a record, for its page. */
export function PartyTiesPanel({ entityId }: { entityId: string }) {
  const { activeCampaignId } = useAppState();
  const { data } = useApi<{ character_id: number; name: string; tie: string; note: string }[]>(
    activeCampaignId ? `/api/party-ties?entity=${encodeURIComponent(entityId)}&campaign_id=${activeCampaignId}` : null,
  );
  if (!data?.length) return null;
  // Under the record's text, folded, with the count (codex-4).
  return (
    <Folded title="The party" count={data.length}>
      <ul className="text-sm space-y-1">
        {data.map((t, i) => (
          <li key={i}>
            <Link to="/campaign/party" className="text-arcane underline">
              {t.name}
            </Link>{' '}
            <span className="text-dim">· {t.tie}</span>
            {t.note && <span className="text-ink/80"> · {t.note}</span>}
          </li>
        ))}
      </ul>
    </Folded>
  );
}

// ------------------------------------------------------------------ quests
export function QuestsPage() {
  const { data, error, reload, activeCampaignId } = useActiveOverview();
  const [sp] = useSearchParams();
  const [title, setTitle] = useState('');
  if (!activeCampaignId) return <NeedCampaign />;
  if (!data) return error ? <LoadProblem error={error} retry={reload} what="campaign" back={{ to: '/campaigns', label: 'Campaigns' }} /> : <Loading />;
  return (
    <div className="space-y-4">
      <PageHeader title="Quests" subtitle="Tick “Players see” to show a quest in the players’ handbook." />
      <div className="flex gap-2">
        <input className="input max-w-md" placeholder="New quest title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button
          className="btn-primary"
          disabled={!title.trim()}
          onClick={async () => {
            await api.post('/api/quests', { campaign_id: activeCampaignId, title });
            setTitle('');
            void reload();
          }}
        >
          <Plus size={14} /> New quest
        </button>
      </div>
      <div className="space-y-3">
        {data.quests.map((q) => (
          <QuestCard key={q.id} q={q} highlight={sp.get('quest') === String(q.id)} onChange={reload} />
        ))}
        {!data.quests.length && <Empty title="No quests yet">Type a title above and press New quest.</Empty>}
      </div>
    </div>
  );
}

function QuestCard({ q: initial, onChange, highlight }: { q: Quest; onChange: () => void; highlight?: boolean }) {
  // Shown to players just now: if the table is closed, say so here (jobs-1).
  const [shown, setShown] = useState(false);
  const edited = useEditedCopy<Quest>(initial, { url: (x) => `/api/quests/${x.id}`, fields: ['title', 'status', 'description', 'giver_id', 'location_id', 'player_visible', 'notes'] });
  const { set, auto } = edited;
  const q = edited.value ?? initial;
  return (
    <Card className={`space-y-2 ${highlight ? 'border-gold' : ''}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <input className="input flex-1 font-display" value={q.title} onChange={(e) => set({ title: e.target.value })} />
        <select className="input w-auto" value={q.status} onChange={(e) => set({ status: e.target.value })}>
          {['open', 'active', 'completed', 'failed', 'abandoned', 'rumoured'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <Toggle
          checked={q.player_visible}
          onChange={(v) => {
            set({ player_visible: v });
            setShown(v);
          }}
        >
          Players see
        </Toggle>
        <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
        <button
          className="btn-ghost"
          onClick={async () => {
            const what = q.title.trim() ? `the quest “${q.title.trim()}”` : 'this quest';
            if (!(await askDelete({ name: what, goes: 'Its notes and what the players were shown of it go with it.', button: 'Delete quest' }))) return;
            await api.del(`/api/quests/${q.id}`);
            toastDeleted(what);
            onChange();
          }}
          aria-label="Delete quest"
        >
          <Trash2 size={14} />
        </button>
      </div>
      {shown && q.player_visible && <TableClosedNotice />}
      <div className="grid gap-2 md:grid-cols-2">
        <Field label="Quest giver">
          <EntityPicker value={q.giver_id} types={['@person', '@group']} onChange={(id) => set({ giver_id: id })} />
        </Field>
        <Field label="Location">
          <EntityPicker value={q.location_id} onChange={(id) => set({ location_id: id })} />
        </Field>
      </div>
      <Field label="Description (players may see this)">
        <AutoTextarea minRows={2} value={q.description} onChange={(e) => set({ description: e.target.value })} />
      </Field>
      {/* One heading, not "GM only" over "GM notes" (campaign-12). */}
      <GmOnly inline label={null}>
        <Field label="GM notes">
          <AutoTextarea minRows={2} value={q.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </GmOnly>
    </Card>
  );
}

// ------------------------------------------------------------------ sessions
export function SessionsPage() {
  const { data, error, reload, activeCampaignId } = useActiveOverview();
  const nav = useNavigate();
  const [preparing, setPreparing] = useState(false);
  if (!activeCampaignId) return <NeedCampaign />;
  if (!data) return error ? <LoadProblem error={error} retry={reload} what="campaign" back={{ to: '/campaigns', label: 'Campaigns' }} /> : <Loading />;
  // The session planned next (the lowest-numbered not yet played): its prep is what "next session" opens (after-10).
  const planned = data.sessions.filter((x) => x.status === 'planned').sort((x, y) => x.number - y.number)[0] ?? null;
  const nextNumber = Math.max(0, ...data.sessions.map((x) => x.number)) + 1;
  const addSession = async () => {
    if (planned && !(await ask({ title: 'Add another session?', body: `Session ${planned.number}${planned.title ? `, “${planned.title}”,` : ''} is planned and not played yet. Add Session ${nextNumber} as well?`, confirmLabel: `Add Session ${nextNumber}` }))) return;
    // Locked until the answer: a second press in a slow moment made a second session.
    setPreparing(true);
    try {
      const s = await api.post<Session>('/api/sessions/next', { campaignId: activeCampaignId });
      void nav(`/session/${s.id}`);
    } catch (x) {
      flash((x as Error).message, 'danger');
    } finally {
      setPreparing(false);
    }
  };
  return (
    <div className="space-y-4">
      <PageHeader
        title="Sessions"
        actions={
          planned ? (
            <>
              <button className="btn-ghost" disabled={preparing} onClick={() => void addSession()}>
                <Plus size={14} /> {preparing ? 'Adding…' : 'Add another session'}
              </button>
              <Link to={`/session/${planned.id}`} className="btn-primary">
                <ScrollText size={14} /> Open session {planned.number}'s prep
              </Link>
            </>
          ) : (
            <button className="btn-primary" disabled={preparing} onClick={() => void addSession()}>
              <Plus size={14} /> {preparing ? 'Adding…' : data.sessions.length ? 'Prepare the next session' : 'Prepare the first session'}
            </button>
          )
        }
      />
      <Card flush>
        <DataTable
          rows={data.sessions}
          rowKey={(s) => s.id}
          onRowClick={(s) => nav(`/session/${s.id}`)}
          empty={<Empty compact title="No sessions yet." />}
          columns={[
            { key: 'number', label: '#', num: true, align: 'left', sortable: true },
            { key: 'title', label: 'Title', sortable: true, render: (s) => s.title || <span className="text-dim">Untitled</span> },
            { key: 'status', label: 'Status', sortable: true, render: (s) => <Badge tone={SESSION_TONE[s.status] ?? 'dim'}>{SESSION_LABEL[s.status] ?? s.status}</Badge> },
            { key: 'date', label: 'Date', sortable: true, sortValue: (s) => sessionDay(s) ?? '', render: (s) => <SessionDay s={s} /> },
            { key: 'in_world_date', label: 'In-world' },
            {
              key: 'del',
              label: <span className="sr-only">Delete</span>,
              align: 'right',
              render: (s) =>
                s.status === 'planned' ? (
                  <button
                    className="btn-ghost hover:text-danger"
                    aria-label={`Delete session ${s.number}`}
                    onClick={async (ev) => {
                      ev.stopPropagation();
                      if (await deleteSession(s)) void reload();
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                ) : null,
            },
          ]}
        />
      </Card>
    </div>
  );
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** The real-world day of a session: the day it is planned for until it is played, then the day it was played on. */
function sessionDay(s: Session): string | null {
  if (s.status === 'planned') return s.planned_for || null;
  return s.played_on || null;
}
function SessionDay({ s }: { s: Session }) {
  const day = sessionDay(s);
  if (!day) return s.status === 'planned' && s.played_on ? <span className="text-dim">{s.played_on}</span> : <span className="text-dim">—</span>;
  return (
    <span className="whitespace-nowrap">
      {s.status === 'planned' && <span className="text-dim">for </span>}
      <span className="num">{formatDay(day)}</span>
    </span>
  );
}

/** Ask, then delete a session (campaign-6). The server refuses one with a recorded log, and says why. */
async function deleteSession(s: Session): Promise<boolean> {
  const name = `Session ${s.number}${s.title ? `, “${s.title}”` : ''}`;
  if (!(await askDelete({ name, goes: 'Its prep and notes go with it. Encounters prepared for it stay in the campaign, ready for another session.', button: 'Delete session' }))) return false;
  try {
    await api.del(`/api/sessions/${s.id}`);
    flash(`${name} deleted.`, 'ok');
    return true;
  } catch (x) {
    flash((x as Error).message, 'danger');
    return false;
  }
}

/**
 * The session's own prep boxes (campaign-7). Four stand on their own at the top; the others are notes on the cards
 * of "From the world" (each card with its note), so the party's place, its people, the clues, the encounters, the
 * scenes and the treasure are each in one place. The keys are the ones the prep was always saved under.
 */
const FREE_PREP: [string, string, string][] = [
  ['goals', 'Goals and stakes', 'What this session is for, and what is at stake.'],
  ['recap', 'Last time', 'What happened in the last session, to remind the table.'],
  ['readAloud', 'Read-aloud descriptions', 'Boxed text to read out.'],
  ['questions', 'Open questions', 'What you have not decided yet.'],
];
const PREP_LABEL: Record<string, string> = {
  ...Object.fromEntries(FREE_PREP.map(([k, l]) => [k, l])),
  partyLocation: 'Notes on the place',
  npcNotes: 'NPC notes',
  clues: 'Your clues',
  encounters: 'Encounter notes',
  consequences: 'Possible consequences',
  scenes: 'Planned scenes',
  treasure: 'Treasure notes',
  relevantIds: 'the people and places for live mode',
};

const QUEST_ORDER: Record<string, number> = { active: 0, open: 1, rumoured: 2 };
const SESSION_TONE: Record<string, Tone> = { planned: 'arcane', live: 'danger', completed: 'ok' };
const SESSION_LABEL: Record<string, string> = { planned: 'Planned', live: 'Live now', completed: 'Played' };

/** Up to `n` items, then "and N more". */
function Capped<T>({ items, n, render, className = 'space-y-1.5' }: { items: T[]; n: number; render: (x: T, i: number) => React.ReactNode; className?: string }) {
  return (
    <ul className={className}>
      {items.slice(0, n).map(render)}
      {items.length > n && <li className="text-xs text-dim italic">and {items.length - n} more</li>}
    </ul>
  );
}

/** One card on the prep board: a title with its count, the list, and a quiet link to the full page. */
function BoardCard({ title, icon, count, more, note, className = '', children }: { title: string; icon: React.ReactNode; count?: number; more?: React.ReactNode; note?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <Card
      className={`flex min-w-0 flex-col text-sm ${className}`}
      icon={<span className="text-gold/80">{icon}</span>}
      title={
        <>
          {title}
          {count != null && <span className="num ml-1 rounded-sm border border-line px-1.5 text-[11px] tracking-normal text-dim">{count}</span>}
        </>
      }
    >
      <div className="flex-1">{children}</div>
      {note && <div className="mt-3 border-t border-line/60 pt-2">{note}</div>}
      {more && <div className="mt-3 border-t border-line/60 pt-2 text-xs">{more}</div>}
    </Card>
  );
}

function EncounterRow({ e, to, action }: { e: Overview['encounters'][number]; to: string; action?: React.ReactNode }) {
  const foes = e.combatants?.length;
  return (
    <li className="flex items-center gap-2">
      <Swords size={13} className="shrink-0 text-dim" aria-hidden />
      <div className="min-w-0 flex-1">
        <Link to={to} className="block truncate hover:text-gold">
          {e.title}
        </Link>
        <div className="text-xs text-dim">
          {e.status}
          {foes ? (
            <>
              {' '}
              · <span className="num">{foes}</span> {foes === 1 ? 'combatant' : 'combatants'}
            </>
          ) : null}
        </div>
      </div>
      {action}
      <Link to={to} className="btn text-xs px-2! py-1!" aria-label={`Run ${e.title}`}>
        <Play size={12} /> Run
      </Link>
    </li>
  );
}

/** The session prep page's Encounters card: this session's fights, a box to prepare one for it, and the campaign's prepared ones to take in (1.1.19, campaign-2, jobs-10). */
function SessionEncounters({ s, overview, reload, note }: { s: Session; overview: Overview | null; reload: () => void; note?: React.ReactNode }) {
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const liveId = useLiveSessionId(s.campaign_id);
  const encs = overview?.encounters ?? [];
  const mine = encs.filter((e) => e.session_id === s.id);
  // Prepared and not yet run: the campaign's with no session yet (as in the live page's picker).
  const other = pickerGroups(encs, s.id).prepared;
  const run = async (f: () => Promise<unknown>, failed: string) => {
    setBusy(true);
    try {
      await f();
      reload();
    } catch (x) {
      flash(`${failed}: ${(x as Error).message}`, 'danger');
    } finally {
      setBusy(false);
    }
  };
  const prepare = () =>
    run(async () => {
      const t = title.trim();
      await api.post('/api/encounters', { campaign_id: s.campaign_id, session_id: s.id, title: t });
      setTitle('');
      flash(`Prepared for session ${s.number}: ${t}`, 'ok');
    }, "Couldn't prepare it");
  const take = (e: Overview['encounters'][number]) =>
    run(async () => {
      await api.patch(`/api/encounters/${e.id}`, { session_id: s.id, _was: { session_id: null } });
      flash(`${e.title} is now in session ${s.number}.`, 'ok');
    }, `Couldn't move ${e.title}`);
  return (
    <BoardCard
      title="Encounters"
      icon={<Swords size={15} />}
      count={mine.length}
      note={note}
      more={
        <Link to="/campaign/encounters" className="text-arcane hover:text-gold">
          All encounters
        </Link>
      }
    >
      {!overview ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {mine.length ? <Capped items={mine} n={5} className="space-y-2" render={(e) => <EncounterRow key={e.id} e={e} to={encounterHref(e, liveId)} />} /> : <p className="text-xs text-dim">None for this session yet.</p>}
          <form
            className="flex gap-2"
            onSubmit={(ev) => {
              ev.preventDefault();
              if (title.trim() && !busy) void prepare();
            }}
          >
            <input className="input h-8 min-w-0 flex-1 text-sm" placeholder="Encounter title" aria-label="Title of an encounter for this session" value={title} onChange={(ev) => setTitle(ev.target.value)} />
            <button type="submit" className="btn text-xs" disabled={!title.trim() || busy}>
              <Plus size={12} /> Prepare for this session
            </button>
          </form>
          {other.length > 0 && (
            <div>
              <p className="mb-2 text-xs text-dim">Prepared and not yet run:</p>
              <Capped
                items={other}
                n={5}
                className="space-y-2"
                render={(e) => (
                  <EncounterRow
                    key={e.id}
                    e={e}
                    to={encounterHref(e, liveId)}
                    action={
                      <button type="button" className="btn-ghost text-xs px-2! py-1!" disabled={busy} onClick={() => void take(e)} aria-label={`Use ${e.title} in this session`}>
                        Use in this session
                      </button>
                    }
                  />
                )}
              />
            </div>
          )}
        </div>
      )}
    </BoardCard>
  );
}

/** An adventure the session has in play, with its scenes. */
function AdventureInPlay({ a, current, onRemove }: { a: Adventure; current: number | null; onRemove: () => void }) {
  const { data: scenes } = useApi<Scene[]>(`/api/scenes?adventure_id=${a.id}`);
  return (
    <li className="rounded-md border border-line bg-raised/40 p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link to={`/adventure/${a.id}`} className="font-display text-ink hover:text-gold">
            {a.title}
          </Link>
          <div className="text-xs text-dim">
            {a.status}
            {a.arc && ` · ${a.arc}`}
            {scenes && (
              <>
                {' '}
                · <span className="num">{scenes.length}</span> {scenes.length === 1 ? 'scene' : 'scenes'}
              </>
            )}
          </div>
        </div>
        <button type="button" className="btn-ghost p-1!" onClick={onRemove} aria-label={`Take ${a.title} out of play`} title="Take out of play">
          <X size={14} />
        </button>
      </div>
      {scenes?.length ? (
        <Capped
          items={scenes}
          n={5}
          className="mt-2 space-y-1"
          render={(sc, i) => (
            <li key={sc.id} className={`flex items-baseline gap-2 ${sc.id === current ? 'text-gold' : ''}`}>
              <span className="num w-5 shrink-0 text-right text-xs text-dim">{i + 1}.</span>
              <span className="min-w-0 flex-1 truncate">{sc.title}</span>
              <span className="text-[11px] text-dim">{sc.id === current ? 'current' : sc.kind}</span>
            </li>
          )}
        />
      ) : scenes ? (
        <p className="mt-2 text-xs text-dim italic">No scenes yet.</p>
      ) : null}
    </li>
  );
}

function PrepBoard({ s, b, overview, reloadOverview, advs, setPrep }: { s: Session; b: Briefing | null; overview: Overview | null; reloadOverview: () => void; advs: Adventure[] | null; setPrep: (k: string, v: unknown) => void }) {
  const { index } = useAppState();
  // The GM's note on a card: the prep box it belongs with, written where its subject is (campaign-7).
  const note = (k: string) => (
    <Field label={PREP_LABEL[k]}>
      <AutoTextarea minRows={2} value={s.prep[k] ?? ''} onChange={(e) => setPrep(k, e.target.value)} />
    </Field>
  );
  const sk = (n = 3) => (
    <div className="space-y-2">
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} className="h-4 w-full" />
      ))}
    </div>
  );
  // Quests: the campaign's active, open and rumoured ones (the briefing's list when the campaign isn't loaded yet).
  const quests: { id: number; title: string; status: string; giver_id: string | null; location_id: string | null }[] = overview
    ? overview.quests
        .filter((q) => QUEST_ORDER[q.status] != null)
        .sort((x, y) => QUEST_ORDER[x.status] - QUEST_ORDER[y.status])
    : (b?.quests ?? []).map((q) => ({ ...q, giver_id: null, location_id: null }));
  // People: those who live here and those met in play, then any picked NPCs not already listed.
  const metIds = new Set(b?.met.map((m) => m.id) ?? []);
  const people: { id: string; met?: boolean; picked?: boolean }[] = [];
  const seen = new Set<string>();
  for (const id of (s.prep.relevantIds ?? []).filter((id) => index.get(id)?.type === 'npc')) (seen.add(id), people.push({ id, picked: true, met: metIds.has(id) }));
  for (const p of [...(b?.locals ?? []), ...(b?.met ?? [])]) if (!seen.has(p.id)) (seen.add(p.id), people.push({ id: p.id, met: metIds.has(p.id) }));
  const inPlay = (s.prep.adventureIds ?? []).map((id) => advs?.find((a) => a.id === id)).filter((a): a is Adventure => !!a);
  const notInPlay = (advs ?? []).filter((a) => !(s.prep.adventureIds ?? []).includes(a.id));
  const moving = b ? b.agendas.length + b.coming.length + b.standing.filter((x) => x.close && x.next).length : 0;
  return (
    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
      <BoardCard
        title="Where the party is"
        note={note('partyLocation')}
        icon={<MapPin size={15} />}
        more={
          <Link to={`/atlas/explore${b?.location?.id ? `?place=${encodeURIComponent(b.location.id)}` : ''}`} className="text-arcane hover:text-gold">
            Show on the map
          </Link>
        }
      >
        {!b ? (
          sk(2)
        ) : b.location ? (
          <>
            <p className="font-display text-base">{b.location.id ? <EntityLink id={b.location.id} /> : b.location.name}</p>
            {b.chain.length > 0 && <p className="text-xs text-dim">{b.chain.map((c) => c.name).join(' · ')}</p>}
            {b.terrain?.length ? <p className="text-xs text-dim mt-1 capitalize">{b.terrain.join(', ')}</p> : null}
            {b.weather && (
              <p className="text-xs mt-1" data-testid="briefing-weather">
                <span className="text-dim">Today:</span> {b.weather.summary}
                {b.weather.effects.map((e) => (
                  <span key={e} className="mt-1 block rounded border border-warn/50 bg-warn/10 px-2 py-1">
                    {e}
                  </span>
                ))}
              </p>
            )}
            {b.nearby.length > 0 && (
              <>
                <div className="label mt-3">Nearby</div>
                <Capped
                  items={b.nearby}
                  n={8}
                  className="flex flex-wrap gap-x-3 gap-y-1"
                  render={(n) => (
                    <li key={n.id}>
                      <EntityLink id={n.id} />
                    </li>
                  )}
                />
              </>
            )}
          </>
        ) : (
          <Empty compact title="Unknown.">Move the party on the map, or set the campaign's starting place.</Empty>
        )}
      </BoardCard>

      <BoardCard
        title="Adventures in play"
        note={note('scenes')}
        icon={<BookOpen size={15} />}
        count={inPlay.length}
        className="xl:col-span-2"
        more={
          notInPlay.length > 0 && (
            <label className="flex items-center gap-2">
              <span className="text-dim whitespace-nowrap">Put in play</span>
              <select
                className="input w-auto! max-w-full py-1! text-xs"
                value=""
                aria-label="Put an adventure in play"
                onChange={(e) => e.target.value && setPrep('adventureIds', [...(s.prep.adventureIds ?? []), Number(e.target.value)])}
              >
                <option value="">Choose an adventure…</option>
                {notInPlay.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.status})
                  </option>
                ))}
              </select>
            </label>
          )
        }
      >
        {!advs ? (
          sk()
        ) : inPlay.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {inPlay.map((a) => (
              <AdventureInPlay key={a.id} a={a} current={s.current_scene_id} onRemove={() => setPrep('adventureIds', (s.prep.adventureIds ?? []).filter((x) => x !== a.id))} />
            ))}
          </ul>
        ) : advs.length ? (
          <Empty compact title="No adventure in play yet.">Choose one below; its scenes show here and in live mode.</Empty>
        ) : (
          <Empty compact title="No adventures in this campaign yet.">
            <Link to="/campaign/adventures" className="text-arcane underline">
              Adventures
            </Link>
          </Empty>
        )}
      </BoardCard>

      <SessionEncounters s={s} overview={overview} reload={reloadOverview} note={note('encounters')} />

      <BoardCard
        title="Quests in play"
        icon={<Flag size={15} />}
        count={quests.length}
        more={
          <Link to="/campaign/quests" className="text-arcane hover:text-gold">
            All quests
          </Link>
        }
      >
        {!overview && !b ? (
          sk()
        ) : quests.length ? (
          <Capped
            items={quests}
            n={6}
            render={(q) => (
              <li key={q.id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <Link to={`/campaign/quests?quest=${q.id}`} className="hover:text-gold">
                    {q.title}
                  </Link>
                  {(q.giver_id || q.location_id) && (
                    <div className="text-xs text-dim truncate">
                      {q.giver_id && (
                        <>
                          from <EntityLink id={q.giver_id} />
                        </>
                      )}
                      {q.giver_id && q.location_id && ' · '}
                      {q.location_id && (
                        <>
                          at <EntityLink id={q.location_id} />
                        </>
                      )}
                    </div>
                  )}
                </div>
                <Badge tone={q.status === 'active' ? 'gold' : q.status === 'rumoured' ? 'warn' : 'ok'}>{q.status}</Badge>
              </li>
            )}
          />
        ) : (
          <Empty compact title="No open quests." />
        )}
      </BoardCard>

      <BoardCard
        title="Likely NPCs"
        note={note('npcNotes')}
        icon={<Users size={15} />}
        count={people.length}
        more={
          <Link to="/npc-ref" className="text-arcane hover:text-gold">
            NPC Quick Reference
          </Link>
        }
      >
        {!b ? (
          sk()
        ) : people.length ? (
          <Capped
            items={people}
            n={12}
            className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2"
            render={(p) => (
              <li key={p.id} className="flex items-center gap-1.5 min-w-0">
                <span className="truncate">
                  <EntityLink id={p.id} />
                </span>
                {p.met && <span className="text-[10px] uppercase tracking-wider text-ok">met</span>}
                {p.picked && !p.met && <span className="text-[10px] uppercase tracking-wider text-gold">picked</span>}
              </li>
            )}
          />
        ) : (
          <Empty compact title="Nobody yet." />
        )}
      </BoardCard>

      <BoardCard
        title="Clues to find"
        note={note('clues')}
        icon={<Search size={15} />}
        count={b?.clues.length}
        more={
          <Link to="/mysteries" className="text-arcane hover:text-gold">
            Mysteries
          </Link>
        }
      >
        {!b ? (
          sk()
        ) : b.clues.length ? (
          <Capped
            items={b.clues}
            n={6}
            className="space-y-2"
            render={(c) => (
              <li key={c.id} className="leading-snug">
                {c.mystery && <div className="text-[11px] uppercase tracking-wider opacity-80">{c.mystery}</div>}
                {c.note || c.secret}
                {c.entity_id && (
                  <>
                    {' '}
                    <span className="text-xs">
                      (<EntityLink id={c.entity_id} />)
                    </span>
                  </>
                )}
              </li>
            )}
          />
        ) : (
          <Empty compact title="No unfound clues point here." />
        )}
      </BoardCard>

      <BoardCard
        title="Moving soon"
        note={note('consequences')}
        icon={<Hourglass size={15} />}
        count={b ? moving : undefined}
        more={
          <span className="flex flex-wrap gap-x-4">
            <Link to="/campaign/calendar" className="text-arcane hover:text-gold">
              Calendar
            </Link>
            <Link to="/agendas" className="text-arcane hover:text-gold">
              Faction plans
            </Link>
          </span>
        }
      >
        {!b ? (
          sk()
        ) : moving ? (
          <Capped
            items={[
              ...b.agendas.map((a) => (
                <li key={`a${a.id}`} className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1">
                    {a.faction_id ? <EntityLink id={a.faction_id}>{a.faction ?? 'A faction'}</EntityLink> : (a.faction ?? 'A faction')}: {a.title}
                  </span>
                  <span className="num text-xs text-dim">
                    {a.progress}/{a.segments}
                  </span>
                </li>
              )),
              ...b.coming.map((c, i) => (
                <li key={`c${i}`} className="flex items-baseline gap-2">
                  <span className={`min-w-0 flex-1 ${c.kind === 'festival' ? 'text-gold' : ''}`}>{c.title}</span>
                  <span className="text-xs text-dim">{c.inDays === 0 ? 'today' : c.inDays === 1 ? 'tomorrow' : `in ${c.inDays} days`}</span>
                </li>
              )),
              ...b.standing
                .filter((x) => x.close && x.next)
                .map((x) => (
                  <li key={`s${x.faction_id}`}>
                    <EntityLink id={x.faction_id}>{x.name}</EntityLink>: {x.rank}, <span className="num">{x.next!.at - x.renown}</span> Renown from {x.next!.name}
                  </li>
                )),
            ]}
            n={6}
            render={(x) => x}
          />
        ) : (
          <Empty compact title="No agenda or standing is about to tip." />
        )}
      </BoardCard>

      <BoardCard title="Tables and treasure" icon={<Dices size={15} />} note={note('treasure')} count={b ? b.tables.length + (b.treasure ? 1 : 0) : undefined}>
        {!b ? (
          sk(2)
        ) : b.tables.length || b.treasure ? (
          <Capped
            items={[
              ...b.tables.map((t) => (
                <li key={t.id}>
                  <Link to={`/tables?t=${t.id}`} className="text-arcane hover:text-gold">
                    {t.name}
                  </Link>
                </li>
              )),
              ...(b.treasure
                ? [
                    <li key="treasure">
                      <Link to="/campaign/treasure" className="text-arcane hover:text-gold">
                        Roll treasure for levels {b.treasure.tier}
                      </Link>
                    </li>,
                  ]
                : []),
            ]}
            n={6}
            render={(x) => x}
          />
        ) : (
          <Empty compact title="No tables for this place yet." />
        )}
      </BoardCard>
    </div>
  );
}

type LogRow = { id: number; kind: string; text: string; entity_id: string | null; created_at: string };

export function SessionPage() {
  const { id } = useParams();
  const { data, error, reload } = useApi<Session>(`/api/sessions/${id}`);
  const { data: log, reload: reloadLog } = useApi<LogRow[]>(`/api/session-log?session_id=${id}`);
  const { data: changes, reload: reloadChanges } = useApi<StateRow[]>(`/api/campaign-state?session_id=${id}`);
  const { data: advs } = useApi<Adventure[]>(data ? `/api/adventures?campaign_id=${data.campaign_id}` : null);
  const { data: overview, reload: reloadOverview } = useApi<Overview>(data ? `/api/campaigns/${data.campaign_id}/overview` : null);
  const { data: briefing } = useApi<Briefing>(`/api/sessions/${id}/briefing`);
  const [s, setS] = useState<Session | null>(null);
  const [tab, setTab] = useState<'prep' | 'log' | 'recap' | 'review'>('prep');
  // What the last generated draft was made from, and what it left out for the GM alone (never published).
  const [drafted, setDrafted] = useState<{ entries: number; text: string } | null>(null);
  useEffect(() => setDrafted(null), [id]);
  // What is the GM's alone (world changes, road rolls, experience given), read from the log as it stands (after-14).
  const { data: forGm, reload: reloadForGm } = useApi<{ forGm: string[] }>(data && data.status !== 'planned' ? `/api/sessions/${id}/recap-draft` : null);
  // For the "After the session" card: who was there (as the attendance row last said), the awards, the campaign's date.
  const [present, setPresent] = useState<number[] | null | undefined>(undefined);
  useEffect(() => setPresent(undefined), [id]);
  const played = data?.status === 'completed';
  const { data: awards, reload: reloadAwards } = useApi<{ awards: SessionAward[] }>(played ? `/api/campaigns/${data.campaign_id}/awards` : null);
  const { data: calendar } = useApi<{ def: CalendarDef; date: WDate }>(played ? `/api/calendar?campaign_id=${data.campaign_id}&days=1` : null);
  // A played session's title band is one line until the GM opens it to edit (after-13).
  const [editHead, setEditHead] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const nav = useNavigate();
  const { toast, node } = useToast();
  useEffect(() => {
    if (data) setS(data);
  }, [data]);
  // Only what this window changed is sent, the prep part by part, so a recap written in another window is never put
  // back by a word typed here (1.1.18, trouble-1).
  const auto = useFieldSave<Session>({
    url: (x) => `/api/sessions/${x.id}`,
    fields: ['title', 'status', 'played_on', 'planned_for', 'in_world_date', 'date_year', 'date_day', 'prep', 'recap', 'recap_player_visible'],
    parts: ['prep'],
    base: data,
    adopt: (fn) => setS((cur) => (cur ? fn(cur) : cur)),
  });
  useEffect(() => {
    if (data?.status === 'completed') setTab('recap');
  }, [data?.status]);
  // The latest of the session, for a change made later than the render that offered it (an Undo in a notice).
  const latest = useRef<Session | null>(null);
  latest.current = s;
  if (!s) return error ? <LoadProblem error={error} retry={reload} what="session" back={{ to: '/campaign/sessions', label: 'Sessions' }} /> : <Loading />;
  const set = (p: Partial<Session>) => {
    const n = { ...(latest.current ?? s), ...p };
    latest.current = n;
    setS(n);
    auto.schedule(n);
  };
  const setPrep = (k: string, v: unknown) => set({ prep: { ...s.prep, [k]: v } as Session['prep'] });
  const proposed = (changes ?? []).filter((c) => c.status === 'proposed');
  const fillFromWorld = (b: Briefing) => {
    // Only boxes that are still empty: nothing you've written is changed.
    const fill = briefingFill(b);
    const prep = { ...s.prep } as Record<string, unknown>;
    const done: string[] = [];
    for (const [k, v] of Object.entries(fill)) {
      const cur = prep[k];
      if (Array.isArray(cur) ? cur.length : typeof cur === 'string' && cur.trim()) continue;
      prep[k] = v;
      done.push(k);
    }
    set({ prep: prep as Session['prep'] });
    // Say what was written, by the boxes' names (jobs-18): the checklist above counts other things.
    const names = done.map((k) => (k === 'relevantIds' ? PREP_LABEL[k] : `“${PREP_LABEL[k] ?? k}”`));
    toast(names.length ? `Filled ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}.` : 'Nothing to fill: the boxes the world can fill already have something in them.');
  };
  const checklist = prepChecklist(s, overview?.encounters ?? []);
  const ready = prepProgress(checklist);
  const planned = s.status === 'planned';
  // Last time, brought forward: a session planned before the last one was played has no recap yet (after-10).
  const behind = planned && !(s.prep.recap ?? '').trim() && briefing?.previous?.recap ? briefing.previous : null;
  const done = s.status === 'completed';
  const folded = done && !editHead;
  // The session planned next (the lowest-numbered not yet played), whose prep a played session's page opens (after-2).
  const next = (overview?.sessions ?? []).filter((x) => x.status === 'planned' && x.id !== s.id).sort((a, b) => a.number - b.number)[0] ?? null;
  const partySize = (overview?.characters ?? []).filter((c) => c.kind === 'pc' || c.kind === 'companion').length;
  const generate = async () => {
    const { draft, entries } = await api.post<{ draft: string; entries: number; forGm: string[] }>(`/api/sessions/${s.id}/recap-draft`);
    if (s.recap.trim() && !(await ask({ body: 'Replace the current recap with a new draft generated from the log?', confirmLabel: 'Replace' }))) return;
    set({ recap: draft });
    setDrafted({ entries, text: draft });
    void reloadForGm();
    setTab('recap');
    setTimeout(() => document.getElementById('recap-write')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
    toast(draft ? 'Draft generated from recorded entries only. Edit freely.' : 'Nothing was recorded during this session to draft from.');
  };
  // Published: said where it goes, and taken back with one press (after-3). The untouched draft is asked about first.
  const publish = async (on: boolean) => {
    if (on && drafted && drafted.text && s.recap === drafted.text && !(await ask({ title: 'Publish the draft?', body: 'This is still the unedited draft. Publish it?', confirmLabel: 'Publish' }))) return;
    set({ recap_player_visible: on });
    if (on) flash('Recap published to players.', 'ok', { label: 'Undo', run: () => set({ recap_player_visible: false }) });
    else flash('Recap taken back: players no longer see it.', 'ok');
  };
  const reopen = async () => {
    if (!(await ask({ title: `Reopen session ${s.number}?`, body: 'It becomes the live session again. Its recap stays as it is.', confirmLabel: 'Reopen' }))) return;
    await auto.flush();
    await api.post(`/api/sessions/${s.id}/start`);
    sayLiveChanged();
    void nav('/campaign/live');
  };
  const prepareNext = async () => {
    setPreparing(true);
    try {
      await auto.flush();
      const n = await api.post<Session>('/api/sessions/next', { campaignId: s.campaign_id });
      void nav(`/session/${n.id}`);
    } catch (x) {
      flash((x as Error).message, 'danger');
    } finally {
      setPreparing(false);
    }
  };
  const nextButton = (cls: string) =>
    next ? (
      <Link to={`/session/${next.id}`} className={cls}>
        <ScrollText size={14} /> Open session {next.number}'s prep
      </Link>
    ) : (
      <button className={cls} disabled={preparing} onClick={() => void prepareNext()}>
        <Plus size={14} /> {preparing ? 'Preparing…' : 'Prepare next session'}
      </button>
    );
  return (
    <div className="space-y-5">
      {node}
      <header className={`title-band gilt-corners elev-1 ${folded ? 'space-y-2' : 'space-y-4'}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-dim">
              {/* The way back: the campaign, and its list of sessions. */}
              <nav aria-label="Where this session is" className="flex flex-wrap items-center gap-2 uppercase tracking-[0.18em]">
                <Link to="/campaign" className="hover:text-gold">
                  {overview?.campaign.title ?? 'Campaign'}
                </Link>
                <span aria-hidden>›</span>
                <Link to="/campaign/sessions" className="hover:text-gold">
                  Sessions
                </Link>
              </nav>
            </div>
            <h1 className={`${folded ? 'text-xl' : 'text-2xl'} text-gold leading-tight mt-1`}>
              Session <span className="num">{s.number}</span>
              {s.title && <span className="text-ink"> · {s.title}</span>}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-dim">
              <Badge tone={SESSION_TONE[s.status] ?? 'dim'}>{SESSION_LABEL[s.status] ?? s.status}</Badge>
              <span className="flex items-center gap-1">
                <CalendarDays size={13} aria-hidden />{' '}
                {planned ? (
                  s.planned_for ? (
                    <span className="text-ink/90">Planned for {formatDay(s.planned_for)}</span>
                  ) : (
                    'No day planned yet'
                  )
                ) : s.played_on ? (
                  <span className="text-ink/90">Played {formatDay(s.played_on)}</span>
                ) : (
                  'Day played not noted'
                )}
              </span>
              {s.in_world_date && (
                <span className="flex items-center gap-1">
                  <Sun size={13} aria-hidden /> <span className="text-ink/90">{s.in_world_date}</span>
                </span>
              )}
              {done && present !== undefined && partySize > 0 && (
                <span className="flex items-center gap-1">
                  <Users size={13} aria-hidden /> <span className="text-ink/90">{present === null ? 'who was there: not taken yet' : `${present.length} of ${partySize} there`}</span>
                </span>
              )}
              <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
              {done && (
                <button type="button" className="btn-ghost text-xs" aria-expanded={editHead} onClick={() => setEditHead(!editHead)}>
                  {editHead ? 'Done' : 'Edit details'}
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {done ? (
              // Played: what comes next is the main button; opening it again to add to the log is a quiet one, and asks (after-5).
              <>
                {nextButton('btn-primary')}
                <button className="btn-ghost" onClick={() => void reopen()}>
                  <Play size={14} /> Reopen to add to the log
                </button>
              </>
            ) : s.status !== 'live' ? (
              <button
                className="btn-primary"
                onClick={async () => {
                  await auto.flush();
                  await api.post(`/api/sessions/${s.id}/start`);
                  sayLiveChanged();
                  void nav('/campaign/live');
                }}
              >
                <Play size={14} /> Start live session
              </button>
            ) : (
              <Link to="/campaign/live" className="btn-primary">
                <Play size={14} /> Return to live mode
              </Link>
            )}
            {s.status !== 'live' && log && !log.length && (
              <button
                className="btn-ghost hover:text-danger"
                onClick={async () => {
                  await auto.flush();
                  if (await deleteSession(s)) void nav('/campaign/sessions');
                }}
              >
                <Trash2 size={14} /> Delete session
              </button>
            )}
          </div>
        </div>
        {!folded && (
        <div className="grid gap-3 border-t border-line/70 pt-3 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <Field label="Title">
            <input className="input" value={s.title} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          {planned ? (
            // Until it is played, the day it is planned for (campaign-5); a day written before as words stays shown.
            <Field label="Planned for">
              <input className="input num" type="date" value={s.planned_for ?? ''} onChange={(e) => set({ planned_for: e.target.value || null })} />
              {s.played_on && (
                <span className="mt-1 flex items-center gap-2 text-xs text-dim">
                  Written before: “{s.played_on}”
                  <button type="button" className="text-arcane hover:text-gold" onClick={() => set({ played_on: '' })}>
                    Clear
                  </button>
                </span>
              )}
            </Field>
          ) : (
            <Field label="Played on">
              <input className="input num" type={!s.played_on || ISO_DAY.test(s.played_on) ? 'date' : 'text'} value={s.played_on} onChange={(e) => set({ played_on: e.target.value })} />
            </Field>
          )}
          <SessionDate campaignId={s.campaign_id} session={s} onChange={set} />
          {s.status !== 'live' && (
            // A session run on paper before the app can be marked played, and one marked by mistake put back (campaign-6).
            <Field label="Status">
              <select
                className="input"
                value={s.status}
                onChange={(e) => {
                  const status = e.target.value as Session['status'];
                  // Played on the day it was planned for, if that day has come; otherwise the day is left for the GM.
                  const planned = s.planned_for && s.planned_for <= new Date().toISOString().slice(0, 10) ? s.planned_for : '';
                  set(status === 'completed' ? { status, played_on: s.played_on || planned } : { status });
                }}
              >
                <option value="planned">Planned</option>
                <option value="completed">Played</option>
              </select>
            </Field>
          )}
        </div>
        )}
        {/* On a played session, who was there is a row of the "After the session" card below. */}
        {overview && s.status === 'live' && <Attendance sessionId={s.id} chars={overview.characters} />}
      </header>
      {done && overview && (
        <AfterTheSession
          s={s}
          overview={overview}
          present={present}
          onPresent={setPresent}
          toDecide={proposed.length}
          changes={changes?.filter((c) => c.status !== 'superseded').length ?? 0}
          awards={(awards?.awards ?? []).filter((a) => a.session_id === s.id)}
          onAwardsChanged={() => (void reloadAwards(), void reloadForGm())}
          campaignDate={calendar ? formatDate(calendar.def, calendar.date) : null}
          treasure={(log ?? []).filter((l) => l.kind === 'treasure' || l.kind === 'loot').length}
          next={next}
          nextButton={nextButton('btn text-xs')}
          setDate={set}
          tab={tab}
          onTab={(t) => {
            setTab(t);
            // To the job itself, below the card: the recap's editor, or the changes.
            setTimeout(() => document.getElementById(t === 'recap' ? 'recap-write' : 'session-tabs')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
          }}
          onDraft={() => void generate()}
        />
      )}
      <div id="session-tabs" className="scroll-mt-4">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'prep', label: 'Preparation' },
            { id: 'log', label: `Recorded log (${log?.length ?? 0})` },
            { id: 'recap', label: 'Recap' },
            { id: 'review', label: `Review changes (${proposed.length})` },
          ]}
        />
      </div>
      {tab === 'prep' && (
        <div className="space-y-4">
          {behind && (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-gold/40 bg-gold/5 px-4 py-3 text-sm">
              <span className="flex-1">
                Session <span className="num">{behind.number}</span>
                {behind.title ? `, “${behind.title}”,` : ''} was played since this one was planned.
              </span>
              <button type="button" className="btn text-xs" onClick={() => setPrep('recap', behind.recap)}>
                Bring in its recap
              </button>
            </div>
          )}
          <Card
            featured
            icon={<ScrollText size={16} className="text-gold" />}
            title="Your prep"
            aside={
              <span className="hidden sm:inline" data-testid="prep-checklist">
                {checklist.map((c, i) => (
                  <span key={c.key} className={c.done ? 'text-ink/90' : 'text-dim'}>
                    {i > 0 && <span className="text-dim"> · </span>}
                    {c.done ? <Check size={12} className="mr-0.5 inline text-ok" aria-label="done" /> : null}
                    {c.label}
                  </span>
                ))}
                {briefing && (
                  <span className="text-dim">
                    {' '}
                    · party level <span className="num">{briefing.level}</span>
                  </span>
                )}
                <span className="sr-only">
                  {' '}
                  ({ready.done} of {ready.total} ready)
                </span>
              </span>
            }
            actions={
              <button
                type="button"
                className="btn text-xs"
                disabled={!briefing}
                onClick={() => briefing && fillFromWorld(briefing)}
                title="Writes, into boxes still empty: the last session's recap, the questions of the mysteries still open, and the people and places for live mode. Nothing you've written is changed."
              >
                <Wand2 size={13} /> Fill empty boxes from the world
              </button>
            }
          >
            <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
              {FREE_PREP.map(([k, label, hint]) => (
                <Field key={k} label={label}>
                  {/* Last time can be a whole recap: about eight lines, with its own scroll, so the prep beside and below stays in sight (after-11). */}
                  <div className={k === 'recap' ? '[&_.cm-editor]:max-h-56' : undefined}>
                    <AutoTextarea minRows={2} value={s.prep[k] ?? ''} onChange={(e) => setPrep(k, e.target.value)} placeholder={hint} />
                  </div>
                </Field>
              ))}
            </div>
            <div className="mt-4 border-t border-line/60 pt-3">
              <EntityMultiPicker label="Relevant NPCs and locations (shown in live mode)" value={s.prep.relevantIds ?? []} onChange={(ids) => setPrep('relevantIds', ids)} />
            </div>
          </Card>
          <div className="flex items-center gap-3">
            <h2 className="section-title flex items-center gap-2">
              <Compass size={15} className="text-gold" /> From the world, with your notes
            </h2>
            <span className="h-px flex-1 bg-linear-to-r from-gold/50 to-transparent" aria-hidden />
            <span className="text-xs text-dim hidden sm:inline">Built from the campaign as it stands now</span>
          </div>
          <PrepBoard s={s} b={briefing ?? null} overview={overview ?? null} reloadOverview={() => void reloadOverview()} advs={advs ?? null} setPrep={setPrep} />
        </div>
      )}
      {tab === 'log' && (
        <Card
          flush
          title="Recorded log"
          aside={log?.length ? `${log.length} ${log.length === 1 ? 'entry' : 'entries'}, oldest first` : undefined}
          actions={
            // Only while it is live: on a session over, the link (then "Live mode") offered to start the next one (after-5).
            s.status === 'live' ? (
              <Link to="/campaign/live" className="btn-ghost text-xs">
                <Play size={12} /> Live session
              </Link>
            ) : undefined
          }
        >
          <DataTable
            rows={log ?? []}
            rowKey={(l) => l.id}
            empty={
              <Empty compact title="Nothing recorded.">
                Use live mode to log events as they happen.
              </Empty>
            }
            columns={[
              { key: 'created_at', label: 'Time', sortable: true, className: 'text-xs text-dim whitespace-nowrap num', render: (l) => new Date(l.created_at).toLocaleTimeString() },
              { key: 'kind', label: 'Kind', sortable: true, render: (l) => <Badge>{LOG_KIND_LABEL[l.kind] ?? l.kind}</Badge> },
              {
                key: 'text',
                label: 'Entry',
                render: (l) => (
                  <>
                    {/* As the recap is shown: bold as bold, record codes as their names (after-8). */}
                    <LogText text={l.text} /> {l.entity_id && <EntityLink id={l.entity_id} className="text-xs" />}
                    {/* A Loot or Quest entry is a note: where to track it (after-7). */}
                    {l.kind === 'loot' && (
                      <Link to="/campaign/treasure" className="ml-1 text-xs text-arcane hover:text-gold">
                        Treasure
                      </Link>
                    )}
                    {l.kind === 'quest' && (
                      <Link to="/campaign/quests" className="ml-1 text-xs text-arcane hover:text-gold">
                        Quests
                      </Link>
                    )}
                  </>
                ),
              },
              {
                key: 'del',
                label: <span className="sr-only">Delete</span>,
                align: 'right',
                render: (l) => (
                  <button
                    className="btn-ghost"
                    onClick={async () => {
                      // The log is the one record of the night: ask first (after-8).
                      const said = l.text.replace(/\[[A-Z]{2,4}-[\w-]+\]/g, '').replace(/[*_`#>[\]]/g, '').replace(/\s+/g, ' ').trim();
                      if (!(await askDelete({ name: 'this log entry', goes: said ? `“${said.length > 90 ? `${said.slice(0, 88).trimEnd()}…` : said}”` : undefined, button: 'Delete the entry' }))) return;
                      await api.del(`/api/session-log/${l.id}`);
                      toastDeleted('the log entry');
                      void reloadLog();
                    }}
                    aria-label="Delete entry"
                  >
                    <Trash2 size={13} />
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}
      {tab === 'recap' && (
        <div className="space-y-4">
          <Card flush className="space-y-2 px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn" onClick={() => void generate()}>
                <Wand2 size={14} /> Generate draft from recorded log
              </button>
              <Toggle checked={s.recap_player_visible} onChange={(v) => void publish(v)}>
                Published to players
              </Toggle>
              {s.status === 'live' && (
                <button
                  className="btn-primary sm:ml-auto"
                  onClick={async () => {
                    await auto.flush();
                    await api.post(`/api/sessions/${s.id}/end`);
                    sayLiveChanged();
                    void reload();
                  }}
                >
                  <Check size={14} /> Mark session completed
                </button>
              )}
            </div>
            {s.recap_player_visible && <RecapPublishedLine campaignId={s.campaign_id} />}
          </Card>
          {drafted && (
            <p className="text-sm text-dim">
              Draft from {drafted.entries} log {drafted.entries === 1 ? 'entry' : 'entries'}. Nothing was added that was not recorded. Edit before publishing.
            </p>
          )}
          {!!forGm?.forGm.length && (
            <Card title="For you, not published" aside="Left out of the draft">
              <ul className="list-disc pl-5 text-sm space-y-1">
                {forGm.forGm.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </Card>
          )}
          {/* The editor gets the width: the players' view stands beside it only on a wide window; below that the
              editor's own Preview shows it (after-13). */}
          <div id="recap-write" className="grid scroll-mt-4 gap-4 xl:grid-cols-2">
            <Card title="Write" aside="Markdown">
              <AutoTextarea full outline={false} minRows={16} value={s.recap} onChange={(e) => set({ recap: e.target.value })} aria-label="Recap" />
            </Card>
            <Card featured className="hidden xl:block" title="As players read it" aside={s.recap_player_visible ? 'published' : 'not published'}>
              <div className="prose-lore max-w-[72ch]">
                <Markdown text={s.recap || '_No recap yet._'} />
              </div>
            </Card>
          </div>
        </div>
      )}
      {tab === 'review' && (
        <div className="space-y-3">
          <p className="text-sm text-dim max-w-[72ch]">
            Changes are recorded in Live under World change (for review); log entries are notes, not changes. Accept the ones that happened; they apply to this campaign only. Accepted changes can then be proposed as world canon.
          </p>
          <StateTable
            title={(() => {
              const n = changes?.filter((c) => c.status !== 'superseded').length ?? 0;
              return `Changes recorded in this session: ${n} change${n === 1 ? '' : 's'}, ${proposed.length} to decide`;
            })()}
            rows={changes ?? []}
            rowUndo
            empty={
              <Empty compact title="No changes recorded in this session.">
                Changes are recorded in Live under World change (for review). Log entries are notes, not changes.
              </Empty>
            }
            onChange={() => {
              void reloadChanges();
            }}
          />
        </div>
      )}
    </div>
  );
}

export function JournalPage() {
  const { data, activeCampaignId } = useActiveOverview();
  if (!activeCampaignId) return <NeedCampaign />;
  if (!data) return <Loading />;
  const done = [...data.sessions].filter((s) => s.recap.trim() || s.status === 'completed').sort((a, b) => a.number - b.number);
  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader title="Session Journal" subtitle={data.campaign.title} />
      {done.map((s) => (
        <Card key={s.id} className="p-5">
          <div className="flex justify-between items-baseline">
            <Link to={`/session/${s.id}`} className="font-display text-gold text-lg">
              Session {s.number}
              {s.title ? `: ${s.title}` : ''}
            </Link>
            <span className="text-xs text-dim">
              {s.played_on} {s.in_world_date && `· ${s.in_world_date}`} {s.recap_player_visible && '· published'}
            </span>
          </div>
          <Markdown text={s.recap || '_No recap written._'} />
        </Card>
      ))}
      {!done.length && <Empty title="No recaps yet">Recaps appear here once a session has one, or is completed.</Empty>}
    </div>
  );
}

// ------------------------------------------------------------------ encounters list
export function EncountersPage() {
  // One list with Live → Encounter Tracker (1.1.19, nav-10, layout-5).
  return <EncounterList from="campaign" />;
}

// ------------------------------------------------------------------ adventures
/** Adventures by story arc, in the order first met ("No arc" last). */
function byArcGroups(list: Adventure[]): [string, Adventure[]][] {
  const g = new Map<string, Adventure[]>();
  for (const a of list) g.set(a.arc.trim() || 'No arc', [...(g.get(a.arc.trim() || 'No arc') ?? []), a]);
  return [...g.entries()].sort(([x], [y]) => Number(x === 'No arc') - Number(y === 'No arc'));
}

/** The library adventure a campaign's adventure was copied from (1.1.21: "Run in this campaign"), if any. */
const copiedFrom = (a: Adventure) => (typeof (a.data as { from_library?: unknown }).from_library === 'number' ? (a.data as unknown as { from_library: number }).from_library : null);

const GROUP_KEY = 'wk.adventures.byArc';
function readGroupByArc(): boolean | null {
  try {
    const v = localStorage.getItem(GROUP_KEY);
    return v == null ? null : v === '1';
  } catch {
    return null;
  }
}

/**
 * The campaign's adventures, and the library's ready ones that belong to no campaign, each to run in this campaign as a
 * copy (1.1.21, UX review campaign-1, firstrun-2). Story Arcs was this page again; it is now a switch here (campaign-9).
 */
export function AdventuresPage() {
  const { activeCampaignId } = useAppState();
  const { data } = useApi<Adventure[]>(activeCampaignId ? `/api/adventures?campaign_id=${activeCampaignId}` : '/api/adventures');
  const { data: library } = useApi<Adventure[]>(activeCampaignId ? '/api/adventures?campaign_id=null' : null);
  const [params, setParams] = useSearchParams();
  const [title, setTitle] = useState('');
  const [hook, setHook] = useState<string | null>(null);
  const [copying, setCopying] = useState<number | null>(null);
  // Grouped by arc: as the GM last chose, else on once any adventure has an arc. /campaign/arcs turns it on.
  const [chosen, setChosen] = useState<boolean | null>(readGroupByArc);
  const nav = useNavigate();
  const asked = params.get('group') === 'arc';
  useEffect(() => {
    if (!asked) return;
    setChosen(true);
    setParams((p) => {
      p.delete('group');
      return p;
    }, { replace: true });
  }, [asked, setParams]);
  const byArc = chosen ?? (data ?? []).some((a) => a.arc.trim());
  const setByArc = (v: boolean) => {
    setChosen(v);
    try {
      localStorage.setItem(GROUP_KEY, v ? '1' : '0');
    } catch {
      /* a preference only */
    }
  };
  const ready = useMemo(() => [...(library ?? [])].sort((a, b) => a.id - b.id), [library]);
  const copies = new Map((data ?? []).flatMap((a) => (copiedFrom(a) != null ? [[copiedFrom(a)!, a] as const] : [])));
  const fromHook = hook ? ready.filter((a) => a.source_hook_id === hook) : [];
  const runHere = async (a: Adventure) => {
    if (!activeCampaignId) return;
    setCopying(a.id);
    try {
      const copy = await api.post<Adventure>(`/api/adventures/${a.id}/copy`, { campaignId: activeCampaignId });
      void nav(`/adventure/${copy.id}`);
    } catch (x) {
      flash((x as Error).message, 'danger');
      setCopying(null);
    }
  };
  const card = (a: Adventure, foot?: React.ReactNode) => (
    <Card key={a.id} className="h-full hover:border-gold/60 flex flex-col">
      <Link to={`/adventure/${a.id}`} className="font-display text-gold hover:underline">
        {a.title}
      </Link>
      <div className="text-xs text-dim">
        {a.status} {a.arc && `· ${a.arc}`}
      </div>
      <div className="text-sm line-clamp-2 mt-1 flex-1">
        <LogText text={a.data.premise ?? ''} />
      </div>
      {foot && <div className="mt-2 flex flex-wrap items-center gap-2">{foot}</div>}
    </Card>
  );
  const grid = (list: Adventure[], foot?: (a: Adventure) => React.ReactNode) => <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 mb-4">{list.map((a) => card(a, foot?.(a)))}</div>;
  const runButton = (a: Adventure) => {
    const copy = copies.get(a.id);
    return copy ? (
      <>
        <Badge tone="ok">In this campaign</Badge>
        <Link to={`/adventure/${copy.id}`} className="btn text-xs">
          Open
        </Link>
      </>
    ) : (
      <button className="btn-primary text-xs" disabled={copying != null} onClick={() => runHere(a)}>
        <Play size={13} /> {copying === a.id ? 'Copying…' : 'Run in this campaign'}
      </button>
    );
  };
  return (
    <div className="space-y-4">
      <PageHeader
        title="Adventures"
        note="Starting from a source hook links it; no content is invented."
        actions={
          <Toggle checked={byArc} onChange={setByArc}>
            Group by arc
          </Toggle>
        }
      />
      <Card className="space-y-2">
        <div className="grid gap-2 md:grid-cols-[1fr_auto_1fr_auto] items-end">
          <Field label="Blank adventure">
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
          </Field>
          <button
            className="btn-primary"
            disabled={!title.trim()}
            onClick={async () => {
              const a = await api.post<Adventure>('/api/adventures', { title, campaign_id: activeCampaignId });
              void nav(`/adventure/${a.id}`);
            }}
          >
            <Plus size={14} /> New adventure
          </button>
          <Field label="…or start from an adventure hook in your world">
            <EntityPicker value={hook} types={['adventure_hook']} onChange={setHook} />
          </Field>
          <button
            className="btn"
            disabled={!hook}
            onClick={async () => {
              const a = await api.post<Adventure>('/api/adventures/from-hook', { hookId: hook, campaignId: activeCampaignId });
              void nav(`/adventure/${a.id}`);
            }}
          >
            {fromHook.length ? 'New blank adventure from hook' : 'New adventure from hook'}
          </button>
        </div>
        {fromHook.length > 0 && (
          <div className="rounded-md border border-gold/40 bg-gold/5 px-3 py-2 text-sm space-y-1.5">
            <div>The library already has {fromHook.length === 1 ? 'a ready-made adventure' : `${fromHook.length} ready-made adventures`} from this hook:</div>
            {fromHook.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-2">
                <Link to={`/adventure/${a.id}`} className="text-arcane hover:text-gold">
                  {a.title}
                </Link>
                {runButton(a)}
              </div>
            ))}
          </div>
        )}
      </Card>
      {!data ? (
        <Loading />
      ) : !data.length ? (
        <Empty title={activeCampaignId ? 'No adventures in this campaign yet' : 'No adventures yet'}>
          {ready.length ? `${plural(ready.length, 'ready-made one')} ${ready.length === 1 ? 'is' : 'are'} in your library below. Run one in this campaign, or give a blank one a title above.` : 'Give a blank adventure a title above, or start from an adventure hook.'}
        </Empty>
      ) : byArc ? (
        byArcGroups(data).map(([arc, list]) => (
          <Section key={arc} title={arc}>
            {grid(list)}
          </Section>
        ))
      ) : (
        grid(data)
      )}
      {activeCampaignId != null && ready.length > 0 && (
        <section aria-labelledby="library-adventures" className="space-y-3 border-t border-line/70 pt-4">
          <div>
            <h2 id="library-adventures" className="title-rule text-lg">
              Ready to run, from your library <span className="num text-dim text-base">({ready.length})</span>
            </h2>
            <p className="text-sm text-dim mt-1">Adventures that belong to no campaign. Running one here makes this campaign its own copy, scenes and all; the one in the library stays for any other campaign.</p>
          </div>
          {byArc
            ? byArcGroups(ready).map(([arc, list]) => (
                <Section key={arc} title={arc}>
                  {grid(list, runButton)}
                </Section>
              ))
            : grid(ready, runButton)}
        </section>
      )}
    </div>
  );
}

interface Scene {
  id: number;
  adventure_id: number;
  title: string;
  kind: string;
  body: string;
  read_aloud: string;
  linked_ids: string[];
  sort_order: number;
  x: number;
  y: number;
}
interface SceneLink {
  id: number;
  from_scene: number;
  to_scene: number;
  label: string;
}

const ADV_FIELDS: [string, string][] = [
  ['premise', 'Premise'],
  ['hook', 'Starting hook'],
  ['stakes', 'Stakes'],
  ['opposition', 'Opposition'],
  ['obstacles', 'Obstacles'],
  ['encounters', 'Encounter options'],
  ['rewards', 'Rewards'],
  ['approaches', 'Possible approaches'],
  ['consequences', 'Branching consequences'],
  ['ifIgnored', 'If the players ignore it'],
  ['levels', 'Levels'],
  ['scaling', 'Scaling by level'],
];

/** The arcs already in use, for the adventure's "Story arc" box (1.1.21, campaign-9): an arc is picked, not retyped. */
function ArcChoices() {
  const { data } = useApi<Adventure[]>('/api/adventures');
  const arcs = [...new Set((data ?? []).map((x) => x.arc.trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y));
  return (
    <datalist id="adventure-arcs">
      {arcs.map((x) => (
        <option key={x} value={x} />
      ))}
    </datalist>
  );
}

/**
 * The way back from an adventure (1.1.21, campaign-3): its campaign and the Adventures list, and the next session's
 * prep when that session has it in play.
 */
function AdventureUp({ a }: { a: Adventure }) {
  const { data } = useActiveOverview();
  const mine = data && a.campaign_id === data.campaign.id;
  const next = mine ? nextSession(data.sessions) : null;
  const inPlay = next && (next.prep.adventureIds ?? []).includes(a.id);
  return (
    <>
      <nav aria-label="Where this adventure is" className="flex flex-wrap items-center gap-2">
        {mine ? (
          <Link to="/campaign" className="hover:text-gold">
            {data.campaign.title}
          </Link>
        ) : (
          <span>Your library</span>
        )}
        <span aria-hidden>›</span>
        <Link to="/campaign/adventures" className="hover:text-gold">
          Adventures
        </Link>
      </nav>
      {inPlay && (
        <Link to={`/session/${next.id}`} className="text-arcane hover:text-gold normal-case tracking-normal">
          ‹ Back to Session {next.number} prep
        </Link>
      )}
    </>
  );
}

/** On a library adventure (one in no campaign): run it in the active campaign, as a copy (campaign-1, firstrun-2). */
function LibraryStrip({ a }: { a: Adventure }) {
  const { data } = useActiveOverview();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  if (a.campaign_id != null || !data) return null;
  const copy = data.adventures.find((x) => copiedFrom(x) === a.id);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-gold/40 bg-gold/5 px-3 py-2 text-sm">
      {copy ? (
        <>
          <span>{data.campaign.title} runs its own copy of this adventure.</span>
          <Link to={`/adventure/${copy.id}`} className="btn text-xs">
            Open its copy
          </Link>
        </>
      ) : (
        <>
          <span>Not in {data.campaign.title} yet. This one stays in your library; running it makes the campaign its own copy.</span>
          <button
            className="btn-primary text-xs"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const c = await api.post<Adventure>(`/api/adventures/${a.id}/copy`, { campaignId: data.campaign.id });
                void nav(`/adventure/${c.id}`);
              } catch (x) {
                flash((x as Error).message, 'danger');
                setBusy(false);
              }
            }}
          >
            <Play size={13} /> {busy ? 'Copying…' : 'Run in this campaign'}
          </button>
        </>
      )}
    </div>
  );
}

export function AdventurePage() {
  const { id } = useParams();
  const advId = Number(id);
  const { data, error, reload } = useApi<Adventure>(`/api/adventures/${advId}`);
  const nav = useNavigate();
  const [tab, setTab] = useState<'plan' | 'scenes' | 'flow'>('plan');
  // Only what this window changed is sent, the plan part by part (1.1.18): two windows can each write their own part.
  const { value: a, set, auto } = useEditedCopy<Adventure>(data, {
    url: (x) => `/api/adventures/${x.id}`,
    fields: ['title', 'status', 'arc', 'data', 'linked_ids'],
    parts: ['data'],
  });
  if (!a) return error ? <LoadProblem error={error} retry={reload} what="adventure" back={{ to: '/campaign/adventures', label: 'Adventures' }} /> : <Loading />;
  const setData = (k: string, v: unknown) => set({ data: { ...a.data, [k]: v } as Adventure['data'] });
  return (
    <div className="space-y-4">
      <PageHeader
        up={<AdventureUp a={a} />}
        title={a.title}
        subtitle={<SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />}
        actions={
          <button
            className="btn-ghost hover:text-danger"
            onClick={async () => {
              // Named, with what goes with it (campaign-6).
              const n = (await api.get<Scene[]>(`/api/scenes?adventure_id=${a.id}`).catch(() => [])).length;
              const body = `${n ? `Its ${n} scene${n === 1 ? '' : 's'} and the flow between them go with it. ` : ''}Sessions that have it in play let it go; what was recorded in play stays. A backup is made first, under Library, Backups.`;
              if (!(await ask({ title: `Delete the adventure “${a.title}”?`, body, danger: true, confirmLabel: 'Delete adventure' }))) return;
              await auto.flush();
              try {
                await api.del(`/api/adventures/${a.id}`);
                flash(`“${a.title}” deleted.`, 'ok');
                void nav('/campaign/adventures');
              } catch (x) {
                flash((x as Error).message, 'danger');
              }
            }}
          >
            <Trash2 size={14} /> Delete adventure
          </button>
        }
      />
      <LibraryStrip a={a} />
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Title">
          <input className="input" value={a.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Status">
          <select className="input" value={a.status} onChange={(e) => set({ status: e.target.value })}>
            {['draft', 'ready', 'running', 'completed', 'shelved'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Story arc" hint="Pick one already in use, so one arc is never two.">
          <input className="input" list="adventure-arcs" value={a.arc} onChange={(e) => set({ arc: e.target.value })} />
          <ArcChoices />
        </Field>
        <Field label="Source hook">{a.source_hook_id ? <EntityLink id={a.source_hook_id} /> : <span className="text-dim text-sm">none</span>}</Field>
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'plan', label: 'Plan' },
          { id: 'scenes', label: 'Scenes' },
          { id: 'flow', label: 'Flow diagram' },
        ]}
      />
      {tab === 'plan' && (
        <div className="grid gap-3 lg:grid-cols-2">
          {ADV_FIELDS.map(([k, l]) => (
            <Field key={k} label={l}>
              <AutoTextarea minRows={3} value={a.data[k] ?? ''} onChange={(e) => setData(k, e.target.value)} />
            </Field>
          ))}
          <Card>
            <span className="label">Clues</span>
            {(a.data.clues ?? []).map((c, i) => (
              <div key={i} className="flex gap-2 items-center mb-1">
                <CheckBox checked={c.found} onChange={(v) => setData('clues', a.data.clues.map((x, j) => (j === i ? { ...x, found: v } : x)))} label="Found" />
                <input className="input" value={c.text} onChange={(e) => setData('clues', a.data.clues.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
                <button className="btn-ghost" onClick={() => setData('clues', a.data.clues.filter((_, j) => j !== i))} aria-label="Remove clue">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <button className="btn-ghost" onClick={() => setData('clues', [...(a.data.clues ?? []), { text: '', found: false }])}>
              <Plus size={13} /> Add clue
            </button>
          </Card>
          <Card>
            <EntityMultiPicker label="Linked world records (locations, NPCs, factions…)" value={a.linked_ids} onChange={(ids) => set({ linked_ids: ids })} />
          </Card>
        </div>
      )}
      {tab === 'scenes' && <ScenesEditor adventureId={advId} />}
      {tab === 'flow' && <SceneFlow adventureId={advId} />}
    </div>
  );
}

function ScenesEditor({ adventureId }: { adventureId: number }) {
  const { data, reload } = useApi<Scene[]>(`/api/scenes?adventure_id=${adventureId}`);
  const { data: allAdv } = useApi<Adventure[]>('/api/adventures');
  const [copying, setCopying] = useState<Scene | null>(null);
  const move = async (s: Scene, dir: -1 | 1) => {
    if (!data) return;
    const sorted = [...data];
    const i = sorted.findIndex((x) => x.id === s.id);
    const j = i + dir;
    if (j < 0 || j >= sorted.length) return;
    [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
    await Promise.all(sorted.map((x, k) => api.patch(`/api/scenes/${x.id}`, { sort_order: k })));
    void reload();
  };
  return (
    <div className="space-y-3">
      <button
        className="btn-primary"
        onClick={async () => {
          await api.post('/api/scenes', { adventure_id: adventureId, title: 'New scene', sort_order: data?.length ?? 0, x: (data?.length ?? 0) * 220, y: 0 });
          void reload();
        }}
      >
        <Plus size={14} /> Add scene
      </button>
      {data?.map((s) => (
        <SceneCard key={s.id} s={s} onMove={(d) => move(s, d)} onCopy={() => setCopying(s)} onDelete={async () => {
            const what = s.title.trim() ? `the scene “${s.title.trim()}”` : 'this scene';
            if (!(await askDelete({ name: what, goes: 'Its text and its links to other scenes go with it.', button: 'Delete scene' }))) return;
            await api.del(`/api/scenes/${s.id}`);
            toastDeleted(what);
            void reload();
          }}
        />
      ))}
      {copying && (
        <Modal title={`Copy “${copying.title}” to…`} onClose={() => setCopying(null)}>
          <ul className="space-y-1">
            {allAdv?.map((a) => (
              <li key={a.id}>
                <button
                  className="btn w-full justify-start"
                  onClick={async () => {
                    await api.post(`/api/scenes/${copying.id}/copy`, { adventureId: a.id });
                    setCopying(null);
                    void reload();
                  }}
                >
                  <Copy size={13} /> {a.title}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}

function SceneCard({ s: init, onMove, onCopy, onDelete }: { s: Scene; onMove: (d: -1 | 1) => void; onCopy: () => void; onDelete: () => void }) {
  const edited = useEditedCopy<Scene>(init, { url: (x) => `/api/scenes/${x.id}`, fields: ['title', 'kind', 'body', 'read_aloud', 'linked_ids'] });
  const { set, auto } = edited;
  const s = edited.value ?? init;
  return (
    <Card className="space-y-2">
      <div className="flex gap-2 items-center flex-wrap">
        <input className="input flex-1 font-display" value={s.title} onChange={(e) => set({ title: e.target.value })} />
        <select className="input w-auto" value={s.kind} onChange={(e) => set({ kind: e.target.value })}>
          {['scene', 'location', 'encounter', 'clue', 'social', 'travel', 'climax', 'branch'].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
        <button className="btn-ghost" onClick={() => onMove(-1)} aria-label="Move up">
          <ArrowUp size={13} />
        </button>
        <button className="btn-ghost" onClick={() => onMove(1)} aria-label="Move down">
          <ArrowDown size={13} />
        </button>
        <button className="btn-ghost" onClick={onCopy} title="Copy to another adventure">
          <Copy size={13} />
        </button>
        <button className="btn-ghost" onClick={onDelete} aria-label="Delete scene">
          <Trash2 size={13} />
        </button>
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <Field label="Read-aloud">
          <AutoTextarea minRows={2} value={s.read_aloud} onChange={(e) => set({ read_aloud: e.target.value })} />
        </Field>
        <GmOnly inline label={null}>
          <Field label="GM notes">
            <AutoTextarea full minRows={4} aria-label="Scene" value={s.body} onChange={(e) => set({ body: e.target.value })} />
          </Field>
        </GmOnly>
      </div>
      <EntityMultiPicker value={s.linked_ids} onChange={(ids) => set({ linked_ids: ids })} />
    </Card>
  );
}

function SceneFlow({ adventureId }: { adventureId: number }) {
  const { data: scenes, reload } = useApi<Scene[]>(`/api/scenes?adventure_id=${adventureId}`);
  const { data: links, reload: reloadLinks } = useApi<SceneLink[]>(`/api/scene-links?adventure_id=${adventureId}`);
  // Drawn in the app's theme, light on the parchment (campaign-16), as the record graph is.
  const { theme } = useAppState();
  const [nodes, setNodes] = useState<Node[]>([]);
  useEffect(() => {
    if (scenes)
      setNodes(
        scenes.map((s) => ({
          id: String(s.id),
          position: { x: s.x, y: s.y },
          data: { label: `${s.title} (${s.kind})` },
          style: { background: 'rgb(var(--raised))', color: 'rgb(var(--ink))', border: '1.5px solid rgb(var(--gold))', borderRadius: 6, width: 180 },
        })),
      );
  }, [scenes]);
  const edges: Edge[] = (links ?? []).map((l) => ({ id: String(l.id), source: String(l.from_scene), target: String(l.to_scene), label: l.label, markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: 'rgb(var(--gold))' }, labelStyle: { fill: 'rgb(var(--ink))' }, labelBgStyle: { fill: 'rgb(var(--panel))' } }));
  const onNodesChange = useCallback((ch: NodeChangeset) => setNodes((n) => ch.applyTo(n)), []);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-sm text-dim">Drag scenes to arrange them. Drag from one scene's edge to another to connect them; click a connection to remove it.</p>
        <button
          className="btn text-xs"
          onClick={async () => {
            const title = await askText({ title: 'A new scene', label: 'Title', confirmLabel: 'Add scene' });
            if (!title?.trim()) return;
            const n = scenes?.length ?? 0;
            await api.post('/api/scenes', { adventure_id: adventureId, title: title.trim(), sort_order: n, x: (n % 4) * 220, y: Math.floor(n / 4) * 120 });
            void reload();
          }}
        >
          <Plus size={13} /> Add scene
        </button>
        <button className="btn-ghost text-xs" onClick={() => (void reload(), void reloadLinks())}>
          Refresh
        </button>
      </div>
      {/* No taller than the window below the header, so the page never needs scrolling to reach the diagram's foot. */}
      <Card flush className="h-[min(65vh,calc(100vh-24rem))] min-h-72">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onNodeDragStop={(_, n) => void api.patch(`/api/scenes/${n.id}`, { x: Math.round(n.position.x), y: Math.round(n.position.y) })}
          onConnect={async (c: Connection) => {
            const label = (await askText({ title: 'Label for this branch (optional)', confirmLabel: 'Connect' })) ?? '';
            await api.post('/api/scene-links', { adventure_id: adventureId, from_scene: Number(c.source), to_scene: Number(c.target), label });
            void reloadLinks();
          }}
          onEdgeClick={async (_, e) => {
            if (!(await ask({ body: 'Delete this connection?', danger: true, confirmLabel: 'Delete' }))) return;
            await api.del(`/api/scene-links/${e.id}`);
            void reloadLinks();
          }}
          fitView
          forceColorMode={theme}
        >
          <Background gap={20} color="rgb(var(--line))" />
          <Controls />
        </ReactFlow>
      </Card>
    </div>
  );
}

/**
 * A session's in-world date: written in words, or picked with the calendar's own months. Words the calendar can read
 * become a date on the server; others are kept as written.
 */
/** An award of experience or a level, as the campaign's awards list gives it. */
interface SessionAward {
  batch: string;
  kind: 'xp' | 'milestone';
  amount: number;
  reason: string;
  session_id: number | null;
  characters: { id: number; name: string }[];
}

/**
 * A log entry as the recap is shown (after-8): bold as bold, and a record's code as the record's name, linked. Live and
 * the road rolls write "[CRE-313]" after a word that is not always the name; here every code is shown by its name.
 * Also an adventure's or a campaign's premise on its card, where the worldbook writes "Brenna Halvor [NPC-306]".
 */
function LogText({ text }: { text: string }) {
  const { mentions, indexLoaded } = useAppState();
  const named = !indexLoaded
    ? text
    : parseRefs(text, mentions)
        .map((r) =>
          r.kind === 'text'
            ? r.text
            : r.kind === 'link'
              ? `@[${r.label}|${r.id}]`
              : r.kind === 'anchor'
                ? ` @[${mentions.byId.get(r.id)?.name ?? r.id}|${r.id}]`
                : `[${r.label}]`,
        )
        .join('');
  return <Markdown text={named} className="prose-lore inline text-sm [&_p]:my-0 [&_p]:inline" />;
}

/** The session log's kinds, by the names Live gives them. */
const LOG_KIND_LABEL: Record<string, string> = {
  note: 'Event',
  npc: 'NPC',
  location: 'Place',
  quest: 'Quest',
  loot: 'Loot',
  combat: 'Combat',
  scene: 'Scene',
  roll: 'Roll',
  reveal: 'Reveal',
  travel: 'Travel',
  treasure: 'Treasure',
  award: 'Experience',
  standing: 'Standing',
  handout: 'Handout',
  change: 'Change',
};

const AFTER_KEY = (id: number) => `wk.after-session.${id}.folded`;

/**
 * "After the session" (after-2, after-4, after-9, after-12): on a played session, one row per job that follows, each
 * with how it stands and the way to it. Who was there and the in-world date are set in the card itself.
 */
function AfterTheSession({
  s,
  overview,
  present,
  onPresent,
  toDecide,
  changes,
  awards,
  onAwardsChanged,
  campaignDate,
  treasure,
  next,
  nextButton,
  setDate,
  tab,
  onTab,
  onDraft,
}: {
  s: Session;
  overview: Overview;
  present: number[] | null | undefined;
  onPresent: (p: number[] | null) => void;
  toDecide: number;
  changes: number;
  awards: SessionAward[];
  onAwardsChanged: () => void;
  campaignDate: string | null;
  treasure: number;
  next: Session | null;
  nextButton: React.ReactNode;
  setDate: (p: Partial<Session>) => void;
  tab: string;
  onTab: (t: 'prep' | 'log' | 'recap' | 'review') => void;
  onDraft: () => void;
}) {
  // Folded or open as the GM left it on this device; until then, open while there is something to do.
  const [chosen, setChosen] = useState<boolean | null>(() => {
    try {
      const v = localStorage.getItem(AFTER_KEY(s.id));
      return v === null ? null : v === '1';
    } catch {
      return null;
    }
  });
  const fold = (on: boolean) => {
    setChosen(on);
    try {
      localStorage.setItem(AFTER_KEY(s.id), on ? '1' : '0');
    } catch {
      // Not remembered on this device: it stays as chosen only until the page is left.
    }
  };
  const advancement = overview.campaign.advancement ?? 'milestone';
  const party = overview.characters.filter((c) => c.kind === 'pc' || c.kind === 'companion').length;
  const awardWords = (a: SessionAward) => `${a.kind === 'xp' ? `${a.amount.toLocaleString()} XP each` : 'A level'} to ${a.characters.map((c) => c.name).join(', ') || 'characters since removed'}${a.reason ? ` (${a.reason})` : ''}`;
  const rows = afterSessionRows({
    present: present ?? null,
    party,
    inWorldDate: s.in_world_date,
    recap: s.recap,
    published: s.recap_player_visible,
    changes,
    toDecide,
    advancement,
    awards: awards.map(awardWords),
    treasure,
    campaignDate,
    next: next ? { number: next.number, title: next.title } : null,
  });
  const progress = afterSessionProgress(rows.filter((r) => r.job !== 'attendance' || present !== undefined));
  const folded = chosen ?? (present !== undefined && progress.done === progress.total);
  const takeBack = async (a: SessionAward) => {
    const what = a.kind === 'xp' ? `${a.amount.toLocaleString()} XP each from ${a.characters.map((c) => c.name).join(', ')}` : 'the note of this level (the level itself stays: lower it on the sheet if you mean to)';
    if (!(await ask({ body: `Take back ${what}?`, confirmLabel: 'Take back', danger: true }))) return;
    try {
      await api.del(`/api/campaigns/${s.campaign_id}/awards/${a.batch}`);
      onAwardsChanged();
    } catch (x) {
      flash((x as Error).message, 'danger');
    }
  };
  const link = (to: string, label: string) => (
    <Link to={to} className="btn text-xs">
      {label}
    </Link>
  );
  const action = (job: string): React.ReactNode => {
    switch (job) {
      case 'date':
        return <SessionDate compact campaignId={s.campaign_id} session={s} onChange={setDate} />;
      case 'recap':
        return !s.recap.trim() ? (
          <button className="btn text-xs" onClick={onDraft}>
            <Wand2 size={12} /> Draft it from the log
          </button>
        ) : (
          <button className="btn text-xs" onClick={() => onTab('recap')}>
            {tab === 'recap' ? 'Go to it' : 'Open the recap'}
          </button>
        );
      case 'changes':
        return changes > 0 && tab !== 'review' ? (
          <button className="btn text-xs" onClick={() => onTab('review')}>
            Review
          </button>
        ) : null;
      case 'progress':
        return link('/campaign/party', advancement === 'xp' ? 'Award experience' : 'Party and Characters');
      case 'treasure':
        return link('/campaign/treasure', 'Treasure');
      case 'calendar':
        return link('/campaign/calendar', 'Calendar');
      case 'next':
        return nextButton;
      default:
        return null;
    }
  };
  return (
    <section className="panel elev-1 px-4 py-3 text-sm" aria-label="After the session" data-testid="after-session">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="section-title flex items-center gap-2">
          <Hourglass size={15} className="text-gold" /> After the session
        </h2>
        <span className="text-xs text-dim">
          <span className="num">{progress.done}</span> of <span className="num">{progress.total}</span> done
        </span>
        <button type="button" className="btn-ghost ml-auto text-xs" aria-expanded={!folded} onClick={() => fold(!folded)}>
          {folded ? 'Show' : 'Fold'}
        </button>
      </div>
      {/* Folded, who was there still loads, so the title band and the count can say how it stands. */}
      <div className={folded ? 'hidden' : 'mt-2'}>
        <ul className="grid gap-x-6 xl:grid-cols-2">
          {rows.map((r) => (
            <li key={r.job} className={`flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line/50 py-1 ${r.job === 'attendance' || (r.job === 'progress' && awards.length) ? 'xl:col-span-2' : ''}`} data-job={r.job}>
              <span className="w-4 shrink-0" aria-hidden>
                {r.done === true ? <Check size={13} className="text-ok" /> : r.done === false ? <span className="inline-block h-2 w-2 rounded-full border border-gold/70" /> : null}
              </span>
              <span className="w-32 shrink-0 font-medium">{r.label}</span>
              {r.job === 'attendance' ? (
                <span className="min-w-0 flex-1">
                  <Attendance sessionId={s.id} chars={overview.characters} legend={false} onPresent={onPresent} />
                  {!party && <span className="text-dim">no characters in the party</span>}
                </span>
              ) : r.job === 'progress' && awards.length ? (
                <ul className="min-w-0 flex-1 space-y-0.5">
                  {awards.map((a) => (
                    <li key={a.batch} className="flex flex-wrap items-center gap-x-2">
                      <span>{awardWords(a)}</span>
                      <button className="btn-ghost text-xs" onClick={() => void takeBack(a)} aria-label={`Take back: ${awardWords(a)}`}>
                        <Undo2 size={12} /> Take back
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className={`min-w-0 flex-1 ${r.done === false ? 'text-ink' : 'text-dim'}`}>
                  <span className="sr-only">{r.done === true ? 'done: ' : r.done === false ? 'to do: ' : ''}</span>
                  {r.state}
                </span>
              )}
              <span className="ml-auto">{action(r.job)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The session's in-world date: typed, or picked in the calendar. `compact`: only the button that opens the picker. */
function SessionDate({ campaignId, session, onChange, compact = false }: { campaignId: number; session: Session; onChange: (p: Partial<Session>) => void; compact?: boolean }) {
  const { data } = useApi<{ def: CalendarDef; date: WDate }>(`/api/calendar?campaign_id=${campaignId}&days=1`);
  const [value, setValue] = useState<WDate | null>(null);
  const dated = session.date_year != null ? { year: session.date_year, day: session.date_day ?? 1 } : null;
  const picker = data && value && (
    <Modal title="The session's in-world date" onClose={() => setValue(null)}>
      <div className="space-y-3">
        <DatePicker def={data.def} value={value} onChange={setValue} />
        <div className="flex gap-2">
          <button
            className="btn-primary"
            onClick={() => {
              onChange({ in_world_date: formatDate(data.def, value), date_year: value.year, date_day: value.day });
              setValue(null);
            }}
          >
            Set it
          </button>
          <button
            className="btn-ghost"
            onClick={() => {
              onChange({ in_world_date: '', date_year: null, date_day: null });
              setValue(null);
            }}
          >
            No date
          </button>
        </div>
      </div>
    </Modal>
  );
  if (compact)
    return data ? (
      <>
        <button className="btn text-xs" type="button" onClick={() => setValue(dated ?? data.date)}>
          {session.in_world_date ? 'Change' : 'Pick'}
        </button>
        {picker}
      </>
    ) : null;
  return (
    <Field label="In-world date">
      <div className="flex items-center gap-2">
        <input
          className="input flex-1"
          value={session.in_world_date}
          aria-label="In-world date"
          placeholder="not set"
          // Typed words replace the picked date; the server reads them through the calendar.
          onChange={(e) => onChange({ in_world_date: e.target.value, date_year: null, date_day: null })}
        />
        {data && (
          <button className="btn" type="button" onClick={() => setValue(dated ?? data.date)}>
            Pick
          </button>
        )}
      </div>
      {picker}
    </Field>
  );
}

/** Where the campaign started and where it is now, in its world's calendar (set with the calendar's own months). */
function CampaignDates({ campaignId }: { campaignId: number }) {
  const { data, reload } = useApi<{ def: CalendarDef; date: WDate; start: WDate }>(`/api/calendar?campaign_id=${campaignId}&days=1`);
  const [editing, setEditing] = useState<'start' | 'date' | null>(null);
  const [value, setValue] = useState<WDate | null>(null);
  if (!data) return null;
  const row = (which: 'start' | 'date', label: string) => (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <span className="input flex-1 truncate">{formatDate(data.def, data[which])}</span>
        <button
          className="btn"
          type="button"
          onClick={() => {
            setValue(data[which]);
            setEditing(which);
          }}
        >
          Change
        </button>
      </div>
    </Field>
  );
  return (
    <>
      {row('start', 'Starting date')}
      {row('date', 'Current in-world date')}
      {editing && value && (
        <Modal title={editing === 'start' ? 'Where the campaign started' : "The campaign's date"} onClose={() => setEditing(null)}>
          <div className="space-y-3">
            <DatePicker def={data.def} value={value} onChange={setValue} />
            <button
              className="btn-primary"
              onClick={async () => {
                if (editing === 'start') await api.put('/api/calendar/start', { campaign_id: campaignId, date: value });
                else await api.post('/api/calendar/date', { campaign_id: campaignId, date: value });
                setEditing(null);
                void reload();
              }}
            >
              Set it
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
