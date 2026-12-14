/**
 * Bulk tools (v0.9.13): the library's tags, one change to many records (the bar under a list in Select mode), two
 * records made one, and find-and-replace across records. Every record changed keeps its earlier state in its history.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Eye, EyeOff, FolderInput, Globe, Merge, Pencil, Replace, Search, ShieldCheck, Tag, Tags, Trash2, Undo2, X } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import { useRealms } from '../components/realms';
import { useRecordTypes } from '../components/recordTypes';
import { EntityPicker } from '../components/EntityPicker';
import { Card, Check, Empty, ErrorBox, Field, Loading, Modal, PageHeader, TypeBadge, ask, askText, toast } from '../components/ui';
import { CANON_STATUSES } from '@shared/domain';

// ---- Tags ------------------------------------------------------------------------------------------------------------

interface TagRow {
  tag: string;
  count: number;
  system: boolean;
  /** The worldbook's name when only its records carry it. */
  from: string | null;
  /** The app reads it to decide what to show: not renamed or removed here. */
  readByApp: boolean;
}

export function TagsPage() {
  const { data, error, reload } = useApi<TagRow[]>('/api/tags');
  const { reloadIndex } = useAppState();
  const [q, setQ] = useState('');
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const match = (t: TagRow) => t.tag.toLowerCase().includes(q.trim().toLowerCase());
  // The GM's own tags first; a worldbook's bookkeeping (cat/…, era/…) in a closed group of its own (library-14).
  const own = data.filter((t) => !t.system && !t.from && match(t));
  const books = [...new Set(data.filter((t) => !t.system && t.from).map((t) => t.from!))].map((from) => ({ from, tags: data.filter((t) => !t.system && t.from === from && match(t)) }));
  const kept = data.filter((t) => t.system);
  const after = async (what: string) => {
    toast(what, 'ok');
    await reload();
    void reloadIndex();
  };
  const rename = async (t: TagRow) => {
    const to = await askText({
      title: `Rename “${t.tag}”`,
      body: t.from ? `${t.from} uses this tag to sort its records; renamed, it no longer sorts them.` : undefined,
      label: 'Its new name (an existing tag’s name merges the two)',
      initial: t.tag,
      confirmLabel: 'Rename',
    });
    if (to == null || !to.trim() || to.trim() === t.tag) return;
    try {
      const r = await api.post<{ changed: number; merged: boolean }>('/api/tags/rename', { from: t.tag, to });
      await after(`${r.merged ? 'Merged into' : 'Renamed'} “${to.trim()}” on ${r.changed} ${r.changed === 1 ? 'record' : 'records'}.`);
    } catch (x) {
      toast((x as Error).message, 'danger');
    }
  };
  const remove = async (t: TagRow) => {
    if (
      !(await ask({
        title: `Remove “${t.tag}”?`,
        body: `It comes off ${t.count} ${t.count === 1 ? 'record' : 'records'}. The records stay; each keeps the change in its history.${t.from ? ` ${t.from} uses this tag to sort its records.` : ''}`,
        confirmLabel: 'Remove the tag',
        danger: true,
      }))
    )
      return;
    try {
      const r = await api.post<{ changed: number }>('/api/tags/delete', { tag: t.tag });
      await after(`Removed from ${r.changed} ${r.changed === 1 ? 'record' : 'records'}.`);
    } catch (x) {
      toast((x as Error).message, 'danger');
    }
  };
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="Tags" subtitle="Every tag in the library. Rename one everywhere, merge two that mean the same, or remove one." icon={<Tags size={20} />} />
      <input className="input max-w-xs" placeholder="Filter tags…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter tags" />
      {own.length ? (
        <Card flush title="Your tags">
          <TagList tags={own} rename={rename} remove={remove} />
        </Card>
      ) : (
        <Empty title={q ? 'No tag of yours matches' : 'No tags of your own yet'}>Add tags when you edit a record, or to many at once: open a list of records and choose Select.</Empty>
      )}
      {books
        .filter((b) => b.tags.length)
        .map((b) => (
          <details key={b.from} className="panel" open={!!q.trim()}>
            <summary className="cursor-pointer px-4 py-2 font-display text-gold">
              Tags from {b.from} ({b.tags.length})
            </summary>
            <p className="px-4 pb-2 text-xs text-dim">{b.from} uses these to sort its records. Renaming or removing one changes how they are sorted; the ones the app itself reads can&apos;t be changed.</p>
            <TagList tags={b.tags} rename={rename} remove={remove} />
          </details>
        ))}
      {kept.length > 0 && (
        <p className="text-xs text-dim">
          The app keeps {kept.length} tags of its own in step with each record’s world, canon status and visibility ({kept
            .slice(0, 4)
            .map((t) => t.tag)
            .join(', ')}
          {kept.length > 4 ? '…' : ''}). Change those on the record, or for many records at once in a list.
        </p>
      )}
    </div>
  );
}

/** Tags as rows: the name and count lead to the records that carry it (library-14). */
function TagList({ tags, rename, remove }: { tags: TagRow[]; rename: (t: TagRow) => Promise<void>; remove: (t: TagRow) => Promise<void> }) {
  return (
    <ul className="divide-y divide-line/60" data-testid="tag-list">
      {tags.map((t) => (
        <li key={t.tag} className="flex items-center gap-2 px-4 py-2">
          <Tag size={14} className="shrink-0 text-gold" aria-hidden />
          <Link to={`/search?tag=${encodeURIComponent(t.tag)}`} className="min-w-0 flex-1 truncate hover:text-gold" title={`The records tagged “${t.tag}”`}>
            {t.tag}
          </Link>
          <Link to={`/search?tag=${encodeURIComponent(t.tag)}`} className="num text-xs text-dim hover:text-gold underline">
            {t.count} {t.count === 1 ? 'record' : 'records'}
          </Link>
          {t.readByApp ? (
            <span className="text-xs text-dim" title="The app reads this tag to decide what to show">
              Used by the app
            </span>
          ) : (
            <>
              <button type="button" className="btn-ghost text-xs" onClick={() => void rename(t)} aria-label={`Rename ${t.tag}`}>
                <Pencil size={13} /> Rename
              </button>
              <button type="button" className="btn-ghost text-xs" onClick={() => void remove(t)} aria-label={`Remove ${t.tag}`}>
                <Trash2 size={13} /> Remove
              </button>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

// ---- One change to many records --------------------------------------------------------------------------------------

type Doing = 'tag' | 'untag' | 'realm' | 'parent' | 'canon' | 'reveal' | 'hide';

interface BulkResult {
  changed: number;
  unchanged: number;
  skipped: { id: string; reason: string }[];
  /** The key that puts the change back (null when nothing changed). */
  undo: string | null;
}

/** "Tam passed over (it has been changed since)", for the notice after an Undo. */
const passedOver = (skipped: { id: string; reason: string }[], name: (id: string) => string) =>
  skipped.length ? ` ${skipped.length === 1 ? name(skipped[0].id) : `${skipped.length} records`} passed over (${skipped[0].reason.toLowerCase()}).` : '';

/**
 * The bar a list shows while records are selected. The records stay ticked after a change (trouble-11), and the notice
 * has Undo, which puts each back as it was. `allArchived`: every ticked record is archived, so the last button
 * brings them back (trouble-10).
 */
export function BulkBar({ ids, allArchived, onDone, onClear }: { ids: string[]; allArchived?: boolean; onDone: () => void; onClear: () => void }) {
  const { activeCampaignId, reloadIndex, index } = useAppState();
  const realms = useRealms();
  const [doing, setDoing] = useState<Doing | null>(null);
  const [text, setText] = useState('');
  const [realm, setRealm] = useState('');
  const [parent, setParent] = useState<string | null>(null);
  const [takeOut, setTakeOut] = useState(false);
  const [canon, setCanon] = useState<string>('CANON');
  const [onlyCampaign, setOnlyCampaign] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = ids.length;
  const picked = useMemo(() => new Set(ids), [ids]);
  const these = `${n} ${n === 1 ? 'record' : 'records'}`;
  const name = (id: string) => index.get(id)?.name ?? id;

  const undo = async (key: string, done: string) => {
    try {
      const r = await api.post<{ changed: number; skipped: { id: string; reason: string }[] }>('/api/entities/bulk/undo', { undo: key });
      toast(`${done} undone: ${r.changed} put back as ${r.changed === 1 ? 'it was' : 'they were'}.${passedOver(r.skipped, name)}`, r.skipped.length ? 'gold' : 'ok');
    } catch (x) {
      toast((x as Error).message, 'danger');
    }
    await reloadIndex();
    onDone();
  };
  const run = async (action: Record<string, unknown>, done: string) => {
    setBusy(true);
    try {
      const r = await api.post<BulkResult>('/api/entities/bulk', { ids, action });
      const key = r.undo;
      toast(
        `${done}: ${r.changed} changed${r.unchanged ? `, ${r.unchanged} already so` : ''}${r.skipped.length ? `, ${r.skipped.length} passed over (${r.skipped[0].reason})` : ''}.`,
        r.skipped.length ? 'gold' : 'ok',
        key ? { label: 'Undo', run: () => void undo(key, done) } : undefined,
      );
      setDoing(null);
      setText('');
      await reloadIndex();
      onDone();
    } catch (x) {
      toast((x as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  };
  const tags = text
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const apply = () => {
    if (doing === 'tag') return run({ do: 'tag', add: tags }, 'Tagged');
    if (doing === 'untag') return run({ do: 'tag', remove: tags }, 'Tag taken off');
    if (doing === 'realm') return run({ do: 'realm', realm }, 'Moved');
    if (doing === 'parent') return run({ do: 'parent', parent_id: takeOut ? null : parent }, takeOut ? 'Taken out' : `Put inside ${parent ? name(parent) : ''}`);
    if (doing === 'canon') return run({ do: 'canon', canon_status: canon }, 'Canon status set');
    return run({ do: 'reveal', revealed: doing === 'reveal', campaign_id: onlyCampaign ? activeCampaignId : null }, doing === 'reveal' ? 'Revealed' : 'Hidden');
  };
  // Put inside needs a record chosen, or the tick that takes them out (trouble-12).
  const ready = doing === 'tag' || doing === 'untag' ? tags.length > 0 : doing === 'realm' ? !!realm : doing === 'parent' ? takeOut || !!parent : true;
  const titles: Record<Doing, string> = {
    tag: `Add a tag to ${these}`,
    untag: `Take a tag off ${these}`,
    realm: `Move ${these} to another world or realm`,
    parent: `Put ${these} inside another record`,
    canon: `Set the canon status of ${these}`,
    reveal: `Reveal ${these} to players`,
    hide: `Hide ${these} from players`,
  };
  const button = (d: Doing, icon: React.ReactNode, label: string) => (
    <button type="button" className="btn text-sm" onClick={() => (setDoing(d), setText(''), setParent(null), setTakeOut(false))}>
      {icon} {label}
    </button>
  );
  return (
    <div className="sticky bottom-3 z-20 mt-3" data-testid="bulk-bar">
      <div className="panel elev-3 flex flex-wrap items-center gap-2 border-gold/60 px-3 py-2">
        <b className="mr-1 text-sm">{these} selected</b>
        {button('tag', <Tag size={14} />, 'Add tag')}
        {button('untag', <X size={14} />, 'Take tag off')}
        {button('parent', <FolderInput size={14} />, 'Put inside')}
        {realms.list.filter((r) => !r.archived).length > 1 && button('realm', <Globe size={14} />, 'Move to')}
        {button('canon', <ShieldCheck size={14} />, 'Canon')}
        {button('reveal', <Eye size={14} />, 'Reveal')}
        {button('hide', <EyeOff size={14} />, 'Hide')}
        {allArchived ? (
          <button type="button" className="btn text-sm" disabled={busy} onClick={() => void run({ do: 'archive', archived: false }, 'Unarchived')}>
            <ArchiveRestore size={14} /> Unarchive
          </button>
        ) : (
          <button
            type="button"
            className="btn text-sm"
            onClick={async () => {
              if (await ask({ title: `Archive ${these}?`, body: 'Archived records leave the lists and the players’ handbook. They aren’t deleted: choose “Archived only” above the list to find them again, and the notice afterwards has Undo.', confirmLabel: 'Archive' }))
                void run({ do: 'archive', archived: true }, 'Archived');
            }}
          >
            <Archive size={14} /> Archive
          </button>
        )}
        <button type="button" className="btn-ghost ml-auto text-sm" onClick={onClear}>
          Clear
        </button>
      </div>
      {doing && (
        <Modal
          title={titles[doing]}
          onClose={() => setDoing(null)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setDoing(null)}>
                Cancel
              </button>
              <button type="button" className="btn-primary" disabled={busy || !ready} onClick={() => void apply()}>
                {busy ? 'Changing…' : `Change ${these}`}
              </button>
            </>
          }
        >
          {/* Put inside: room under the search box for its list, so the list is not cut off by the box (trouble-12). */}
          <div className={`space-y-3 p-4 text-sm ${doing === 'parent' ? 'min-h-[22rem]' : ''}`}>
            {(doing === 'tag' || doing === 'untag') && (
              <Field label={doing === 'tag' ? 'The tag (several with commas)' : 'The tag to take off (several with commas)'}>
                <input className="input" autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ready && void apply()} />
              </Field>
            )}
            {doing === 'realm' && (
              <Field label="The world or realm they belong to">
                <select className="input" value={realm} onChange={(e) => setRealm(e.target.value)}>
                  <option value="">Choose…</option>
                  {realms.list
                    .filter((r) => !r.archived)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            {doing === 'parent' && (
              <>
                {!takeOut && (
                  <>
                    <div className="label">The record they sit inside (a town’s region, a person’s home)</div>
                    <EntityPicker value={parent} onChange={setParent} placeholder="Type to search for the record…" leaveOut={picked} noArchived openOnTyping />
                  </>
                )}
                <Check checked={takeOut} onChange={(on) => (setTakeOut(on), on && setParent(null))}>
                  Take them out of wherever they are instead
                </Check>
              </>
            )}
            {doing === 'canon' && (
              <Field label="Canon status">
                <select className="input" value={canon} onChange={(e) => setCanon(e.target.value)}>
                  {CANON_STATUSES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            )}
            {(doing === 'reveal' || doing === 'hide') && (
              <>
                <p>
                  {doing === 'reveal'
                    ? 'Players will know these records exist and see what each is written to show them. GM-only sections stay yours.'
                    : 'Players will no longer see these records.'}
                </p>
                {activeCampaignId != null && (
                  <Check checked={onlyCampaign} onChange={setOnlyCampaign}>
                    {doing === 'reveal' ? 'Only to the active campaign’s players (other campaigns still don’t know)' : 'Only from the active campaign’s own knowledge (what everyone knows stays)'}
                  </Check>
                )}
              </>
            )}
            <p className="text-xs text-dim">The notice afterwards has Undo, which puts each record back as it was.</p>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---- Two records made one --------------------------------------------------------------------------------------------

/** Fold another record into this one. */
export function MergeDialog({ keep, onClose, onMerged }: { keep: { id: string; name: string; type: string }; onClose: () => void; onMerged: () => void }) {
  const { reloadIndex, index } = useAppState();
  const [from, setFrom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const other = from ? index.get(from) : undefined;
  const merge = async () => {
    if (!from || from === keep.id) return;
    setBusy(true);
    try {
      await api.post(`/api/entities/${encodeURIComponent(keep.id)}/merge`, { from });
      toast(`${other?.name ?? 'The record'} is now part of ${keep.name}. A backup was made first.`, 'ok');
      await reloadIndex();
      onMerged();
    } catch (x) {
      toast((x as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={`Merge another record into ${keep.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" disabled={busy || !from || from === keep.id} onClick={() => void merge()}>
            <Merge size={14} /> {busy ? 'Merging…' : other ? `Merge ${other.name} into ${keep.name}` : 'Merge'}
          </button>
        </>
      }
    >
      <div className="space-y-3 p-4 text-sm">
        <div className="label">The record that is the same thing</div>
        <EntityPicker value={from} onChange={setFrom} placeholder="Search for the duplicate…" allowClear />
        {from === keep.id && <p className="text-danger">That is this record.</p>}
        <ul className="list-disc space-y-1 pl-5 text-dim">
          <li>
            <b className="text-ink">{keep.name}</b> stays, and takes the other’s name as an alternate name, its tags, the facts it doesn’t have, its text (under a heading of its own), its notes and its pictures.
          </li>
          <li>Whatever pointed at the other record now points here: records inside it, quests, map pins, what campaigns know, links in text.</li>
          <li>The other record’s address keeps working and leads here. It leaves the lists; its last state stays in its history.</li>
          <li>A backup of the library is made first.</li>
        </ul>
      </div>
    </Modal>
  );
}

// ---- Find and replace ------------------------------------------------------------------------------------------------

const PARTS: [string, string][] = [
  ['body', 'Text'],
  ['player_summary', 'Players’ text'],
  ['fields', 'Facts'],
  ['notes', 'Your notes'],
  ['name', 'Names'],
  ['aliases', 'Alternate names'],
];

interface Found {
  records: { id: string; name: string; type: string; realm: string; count: number; where: string[]; before: string; after: string }[];
  matches: number;
  more: boolean;
}

export function FindReplacePage() {
  const { reloadIndex, index } = useAppState();
  const realms = useRealms();
  const recordTypes = useRecordTypes();
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(true);
  const [parts, setParts] = useState<string[]>(['body', 'player_summary', 'fields', 'notes']);
  const [type, setType] = useState('');
  const [realm, setRealm] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [off, setOff] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  /** The replace just made: what it did, how to put it back (trouble-13), and what Undo did. */
  const [done, setDone] = useState<{ said: string; find: string; replace: string; undo: string | null; undone?: string } | null>(null);
  const query = { find, replace, matchCase, wholeWord, parts, ...(type ? { type } : {}), ...(realm ? { realm } : {}) };
  // Any change to what is asked makes the list on screen out of date.
  const stale = <T,>(set: (v: T) => void) => (v: T) => (set(v), setFound(null));

  const search = async () => {
    setBusy(true);
    setDone(null);
    try {
      setFound(await api.post<Found>('/api/find', query));
      setOff(new Set());
    } catch (x) {
      toast((x as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  };
  const chosen = found ? found.records.filter((r) => !off.has(r.id)) : [];
  const apply = async () => {
    if (!found || !chosen.length) return;
    const n = chosen.reduce((s, r) => s + r.count, 0);
    if (!(await ask({ title: `Replace in ${chosen.length} ${chosen.length === 1 ? 'record' : 'records'}?`, body: `“${find}” becomes “${replace}” ${n} ${n === 1 ? 'time' : 'times'}. A backup is made first, and each record keeps its earlier text in its history.`, confirmLabel: 'Replace' }))) return;
    setBusy(true);
    try {
      const r = await api.post<{ changed: number; matches: number; undo: string | null }>('/api/replace', { ...query, ...(found.more && !off.size ? {} : { ids: chosen.map((c) => c.id) }) });
      setDone({ said: `Replaced ${r.matches} ${r.matches === 1 ? 'time' : 'times'} in ${r.changed} ${r.changed === 1 ? 'record' : 'records'}.`, find, replace, undo: r.undo });
      setFound(null);
      await reloadIndex();
    } catch (x) {
      toast((x as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  };
  const undoReplace = async (key: string) => {
    setBusy(true);
    try {
      const r = await api.post<{ changed: number; skipped: { id: string; reason: string }[] }>('/api/entities/bulk/undo', { undo: key });
      setDone((d) => d && { ...d, undone: `Undone: ${r.changed} ${r.changed === 1 ? 'record is' : 'records are'} back as ${r.changed === 1 ? 'it was' : 'they were'}.${passedOver(r.skipped, (id) => index.get(id)?.name ?? id)}` });
      await reloadIndex();
    } catch (x) {
      toast((x as Error).message, 'danger');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="max-w-4xl space-y-4">
      <PageHeader title="Find and Replace" subtitle="Change a word or a name wherever it is written in your records. You see every change before it is made." icon={<Replace size={20} />} />
      <Card className="space-y-3">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (find) void search();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Find">
              <input className="input" value={find} onChange={(e) => stale(setFind)(e.target.value)} maxLength={500} />
            </Field>
            <Field label="Replace with">
              <input className="input" value={replace} onChange={(e) => stale(setReplace)(e.target.value)} maxLength={2000} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <Check checked={wholeWord} onChange={stale(setWholeWord)}>
              Whole words only
            </Check>
            <Check checked={matchCase} onChange={stale(setMatchCase)}>
              Match capitals
            </Check>
            <span className="text-dim">In:</span>
            {PARTS.map(([k, label]) => (
              <Check key={k} checked={parts.includes(k)} onChange={(on) => stale(setParts)(on ? [...parts, k] : parts.filter((p) => p !== k))}>
                {label}
              </Check>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <select className="input w-auto" value={type} onChange={(e) => stale(setType)(e.target.value)} aria-label="Type">
              <option value="">All types</option>
              {recordTypes.list
                .filter((t) => !t.traits.meta)
                .map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
            </select>
            {realms.list.filter((r) => !r.archived).length > 1 && (
              <select className="input w-auto" value={realm} onChange={(e) => stale(setRealm)(e.target.value)} aria-label="World or realm">
                <option value="">All worlds and realms</option>
                {realms.list
                  .filter((r) => !r.archived)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </select>
            )}
            <button className="btn-primary" type="submit" disabled={!find || !parts.length || busy}>
              <Search size={14} /> {busy && !found ? 'Looking…' : 'Find'}
            </button>
          </div>
        </form>
        <p className="text-xs text-dim">
          Renaming a record? Change its name on the record itself: links to it follow. Use this for the places its old name is written out in other records’ text.
        </p>
      </Card>
      {done && (
        <Card className="border-ok/50 bg-ok/10 text-sm text-ok">
          {done.undone ? (
            <p data-testid="replace-done">{done.undone}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2" data-testid="replace-done">
              <p className="min-w-0 flex-1">
                {done.said} To put it back later, replace “{done.replace}” with “{done.find}”, or open{' '}
                <Link to="/backups" className="text-arcane underline">
                  Backups
                </Link>{' '}
                for the copy made just before.
              </p>
              {done.undo && (
                <button type="button" className="btn text-sm" disabled={busy} onClick={() => void undoReplace(done.undo!)}>
                  <Undo2 size={14} /> Undo this replace
                </button>
              )}
            </div>
          )}
        </Card>
      )}
      {found &&
        (found.records.length ? (
          <div data-testid="find-results">
            <Card
              title={`${found.matches} ${found.matches === 1 ? 'place' : 'places'} in ${found.records.length}${found.more ? '+' : ''} ${found.records.length === 1 ? 'record' : 'records'}`}
              actions={
                <button type="button" className="btn-primary text-sm" disabled={busy || !chosen.length || find === replace} onClick={() => void apply()}>
                  <Replace size={14} /> Replace in {chosen.length}
                </button>
              }
              flush
            >
              {found.more && <p className="px-4 pb-2 text-xs text-dim">Showing the first 500 records. With all of them ticked, the rest are changed too.</p>}
              <ul className="divide-y divide-line/60">
                {found.records.map((r) => (
                  <li key={r.id} className="flex gap-3 px-4 py-2">
                    <Check checked={!off.has(r.id)} onChange={(on) => setOff((s) => (on ? new Set([...s].filter((x) => x !== r.id)) : new Set([...s, r.id])))} label={`Change ${r.name}`}>
                      <span className="sr-only">Change {r.name}</span>
                    </Check>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <Link to={`/e/${encodeURIComponent(r.id)}`} className="font-medium hover:text-gold">
                          {r.name}
                        </Link>
                        <TypeBadge type={r.type} />
                        <span className="text-xs text-dim">{r.where.join(' · ')}</span>
                      </div>
                      <div className="mt-1 text-xs">
                        <div className="truncate text-dim line-through decoration-danger/60">{r.before}</div>
                        <div className="truncate">{r.after}</div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ) : (
          <Empty title="Not found">Nothing in your records matches. Try without “Whole words only”, or look in more parts.</Empty>
        ))}
    </div>
  );
}
