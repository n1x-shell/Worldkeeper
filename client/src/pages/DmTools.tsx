import { CreatureLinks } from '../components/CreatureLinks';
import { useModules } from '../lib/modules';
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDownWideNarrow, Award, BookOpen, ChevronLeft, ChevronRight, Dice5, Hourglass, Minus, Plus, Shield, Skull, Trash2, Users, Sword, Eye, EyeOff, Brain, Pin, Square, X } from 'lucide-react';
import { CONDITIONS_2024 } from '@shared/domain';
import { CONDITION_RULES, CONDITIONS_SOURCE, conditionAnchor } from '@shared/conditions';
import { addEffect, applyDamage, applyHealing, defeatedXp, effectRoundsLeft, newCombatant, nextTurn, previousTurn, rollDice, rollInitiatives, sortByInitiative, sortKeepingTurn, startTurn, type Combatant, type Counter, type DiceResult } from '@shared/play';
import { countersFrom } from '@shared/statblock';
import { onServerChange } from '../player/changes';
import { api, qs, useApi } from '../lib/api';
import { useFieldSave } from '../lib/saving';
import { sameValue } from '@shared/sameValue';
import { useAppState } from '../lib/store';
import type { Entity, EntitySummary, StateRow } from '../lib/types';
import { RecentChanges } from '../components/RecentChanges';
import { ask, askDelete, askText, AutoTextarea, Badge, CanonFlags, Card, ConditionChips, ConditionName, DataTable, Empty, EntityLink, Field, HpBar, HpStepper, Loading, LoadProblem, PageHeader, SaveStatus, Section, Segmented, toast, toastDeleted, Toggle } from '../components/ui';
import { EntityPicker, useTypeFilter } from '../components/EntityPicker';
import { FightPlace } from '../components/FightPlace';
import { HERE_GROUP, groupTables } from '../lib/tableGroups';
import { useRecordTypes } from '../components/recordTypes';
import { exactCombatant, findCombatants, type CombatantMatch } from '@shared/combatantSearch';
import { StatBlockById } from '../components/StatBlock';
import { Markdown } from '../components/Markdown';
import { Dev } from '../components/Dev';
import { displaySections } from '../lib/sections';
import { useCleaners } from '../lib/packs';
import type { Character } from './Campaign';
import { ProfileSummary, type ProfileResponse } from './Profile';
import { profileKindFor } from '@shared/profiles';
import { usePeek } from '../components/peek/context';
import { useRealms } from '../components/realms';
import { TableRolls } from '../components/TableRolls';
import { TableDisplayControl } from '../components/TableDisplayControl';
import { EncounterList } from '../components/EncounterList';
import { FactionPagesNote } from '../components/FactionPagesNote';
import { useLiveSessionId } from '../lib/encounters';
import { encounterHref } from '@shared/encounters';

// ------------------------------------------------------------------ Encounter tracker (used standalone and in live mode)
interface Encounter {
  id: number;
  campaign_id: number | null;
  session_id: number | null;
  title: string;
  notes: string;
  round: number;
  turn_index: number;
  status: string;
  combatants: Combatant[];
  /** Where it happens, so it shows on the map. */
  location_id?: string | null;
}
/** Places an encounter can happen at (shown on the map's Prepared encounters layer). */
const PLACE_TYPES = ['@place'];

interface BookCreature {
  id: string;
  name: string;
  cr: string | null;
  ac: number | null;
  hp: number | null;
  init: number | null;
  source: string;
}
/** Who can be added to a fight from the GM's records: people and creatures. */
const PERSON_TYPES = ['@person', 'creature'];
/** What the add box hands the tracker. */
interface NewCombatant {
  name: string;
  picked: { from: 'book' | 'record'; id: string; name: string } | null;
  init: string;
  hp: string;
  ac: string;
  bonus: number;
  count: number;
}
/** The tracker's first line: initiative, the combatant, AC, HP and (from the sm breakpoint) its row actions. */
const ROW = 'grid grid-cols-[3.5rem_3.5rem_minmax(0,1fr)] sm:grid-cols-[3.5rem_minmax(0,1fr)_3.5rem_7.5rem_7.75rem] items-center gap-2';
/** On phones the name takes the first line to itself; initiative, AC and HP share the next. */
const NAME_CELL = 'min-w-0 col-span-3 order-first sm:col-span-1 sm:order-0';

/** Where a fight stands, for a page that shows it elsewhere too (Live's header). */
export interface CombatStatus {
  title: string;
  round: number;
  turn: string | null;
}

/** Put something that ends on a combatant: its name and how many rounds ("Bless", 10). */
function EffectAdder({ onAdd, who }: { onAdd: (name: string, rounds: number) => void; who: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [rounds, setRounds] = useState('10');
  if (!open)
    return (
      <button className="btn-ghost px-1.5 py-0.5 text-xs" onClick={() => setOpen(true)} aria-label={`Add an effect to ${who}`}>
        <Hourglass size={11} /> Effect
      </button>
    );
  const add = () => {
    if (!name.trim()) return;
    onAdd(name, Math.max(1, Number(rounds) || 1));
    setName('');
    setOpen(false);
  };
  return (
    <span className="inline-flex items-center gap-1">
      <input className="input h-8 w-28 text-xs" autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => (e.key === 'Enter' ? add() : e.key === 'Escape' && setOpen(false))} placeholder="Bless" aria-label={`Effect on ${who}`} />
      <input className="input num h-8 w-12 px-1 text-center text-xs" inputMode="numeric" value={rounds} onChange={(e) => setRounds(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Rounds" title="How many rounds (1 minute is 10)" />
      <button className="btn h-8 px-2 text-xs" onClick={add}>
        Add
      </button>
    </span>
  );
}

/**
 * "Add a creature or person" (1.1.19, UX review jobs-9): one box that lists, as it is typed, the creatures in the GM's
 * books and the GM's own people and creatures together. Picking one fills in its AC, hit points and initiative bonus
 * and links its stat block; Enter on a name that fits nothing adds a combatant of that name.
 */
function AddCombatant({ boxRef, onAdd }: { boxRef: RefObject<HTMLInputElement | null>; onAdd: (a: NewCombatant) => Promise<void> }) {
  const { index } = useAppState();
  const recordTypes = useRecordTypes();
  const allowed = useTypeFilter(PERSON_TYPES);
  const { data: bookList } = useApi<BookCreature[]>('/api/books/creatures');
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<NewCombatant['picked']>(null);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [init, setInit] = useState('');
  const [hp, setHp] = useState('');
  const [ac, setAc] = useState('');
  const [bonus, setBonus] = useState(0);
  const [count, setCount] = useState('1');
  // What the last Add did, or why it did nothing (homebrew-2).
  const [said, setSaid] = useState<{ text: string; warn?: boolean } | null>(null);
  const listId = useId();
  const records = useMemo(() => [...index.values()].filter((e) => e.type !== 'redirect' && (!allowed || allowed.has(e.type))), [index, allowed]);
  const matches = useMemo(() => (picked ? [] : findCombatants(text, bookList ?? [], records)), [text, picked, bookList, records]);
  const name = text.trim();
  // The last choice is the name as typed, unless one of the matches is that very name.
  const plain = name && !matches.some((m) => m.name.toLowerCase() === name.toLowerCase());
  const options = matches.length + (plain ? 1 : 0);
  const showList = open && !picked && name.length >= 2 && options > 0;

  /** A choice's numbers: a book creature's from the list, a record's from its stat block (if it has one). */
  const numbersOf = async (m: CombatantMatch): Promise<{ hp: string; ac: string; bonus: number }> => {
    if (m.from === 'book') {
      const c = bookList?.find((x) => x.id === m.id);
      return { hp: c?.hp ? String(c.hp) : '', ac: c?.ac ? String(c.ac) : '', bonus: c?.init ?? 0 };
    }
    const sb = await api.get<{ ac?: number; hpAvg?: number; init?: number; kind?: string } | null>(`/api/statblocks/${encodeURIComponent(m.id)}`).catch(() => null);
    if (!sb || sb.kind === 'hazard') return { hp: '', ac: '', bonus: 0 };
    return { hp: sb.hpAvg ? String(sb.hpAvg) : '', ac: sb.ac ? String(sb.ac) : '', bonus: sb.init ?? 0 };
  };
  const choose = async (m: CombatantMatch) => {
    setPicked({ from: m.from, id: m.id, name: m.name });
    setText(m.name);
    setOpen(false);
    setSaid(null);
    setHp('');
    setAc('');
    setBonus(0);
    const n = await numbersOf(m);
    setHp(n.hp);
    setAc(n.ac);
    setBonus(n.bonus);
  };
  const clear = () => {
    setText('');
    setPicked(null);
    setInit('');
    setHp('');
    setAc('');
    setBonus(0);
    setCount('1');
  };
  const add = async (asTyped = false) => {
    if (!name) {
      setSaid({ text: 'Give it a name first: type one, or choose from the list.', warn: true });
      return boxRef.current?.focus();
    }
    const n = Math.max(1, Math.min(20, Number(count) || 1));
    // Add pressed on a name typed in full: the one creature or record of that very name is linked, with its numbers.
    let link = asTyped ? null : picked;
    let nums = { hp, ac, bonus };
    const exact = !asTyped && !picked ? exactCombatant(name, matches) : null;
    if (exact) {
      link = { from: exact.from, id: exact.id, name: exact.name };
      const found = await numbersOf(exact);
      nums = { hp: hp || found.hp, ac: ac || found.ac, bonus: found.bonus };
    }
    const shownName = link?.name ?? name;
    await onAdd({ name: shownName, picked: link, init, ...nums, count: n });
    const who = n > 1 ? `${shownName} 1 to ${n}` : shownName;
    setSaid({ text: `Added ${who}${link ? `, with ${n > 1 ? 'their' : 'its'} stat block` : nums.hp || nums.ac ? ', with the numbers you gave' : ': just the name, no stat block'}.` });
    clear();
    boxRef.current?.focus();
  };
  const optionLabel = (m: CombatantMatch) => (m.from === 'book' ? [m.cr != null ? `CR ${m.cr}` : null, m.source].filter(Boolean).join(' · ') : `${recordTypes.label(m.type)} · your record`);
  const enterAdds = 'Enter adds it';

  return (
    <div className="panel p-3 space-y-2" aria-label="Add to the fight" role="group">
      <div className="flex flex-wrap gap-2 items-end [&_.input]:h-10">
        <div className="relative w-64 grow">
          <Field label="Add a creature or person">
            <input
              ref={boxRef}
              className="input"
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={showList ? `${listId}-${hi}` : undefined}
              value={text}
              placeholder="Goblin, a name from your records…"
              onChange={(e) => {
                setText(e.target.value);
                setHi(0);
                setOpen(true);
                setSaid(null);
                if (picked) {
                  // Typed over a choice: it no longer says what this is.
                  setPicked(null);
                  setHp('');
                  setAc('');
                  setBonus(0);
                }
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && options) {
                  e.preventDefault();
                  setOpen(true);
                  setHi((h) => Math.min(h + 1, options - 1));
                } else if (e.key === 'ArrowUp' && options) {
                  e.preventDefault();
                  setHi((h) => Math.max(h - 1, 0));
                } else if (e.key === 'Escape' && showList) {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  if (showList && hi < matches.length) void choose(matches[hi]);
                  else void add(showList);
                }
              }}
            />
          </Field>
          {showList && (
            <ul id={listId} role="listbox" aria-label="Creatures and people" className="absolute z-1500 mt-1 max-h-72 w-full overflow-auto panel elev-2">
              {matches.map((m, i) => (
                <li
                  key={`${m.from}:${m.id}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === hi}
                  onMouseDown={(ev) => {
                    ev.preventDefault();
                    void choose(m);
                  }}
                  onMouseEnter={() => setHi(i)}
                  className={`flex cursor-pointer items-baseline justify-between gap-2 px-3 py-1.5 text-sm ${i === hi ? 'bg-raised text-gold' : ''}`}
                >
                  <span className="truncate">{m.name}</span>
                  <span className="shrink-0 text-xs text-dim">{optionLabel(m)}</span>
                </li>
              ))}
              {plain && (
                <li
                  id={`${listId}-${matches.length}`}
                  role="option"
                  aria-selected={hi === matches.length}
                  onMouseDown={(ev) => {
                    ev.preventDefault();
                    void add(true);
                  }}
                  onMouseEnter={() => setHi(matches.length)}
                  className={`cursor-pointer border-t border-line/60 px-3 py-1.5 text-sm ${hi === matches.length ? 'bg-raised text-gold' : 'text-dim'}`}
                >
                  Just the name: “{name}” <span className="text-xs">(numbers by hand)</span>
                </li>
              )}
            </ul>
          )}
        </div>
        <div className="flex gap-2 items-end">
          <div className="w-14">
            <Field label="Init">
              <input className="input num text-center px-1" inputMode="numeric" value={init} onChange={(e) => setInit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void add()} title="Leave empty to roll it (in a fight, it is rolled at once)" />
            </Field>
          </div>
          <div className="w-14">
            <Field label="HP">
              <input className="input num text-center px-1" inputMode="numeric" value={hp} onChange={(e) => setHp(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void add()} />
            </Field>
          </div>
          <div className="w-14">
            <Field label="AC">
              <input className="input num text-center px-1" inputMode="numeric" value={ac} onChange={(e) => setAc(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void add()} />
            </Field>
          </div>
          <div className="w-14">
            <Field label="Count">
              <input className="input num text-center px-1" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void add()} />
            </Field>
          </div>
          <button className="btn-primary h-10 min-w-10 justify-center" onClick={() => void add()}>
            <Plus size={14} /> Add
          </button>
        </div>
      </div>
      <p className={`text-xs ${said?.warn ? 'text-danger' : 'text-dim'}`} aria-live="polite" data-testid="add-combatant-said">
        {picked
          ? `${picked.name}: ${picked.from === 'book' ? 'from your books' : 'your record'}, with its stat block. ${enterAdds}.`
          : said
            ? said.text
            : 'Type a name: creatures from your books and your own people and creatures are offered. A name that fits none is added as it is.'}
      </p>
    </div>
  );
}

export function EncounterTracker({
  encounterId,
  compact = false,
  onLog,
  onStatus,
}: {
  encounterId: number;
  compact?: boolean;
  onLog?: (text: string) => void;
  /** Told the round and whose turn it is whenever they change (null when no fight is running). */
  onStatus?: (s: CombatStatus | null) => void;
}) {
  const peek = usePeek();
  const { data, error, reload } = useApi<Encounter>(`/api/encounters/${encounterId}`);
  const [enc, setEnc] = useState<Encounter | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const { activeCampaignId } = useAppState();
  const { data: party, reload: reloadParty } = useApi<Character[]>(activeCampaignId ? `/api/characters?campaign_id=${activeCampaignId}` : null);
  // The last roll made from a stat block (behind the screen until shown), and what the defeated were worth.
  const [lastRoll, setLastRoll] = useState<{ id?: number; label: string; total: number; detail: string; hidden: boolean } | null>(null);
  const [spoils, setSpoils] = useState<{ xp: number; to: number[] } | null>(null);
  // How the campaign advances: a milestone campaign is told what the fight was worth, not offered to award it (after-9).
  const spoilsCampaign = data?.campaign_id ?? activeCampaignId;
  const { data: advancing } = useApi<{ advancement?: 'milestone' | 'xp' }>(spoilsCampaign ? `/api/campaigns/${spoilsCampaign}` : null);
  const byMilestones = (advancing?.advancement ?? 'milestone') === 'milestone';
  // A fight not filed under a session still counts in the one being played: its award goes there, and in its log.
  const liveSession = useLiveSessionId(spoilsCampaign);
  // Only what this window changed is sent (the combatants, one list, only when they changed), so a note typed in an
  // older window can no longer put a running fight back to "Not started" and wipe its initiative (1.1.18, trouble-2).
  const auto = useFieldSave<Encounter>({
    url: (e) => `/api/encounters/${e.id}`,
    fields: ['title', 'notes', 'round', 'turn_index', 'status', 'combatants', 'location_id'],
    base: data,
    adopt: (fn) => setEnc((cur) => (cur ? fn(cur) : cur)),
    delay: 400,
  });
  // Something of this window's is on its way or held: the fight is not read again under it.
  const waiting = useRef(false);
  waiting.current = auto.state === 'dirty' || auto.state === 'saving' || auto.state === 'offline' || auto.state === 'conflict' || auto.state === 'error';
  // Back to this window (the tracker on a second screen, or beside the Live page): read the fight again, in case it
  // moved on elsewhere, unless this window has a change waiting.
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === 'visible' && !waiting.current) void reload();
    };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [reload]);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  // Rows the GM opened to their second line (the one whose turn it is is always open).
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const addBox = useRef<HTMLInputElement>(null);
  const rowsBox = useRef<HTMLDivElement>(null);
  // The fight as it now is, for an Undo pressed after it has moved on; and whether the tracker is still on the page.
  const encRef = useRef<Encounter | null>(null);
  encRef.current = enc;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // Next turn on N, the previous on Shift+N, anywhere on the page but a box being written in or a dialog.
  const keys = useRef<{ next: () => void; prev: () => void } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !keys.current) return;
      const t = e.target as HTMLElement | null;
      if (t && (/^(input|textarea|select)$/i.test(t.tagName) || t.isContentEditable || t.closest('[role="dialog"], [aria-modal="true"]'))) return;
      e.preventDefault();
      if (e.shiftKey) keys.current.prev();
      else keys.current.next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  // After Next turn or Previous, the row whose turn it is is brought into view.
  const followTurn = useRef(false);
  const turnKey = enc ? `${enc.round}:${enc.turn_index}` : '';
  useEffect(() => {
    if (!followTurn.current) return;
    followTurn.current = false;
    rowsBox.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [turnKey]);
  useEffect(() => {
    if (data && !waiting.current) setEnc(data);
  }, [data]);
  const fighting = !!enc && enc.round > 0 && enc.status !== 'finished';
  const statusKey = enc ? `${enc.title}|${enc.round}|${enc.status}|${fighting ? (enc.combatants[enc.turn_index]?.name ?? '') : ''}` : '';
  useEffect(() => {
    if (!onStatus || !enc) return;
    onStatus(fighting ? { title: enc.title, round: enc.round, turn: enc.combatants[enc.turn_index]?.name ?? null } : null);
    // Only when what it reports changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusKey]);
  // Players change their own sheets (damage, healing): the party is read again when something changes, and a party
  // member in the fight shows the sheet's hit points. One added before v0.9.10 is tied to its character by name.
  useEffect(() => onServerChange('/api/events', () => void reloadParty()), [reloadParty]);
  useEffect(() => {
    if (!enc || !party) return;
    let changed = false;
    const combatants = enc.combatants.map((c) => {
      if (!c.isPC) return c;
      const ch = c.characterId ? party.find((p) => p.id === c.characterId) : party.filter((p) => p.name === c.name).length === 1 ? party.find((p) => p.name === c.name) : undefined;
      if (!ch) return c;
      const sheet = ch.sheet as { hp?: number; maxHp?: number; tempHp?: number };
      const next = { ...c, characterId: ch.id, hp: sheet.hp ?? c.hp, maxHp: sheet.maxHp ?? c.maxHp, tempHp: sheet.tempHp ?? c.tempHp };
      if (next.characterId === c.characterId && next.hp === c.hp && next.maxHp === c.maxHp && next.tempHp === c.tempHp) return c;
      changed = true;
      return next;
    });
    if (!changed) return;
    const n = { ...enc, combatants };
    setEnc(n);
    auto.schedule(n);
    // Only when the party's sheets change: the fight's own edits go the other way (to the sheet).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [party]);
  if (!enc) {
    keys.current = null;
    return error ? <LoadProblem error={error} retry={reload} what="encounter" back={compact ? undefined : { to: '/tracker', label: 'All encounters' }} /> : <Loading />;
  }
  const save = (p: Partial<Encounter>) => {
    const n = { ...enc, ...p };
    encRef.current = n;
    setEnc(n);
    auto.schedule(n);
  };
  /** A change worked out from the fight as it is when it is made (for an Undo pressed later). False when the tracker has gone. */
  const saveLater = (f: (cur: Encounter) => Partial<Encounter>) => {
    const cur = encRef.current;
    if (!mounted.current || !cur) {
      toast('That encounter is no longer open here: open it again to change it.', 'danger');
      return false;
    }
    const n = { ...cur, ...f(cur) };
    encRef.current = n;
    setEnc(n);
    auto.schedule(n);
    return true;
  };
  const setC = (id: string, f: (c: Combatant) => Combatant) => save({ combatants: enc.combatants.map((c) => (c.id === id ? f(c) : c)) });
  const list = enc.combatants;
  const finished = enc.status === 'finished';
  const active = fighting ? list[enc.turn_index] : null;
  const campaignId = enc.campaign_id ?? activeCampaignId;
  const turn = { round: enc.round, turnIndex: enc.turn_index };

  /** Roll for a combatant (from its stat block, or a recharge): into the table's log, behind the screen until shown. */
  const rollFor = async (c: Combatant, label: string, expression: string): Promise<number | null> => {
    const what = `${c.name}: ${label}`;
    try {
      if (!campaignId) {
        const r = rollDice(expression);
        setLastRoll({ label: what, total: r.total, detail: r.detail, hidden: true });
        return r.total;
      }
      const r = await api.post<{ id: number; total: number; detail: string; hidden: boolean }>(`/api/campaigns/${campaignId}/rolls`, { label: what, expression, hidden: true });
      setLastRoll({ id: r.id, label: what, total: r.total, detail: r.detail, hidden: r.hidden });
      return r.total;
    } catch (x) {
      toast((x as Error).message, 'danger');
      return null;
    }
  };
  const showRoll = async () => {
    if (!lastRoll?.id || !campaignId) return;
    await api.patch(`/api/campaigns/${campaignId}/rolls/${lastRoll.id}`, { hidden: false });
    setLastRoll({ ...lastRoll, hidden: false });
  };
  /** A party member's hit points are their sheet's: a change here goes to the sheet. */
  const toSheet = (c: Combatant) => {
    if (c.characterId) void api.patch(`/api/characters/${c.characterId}`, { sheet_patch: { set: { hp: c.hp, tempHp: c.tempHp } } }).catch(() => undefined);
  };
  const setCounter = (c: Combatant, name: string, f: (k: Counter) => Counter) => setC(c.id, (x) => ({ ...x, counters: (x.counters ?? []).map((k) => (k.name === name ? f(k) : k)) }));
  const recharge = async (c: Combatant, k: Counter) => {
    const total = await rollFor(c, `recharge ${k.name}`, '1d6');
    if (total != null && total >= (k.recharge ?? 6)) setCounter(c, k.name, (x) => ({ ...x, used: 0 }));
  };

  const addPCs = () => {
    const pcs = (party ?? []).filter((c) => c.kind === 'pc' && !list.some((x) => x.name === c.name));
    save({
      combatants: [
        ...list,
        ...pcs.map((c) => newCombatant({ name: c.name, isPC: true, characterId: c.id, hp: c.sheet.hp ?? c.sheet.maxHp ?? 0, maxHp: c.sheet.maxHp ?? 0, ac: c.sheet.ac ?? null, initiativeBonus: c.sheet.initiativeBonus ?? 0 })),
      ],
    });
  };
  const add = async (a: NewCombatant) => {
    const n = a.count;
    const fromBook = a.picked?.from === 'book' ? a.picked.id : null;
    const fromRecord = a.picked?.from === 'record' ? a.picked.id : null;
    // Its stat block says what it's worth and what it has that runs out (legendary actions, a breath to recharge).
    const blockId = fromBook || fromRecord;
    const block = blockId ? await api.get<(Parameters<typeof countersFrom>[0] & { name?: string; xp?: number; baseBlock?: Parameters<typeof countersFrom>[0] & { xp?: number } }) | null>(`/api/statblocks/${encodeURIComponent(blockId)}`).catch(() => null) : null;
    const from = block?.name ? (block.baseBlock ?? block) : null;
    const counters = from ? countersFrom(from) : [];
    // Creatures added together roll initiative once.
    const group = n > 1 ? Math.random().toString(36).slice(2, 8) : null;
    const extra = Array.from({ length: n }, (_, i) =>
      newCombatant({
        name: n > 1 ? `${a.name} ${i + 1}` : a.name,
        entityId: fromRecord,
        statblockId: fromBook,
        initiative: a.init ? Number(a.init) : null,
        initiativeBonus: a.bonus,
        hp: Number(a.hp) || 0,
        maxHp: Number(a.hp) || 0,
        ac: a.ac ? Number(a.ac) : null,
        group,
        xp: from?.xp ?? null,
        ...(counters.length ? { counters: counters.map((k) => ({ ...k })) } : {}),
      }),
    );
    // Added while the stat block was being read: worked out from the fight as it is now.
    saveLater((cur) => {
      if (!(cur.round > 0 && cur.status !== 'finished')) return { combatants: [...cur.combatants, ...extra] };
      // Reinforcements mid-fight: roll their initiative now if none was given and put them in order, the turn staying where it is.
      const s = sortKeepingTurn([...cur.combatants, ...rollInitiatives(extra)], cur.combatants[cur.turn_index]?.id, cur.turn_index);
      return { combatants: s.combatants, turn_index: s.turnIndex };
    });
  };
  const sort = () => {
    const s = sortKeepingTurn(list, active?.id, enc.turn_index);
    save({ combatants: s.combatants, turn_index: s.turnIndex });
  };
  const rollMissing = async () => {
    // A player who rolled Initiative from their sheet in the last quarter of an hour keeps that roll.
    const given: Record<string, number> = {};
    if (campaignId && list.some((c) => c.characterId && c.initiative == null)) {
      const rolls = await api.get<{ character_id: number | null; label: string; total: number; created_at: string }[]>(`/api/campaigns/${campaignId}/rolls`).catch(() => []);
      for (const c of list)
        if (c.characterId && c.initiative == null) {
          const r = rolls.find((x) => x.character_id === c.characterId && x.label === 'Initiative' && Date.now() - Date.parse(x.created_at) < 15 * 60 * 1000);
          if (r) given[c.id] = r.total;
        }
    }
    // The turn stays with whoever had it, wherever the new rolls put them (live-6).
    saveLater((cur) => {
      const now = cur.round > 0 && cur.status !== 'finished' ? cur.combatants[cur.turn_index]?.id : undefined;
      const s = sortKeepingTurn(rollInitiatives(cur.combatants, given), now, cur.turn_index);
      return { combatants: s.combatants, turn_index: s.turnIndex };
    });
  };
  /** Next turn; from a fight not started (or finished: Run it again), round 1 in initiative order. */
  const next = () => {
    const from = fighting ? { round: enc.round, turnIndex: enc.turn_index } : { round: 0, turnIndex: 0 };
    const sorted = fighting ? list : sortByInitiative(list);
    const s = nextTurn(sorted, from);
    if (s.round !== from.round) onLog?.(`Round ${s.round} begins in ${enc.title}.`);
    // The turn starting: effects that end now come off, each-turn uses come back, and a spent recharge asks for its roll.
    const started = startTurn(sorted, s);
    if (started.notes.length) setAlert(started.notes.join('\n'));
    followTurn.current = true;
    save({ combatants: started.list, round: s.round, turn_index: s.turnIndex, status: 'running' });
  };
  const prev = () => {
    if (!fighting) return;
    const s = previousTurn(list, { round: enc.round, turnIndex: enc.turn_index });
    followTurn.current = true;
    save({ round: s.round, turn_index: s.turnIndex });
  };
  keys.current = fighting ? { next, prev } : null;
  const hit = (c: Combatant, sign: 1 | -1, amt: number) => {
    if (!amt) return;
    if (sign === 1) {
      const out = applyDamage(c, amt);
      setC(c.id, () => out.combatant);
      toSheet(out.combatant);
      if (out.concentrationDC) setAlert(`${c.name} takes ${amt} damage while concentrating on ${c.concentration}: Constitution save DC ${out.concentrationDC}.`);
    } else {
      const healed = applyHealing(c, amt);
      setC(c.id, () => healed);
      toSheet(healed);
    }
  };
  /** End combat at once, keeping the round count; the notice's Undo takes the fight up where it was (live-9). */
  const endCombat = () => {
    const was = { round: enc.round, turn_index: enc.turn_index, status: enc.status };
    const rounds = `${enc.round} round${enc.round === 1 ? '' : 's'}`;
    onLog?.(`${enc.title} ended after ${rounds}.`);
    const xp = defeatedXp(list);
    const to = list.filter((c) => c.isPC && c.characterId).map((c) => c.characterId!);
    setSpoils(xp > 0 ? { xp, to } : null);
    save({ status: 'finished' });
    toast(`${enc.title} ended after ${rounds}.`, undefined, {
      label: 'Undo',
      run: () => {
        if (!saveLater(() => was)) return;
        setSpoils(null);
        onLog?.(`${enc.title} goes on, in round ${was.round}.`);
      },
    });
  };
  /** Take a combatant out at once; the notice's Undo puts it back where it was, hit points and conditions and all. */
  const remove = (c: Combatant) => {
    const at = list.findIndex((x) => x.id === c.id);
    const rest = list.filter((x) => x.id !== c.id);
    // The turn stays with whoever has it; if it was the one taken out, it passes to the next in the order.
    const turnIndex = !fighting ? enc.turn_index : at < enc.turn_index ? enc.turn_index - 1 : Math.min(enc.turn_index, Math.max(0, rest.length - 1));
    save({ combatants: rest, turn_index: turnIndex });
    toast(`${c.name} taken out of the fight.`, undefined, {
      label: 'Undo',
      run: () =>
        void saveLater((cur) => {
          if (cur.combatants.some((x) => x.id === c.id)) return {};
          const now = cur.combatants[cur.turn_index]?.id;
          const back = [...cur.combatants];
          back.splice(Math.min(at, back.length), 0, c);
          const wasTurn = fighting && active?.id === c.id && cur.round > 0;
          return { combatants: back, turn_index: wasTurn ? Math.min(at, back.length - 1) : Math.max(0, back.findIndex((x) => x.id === now)) };
        }),
    });
  };
  const awardSpoils = async () => {
    if (!spoils || !campaignId) return;
    try {
      await api.post(`/api/campaigns/${campaignId}/awards`, { kind: 'xp', total: spoils.xp, character_ids: spoils.to, session_id: enc.session_id ?? liveSession ?? null, reason: enc.title });
      toast(`${Math.floor(spoils.xp / spoils.to.length).toLocaleString()} XP each to ${spoils.to.length} of the party`, 'ok');
      setSpoils(null);
    } catch (x) {
      toast((x as Error).message, 'danger');
    }
  };
  const toAdd = () => {
    const box = addBox.current;
    if (!box) return;
    box.scrollIntoView({ block: 'center' });
    box.focus({ preventScroll: true });
  };
  const toggleRow = (id: string) =>
    setOpened((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  // Touch-sized controls (40px): the tracker is used on tablets at the table.
  const tap = 'h-10 min-w-10 justify-center';
  const cell = 'input num h-10 px-1 text-center';
  return (
    <div className="space-y-3">
      {!compact && (
        <div className="flex flex-wrap items-center gap-2">
          <input className="input h-10 max-w-xs font-display" value={enc.title} onChange={(e) => save({ title: e.target.value })} aria-label="Encounter name" />
          <div className="w-64" title="Where it happens: it marks the world map, and leads to the place's battle map">
            <EntityPicker value={enc.location_id ?? null} types={PLACE_TYPES} placeholder="Where is the fight? (marks the world map)" onChange={(id) => save({ location_id: id })} />
          </div>
          {enc.location_id && <FightPlace placeId={enc.location_id} />}
        </div>
      )}
      {/* On the live page: where the fight is, as a link to the place and its battle map (planhand-4). */}
      {compact && enc.location_id && <FightPlace placeId={enc.location_id} named />}
      {/* The turn bar: stays at the top while the fight is scrolled. Where the fight is, the turn keys, then the rest;
          End combat on its own at the far end. */}
      <div className={`sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-line/70 py-2 ${compact ? '-mx-3 bg-panel px-3 sm:-mx-4 sm:px-4' : 'bg-bg'}`} data-testid="turn-bar">
        <div className={`flex h-10 items-center gap-2 rounded-md border px-3 ${fighting ? 'border-gold/60 bg-gold/10' : 'border-line bg-raised'}`} aria-live="polite">
          <span className={`num text-sm font-semibold whitespace-nowrap ${fighting ? 'text-gold' : 'text-dim'}`}>
            {fighting ? `Round ${enc.round}` : finished ? `Finished after ${enc.round} round${enc.round === 1 ? '' : 's'}` : 'Not started'}
          </span>
          {active && <span className="max-w-40 truncate text-sm text-ink">· {active.name}</span>}
        </div>
        {fighting && (
          <button className={`btn ${tap}`} onClick={prev} aria-label="Previous turn" aria-keyshortcuts="Shift+N" title="Previous turn (Shift+N)">
            <ChevronLeft size={16} />
          </button>
        )}
        <button className={`btn-primary ${tap}`} onClick={next} aria-keyshortcuts={fighting ? 'N' : undefined} title={fighting ? 'Next turn (N)' : undefined}>
          {fighting ? 'Next turn' : finished ? 'Run it again' : 'Start combat'} <ChevronRight size={16} />
          {fighting && (
            <kbd className="ml-0.5 hidden rounded-sm border border-current/40 px-1 text-[10px] font-sans opacity-80 sm:inline" aria-hidden>
              N
            </kbd>
          )}
        </button>
        <span className="mx-0.5 hidden h-6 border-l border-line sm:block" aria-hidden />
        <button className={`btn ${tap}`} onClick={() => void rollMissing()} title="Roll d20 + bonus for anyone without initiative: a group rolls once, and a player who rolled from their sheet keeps that roll">
          <Dice5 size={14} /> Roll missing
        </button>
        <button className={`btn ${tap}`} onClick={sort} title="Sort by initiative">
          <ArrowDownWideNarrow size={14} /> Sort
        </button>
        {party && party.length > 0 && (
          <button className={`btn ${tap}`} onClick={addPCs}>
            <Users size={14} /> Add party
          </button>
        )}
        <button className={`btn ${tap}`} onClick={toAdd} title="Go to the box for adding a creature or person">
          <Plus size={14} /> Add creature
        </button>
        <span className="ml-auto flex items-center gap-2">
          <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
          {fighting && (
            <button className={`btn ${tap}`} onClick={endCombat} title="End the fight (Undo on the notice takes it back)">
              <Square size={13} /> End combat
            </button>
          )}
        </span>
      </div>
      {alert && (
        <div className="panel border-warn/60 bg-warn/10 p-2 text-sm flex items-center gap-2" role="alert">
          <Brain size={14} className="text-warn shrink-0" /> <span className="whitespace-pre-line">{alert}</span>
          <button className={`btn-ghost ml-auto ${tap}`} onClick={() => setAlert(null)}>
            Dismiss
          </button>
        </div>
      )}
      {lastRoll && (
        <div className="panel flex flex-wrap items-center gap-2 p-2 text-sm" aria-live="polite" data-testid="tracker-roll">
          <Dice5 size={14} className="shrink-0 text-gold" />
          <span className="min-w-0">
            {lastRoll.label}: <b className="num text-lg text-gold">{lastRoll.total}</b> <span className="num text-xs text-dim">{lastRoll.detail}</span>
          </span>
          <span className="ml-auto flex items-center gap-1 text-xs text-dim">
            {lastRoll.id && lastRoll.hidden ? (
              <button className="btn-ghost text-xs" onClick={() => void showRoll()} title="Only you see this roll. Show it to the table.">
                <EyeOff size={12} /> Show the table
              </button>
            ) : lastRoll.id ? (
              'The table sees it'
            ) : null}
            <button className="btn-ghost" onClick={() => setLastRoll(null)} aria-label="Put the roll away">
              <X size={14} />
            </button>
          </span>
        </div>
      )}
      {spoils && (
        <div className="panel flex flex-wrap items-center gap-2 border-gold/50 bg-gold/10 p-2 text-sm" data-testid="tracker-spoils">
          <Award size={14} className="shrink-0 text-gold" />
          <span>
            The defeated were worth <b className="num">{spoils.xp.toLocaleString()} XP</b>
            {byMilestones ? (
              '. This campaign levels by milestones.'
            ) : (
              <>
                {spoils.to.length > 0 && <> ({Math.floor(spoils.xp / spoils.to.length).toLocaleString()} each for {spoils.to.length} of the party)</>}.
              </>
            )}
          </span>
          <span className="ml-auto flex gap-1">
            {campaignId && !byMilestones && spoils.to.length > 0 && (
              <button className="btn-primary text-xs" onClick={() => void awardSpoils()}>
                Award it
              </button>
            )}
            <button className="btn-ghost text-xs" onClick={() => setSpoils(null)}>
              Not now
            </button>
          </span>
        </div>
      )}
      {/* The turn order: one line per combatant (initiative, name, AC, HP), what you read at a glance. The second line,
          what you change (damage and healing, conditions, concentration, its stat block), opens for the one whose turn
          it is and for a row opened by hand (live-3, jobs-17). */}
      <div ref={rowsBox} className="panel" role="list" aria-label="Turn order">
        <div className={`${ROW} hidden! sm:grid! px-3 py-1.5 border-b border-line text-[11px] uppercase tracking-wider text-dim`} aria-hidden>
          <span className="text-center">Init</span>
          <span>Combatant</span>
          <span className="text-center">AC</span>
          <span>HP</span>
          <span />
        </div>
        {list.map((c, i) => {
          const isTurn = fighting && i === enc.turn_index;
          const open = isTurn || opened.has(c.id);
          const block = c.statblockId || c.entityId;
          const rowActions = (
            <div className="flex items-center justify-end gap-0.5">
              <button className={`btn-ghost ${tap} ${c.defeated ? 'text-danger' : ''}`} title={c.defeated ? 'Restore' : 'Mark defeated'} aria-label={c.defeated ? `Restore ${c.name}` : `Mark ${c.name} defeated`} aria-pressed={!!c.defeated} onClick={() => setC(c.id, (x) => ({ ...x, defeated: !x.defeated }))}>
                <Skull size={15} />
              </button>
              <button className={`btn-ghost ${tap}`} title={c.hidden ? 'Hidden from players' : 'Visible to players'} aria-label={c.hidden ? `Show ${c.name} to players` : `Hide ${c.name} from players`} aria-pressed={!!c.hidden} onClick={() => setC(c.id, (x) => ({ ...x, hidden: !x.hidden }))}>
                {c.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button className={`btn-ghost ${tap} hover:text-danger`} onClick={() => remove(c)} aria-label={`Remove ${c.name}`} title={`Remove ${c.name} (Undo on the notice puts it back)`}>
                <Trash2 size={15} />
              </button>
            </div>
          );
          return (
            <div
              key={c.id}
              role="listitem"
              aria-current={isTurn ? 'true' : undefined}
              data-testid="combatant-row"
              className={`scroll-mt-20 scroll-mb-4 border-b border-line/60 last:border-b-0 px-3 pt-1 pb-2 ${open ? 'space-y-3' : ''} ${isTurn ? 'bg-gold/10 shadow-[inset_3px_0_0_rgb(var(--gold))]' : ''} ${c.defeated ? 'opacity-50' : ''}`}
              onClick={(e) => {
                // A click on the row itself (not on a box or a button in it) opens or folds it.
                if (isTurn || (e.target as HTMLElement).closest('input, button, select, a, textarea, [role="note"]')) return;
                toggleRow(c.id);
              }}
            >
              <div className={ROW}>
                <input
                  className={`${cell} ${isTurn ? 'border-gold/70 text-gold font-semibold' : ''}`}
                  inputMode="numeric"
                  value={c.initiative ?? ''}
                  onChange={(e) => setC(c.id, (x) => ({ ...x, initiative: e.target.value === '' ? null : Number(e.target.value) }))}
                  aria-label={`${c.name} initiative`}
                />
                <div className={NAME_CELL}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      className={`btn-ghost -ml-1 h-8 w-7 shrink-0 justify-center px-0 ${isTurn ? 'invisible' : ''}`}
                      aria-expanded={open}
                      aria-label={open ? `Fold ${c.name}` : `Open ${c.name}: damage, conditions, concentration`}
                      title={open ? 'Fold the row' : 'Open the row: damage, conditions, concentration'}
                      tabIndex={isTurn ? -1 : 0}
                      onClick={() => toggleRow(c.id)}
                    >
                      <ChevronRight size={14} className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-90' : ''}`} />
                    </button>
                    {c.isPC ? <Shield size={13} className="text-arcane shrink-0" aria-label="Player character" /> : <Sword size={13} className="text-dim shrink-0" aria-label="Opponent" />}
                    <input className="min-w-12 flex-1 bg-transparent outline-hidden font-medium truncate focus-visible:underline" value={c.name} onChange={(e) => setC(c.id, (x) => ({ ...x, name: e.target.value }))} aria-label="Name" />
                    {c.concentration && <Badge tone="arcane" className="shrink-0" title={`Concentrating on ${c.concentration}`}>Conc.</Badge>}
                    {!open && c.conditions.length > 0 && (
                      <span className="flex min-w-0 shrink items-center gap-1 overflow-hidden text-[11px] text-danger" title={c.conditions.join(', ')}>
                        {c.conditions.map((k) => (
                          <span key={k} className="chip shrink-0 border-danger/60 bg-danger/10 px-1.5 py-0">
                            {k}
                          </span>
                        ))}
                      </span>
                    )}
                    {!open && (c.effects?.length ?? 0) > 0 && (
                      <span className="shrink-0 text-[11px] text-arcane" title={(c.effects ?? []).map((e) => e.name).join(', ')}>
                        <Hourglass size={11} className="inline" /> {c.effects!.length}
                      </span>
                    )}
                  </div>
                </div>
                <input className={cell} inputMode="numeric" value={c.ac ?? ''} onChange={(e) => setC(c.id, (x) => ({ ...x, ac: e.target.value === '' ? null : Number(e.target.value) }))} aria-label="AC" />
                <div className="relative min-w-0">
                  <div className="flex items-center gap-1 text-dim">
                    <input
                      className={`${cell} w-full min-w-0`}
                      inputMode="numeric"
                      value={c.hp}
                      onChange={(e) => setC(c.id, (x) => ({ ...x, hp: Number(e.target.value) || 0 }))}
                      onBlur={() => toSheet(c)}
                      aria-label="HP"
                      title={c.characterId ? 'These are the hit points on the character’s sheet' : undefined}
                    />
                    /
                    <input className={`${cell} w-full min-w-0`} inputMode="numeric" value={c.maxHp} onChange={(e) => setC(c.id, (x) => ({ ...x, maxHp: Number(e.target.value) || 0 }))} aria-label="Max HP" />
                  </div>
                  <HpBar hp={c.hp} max={c.maxHp} temp={c.tempHp} className="absolute inset-x-0 top-full mt-0.5" />
                </div>
                <div className="hidden sm:block">{rowActions}</div>
              </div>
              {open && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="[&_.btn]:h-10 [&_.btn]:min-w-10 [&_.btn]:justify-center [&_.input]:h-10">
                    <HpStepper
                      words="hidden md:inline"
                      onDamage={(n) => hit(c, 1, n)}
                      onHeal={(n) => hit(c, -1, n)}
                      onTemp={(n) => {
                        setC(c.id, (x) => ({ ...x, tempHp: n }));
                        toSheet({ ...c, tempHp: n });
                      }}
                    />
                  </div>
                  <div className="min-w-0 [&_.chip]:min-h-8 [&_select]:h-10">
                    <ConditionChips value={c.conditions} options={CONDITIONS_2024} onChange={(next) => setC(c.id, (x) => ({ ...x, conditions: next }))} />
                  </div>
                  <input className="input h-10 w-28 min-w-28 flex-1 text-xs" placeholder="Concentration" value={c.concentration ?? ''} onChange={(e) => setC(c.id, (x) => ({ ...x, concentration: e.target.value || null }))} aria-label="Concentration" />
                  <div className="flex items-center gap-0.5">
                    {block && (
                      <button className={`btn-ghost ${tap} ${openBlock === c.id ? 'text-gold' : ''}`} onClick={() => setOpenBlock(openBlock === c.id ? null : c.id)} aria-expanded={openBlock === c.id} aria-label={openBlock === c.id ? 'Hide stat block' : 'Stat block'} title={openBlock === c.id ? 'Hide its stat block' : 'Show its stat block here'}>
                        <BookOpen size={15} />
                      </button>
                    )}
                    {block && peek && (
                      <button className={`btn-ghost ${tap}`} onClick={() => peek.pin({ id: block, name: c.name.replace(/\s+\d+$/, '') })} aria-label={`Pin ${c.name}'s stat block`} title="Pin its stat block in the inspector until the session ends">
                        <Pin size={15} />
                      </button>
                    )}
                    <div className="sm:hidden">{rowActions}</div>
                  </div>
                </div>
              )}
              {open && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {c.entityId && <EntityLink id={c.entityId} className="text-xs shrink-0 max-w-[40%] truncate" />}
                  {!c.isPC && (
                    <input
                      className="input h-8 w-40 text-xs"
                      placeholder="Players see it as…"
                      title="The name players see on their phones. Leave blank to show its name."
                      aria-label={`The name players see for ${c.name}`}
                      value={c.playerName ?? ''}
                      onChange={(e) => setC(c.id, (x) => ({ ...x, playerName: e.target.value }))}
                    />
                  )}
                  {(c.effects ?? []).map((e) => (
                    <span key={e.id} className="chip gap-1" title={`Ends at the start of ${list.find((x) => x.id === e.anchor)?.name ?? 'the'} turn in round ${e.endRound}`}>
                      <Hourglass size={11} className="text-arcane underline" /> {e.name} <span className="num text-dim">{effectRoundsLeft(e, turn)}</span>
                      <button className="-mr-1 rounded-sm px-0.5 hover:text-danger" aria-label={`End ${e.name} on ${c.name}`} onClick={() => setC(c.id, (x) => ({ ...x, effects: (x.effects ?? []).filter((y) => y.id !== e.id) }))}>
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                  {(c.counters ?? []).map((k) => (
                    <span key={k.name} className={`chip gap-1 ${k.used >= k.max ? 'opacity-60' : ''}`} title={k.eachTurn ? 'Back at the start of its turn' : k.recharge ? `Back on a d6 roll of ${k.recharge} or more, at the start of its turn` : 'Does not come back in the fight'}>
                      {k.name}{' '}
                      <span className="num">
                        {k.max - k.used}/{k.max}
                      </span>
                      <button className="rounded-sm px-0.5 hover:text-gold disabled:opacity-40" aria-label={`Use ${k.name} (${c.name})`} disabled={k.used >= k.max} onClick={() => setCounter(c, k.name, (x) => ({ ...x, used: Math.min(x.max, x.used + 1) }))}>
                        <Minus size={11} />
                      </button>
                      {k.recharge && k.used >= k.max ? (
                        <button className="rounded-sm px-0.5 text-gold hover:bg-gold/15" aria-label={`Roll to recharge ${k.name} (${c.name})`} title={`Roll a d6: ${k.recharge} or more brings it back`} onClick={() => void recharge(c, k)}>
                          <Dice5 size={12} />
                        </button>
                      ) : (
                        <button className="rounded-sm px-0.5 hover:text-gold disabled:opacity-40" aria-label={`Give back ${k.name} (${c.name})`} disabled={!k.used} onClick={() => setCounter(c, k.name, (x) => ({ ...x, used: Math.max(0, x.used - 1) }))}>
                          <Plus size={11} />
                        </button>
                      )}
                    </span>
                  ))}
                  <EffectAdder onAdd={(name, rounds) => setC(c.id, (x) => addEffect(x, name, rounds, turn, list))} who={c.name} />
                </div>
              )}
              {openBlock === c.id && block && open && (
                <div className="rounded-md border border-line p-3">
                  <StatBlockById id={block} onRoll={(label, expression) => void rollFor(c, label, expression)} />
                </div>
              )}
            </div>
          );
        })}
        {!list.length && (
          <Empty compact title="No combatants yet.">
            Add them below, or add the party.
          </Empty>
        )}
      </div>
      <AddCombatant boxRef={addBox} onAdd={add} />
      {!compact && (
        <Field label="Encounter notes">
          <AutoTextarea minRows={3} value={enc.notes} onChange={(e) => save({ notes: e.target.value })} />
        </Field>
      )}
    </div>
  );
}

export function TrackerPage() {
  const { encounterId } = useParams();
  if (encounterId === 'quick') return <QuickTracker />;
  if (encounterId) return <OneEncounter key={encounterId} id={Number(encounterId)} />;
  // The same list as Campaign → Encounters (1.1.19, nav-10, layout-5).
  return <EncounterList from="live" />;
}

/** One encounter in the tracker, with a way back to where it was opened from and to its session's prep (campaign-2). */
function OneEncounter({ id }: { id: number }) {
  const [params] = useSearchParams();
  const fromCampaign = params.get('from') === 'campaign';
  const { data: enc } = useApi<Encounter>(`/api/encounters/${id}`);
  const { data: session } = useApi<{ id: number; number: number }>(enc?.session_id ? `/api/sessions/${enc.session_id}` : null);
  return (
    <div className="space-y-3">
      <PageHeader
        title="Encounter Tracker"
        actions={
          <>
            {session && (
              <Link className="btn" to={`/session/${session.id}`}>
                <ChevronLeft size={14} /> Back to Session {session.number} prep
              </Link>
            )}
            {fromCampaign ? (
              <Link className="btn" to="/campaign/encounters">
                Back to Encounters
              </Link>
            ) : (
              <Link className="btn" to="/tracker">
                All encounters
              </Link>
            )}
          </>
        }
      />
      <EncounterTracker encounterId={id} />
    </div>
  );
}

/**
 * The sidebar's "Quick initiative" (live-17, nav-10): the campaign's one quick fight, found or made by the server in one
 * call, shown here under its own heading with "Clear all" to start the next one empty.
 */
function QuickTracker() {
  const { activeCampaignId } = useAppState();
  const [id, setId] = useState<number | null>(null);
  const [problem, setProblem] = useState<Error | null>(null);
  // Cleared: the tracker is opened afresh on the emptied fight.
  const [cleared, setCleared] = useState(0);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    setId(null);
    setProblem(null);
    if (!activeCampaignId) return;
    let live = true;
    api
      .post<Encounter>('/api/encounters/quick', { campaign_id: activeCampaignId })
      .then((e) => live && setId(e.id))
      .catch((x: Error) => live && setProblem(x));
    return () => {
      live = false;
    };
  }, [activeCampaignId, tries]);
  const clear = async () => {
    if (!id) return;
    if (!(await ask({ body: 'Clear everyone out of the quick fight and start again at round 0?', danger: true, confirmLabel: 'Clear all' }))) return;
    try {
      await api.patch(`/api/encounters/${id}`, { combatants: [], round: 0, turn_index: 0, status: 'prepared' });
      setCleared((n) => n + 1);
    } catch (x) {
      toast(`Couldn't clear it: ${(x as Error).message}`, 'danger');
    }
  };
  return (
    <div className="space-y-3">
      <PageHeader
        title="Quick initiative"
        subtitle="A fight with no preparation. It stays here until you clear it."
        actions={
          <>
            {id && (
              <button className="btn" onClick={() => void clear()}>
                <Trash2 size={14} /> Clear all
              </button>
            )}
            <Link className="btn" to="/tracker">
              All encounters
            </Link>
          </>
        }
      />
      {!activeCampaignId ? (
        <Empty title="No active campaign">
          <Link to="/campaigns" className="text-arcane underline">
            Create or choose a campaign
          </Link>{' '}
          first: the quick fight belongs to a campaign.
        </Empty>
      ) : problem ? (
        <LoadProblem error={problem} retry={() => setTries((n) => n + 1)} what="quick fight" />
      ) : id ? (
        <EncounterTracker key={`${id}-${cleared}`} encounterId={id} />
      ) : (
        <Loading />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Dice
function DiceRoller({ compact = false }: { compact?: boolean }) {
  const [expr, setExpr] = useState('1d20');
  const [results, setResults] = useState<DiceResult[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const roll = async (e: string) => {
    try {
      const r = await api.post<DiceResult>('/api/dice/roll', { expression: e });
      setResults((rs) => [r, ...rs].slice(0, 30));
      setErr(null);
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className="input font-mono" value={expr} onChange={(e) => setExpr(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && roll(expr)} aria-label="Dice expression" />
        <button className="btn-primary" onClick={() => roll(expr)}>
          <Dice5 size={14} /> Roll
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100', '1d20 adv', '1d20 dis', '4d6kh3', '2d6'].map((d) => (
          <button key={d} className="btn px-2 py-0.5 text-xs" onClick={() => roll(d)}>
            {d}
          </button>
        ))}
      </div>
      {err && <div className="text-xs text-danger">{err}</div>}
      <ul className={`space-y-1 ${compact ? 'max-h-40' : 'max-h-[50vh]'} overflow-auto`}>
        {results.map((r, i) => (
          <li key={i} className={`flex items-baseline gap-2 ${i === 0 ? 'text-ink' : 'text-dim'}`}>
            <span className={`font-display ${i === 0 ? 'text-2xl text-gold' : 'text-base'}`}>{r.total}</span>
            <span className="text-xs font-mono">
              {r.expression}: {r.detail}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The dice: with a campaign open, the table's roll log (players' rolls, and the GM's own behind the screen). */
function Dice({ compact = false }: { compact?: boolean }) {
  const { activeCampaignId } = useAppState();
  return activeCampaignId ? <TableRolls campaignId={activeCampaignId} compact={compact} /> : <DiceRoller compact={compact} />;
}

export function DicePage() {
  return (
    <div className="max-w-xl">
      <PageHeader title="Dice Roller" subtitle="Supports NdM±K, adv/dis on d20, keep/drop (kh, kl, dh, dl) and d%. With a campaign open, your players' rolls show here too." />
      <Card>
        <Dice />
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Conditions
export function ConditionsPage() {
  const { data } = useApi<EntitySummary[]>('/api/entities?type=rule,system');
  const { hash } = useLocation();
  // Come from search (/conditions#prone): that card is brought into view and marked.
  const asked = decodeURIComponent(hash.slice(1)).toLowerCase();
  useEffect(() => {
    if (!asked) return;
    // After the layout's own move to the top of a new page.
    const t = setTimeout(() => document.getElementById(`condition-${asked}`)?.scrollIntoView({ block: 'center' }), 50);
    return () => clearTimeout(t);
  }, [asked]);
  return (
    <div className="space-y-4">
      <PageHeader title="Conditions" subtitle="What each of the fifteen conditions does, in short. The same text opens from a condition on a combatant in the tracker." note={CONDITIONS_SOURCE} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CONDITION_RULES.map((c) => (
          <section key={c.name} id={`condition-${conditionAnchor(c.name)}`} aria-labelledby={`condition-${conditionAnchor(c.name)}-name`} className={`panel scroll-mt-4 p-3 ${asked === conditionAnchor(c.name) ? 'border-gold ring-1 ring-gold/60' : ''}`}>
            <h2 id={`condition-${conditionAnchor(c.name)}-name`} className="font-display text-gold">
              {c.name}
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm">
              {c.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-xs text-dim">
        This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at
        https://creativecommons.org/licenses/by/4.0/legalcode. The summaries here are short paraphrases, not the full text.
      </p>
      {data && data.length > 0 && (
        <Card title="Conditions and rules of your own world">
          <ul className="text-sm grid sm:grid-cols-2 gap-1">
            {data.map((r) => (
              <li key={r.id}>
                <EntityLink id={r.id}>{r.name}</EntityLink> <CanonFlags status={r.canon_status} flags={r.canon_flags} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Rules reference
export function RulesPage() {
  const { data } = useApi<EntitySummary[]>('/api/entities?type=rule,system,magic_system');
  const [mech, setMech] = useState('');
  const mechanics = useModules();
  const rows = (data ?? []).filter((r) => !mech || r.canon_flags.includes(mech) || (mech === 'UNVERIFIED' && !r.canon_flags.some((f) => ['OFFICIAL', 'HOMEBREW'].includes(f))));
  return (
    <div className="space-y-4">
      <PageHeader
        title="Rules Reference"
        subtitle={!mechanics.has('quick-reference') ? "Your world's own rules." : 'Setting rules: Shards, Thinning and Unmaking, glyph-work, vault keys and more.'} note="As imported. Official, homebrew and unverified mechanics are labelled. No rulebook is bundled."
        actions={
          <Link className="btn-primary" to="/new?type=rule">
            <Plus size={14} /> New rule entry
          </Link>
        }
      />
      <Segmented size="sm" label="Mechanics" value={mech} onChange={setMech} options={['', 'OFFICIAL', 'HOMEBREW', 'OUTSIDE 2024 CORE', 'UNVERIFIED'].map((m) => ({ value: m, label: m || 'All' }))} />
      <div className="grid gap-2 md:grid-cols-2">
        {rows.map((r) => (
          <Link key={r.id} to={`/e/${r.id}`} className="panel p-3 hover:border-gold/60">
            <div className="flex justify-between gap-2">
              <span className="text-ink">{r.name}</span>
              <Dev>
                <span className="text-xs text-dim">{r.id}</span>
              </Dev>
            </div>
            <CanonFlags status={r.canon_status} flags={r.canon_flags} />
          </Link>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ NPC quick reference
/** An NPC's card for play. With `onUnpin`, an × at its top right takes it off NPC Quick Reference (characters-13). */
export function NpcCard({ id, onUnpin }: { id: string; onUnpin?: () => void }) {
  const realms = useRealms();
  const cleanerFor = useCleaners();
  const { activeCampaignId } = useAppState();
  const { data } = useApi<{ entity: Entity }>(`/api/entities/${encodeURIComponent(id)}`);
  const isProfiled = data ? profileKindFor(data.entity.type) !== null : false;
  const { data: profile } = useApi<ProfileResponse>(isProfiled ? `/api/profiles/${encodeURIComponent(id)}${activeCampaignId ? `?campaign=${activeCampaignId}` : ''}` : null);
  if (!data)
    return (
      <Card>
        <Loading inline />
      </Card>
    );
  const e = data.entity;
  const portrait = profile?.world.portrait as string | undefined;
  const keys =
    profile?.kind === 'faction'
      ? ['attitude', 'goals', 'currentPlans', 'leaders', 'headquarters', 'secrets']
      : ['pronouns', 'role', 'voice', 'attitude', 'status', 'goals', 'pressures', 'promises', 'debts', 'lastEncountered', 'secrets'];
  return (
    <Card className="text-sm space-y-1.5">
      <div className="flex gap-3 items-start">
        {portrait && <img src={`/api/uploads/${portrait}`} alt="" className="w-14 h-14 rounded-sm object-cover border border-line" />}
        <div className="flex-1 min-w-0">
          <Link to={`/e/${e.id}`} className="font-display text-gold text-base">
            {e.name}
          </Link>
          <div className="text-[11px] text-dim">
            {realms.name(e.realm)}
            <Dev> · {e.id}</Dev>
          </div>
        </div>
        {onUnpin && (
          <button type="button" className="btn-ghost -mr-1 -mt-1 min-w-6 min-h-6 px-1" onClick={onUnpin} aria-label={`Unpin ${e.name}`} title="Unpin">
            <X size={14} />
          </button>
        )}
      </div>
      {profile ? (
        <>
          <ProfileSummary p={profile} keys={keys} entityId={e.id} />
          {profile.lastLogged && (
            <div className="text-[11px] text-dim">
              Last in log: session {profile.lastLogged.session_number}, “{profile.lastLogged.text.slice(0, 80)}”
            </div>
          )}
        </>
      ) : (
        <Markdown text={displaySections(e.body, false, cleanerFor(e.pack_id)).find((s) => s.content && !s.secret)?.content.slice(0, 300) ?? ''} className="prose-lore text-[14px]" />
      )}
      {e.notes && <div className="text-xs text-dim italic line-clamp-3">{e.notes}</div>}
    </Card>
  );
}

/** The NPCs pinned on NPC Quick Reference, kept for each campaign on this device (1.1.20, live-13). */
const npcPinsKey = (campaignId: number | null) => `wk.npc-ref.${campaignId ?? 'none'}`;
function readNpcPins(campaignId: number | null): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(npcPinsKey(campaignId)) ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function writeNpcPins(campaignId: number | null, ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(npcPinsKey(campaignId), JSON.stringify(ids));
    else localStorage.removeItem(npcPinsKey(campaignId));
  } catch {
    /* kept in the address only */
  }
}

export function NpcRefPage() {
  const { activeCampaignId } = useAppState();
  const [sp, setSp] = useSearchParams();
  // The address's pins (?ids=, a link) come first; with none, the ones kept on this device for the campaign.
  const fromAddress = (sp.get('ids') ?? '').split(',').filter(Boolean);
  const [kept, setKept] = useState(() => readNpcPins(activeCampaignId));
  const [keptFor, setKeptFor] = useState(activeCampaignId);
  if (keptFor !== activeCampaignId) {
    setKeptFor(activeCampaignId);
    setKept(readNpcPins(activeCampaignId));
  }
  const pinned = fromAddress.length ? fromAddress : kept;
  const setPins = (ids: string[]) => {
    writeNpcPins(activeCampaignId, ids);
    setKept(ids);
    setSp(ids.length ? { ids: ids.join(',') } : {}, { replace: true });
  };
  const pin = (id: string) => setPins([...new Set([...pinned, id])]);
  const unpin = (id: string) => setPins(pinned.filter((x) => x !== id));
  const { data } = useApi<EntitySummary[]>('/api/entities?type=npc');
  const [q, setQ] = useState('');
  // The pinned ones, then the starred ones, which always show (characters-13); only a pin is taken off here.
  const shown = [...new Set([...pinned, ...(data ?? []).filter((n) => n.favorite).map((n) => n.id)])];
  return (
    <div className="space-y-4">
      <PageHeader title="NPC Quick Reference" subtitle="Pin NPCs here for tonight; they stay pinned for this campaign on this device. NPCs you starred on their record always show." />
      <div className="flex gap-2 max-w-lg">
        <EntityPicker value={null} types={['npc']} placeholder="Pin an NPC…" onChange={(id) => id && pin(id)} />
        {pinned.length > 0 && (
          <button className="btn" onClick={() => setPins([])}>
            Unpin all
          </button>
        )}
      </div>
      {shown.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((id) => (
            <NpcCard key={id} id={id} onUnpin={pinned.includes(id) ? () => unpin(id) : undefined} />
          ))}
        </div>
      ) : (
        <Empty compact title="Pin NPCs above, or star an NPC on its record (the star by its name) to show it here." />
      )}
      <Card>
        <input className="input mb-2 max-w-xs" placeholder="Filter all NPCs…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-1 text-sm">
          {data
            ?.filter((n) => !q || n.name.toLowerCase().includes(q.toLowerCase()))
            .map((n) => (
              <button key={n.id} className="text-left hover:text-gold flex items-center gap-1" onClick={() => pin(n.id)}>
                <Pin size={11} className="text-dim" /> {n.name}
              </button>
            ))}
        </div>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Faction plans
interface Plan {
  id: number;
  campaign_id: number | null;
  faction_id: string;
  title: string;
  goal: string;
  deadline: string;
  progress: number;
  segments: number;
  status: string;
  attitude: string;
  notes: string;
}
export function AgendasPage() {
  const { activeCampaignId } = useAppState();
  const { data, reload } = useApi<Plan[]>(activeCampaignId ? `/api/faction-plans?campaign_id=${activeCampaignId}` : null);
  const { data: factions } = useApi<EntitySummary[]>('/api/entities?type=faction,cult');
  const [faction, setFaction] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const byFaction = useMemo(() => {
    const m = new Map<string, Plan[]>();
    for (const p of data ?? []) m.set(p.faction_id, [...(m.get(p.faction_id) ?? []), p]);
    return [...m.entries()];
  }, [data]);
  if (!activeCampaignId)
    return (
      <div className="space-y-4">
        <Empty title="No active campaign">
          Faction plans are campaign tools. <Link to="/campaigns" className="text-arcane underline">Choose a campaign.</Link>
        </Empty>
        <FactionPagesNote here="agendas" />
      </div>
    );
  return (
    <div className="space-y-4">
      <PageHeader title="Faction Plans" subtitle="Progress tracks for what each faction is pursuing in this campaign." note="They advance only when you advance them; nothing runs automatically and no world reset exists." />
      <FactionPagesNote here="agendas" />
      <Card className="grid gap-2 md:grid-cols-[260px_1fr_auto] items-end">
        <Field label="Faction">
          <EntityPicker value={faction} types={['@group']} onChange={setFaction} />
        </Field>
        <Field label="Plan">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are they trying to do?" />
        </Field>
        <button
          className="btn-primary"
          disabled={!faction || !title.trim()}
          onClick={async () => {
            await api.post('/api/faction-plans', { campaign_id: activeCampaignId, faction_id: faction, title });
            setTitle('');
            void reload();
          }}
        >
          <Plus size={14} /> New plan
        </button>
      </Card>
      <RecentChanges campaignId={activeCampaignId} watch={data} onUndone={() => void reload()} />
      {byFaction.map(([fid, plans]) => (
        <Card key={fid}>
          <EntityLink id={fid} className="font-display text-lg" />
          <div className="grid gap-3 md:grid-cols-2 mt-2">
            {plans.map((p) => (
              <PlanCard key={p.id} p={p} onChange={reload} />
            ))}
          </div>
        </Card>
      ))}
      {data && !data.length && (
        <Empty compact title="No plans yet">
          Factions in the library: <span className="num">{factions?.length ?? 0}</span>.
        </Empty>
      )}
    </div>
  );
}

function PlanCard({ p: init, onChange }: { p: Plan; onChange: () => void }) {
  const [p, setP] = useState(init);
  // The plan as the server last gave it (its progress moves by Advance, not by saving).
  const [base, setBase] = useState(init);
  const auto = useFieldSave<Plan>({ url: (x) => `/api/faction-plans/${x.id}`, fields: ['title', 'goal', 'deadline', 'segments', 'status', 'attitude', 'notes'], base, adopt: (fn) => setP(fn) });
  const set = (q: Partial<Plan>) => {
    const n = { ...p, ...q };
    setP(n);
    auto.schedule(n);
  };
  const advance = async (delta: number) => {
    const reason = await askText({ title: delta > 0 ? 'Why does this plan advance? (recorded in campaign state)' : 'Why does it set back?' });
    if (reason === null) return;
    const r = await api.post<Plan>(`/api/faction-plans/${p.id}/advance`, { delta, reason });
    // The plan as it now stands; with a change of this window's still on its way, only the new progress.
    if (auto.state === 'idle' || auto.state === 'saved') setP(r);
    else setP((cur) => ({ ...cur, progress: r.progress }));
    setBase(r);
    onChange();
  };
  return (
    <div className="border border-line rounded-md p-3 space-y-2">
      <div className="flex gap-2 items-center">
        <input className="input font-medium" value={p.title} onChange={(e) => set({ title: e.target.value })} />
        <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
      </div>
      <div className="flex items-center gap-1">
        {Array.from({ length: p.segments }, (_, i) => (
          <div key={i} className={`h-3 flex-1 rounded-xs ${i < p.progress ? 'bg-gold/80' : 'bg-raised border border-line'}`} />
        ))}
        <span className="text-xs text-dim ml-2 num">
          {p.progress}/{p.segments}
        </span>
      </div>
      <div className="flex gap-1">
        <button className="btn" onClick={() => advance(-1)}>
          −1
        </button>
        <button className="btn-primary" onClick={() => advance(1)}>
          Advance +1
        </button>
        <select className="input w-auto ml-auto" value={p.status} onChange={(e) => set({ status: e.target.value })}>
          {['active', 'paused', 'succeeded', 'failed', 'abandoned'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Deadline">
          <input className="input" value={p.deadline} onChange={(e) => set({ deadline: e.target.value })} />
        </Field>
        <Field label="Segments">
          <input type="number" className="input" value={p.segments} onChange={(e) => set({ segments: Math.max(1, Number(e.target.value) || 1) })} />
        </Field>
        <Field label="Attitude to party">
          <input className="input" value={p.attitude} onChange={(e) => set({ attitude: e.target.value })} />
        </Field>
      </div>
      <Field label="Goal and current plan">
        <AutoTextarea minRows={2} value={p.goal} onChange={(e) => set({ goal: e.target.value })} />
      </Field>
    </div>
  );
}

// ------------------------------------------------------------------ Changes in play (campaign changes + the GM's timeline entries)
export function WorldEventsPage() {
  const { activeCampaignId } = useAppState();
  const { data } = useApi<StateRow[]>(activeCampaignId ? `/api/campaign-state?campaign_id=${activeCampaignId}` : null);
  const { data: tl } = useApi<{ id: number; time_label: string; event: string; origin: string; access: string }[]>('/api/timeline');
  const userRows = (tl ?? []).filter((r) => r.origin === 'user');
  return (
    <div className="space-y-4">
      <PageHeader title="Changes in Play" subtitle="What has changed in the world during this campaign, and events you added to the timeline." />
      <Card flush>
        <DataTable
          rows={data ?? []}
          rowKey={(r) => r.id}
          initialSort={{ key: 'created_at', dir: 'desc' }}
          empty={activeCampaignId ? 'No changes recorded in this campaign.' : 'No active campaign.'}
          columns={[
            { key: 'created_at', label: 'When recorded', className: 'text-xs num', sortValue: (r) => r.created_at, render: (r) => new Date(r.created_at).toLocaleString() },
            { key: 'entity_id', label: 'Record', render: (r) => (r.entity_id ? <EntityLink id={r.entity_id} /> : 'World') },
            {
              key: 'change',
              label: 'Change',
              render: (r) => (
                <>
                  {r.field} → {r.value}
                  {r.note && <div className="text-xs text-dim">{r.note}</div>}
                </>
              ),
            },
            { key: 'status', label: 'Status', sortable: true },
          ]}
        />
      </Card>
      <Card title="Your timeline events">
        {userRows.length ? (
          userRows.map((r) => (
            <div key={r.id} className="text-sm">
              {r.time_label}: <Markdown text={r.event} className="inline [&_p]:inline" />
            </div>
          ))
        ) : (
          <Empty compact title="None. Add events on the World Timeline page." />
        )}
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Random tables
interface RTable {
  id: number;
  name: string;
  die: string;
  entries: { weight: number; text: string }[];
  source: string;
}
export function TablesPage() {
  const { data, reload } = useApi<RTable[]>('/api/random-tables');
  const { activeCampaignId } = useAppState();
  // The tables for where the party is, as the live session's "Tables for here" picks them (plans-14).
  const { data: where } = useApi<{ region: { id: string; name: string } | null; tables: { id: number; name: string }[] }>(activeCampaignId ? `/api/campaigns/${activeCampaignId}/where` : null);
  // A table can be opened directly with ?t=<id> (from session prep, for example).
  const [sel, setSel] = useState<number | null>(() => Number(new URLSearchParams(window.location.search).get('t')) || null);
  const [result, setResult] = useState<string | null>(null);
  const [find, setFind] = useState('');
  const hereIds = useMemo(() => (where?.tables ?? []).map((x) => x.id), [where]);
  const groups = useMemo(() => groupTables(data ?? [], hereIds, find), [data, hereIds, find]);
  const t = data?.find((x) => x.id === sel) ?? data?.find((x) => x.id === hereIds[0]) ?? data?.[0];
  // Which headings are open: the first group, and the one with the table chosen; all of them while a filter is typed.
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const isOpen = (key: string, i: number) => !!find.trim() || (opened[key] ?? (i === 0 || groups[i].rows.some((r) => r.id === t?.id)));
  return (
    <div className="space-y-4">
      <PageHeader
        title="Random Tables"
        subtitle="Pick a table and roll. Edit its entries below." note={data && !data.length ? 'None are pre-filled, so nothing is invented for your world.' : undefined}
        actions={
          <button
            className="btn-primary"
            onClick={async () => {
              const r = await api.post<RTable>('/api/random-tables', { name: 'New table', source: 'DM' });
              await reload();
              setSel(r.id);
            }}
          >
            <Plus size={14} /> New table
          </button>
        }
      />
      {!data ? (
        <Loading />
      ) : !data.length ? (
        <Empty title="No tables yet" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Card flush className="p-2 space-y-1 self-start">
            <input className="input mb-1" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a table…" aria-label="Find a table" />
            {groups.length === 0 && <p className="px-2 py-1 text-sm text-dim">No table’s name has “{find.trim()}”.</p>}
            {groups.map((g, i) => (
              <details
                key={g.key}
                open={isOpen(g.key, i)}
                onToggle={(e) => {
                  const now = e.currentTarget.open;
                  if (now !== isOpen(g.key, i)) setOpened((o) => ({ ...o, [g.key]: now }));
                }}
                data-testid="table-group"
              >
                <summary className="flex min-h-8 cursor-pointer select-none items-center gap-1.5 rounded-sm px-2 text-xs font-semibold uppercase tracking-wider text-dim hover:text-ink">
                  <span className="min-w-0 flex-1 truncate">
                    {g.title}
                    {g.key === HERE_GROUP && where?.region ? `: ${where.region.name}` : ''}
                  </span>
                  <span className="num font-normal">{g.rows.length}</span>
                </summary>
                {g.rows.map((x) => (
                  <button
                    key={x.id}
                    onClick={() => (setSel(x.id), setResult(null))}
                    title={x.name}
                    aria-current={t?.id === x.id ? 'true' : undefined}
                    className={`block w-full min-h-7 truncate rounded-sm px-2 py-1 text-left text-sm ${t?.id === x.id ? 'bg-gold/10 text-gold' : 'hover:bg-raised'}`}
                  >
                    {x.short}
                  </button>
                ))}
              </details>
            ))}
          </Card>
          {t && <TableEditor key={t.id} t={t} result={result} setResult={setResult} onDelete={async () => (await api.del(`/api/random-tables/${t.id}`), setSel(null), reload())} />}
        </div>
      )}
    </div>
  );
}

/** A table's entries as the GM writes them: one a line, "3: …" for one three times as likely. */
const tableText = (entries: RTable['entries']) => entries.map((e) => (e.weight > 1 ? `${e.weight}: ${e.text}` : e.text)).join('\n');
const tableEntries = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^(\d+):\s*(.*)$/.exec(l);
      return m ? { weight: Number(m[1]), text: m[2] } : { weight: 1, text: l };
    });

function TableEditor({ t, result, setResult, onDelete }: { t: RTable; result: string | null; setResult: (r: string) => void; onDelete: () => void }) {
  const [row, setRow] = useState(t);
  const [text, setText] = useState(() => tableText(t.entries));
  const [mentioned, setMentioned] = useState<{ id: string; name: string }[]>([]);
  // Only what this window changed is sent (1.1.18): the name, or the entries.
  const auto = useFieldSave<RTable>({ url: (v) => `/api/random-tables/${v.id}`, fields: ['name', 'entries'], base: t, adopt: (fn) => setRow(fn) });
  // Entries another window wrote, taken in by a save's answer, are shown in the text.
  useEffect(() => {
    if (!sameValue(tableEntries(text), row.entries)) setText(tableText(row.entries));
    // Only when the entries change, not as the GM types.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.entries]);
  const set = (p: Partial<RTable>) => {
    const n = { ...row, ...p };
    setRow(n);
    auto.schedule(n);
  };
  const name = row.name;
  return (
    <Card className="space-y-3">
      <div className="flex gap-2 items-center">
        <input className="input font-display" value={name} onChange={(e) => set({ name: e.target.value })} aria-label="Table name" />
        <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
        <button className="btn-danger" onClick={onDelete} aria-label="Delete table">
          <Trash2 size={14} />
        </button>
      </div>
      <button
        className="btn-primary"
        onClick={async () => {
          await auto.flush();
          const r = await api.post<{ result: string; creatures?: { id: string; name: string }[] }>(`/api/random-tables/${t.id}/roll`);
          setResult(r.result);
          setMentioned(r.creatures ?? []);
        }}
      >
        <Dice5 size={14} /> Roll on table
      </button>
      {result && (
        <div className="parchment p-3 font-serif text-lg">
          <Markdown text={result} />
        </div>
      )}
      {result && <CreatureLinks creatures={mentioned} label="From your books" />}
      <Field label="Its entries" hint="One entry a line; start a line with “3:” to make it three times as likely.">
        <AutoTextarea minRows={8} value={text} onChange={(e) => (setText(e.target.value), set({ entries: tableEntries(e.target.value) }))} aria-label="Its entries" />
      </Field>
    </Card>
  );
}

// ------------------------------------------------------------------ Notes & scratchpad
interface Note {
  id: number;
  campaign_id: number | null;
  title: string;
  body: string;
  pinned: boolean;
  updated_at: string;
}
export function NotesPage() {
  const { data, reload } = useApi<Note[]>('/api/notes');
  const [sp, setSp] = useSearchParams();
  const sel = Number(sp.get('note')) || data?.[0]?.id;
  const n = data?.find((x) => x.id === sel);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Notes and Scratchpad"
        actions={
          <button
            className="btn-primary"
            onClick={async () => {
              const x = await api.post<Note>('/api/notes', { title: 'New note' });
              await reload();
              setSp({ note: String(x.id) });
            }}
          >
            <Plus size={14} /> New note
          </button>
        }
      />
      {!data ? (
        <Loading />
      ) : !data.length ? (
        <Empty title="No notes yet" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
          <Card flush className="p-2">
            {data.map((x) => (
              <button key={x.id} onClick={() => setSp({ note: String(x.id) })} className={`w-full text-left px-2 py-1 rounded-sm text-sm ${x.id === sel ? 'bg-gold/10 text-gold' : 'hover:bg-raised'}`}>
                {x.pinned && <Pin size={11} className="inline mr-1" />}
                {x.title}
              </button>
            ))}
          </Card>
          {n && <NoteEditor key={n.id} n={n} onDelete={async () => (await api.del(`/api/notes/${n.id}`), setSp({}), reload())} onSaved={reload} />}
        </div>
      )}
    </div>
  );
}

function NoteEditor({ n, onDelete, onSaved }: { n: Note; onDelete: () => void; onSaved: () => void }) {
  const [x, setX] = useState(n);
  // Only what this window changed is sent; a note open in two windows asks before one puts back the other (1.1.18).
  const auto = useFieldSave<Note>({ url: (v) => `/api/notes/${v.id}`, fields: ['title', 'body', 'pinned'], base: n, adopt: (fn) => setX(fn), delay: 1200, saved: onSaved });
  const set = (p: Partial<Note>) => {
    const m = { ...x, ...p };
    setX(m);
    auto.schedule(m);
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2 items-center">
        <input className="input font-display" value={x.title} onChange={(e) => set({ title: e.target.value })} />
        <Toggle checked={x.pinned} onChange={(v) => set({ pinned: v })}>
          Pin
        </Toggle>
        <SaveStatus state={auto.state} error={auto.error} onKeepMine={auto.keepMine} onTakeTheirs={auto.takeTheirs} />
        <button className="btn-danger" onClick={async () => {
            const what = x.title.trim() ? `the note “${x.title.trim()}”` : 'this note';
            if (!(await askDelete({ name: what, goes: 'Its text goes with it.', button: 'Delete note' }))) return;
            onDelete();
            toastDeleted(what);
          }} aria-label="Delete note">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <AutoTextarea full minRows={18} aria-label={x.title || 'Note'} value={x.body} onChange={(e) => set({ body: e.target.value })} />
        <Card>
          <Markdown text={x.body || '_Empty_'} />
        </Card>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ GM Screen
export function DmScreen() {
  const { activeCampaignId } = useAppState();
  const { data: notes } = useApi<Note[]>('/api/notes');
  const { data: favNpcs } = useApi<EntitySummary[]>('/api/entities?type=npc&favorite=1');
  // The starred NPCs, then those pinned in NPC Quick Reference for this campaign on this device.
  const pinnedNpcs = readNpcPins(activeCampaignId);
  const npcIds = [...new Set([...(favNpcs ?? []).map((n) => n.id), ...pinnedNpcs])];
  const { data: encs } = useApi<Encounter[]>(activeCampaignId ? `/api/encounters?campaign_id=${activeCampaignId}&status=running` : null);
  const liveId = useLiveSessionId(activeCampaignId);
  const [q, setQ] = useState('');
  const { data: hits } = useApi<{ ref: string; title: string; kind: string }[]>(q.trim() ? `/api/search${qs({ q, limit: 8, kinds: 'entity' })}` : null);
  return (
    <div className="space-y-4">
      <PageHeader title="GM Screen" subtitle="Everything at hand during play. Alt+D opens this screen from anywhere." actions={<Link to="/campaign/live" className="btn-primary">Live session</Link>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Dice">
          <Dice compact />
        </Card>
        <Card title="Quick lookup">
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or ID…" />
          <ul className="mt-2 text-sm space-y-1">
            {hits?.map((h) => (
              <li key={h.ref}>
                <EntityLink id={h.ref}>{h.title}</EntityLink>
              </li>
            ))}
          </ul>
          <Section title="Conditions" className="mt-4">
            <div className="flex flex-wrap gap-1">
              {CONDITIONS_2024.map((c) => (
                <span key={c} className="chip border-line text-ink">
                  <ConditionName name={c} />
                </span>
              ))}
            </div>
            <Link to="/conditions" className="mt-1 inline-block text-xs text-arcane">
              All conditions, in short
            </Link>
          </Section>
        </Card>
        {/* The third column: what is running, and the table display in a card of its own (layout-16). */}
        <div className="space-y-4">
          <Card title="Running encounters">
            {encs?.length ? (
              encs.map((e) => (
                <Link key={e.id} className="block text-arcane" to={encounterHref(e, liveId)}>
                  {e.title} (round <span className="num">{e.round}</span>)
                </Link>
              ))
            ) : (
              <Empty compact title="None running." />
            )}
            <Link to="/tracker/quick" className="btn mt-2">
              Quick initiative
            </Link>
            <Section title="Pinned notes" className="mt-4">
              {notes
                ?.filter((n) => n.pinned)
                .map((n) => (
                  <Link key={n.id} className="block text-sm hover:text-gold" to={`/notes?note=${n.id}`}>
                    {n.title}
                  </Link>
                ))}
            </Section>
          </Card>
          {activeCampaignId && (
            <Card title="Table display">
              <TableDisplayControl campaignId={activeCampaignId} />
            </Card>
          )}
        </div>
      </div>
      <Section title="Favorite and pinned NPCs">
        {npcIds.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {npcIds.slice(0, 8).map((id) => (
              <NpcCard key={id} id={id} />
            ))}
          </div>
        ) : (
          <Empty compact title="No favorite or pinned NPCs yet.">
            Star an NPC on its record page (the star by its name), or pin NPCs in <Link to="/npc-ref">NPC Quick Reference</Link>.
          </Empty>
        )}
      </Section>
    </div>
  );
}
