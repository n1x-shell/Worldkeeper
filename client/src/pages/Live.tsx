import { useRecordTypes } from '../components/recordTypes';
import { LiveTools, ToolSection } from './LiveTools';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarDays, Check, Dices, Eye, Flag, Globe2, Grid3x3, Map as MapIcon, MapPin, MonitorPlay, Pin, Plus, ScrollText, Square, Swords, Undo2 } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import type { Campaign, Session, StateRow } from '../lib/types';
import { ask, askText, AutoTextarea, Badge, Empty, EntityLink, Field, Loading, ErrorBox, Segmented, toast } from '../components/ui';
import { EntityPicker } from '../components/EntityPicker';
import { EncounterTracker, type CombatStatus } from './DmTools';
import { TableRolls } from '../components/TableRolls';
import { TableDisplayControl } from '../components/TableDisplayControl';
import { TableControl, TablePlayersLine } from '../components/HandbookAddress';
import { sayLiveChanged, setTableOpen, useTableOpen } from '../lib/table';
import { TableClosedNotice } from '../components/TableLinks';
import { NeedCampaign, useActiveOverview, type Quest } from './Campaign';
import { Markdown } from '../components/Markdown';
import { useDebug } from '../components/Dev';
import { useCleaners } from '../lib/packs';
import { usePeek } from '../components/peek/context';
import { RecordPeek } from '../components/peek/RecordPeek';
import { MapView, kindOf, type MapLayerSpot, type ViewPin } from '../components/map/MapView';
import { pickerGroups } from '@shared/encounters';
import { revealLine, revealWho } from '@shared/revealLog';

interface LogEntry {
  id: number;
  kind: string;
  text: string;
  entity_id: string | null;
  created_at: string;
}
interface Scene {
  id: number;
  adventure_id: number;
  title: string;
  read_aloud: string;
  body: string;
  linked_ids: string[];
}

const KINDS: [string, string][] = [
  ['note', 'Event'],
  ['npc', 'NPC'],
  ['location', 'Place'],
  ['quest', 'Quest'],
  ['loot', 'Loot'],
  ['combat', 'Combat'],
  ['scene', 'Scene'],
];
const KIND_LABEL: Record<string, string> = { ...Object.fromEntries(KINDS), roll: 'Roll', reveal: 'Reveal', travel: 'Travel', treasure: 'Treasure', award: 'Experience', standing: 'Standing', handout: 'Handout' };

/** Small device-only preferences (which pane, where the divider is). */
const pref = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* preference only */
    }
  },
};

/** A record's name without its "[ID]" references, as prep text has them. */
const plain = (s: string) => s.replace(/\s*\[[A-Z]+-\d+\]/g, '').trim();

/** Live Session Mode (docs/DESIGN_OVERHAUL.md §9.4): the fight and the log on the left, the scene, the map or a record on the right. */
export function LiveSession() {
  const { data, reload, activeCampaignId } = useActiveOverview();
  const nav = useNavigate();
  if (!activeCampaignId) return <NeedCampaign />;
  if (!data) return <Loading />;
  const live = data.sessions.find((s) => s.status === 'live');
  if (!live) {
    const planned = data.sessions.filter((s) => s.status === 'planned').sort((a, b) => a.number - b.number)[0];
    return (
      <div className="mx-auto mt-10 max-w-xl panel elev-1 gilt-corners p-8 text-center space-y-4">
        <Swords size={28} className="mx-auto text-gold" aria-hidden />
        <div>
          <h1 className="title-rule inline-block text-2xl text-gold">No live session</h1>
          <p className="mt-2 text-sm text-dim">
            {planned ? (
              <>
                Session {planned.number}
                {planned.title ? `: ${planned.title}` : ''} is prepared and ready to run.
              </>
            ) : (
              'Start a new session now; you can prepare it as you go.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            className="btn-primary h-10"
            onClick={async () => {
              const s = planned ?? (await api.post<Session>('/api/sessions/next', { campaignId: activeCampaignId }));
              await api.post(`/api/sessions/${s.id}/start`);
              sayLiveChanged();
              void reload();
            }}
          >
            Start session {planned ? `#${planned.number}` : '(new)'}
          </button>
          {planned && (
            <Link className="btn h-10" to={`/session/${planned.id}`}>
              Open its prep
            </Link>
          )}
        </div>
        <TablePlayersLine />
      </div>
    );
  }
  return <LiveView session={live} campaign={data.campaign} quests={data.quests} onEnd={() => nav(`/session/${live.id}`)} />;
}

/** The End session dialog's "Close the table too" tick; what it holds is read once the GM confirms. */
function CloseTableToo({ onChange }: { onChange: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  return (
    <label className="flex items-start gap-2 text-sm cursor-pointer">
      <input
        type="checkbox"
        className="check"
        checked={on}
        onChange={(e) => {
          onChange(e.target.checked);
          setOn(e.target.checked);
        }}
      />
      <span className="leading-5">
        Close the table too
        <span className="block text-xs text-dim">Players’ phones stop working until you open it again.</span>
      </span>
    </label>
  );
}

/**
 * While the inspector is open on the live page and the page area has fallen under the two-column width, fold the left
 * sidebar to its icon strip (1.1.20, live-7); unfold it when the inspector closes, unless the GM has opened it again
 * meanwhile. Below 1280px wide the sidebar is already the icon strip.
 */
function useFoldSidebarForInspector(width: number) {
  const peek = usePeek();
  const { sidebarCollapsed, setSidebarCollapsed } = useAppState();
  const open = !!peek?.inspectorOpen;
  // Folded by this page (to unfold later), and opened again by the GM while the inspector stays (not to fold again).
  const folded = useRef(false);
  const declined = useRef(false);
  const restore = useRef(setSidebarCollapsed);
  useEffect(() => {
    restore.current = setSidebarCollapsed;
    if (!open) {
      declined.current = false;
      if (folded.current) {
        folded.current = false;
        setSidebarCollapsed(false);
      }
    } else if (folded.current && !sidebarCollapsed) {
      folded.current = false;
      declined.current = true;
    } else if (!folded.current && !declined.current && width > 0 && width < 940 && !sidebarCollapsed && window.innerWidth >= 1280) {
      folded.current = true;
      setSidebarCollapsed(true);
    }
  }, [open, width, sidebarCollapsed, setSidebarCollapsed]);
  // Leaving the page with the inspector open puts the sidebar back as it was.
  useEffect(
    () => () => {
      if (folded.current) restore.current(false);
    },
    [],
  );
}

/** The element's width, kept up to date. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    setW(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

type PaneTab = 'scene' | 'map' | 'record' | 'table';
const PANE_TABS: PaneTab[] = ['scene', 'map', 'record', 'table'];

function LiveView({ session, campaign, quests, onEnd }: { session: Session; campaign: Campaign; quests: Quest[]; onEnd: () => void }) {
  const { activeCampaignId } = useAppState();
  const tableOpen = useTableOpen();
  const peek = usePeek();
  const { data: log, reload: reloadLog } = useApi<LogEntry[]>(`/api/session-log?session_id=${session.id}`);
  // The campaign's encounters: this session's, then the prepared ones not yet run (1.1.19, live-2, jobs-10).
  const { data: allEncs, reload: reloadEncs } = useApi<{ id: number; title: string; status: string; session_id: number | null; combatants: unknown[] }[]>(`/api/encounters?campaign_id=${session.campaign_id}`);
  const groups = allEncs ? pickerGroups(allEncs, session.id) : null;
  const encs = groups?.mine;
  const advIds = session.prep.adventureIds ?? [];
  const { data: scenes } = useApi<Scene[]>(advIds.length ? `/api/scenes?adventure_id=${advIds[0]}` : null);
  const [sceneId, setSceneId] = useState<number | null>(session.current_scene_id);
  const [encId, setEncId] = useState<number | null>(null);
  const [combat, setCombat] = useState<CombatStatus | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // The pane's tab, remembered for each campaign on this device.
  const paneKey = `wk.live.pane.${session.campaign_id}`;
  const [tab, setTabState] = useState<PaneTab>(() => {
    const t = pref.get(paneKey);
    return PANE_TABS.includes(t as PaneTab) ? (t as PaneTab) : 'scene';
  });
  const setTab = (t: PaneTab) => (setTabState(t), pref.set(paneKey, t));
  const [recordId, setRecordId] = useState<string | null>(null);
  // A record opened from a pin on the map: the Record tab offers the way back to it (live-7).
  const [fromMap, setFromMap] = useState(false);
  // An encounter asked for by the address (/campaign/live?encounter=3: Run on the prep page, the encounters list, the
  // GM screen) is chosen, and one prepared with no session is taken into this one first.
  const [params, setParams] = useSearchParams();
  const asked = Number(params.get('encounter')) || null;
  const handled = useRef<number | null>(null);
  useEffect(() => {
    if (encs && !encId && !asked) setEncId(encs.find((e) => e.status !== 'finished')?.id ?? null);
  }, [encs, encId, asked]);
  useEffect(() => setCombat(null), [encId]);
  const scene = scenes?.find((s) => s.id === sceneId);

  const addLog = useCallback(
    async (k: string, t: string, eid: string | null = null) => {
      try {
        await api.post('/api/session-log', { session_id: session.id, kind: k, text: t, entity_id: eid });
        void reloadLog();
      } catch (x) {
        setErr((x as Error).message);
      }
    },
    [session.id, reloadLog],
  );
  const showRecord = (id: string, viaMap = false) => {
    setRecordId(id);
    setFromMap(viaMap);
    setTab('record');
  };
  /** Choose an encounter; one prepared with no session joins this session first, and combat begins in the log. */
  const chooseEncounter = async (id: number | null) => {
    const prepared = id ? groups?.prepared.find((e) => e.id === id) : undefined;
    if (!prepared) return setEncId(id);
    try {
      await api.patch(`/api/encounters/${prepared.id}`, { session_id: session.id, _was: { session_id: null } });
      await reloadEncs();
      setEncId(prepared.id);
      void addLog('combat', `Combat begins: ${prepared.title}`);
    } catch (x) {
      toast(`Couldn't bring ${prepared.title} into this session: ${(x as Error).message}`, 'danger');
      void reloadEncs();
    }
  };
  useEffect(() => {
    if (!asked || !groups || handled.current === asked) return;
    handled.current = asked;
    void (async () => {
      if (groups.mine.some((e) => e.id === asked) || groups.prepared.some((e) => e.id === asked)) await chooseEncounter(asked);
      else toast('That encounter is not this session’s and is not waiting to be run: open it from Encounters.', 'gold');
      // Only now: until it is chosen, the first fight of the session is not chosen in its place.
      setParams(
        (p) => {
          p.delete('encounter');
          return p;
        },
        { replace: true },
      );
    })();
    // Once, when the list has come.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, !groups]);
  // The tracker reports each start, end and undo; its save goes after a moment, so the list is read a little later.
  const statusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(statusTimer.current), []);
  const onCombatStatus = useCallback(
    (s: CombatStatus | null) => {
      setCombat(s);
      clearTimeout(statusTimer.current);
      statusTimer.current = setTimeout(() => void reloadEncs(), 800);
    },
    [reloadEncs],
  );

  // Two panes side by side when the canvas has room for both (it shrinks when the inspector is docked); stacked otherwise.
  const [paneBox, width] = useWidth<HTMLDivElement>();
  const split = width >= 940;
  useFoldSidebarForInspector(width);
  const [ratio, setRatioState] = useState(() => {
    const r = Number(pref.get('wk.live.split'));
    return r >= 0.4 && r <= 0.75 ? r : 0.6;
  });
  const setRatio = (r: number) => {
    const v = Math.min(0.75, Math.max(0.4, r));
    setRatioState(v);
    pref.set('wk.live.split', v.toFixed(3));
  };

  const date = session.in_world_date || campaign.current_date;
  const where = session.prep.partyLocation ? plain(session.prep.partyLocation) : '';
  const pinCount = peek?.pins.length ?? 0;

  const fight = (
    <section className="panel elev-1 p-3 sm:p-4 space-y-3" aria-label="Encounter">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="section-title flex items-center gap-2 mr-1">
          <Swords size={15} /> Encounter
        </h2>
        <select className="input h-10 w-auto min-w-40 flex-1" value={encId ?? ''} onChange={(e) => void chooseEncounter(e.target.value ? Number(e.target.value) : null)} aria-label="Encounter">
          <option value="">No encounter</option>
          {encs?.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title} ({e.status})
            </option>
          ))}
          {groups && groups.prepared.length > 0 && (
            <optgroup label="Prepared, not yet run">
              {groups.prepared.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                  {e.combatants.length ? ` (${e.combatants.length} ${e.combatants.length === 1 ? 'combatant' : 'combatants'})` : ''}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <button
          className="btn h-10"
          onClick={async () => {
            const title = await askText({ title: 'Encounter name', initial: `Encounter ${(encs?.length ?? 0) + 1}`, confirmLabel: 'Create encounter' });
            if (!title) return;
            const e = await api.post<{ id: number }>('/api/encounters', { title, campaign_id: activeCampaignId, session_id: session.id });
            await reloadEncs();
            setEncId(e.id);
            void addLog('combat', `Combat begins: ${title}`);
          }}
        >
          <Plus size={14} /> New encounter
        </button>
      </div>
      {encId ? (
        <EncounterTracker key={encId} encounterId={encId} compact onLog={(t) => void addLog('combat', t)} onStatus={onCombatStatus} />
      ) : (
        <Empty compact title="No encounter running.">
          Pick a prepared encounter above, or start a New encounter.
        </Empty>
      )}
    </section>
  );

  // Recording
  const noteForm = <LogEntryForm onSave={(k, t, e) => void addLog(k, t, e)} />;
  const sessionLog = (
    <section className="panel elev-1" aria-label="Session log">
      <div className="flex items-center gap-2 px-4 pt-3 pb-2 border-b border-line/70">
        <h2 className="section-title flex items-center gap-2">
          <ScrollText size={15} /> Session log
        </h2>
        {log && log.length > 0 && <span className="text-xs text-dim num">{log.length} entries</span>}
      </div>
      {log?.length ? (
        <ol className="max-h-104 overflow-y-auto divide-y divide-line/50 text-sm">
          {[...log].reverse().map((l) => (
            <li key={l.id} className="grid grid-cols-[3.25rem_4.5rem_minmax(0,1fr)] items-baseline gap-2 px-4 py-2">
              <time className="num text-[11px] text-dim" dateTime={l.created_at}>
                {new Date(l.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </time>
              <span className="text-[10px] uppercase tracking-wider text-dim truncate">{KIND_LABEL[l.kind] ?? l.kind}</span>
              <span className="min-w-0 wrap-break-word">
                {l.text} {l.entity_id && <EntityLink id={l.entity_id} className="text-xs" />}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <Empty compact title="Nothing recorded yet." />
      )}
    </section>
  );

  // The pane beside the fight: the scene, the map, a record, or the table tools (1.1.20, live-4, jobs-3). Only the map
  // has a set height; the others are as tall as what they hold, up to the window, so nothing sits under an empty box.
  const paneHeight = split ? (tab === 'map' ? 'h-[clamp(26rem,calc(100vh-15rem),56rem)]' : 'max-h-[clamp(26rem,calc(100vh-15rem),56rem)]') : tab === 'map' ? 'h-[min(70vh,34rem)]' : tab === 'table' ? '' : 'max-h-[70vh]';
  const pane = (
    <section className="panel elev-1 flex flex-col overflow-hidden" aria-label="Beside the fight">
      <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-3 py-2 [&_.segmented_button]:min-h-10 [&_.segmented_button]:px-4">
        <Segmented<PaneTab>
          label="Show"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'scene', label: 'Scene' },
            { value: 'map', label: 'Map' },
            { value: 'record', label: 'Record' },
            { value: 'table', label: 'Table' },
          ]}
        />
      </div>
      <div className={`relative ${paneHeight} ${tab === 'map' ? '' : 'overflow-y-auto'}`}>
        {tab === 'scene' && (
          <ScenePane
            session={session}
            scenes={scenes ?? null}
            scene={scene ?? null}
            onScene={async (id) => {
              setSceneId(id);
              await api.patch(`/api/sessions/${session.id}`, { current_scene_id: id });
              const sc = scenes?.find((s) => s.id === id);
              if (sc) void addLog('scene', `Scene: ${sc.title}`);
            }}
            onRecord={showRecord}
          />
        )}
        {tab === 'map' && <LiveMap onRecord={(id) => showRecord(id, true)} />}
        {tab === 'record' && (
          <RecordPane
            id={recordId}
            onPick={(id) => (setRecordId(id), setFromMap(false))}
            suggestions={[...new Set([...(scene?.linked_ids ?? []), ...(session.prep.relevantIds ?? [])])]}
            onBackToMap={fromMap ? () => setTab('map') : undefined}
          />
        )}
        {tab === 'table' && (
          // The table tools, folded so each keeps its room; whether each is open is remembered on this device.
          <div aria-label="Table tools" role="group">
            <QuestUpdates quests={quests} campaignId={activeCampaignId} onLog={addLog} />
            <ToolSection id="reveal" title="Reveal to players" icon={<Eye size={15} />} defaultOpen>
              <RevealPanel sessionId={session.id} campaignId={session.campaign_id} onRevealed={() => void reloadLog()} />
            </ToolSection>
            <WorldChange sessionId={session.id} campaignId={activeCampaignId} />
            <ToolSection id="dice" title="Dice and the table's rolls" icon={<Dices size={15} />}>
              <TableRolls campaignId={session.campaign_id} compact />
            </ToolSection>
            <ToolSection id="display" title="Table display" icon={<MonitorPlay size={15} />}>
              <TableDisplayControl campaignId={session.campaign_id} />
            </ToolSection>
            {activeCampaignId && <LiveTools sessionId={session.id} campaignId={activeCampaignId} onLogged={() => void reloadLog()} />}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className="space-y-4">
      {/* The session's header: which session, when and where, how the fight stands, and the session's actions. */}
      <header className="panel elev-1 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-0 flex-1 basis-[18rem]">
          <div className="flex items-start gap-2 min-w-0">
            <span className="relative mt-2 flex h-2.5 w-2.5 shrink-0" aria-hidden>
              <span className="absolute inline-flex h-full w-full rounded-full bg-danger opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-danger" />
            </span>
            <h1 className="font-display text-xl text-gold leading-tight min-w-0 wrap-break-word">{`Live · Session ${session.number}${session.title ? `: ${session.title}` : ''}`}</h1>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-dim">
            {date && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={13} aria-hidden /> {date}
              </span>
            )}
            {where && (
              <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full" title={where}>
                <MapPin size={13} aria-hidden className="shrink-0" /> <span className="truncate">{where}</span>
              </span>
            )}
            {combat && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/10 px-2.5 py-0.5 text-gold" aria-live="polite" title={combat.title}>
                <Swords size={12} aria-hidden />
                <span className="num font-semibold whitespace-nowrap">Round {combat.round}</span>
                {combat.turn && <span className="max-w-48 truncate text-ink">· {combat.turn}&rsquo;s turn</span>}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {peek && (
            <button
              className={`btn h-10 ${pinCount ? 'border-gold/60 text-gold' : ''}`}
              onClick={() => {
                peek.setInspectorOpen(true);
                peek.setTab('pinned');
              }}
              title={pinCount ? 'Show the pinned stat blocks in the inspector ( ] )' : 'Pin a combatant’s stat block from the tracker to keep it in the inspector ( ] )'}
            >
              <Pin size={14} /> Pinned <span className="num">({pinCount})</span>
            </button>
          )}
          <TableControl size="page" />
          <Link className="btn h-10" to={`/session/${session.id}`}>
            <BookOpen size={14} /> Prep notes
          </Link>
          <button
            className="btn-danger h-10"
            onClick={async () => {
              // With the table open, the GM may close it in the same step (unticked: players often look things up after).
              let closeToo = false;
              const body = tableOpen ? (
                <div className="space-y-3">
                  <p>End the session? You will be taken to the session’s page, where the jobs that follow are listed.</p>
                  <CloseTableToo onChange={(on) => (closeToo = on)} />
                </div>
              ) : (
                'End the session? You will be taken to the session’s page, where the jobs that follow are listed.'
              );
              if (!(await ask({ title: 'End the session?', body, confirmLabel: 'End session' }))) return;
              await api.post(`/api/sessions/${session.id}/end`);
              sayLiveChanged();
              if (closeToo) await setTableOpen(false).catch((x: Error) => toast(x.message, 'danger'));
              onEnd();
            }}
          >
            <Square size={14} /> End session
          </button>
        </div>
      </header>
      {err && <ErrorBox error={err} />}
      <div ref={paneBox}>
        {split ? (
          <div className="grid items-start" style={{ gridTemplateColumns: `minmax(0, ${ratio}fr) 1.25rem minmax(0, ${1 - ratio}fr)` }}>
            <div className="space-y-4 min-w-0">
              {fight}
              {noteForm}
              {sessionLog}
            </div>
            <Divider ratio={ratio} onRatio={setRatio} box={paneBox} />
            <div className="min-w-0">{pane}</div>
          </div>
        ) : (
          // One column: the pane (and its table tools) comes before the session log, not after it.
          <div className="space-y-4">
            {fight}
            {noteForm}
            {pane}
            {sessionLog}
          </div>
        )}
      </div>
    </div>
  );
}

/** The draggable line between the panes. Arrow keys move it too. */
function Divider({ ratio, onRatio, box }: { ratio: number; onRatio: (r: number) => void; box: React.RefObject<HTMLDivElement | null> }) {
  const [drag, setDrag] = useState(false);
  const move = (e: ReactPointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!drag || !r) return;
    onRatio((e.clientX - r.left) / r.width);
  };
  const keys = (e: ReactKeyboardEvent) => {
    const d = e.key === 'ArrowLeft' ? -0.02 : e.key === 'ArrowRight' ? 0.02 : 0;
    if (!d) return;
    e.preventDefault();
    onRatio(ratio + d);
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the panes"
      aria-valuemin={40}
      aria-valuemax={75}
      aria-valuenow={Math.round(ratio * 100)}
      tabIndex={0}
      className="group sticky top-0 flex h-[min(100%,calc(100vh-10rem))] cursor-col-resize touch-none justify-center self-stretch outline-hidden"
      onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), setDrag(true))}
      onPointerMove={move}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      onDoubleClick={() => onRatio(0.6)}
      onKeyDown={keys}
      title="Drag to resize; double-click to reset"
    >
      <span className={`my-2 w-px rounded-full transition-colors motion-reduce:transition-none ${drag ? 'bg-gold w-0.5' : 'bg-line group-hover:bg-gold/70 group-focus-visible:bg-gold group-focus-visible:w-0.5'}`} />
    </div>
  );
}

/** Quick log entry: what happened, as what kind of entry, about which record. */
function LogEntryForm({ onSave }: { onSave: (kind: string, text: string, entity: string | null) => void }) {
  const [kind, setKind] = useState('note');
  const [text, setText] = useState('');
  const [entity, setEntity] = useState<string | null>(null);
  const save = () => {
    if (!text.trim()) return;
    onSave(kind, text.trim(), entity);
    setText('');
    setEntity(null);
  };
  return (
    <section className="panel elev-1 p-3 sm:p-4 space-y-2" aria-label="Record what happened">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="section-title flex items-center gap-2 mr-auto">
          <ScrollText size={15} /> Note what happened
        </h2>
        <div className="max-w-full overflow-x-auto [&_.segmented_button]:min-h-10 [&_.segmented_button]:px-2.5">
          <Segmented size="sm" label="Kind of entry" value={kind} onChange={setKind} options={KINDS.map(([value, label]) => ({ value, label }))} />
        </div>
      </div>
      {/* The kinds are labels on a note: a Quest or Loot entry feeds neither the quests nor the party's treasure (after-7). */}
      {(kind === 'quest' || kind === 'loot') && (
        <p className="text-xs text-dim">
          {kind === 'quest' ? 'Saved as a note. To track it as a quest, use New quest under Table.' : "Saved as a note. To add it to the party's treasure, use Treasure under Table."}
        </p>
      )}
      <AutoTextarea
        aria-label="Log entry"
        minRows={2}
        className="font-sans text-sm min-h-10"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && text.trim()) {
            e.preventDefault();
            // The same save as the button: the text and the linked record both clear, so the next note starts unlinked.
            save();
          }
        }}
        placeholder="What happened? (Ctrl+Enter to save)"
      />
      <div className="flex flex-wrap items-center gap-2 [&_.input]:min-h-10">
        <div className="min-w-48 flex-1">
          <EntityPicker value={entity} onChange={setEntity} placeholder="Link a record (optional)" />
        </div>
        <button className="btn-primary h-10 justify-center px-4" disabled={!text.trim()} onClick={save}>
          <Check size={14} /> Add to log
        </button>
      </div>
    </section>
  );
}

/** The current scene: pick it, read it aloud, and open what it links to. */
function ScenePane({
  session,
  scenes,
  scene,
  onScene,
  onRecord,
}: {
  session: Session;
  scenes: Scene[] | null;
  scene: Scene | null;
  onScene: (id: number | null) => void;
  onRecord: (id: string) => void;
}) {
  const prepScenes = session.prep.scenes?.trim();
  return (
    <div className="p-4 space-y-4">
      {scenes?.length ? (
        <select className="input h-10" value={scene?.id ?? ''} onChange={(e) => onScene(e.target.value ? Number(e.target.value) : null)} aria-label="Current scene">
          <option value="">Choose a scene…</option>
          {scenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      ) : null}
      {scene ? (
        <article className="space-y-3">
          <h2 className="title-rule text-xl">{scene.title}</h2>
          {scene.read_aloud && <ReadAloud text={scene.read_aloud} />}
          <Markdown text={scene.body} className="prose-lore max-w-[72ch]" />
          {scene.linked_ids.length > 0 && <RecordChips ids={scene.linked_ids} onPick={onRecord} label="In this scene" />}
        </article>
      ) : (
        <>
          {session.prep.readAloud && <ReadAloud text={session.prep.readAloud} />}
          {prepScenes ? (
            <div>
              <h3 className="section-title mb-1">Scenes from prep</h3>
              <Markdown text={prepScenes} className="prose-lore max-w-[72ch]" />
            </div>
          ) : (
            !session.prep.readAloud && (
              <Empty compact title={scenes?.length ? 'No scene chosen yet.' : 'No scenes to pick.'}>
                {scenes?.length ? 'Choose the scene the party is in.' : 'Select adventures in session prep to pick scenes here.'}
              </Empty>
            )
          )}
          {(session.prep.relevantIds ?? []).length > 0 && <RecordChips ids={session.prep.relevantIds} onPick={onRecord} label="Relevant records" />}
        </>
      )}
    </div>
  );
}

function ReadAloud({ text }: { text: string }) {
  return (
    <figure className="parchment p-4">
      <figcaption className="mb-1 text-[10px] font-sans uppercase tracking-[0.2em] opacity-70">Read aloud</figcaption>
      <div className="font-serif text-[17px] leading-relaxed whitespace-pre-wrap max-w-[68ch]">{text}</div>
    </figure>
  );
}

/** Records as buttons that open them in the Record pane. */
function RecordChips({ ids, onPick, label, active }: { ids: string[]; onPick: (id: string) => void; label: string; active?: string | null }) {
  const recordTypes = useRecordTypes();
  const { index } = useAppState();
  return (
    <div>
      <h3 className="section-title mb-1.5">{label}</h3>
      <div className="flex flex-wrap gap-1.5">
        {ids.map((id) => {
          const e = index.get(id);
          return (
            <button
              key={id}
              type="button"
              data-peek={id}
              aria-pressed={active === id}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${active === id ? 'border-gold/70 bg-gold/10 text-gold' : 'border-line bg-raised text-ink hover:border-gold/60 hover:text-gold'}`}
              onClick={() => onPick(id)}
            >
              {e?.name ?? id}
              {e && <span className="text-[10px] uppercase tracking-wider text-dim">{recordTypes.label(e.type)}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Any record, read right here (the same view as split view). */
function RecordPane({ id, onPick, suggestions, onBackToMap }: { id: string | null; onPick: (id: string | null) => void; suggestions: string[]; onBackToMap?: () => void }) {
  return (
    <div className="p-4 space-y-4">
      {onBackToMap && (
        <button className="btn h-10 text-xs" onClick={onBackToMap}>
          <ArrowLeft size={13} /> Back to the map
        </button>
      )}
      <div className="[&_.input]:min-h-10">
        <EntityPicker value={null} onChange={(v) => v && onPick(v)} placeholder="Open a record…" />
      </div>
      {suggestions.length > 0 && <RecordChips ids={suggestions.slice(0, 16)} onPick={onPick} label="From the prep and the scene" active={id} />}
      {id ? (
        <div className="border-t border-line/70 pt-4">
          <RecordPeek key={id} id={id} mode="beside" onClose={() => onPick(null)} />
        </div>
      ) : (
        <Empty compact title="No record open.">
          Search for any record above to read it beside the fight.
        </Empty>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ the party's map
interface MapRow {
  id: number;
  name: string;
  parent_map_id: number | null;
  image_file: string | null;
  width: number;
  height: number;
  scale_miles?: number | null;
}
interface MapDetail {
  map: MapRow;
  markers: { id: number; entity_id: string | null; entity_name?: string | null; entity_type?: string | null; label: string; x: number; y: number; hidden: boolean; child_map_id: number | null }[];
  shapes: { id: number; kind: string; label: string; color: string; points: [number, number][]; entity_id: string | null }[];
  /** Made from a place's battle map (1.1.30): the record it is of. */
  battle_map_of?: string | null;
}
interface Exploration {
  discovered: string[];
  trail: { x: number; y: number; label: string }[];
}

/** The party's map, read-only: where the party is, the campaign's layers; a pin clicked opens its place in the Record tab. */
function LiveMap({ onRecord }: { onRecord: (id: string) => void }) {
  const recordTypes = useRecordTypes();
  const nav = useNavigate();
  const { data: maps, error } = useApi<MapRow[]>('/api/maps');
  const ordered = useMemo(() => [...(maps ?? [])].sort((a, b) => Number(a.parent_map_id != null) - Number(b.parent_map_id != null) || a.id - b.id), [maps]);
  const [chosen, setChosenState] = useState<number | null>(() => Number(pref.get('wk.live.map')) || null);
  const setChosen = (id: number) => (setChosenState(id), pref.set('wk.live.map', String(id)));
  // Where the party is: the first map with a trail on it.
  const [partyMap, setPartyMap] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    if (!ordered.length) return;
    let on = true;
    void (async () => {
      for (const m of ordered.slice(0, 12)) {
        const ex = await api.get<Exploration>(`/api/exploration?map_id=${m.id}`).catch(() => null);
        if (ex?.trail.length) return on && setPartyMap(m.id);
      }
      if (on) setPartyMap(null);
    })();
    return () => {
      on = false;
    };
  }, [ordered]);
  const current = chosen && ordered.some((m) => m.id === chosen) ? chosen : partyMap === undefined ? null : (partyMap ?? ordered[0]?.id ?? null);
  const { data } = useApi<MapDetail>(current ? `/api/maps/${current}/detail` : null);
  const { data: ex } = useApi<Exploration>(current ? `/api/exploration?map_id=${current}` : null);
  const { data: layers } = useApi<MapLayerSpot[]>(current ? `/api/map-layers?map_id=${current}` : null);
  const [selected, setSelected] = useState<string | null>(null);
  const pins: ViewPin[] = useMemo(
    () =>
      (data?.markers ?? []).map((mk) => ({
        id: mk.id,
        label: mk.label || mk.entity_name || '',
        x: mk.x,
        y: mk.y,
        entity_id: mk.entity_id,
        child_map_id: mk.child_map_id,
        kind: kindOf(mk.entity_type ?? undefined, recordTypes),
        typeLabel: mk.entity_type ? recordTypes.label(mk.entity_type) : undefined,
        hidden: mk.hidden,
      })),
    [data, recordTypes],
  );
  // A battle map has no fog, no trail and no ruler in miles (planhand-3): it is a room's floor, not a land.
  const battleOf = data?.battle_map_of ?? null;
  const exploration = useMemo(() => (ex && !battleOf ? { discovered: new Set(ex.discovered.map(String)), trail: ex.trail } : null), [ex, battleOf]);
  if (error) return <ErrorBox error={error} />;
  if (maps && !maps.length)
    return (
      <div className="p-4">
        <Empty
          compact
          title="No maps yet."
          action={
            <>
              <Link to="/atlas">Manage maps</Link>
              <Link to="/atlas/battle-map">New battle map</Link>
            </>
          }
        />
      </div>
    );
  const m = data?.map;
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-3 py-2 text-xs">
        <MapIcon size={14} className="text-gold" aria-hidden />
        <select className="input h-10 w-auto min-w-0 max-w-56 text-sm" value={current ?? ''} onChange={(e) => setChosen(Number(e.target.value))} aria-label="Map">
          {ordered.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
              {x.id === partyMap ? ' (the party)' : ''}
            </option>
          ))}
        </select>
        <span className="min-w-32 flex-1 truncate text-dim">{battleOf ? 'A battle map, with no fog.' : ex?.trail.length ? `The party: ${ex.trail[ex.trail.length - 1].label || 'on the road'}` : 'The party isn’t on this map.'}</span>
        {battleOf && (
          <Link className="btn h-10 text-xs" to={`/e/${encodeURIComponent(battleOf)}/plan`} title="Open its battle map, to change it or show it on the table display">
            <Grid3x3 size={13} /> Its battle map
          </Link>
        )}
        <Link className="btn h-10 text-xs" to="/atlas/battle-map" title="Draw a battle map of a tavern, shop, temple, dungeon, cave, town or ship">
          <Grid3x3 size={13} /> New battle map
        </Link>
        {current && (
          <Link className="btn h-10 text-xs" to={`/atlas/explore/${current}`} title="Open this map in the Atlas">
            <Globe2 size={13} /> Atlas
          </Link>
        )}
      </div>
      <div className="relative flex-1 min-h-0">
        {m ? (
          <MapView
            key={m.id}
            map={{ id: m.id, name: m.name, width: m.width, height: m.height, imageUrl: m.image_file ? `/api/uploads/${m.image_file}` : null }}
            maps={[]}
            mapHref={(x) => `/atlas/explore/${x}`}
            back={{ href: `/atlas/explore/${m.id}`, label: 'Atlas' }}
            contained
            pins={pins}
            shapes={data.shapes}
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              // In the pane's own Record tab, not the inspector: the inspector would take the room and stack the panes (live-7).
              if (id) onRecord(id);
            }}
            onChildMap={setChosen}
            codex={null}
            exploration={exploration}
            fog="dim"
            notesKey="gm"
            layers={layers ?? null}
            scaleMiles={battleOf ? null : (m.scale_miles ?? null)}
            onOpenLink={(href) => nav(href)}
          />
        ) : (
          <Loading label="Opening the map…" />
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ the folded tools
function QuestUpdates({ quests, campaignId, onLog }: { quests: Quest[]; campaignId: number | null; onLog: (k: string, t: string) => Promise<void> }) {
  const open = quests.filter((q) => ['open', 'active'].includes(q.status));
  const [status, setStatus] = useState<Record<number, string>>({});
  return (
    <ToolSection
      id="quests"
      title="Quest updates"
      icon={<Flag size={15} />}
      aside={`${open.length} open`}
      defaultOpen
      actions={
        <button
          className="btn-ghost h-10 text-xs"
          onClick={async () => {
            const t = await askText({ title: 'New quest title', confirmLabel: 'Create quest' });
            if (!t) return;
            await api.post('/api/quests', { campaign_id: campaignId, title: t, status: 'active' });
            void onLog('quest', `New quest: ${t}`);
          }}
        >
          <Plus size={12} /> New quest
        </button>
      }
    >
      {open.length ? (
        <ul className="space-y-1">
          {open.map((q) => {
            const now = status[q.id] ?? q.status;
            return (
              <li key={q.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="min-w-0 flex-1 truncate" title={q.title}>
                  {q.title}
                </span>
                <div className="flex gap-1">
                  {(
                    [
                      ['active', 'active', 'border-arcane/60 bg-arcane/10 text-arcane'],
                      ['completed', 'completed', 'border-ok/60 bg-ok/10 text-ok'],
                      ['failed', 'failed', 'border-danger/60 bg-danger/10 text-danger'],
                    ] as const
                  ).map(([s, label, tone]) => (
                    <button
                      key={s}
                      aria-pressed={now === s}
                      className={`h-10 rounded-md border px-2 text-[11px] transition-colors ${now === s ? tone : 'border-line text-dim hover:border-gold/60 hover:text-gold'}`}
                      onClick={async () => {
                        await api.patch(`/api/quests/${q.id}`, { status: s });
                        setStatus((x) => ({ ...x, [q.id]: s }));
                        void onLog('quest', `Quest “${q.title}” is now ${s}.`);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-dim">No open quests.</p>
      )}
    </ToolSection>
  );
}

function WorldChange({ sessionId, campaignId }: { sessionId: number; campaignId: number | null }) {
  const [chg, setChg] = useState({ entity: null as string | null, field: 'Status', value: '' });
  const { data: changes, reload } = useApi<StateRow[]>(`/api/campaign-state?session_id=${sessionId}`);
  return (
    <ToolSection id="change" title="World change (for review)" icon={<Globe2 size={15} />} aside={changes?.length ? `${changes.length} recorded` : undefined}>
      <div className="space-y-2 [&_.input]:min-h-10">
        <EntityPicker value={chg.entity} onChange={(id) => setChg({ ...chg, entity: id })} placeholder="Which record changed?" />
        <div className="grid grid-cols-2 gap-2">
          <Field label="Field">
            <input className="input" value={chg.field} onChange={(e) => setChg({ ...chg, field: e.target.value })} />
          </Field>
          <Field label="New value">
            <input className="input" value={chg.value} onChange={(e) => setChg({ ...chg, value: e.target.value })} />
          </Field>
        </div>
        <button
          className="btn h-10 w-full justify-center"
          disabled={!chg.value.trim()}
          onClick={async () => {
            await api.post('/api/campaign-state', { campaign_id: campaignId, entity_id: chg.entity, field: chg.field, value: chg.value, session_id: sessionId, status: 'proposed' });
            setChg({ ...chg, value: '' });
            void reload();
          }}
        >
          Record proposed change
        </button>
        {changes && changes.length > 0 && (
          <ul className="text-xs space-y-1">
            {changes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-1">
                {c.entity_id ? <EntityLink id={c.entity_id} /> : 'World'}: {c.field} → {c.value}{' '}
                <Badge tone={c.status === 'proposed' ? 'arcane' : c.status === 'active' || c.status === 'promoted' ? 'ok' : 'dim'}>{c.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ToolSection>
  );
}

interface RevealEntity {
  id: string;
  name: string;
  revealed: boolean;
  revealed_sections: string[];
  revealed_facts: string[];
  canon_flags: string[];
  pack_id: string | null;
}

/** What a reveal or a take-back touched: the record itself (that it exists), a section, or a fact. */
type Told = { record: true } | { section: string } | { fact: string };
const toldText = (t: Told) => ('section' in t ? t.section : 'fact' in t ? t.fact : '');

/**
 * Reveal information to players without leaving live mode, and take it back (1.1.20, live-15): a revealed chip pressed
 * again takes that section back, "Take back" beside the badge hides the record again, and each reveal's notice has
 * Undo. Revealing is logged by the server; taking back uses the record page's own calls and is logged here.
 */
function RevealPanel({ sessionId, campaignId, onRevealed }: { sessionId: number; campaignId: number; onRevealed: () => void }) {
  const debug = useDebug();
  const [id, setId] = useState<string | null>(null);
  const cleanerFor = useCleaners();
  const { data, reload } = useApi<{ entity: RevealEntity; sections: { heading: string; secret: boolean }[] }>(id ? `/api/entities/${encodeURIComponent(id)}` : null);
  const { data: rv, reload: reloadReveals } = useApi<{ campaigns: { campaign_id: number; title: string; sections: string[]; facts: string[] }[]; choices: { id: number; title: string }[] }>(
    id ? `/api/entities/${encodeURIComponent(id)}/reveals` : null,
  );
  // Who learns it: this session's campaign once the library has two or more, unless the GM picks everyone.
  const [everyone, setEveryone] = useState(false);
  const many = (rv?.choices.length ?? 0) >= 2;
  const toCampaign = many && !everyone;
  const mine = toCampaign ? rv?.campaigns.find((c) => c.campaign_id === campaignId) : undefined;
  const campaignTitle = rv?.choices.find((c) => c.id === campaignId)?.title ?? null;
  const whom = toCampaign ? 'this campaign' : many ? 'everyone' : 'players';
  const [fact, setFact] = useState('');
  // A reveal made just now: if the table is closed, say so under it (jobs-1).
  const [revealedNow, setRevealedNow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const e = data?.entity;
  const known = !!e && (e.revealed || !!mine);
  const after = async () => {
    await reload();
    await reloadReveals();
    onRevealed();
  };
  const reveal = async (t: Told, again = false) => {
    if (!id || !e) return;
    const name = e.name;
    const knewBefore = known;
    const body = 'section' in t ? { section: t.section } : 'fact' in t ? { fact: t.fact } : { revealed: true };
    try {
      await api.post(`/api/entities/${encodeURIComponent(id)}/reveal`, { ...body, session_id: sessionId, ...(many ? (everyone ? { to: 'everyone' } : { to: 'campaign', campaign_id: campaignId }) : {}) });
      setErr(null);
      setRevealedNow(true);
      await after();
      if (again) return;
      const what = 'record' in t ? `${name} is now known to ${whom}.` : 'section' in t ? `Revealed “${t.section}” to ${whom}.` : `Told ${whom}: ${t.fact}`;
      toast(what, 'ok', {
        label: 'Undo',
        // Undo takes back what this reveal added: the section or fact, and the record too if it was not known before.
        run: () =>
          void (async () => {
            if (!('record' in t)) await takeBack(t, true);
            if (!knewBefore) await takeBack({ record: true }, true);
          })(),
      });
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  const takeBack = async (t: Told, quiet = false) => {
    if (!id || !e) return;
    const eid = encodeURIComponent(id);
    const name = e.name;
    // What the record had, for an Undo of taking the record back.
    const had = toCampaign ? { sections: mine?.sections ?? [], facts: mine?.facts ?? [] } : null;
    try {
      if (toCampaign) {
        const body = 'record' in t ? { hide: true } : 'section' in t ? { remove_sections: [t.section] } : { remove_facts: [t.fact] };
        await api.post(`/api/entities/${eid}/reveals`, { campaign_id: campaignId, ...body });
      } else {
        // The record as it is now, so a list is filtered from what is saved rather than from what this panel last read.
        const now = (await api.get<{ entity: RevealEntity }>(`/api/entities/${eid}`)).entity;
        const body =
          'record' in t
            ? { revealed: false }
            : 'section' in t
              ? { revealed_sections: now.revealed_sections.filter((h) => h !== t.section) }
              : { revealed_facts: now.revealed_facts.filter((f) => f !== t.fact) };
        await api.patch(`/api/entities/${eid}`, { ...body, reason: 'Taken back during play' });
      }
      const told = 'record' in t ? [] : [toldText(t)];
      await api.post('/api/session-log', { session_id: sessionId, kind: 'reveal', text: revealLine(revealWho(toCampaign ? campaignTitle : null, many), name, told, true), entity_id: id });
      setErr(null);
      setRevealedNow(false);
      await after();
      if (quiet) return;
      toast('record' in t ? `${name} is hidden from ${whom} again.` : `Took “${toldText(t)}” back from ${whom}.`, undefined, {
        label: 'Undo',
        run: () => {
          if ('record' in t && had) {
            // A campaign's reveal of the record goes with its sections and facts: put them all back.
            void api
              .post(`/api/entities/${eid}/reveals`, { campaign_id: campaignId, revealed: true, sections: had.sections, facts: had.facts })
              .then(() => api.post('/api/session-log', { session_id: sessionId, kind: 'reveal', text: revealLine(revealWho(campaignTitle, many), name, [...had.sections, ...had.facts]), entity_id: id }))
              .then(after)
              .catch((x: Error) => setErr(x.message));
          } else void reveal(t, true);
        },
      });
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  return (
    <div className="space-y-2 [&_.input]:min-h-10">
      <EntityPicker value={id} onChange={(v) => (setId(v), setRevealedNow(false), setErr(null))} placeholder="What did they learn about?" />
      {many && (
        <div className="flex gap-1.5 text-xs" role="radiogroup" aria-label="Who learns this">
          <button role="radio" aria-checked={!everyone} className={`chip min-h-8 px-2.5 ${!everyone ? 'border-gold text-gold' : 'border-line text-dim'}`} onClick={() => setEveryone(false)}>
            This campaign
          </button>
          <button role="radio" aria-checked={everyone} className={`chip min-h-8 px-2.5 ${everyone ? 'border-gold text-gold' : 'border-line text-dim'}`} onClick={() => setEveryone(true)}>
            Everyone
          </button>
        </div>
      )}
      {err && <div className="text-xs text-danger">{err}</div>}
      {revealedNow && <TableClosedNotice />}
      {e && (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={known ? 'ok' : 'dim'}>{e.revealed ? (many ? 'Known to everyone' : 'Known to players') : mine ? 'Known to this campaign' : toCampaign ? 'Unknown to this campaign' : 'Unknown to players'}</Badge>
            {(toCampaign ? !!mine : e.revealed) && (
              <button className="btn-ghost h-10 text-xs" onClick={() => void takeBack({ record: true })} title={`Hide ${e.name} from ${whom} again`}>
                <Undo2 size={12} /> Take back
              </button>
            )}
            {(toCampaign ? !known : !e.revealed) && (
              <button className="btn h-10 text-xs ml-auto" onClick={() => void reveal({ record: true })}>
                Reveal that it exists
              </button>
            )}
          </div>
          {e.canon_flags.includes('SECRET') && <div className="text-[11px] text-warn">Contains secrets: check a section before revealing it.</div>}
          <div className="flex flex-wrap gap-1.5">
            {data.sections
              .filter((s) => s.heading && (debug || !cleanerFor(e.pack_id).editorial(s.heading)))
              .map((s) => {
                // Shown by the reveal this panel makes (to everyone, or to this campaign), so it can be taken back here.
                const shown = toCampaign ? !!mine?.sections.includes(s.heading) : e.revealed && e.revealed_sections.includes(s.heading);
                return (
                  <button
                    key={s.heading}
                    disabled={s.secret && !shown}
                    aria-pressed={shown}
                    title={s.secret ? 'GM-only sections cannot be published; write a fact instead' : shown ? 'Revealed. Click to take back' : 'Reveal this section'}
                    className={`chip min-h-8 px-2.5 ${shown ? 'border-ok/60 text-ok hover:border-danger/60 hover:text-danger' : s.secret ? 'border-line text-dim opacity-50' : 'border-line text-ink hover:border-gold'}`}
                    onClick={() => void (shown ? takeBack({ section: s.heading }) : reveal({ section: s.heading }))}
                  >
                    {shown ? '✓ ' : ''}
                    {s.heading}
                  </button>
                );
              })}
          </div>
          <div className="flex gap-1.5">
            <input
              className="input"
              value={fact}
              onChange={(ev) => setFact(ev.target.value)}
              placeholder="A fact they learned, in your words"
              onKeyDown={(ev) => ev.key === 'Enter' && fact.trim() && (void reveal({ fact: fact.trim() }), setFact(''))}
            />
            <button
              className="btn-primary h-10"
              disabled={!fact.trim()}
              onClick={() => {
                void reveal({ fact: fact.trim() });
                setFact('');
              }}
            >
              Reveal
            </button>
          </div>
          {e.revealed_facts.length + (mine?.facts.length ?? 0) > 0 && (
            <ul className="text-xs text-dim list-disc pl-4">
              {[...e.revealed_facts, ...(mine?.facts ?? [])].slice(-4).map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
