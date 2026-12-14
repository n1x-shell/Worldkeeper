import { useRecordTypes } from '../components/recordTypes';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ListChecks, Plus, Star } from 'lucide-react';
import { CANON_STATUSES } from '@shared/domain';
import { BulkBar } from './BulkTools';
import { useApi, qs } from '../lib/api';
import { Card, CanonBadge, CanonFlags, DataTable, Empty, ErrorBox, Loading, PageHeader, RealmBadge, TypeBadge, VisibilityBadge, type Column } from '../components/ui';
import type { EntitySummary } from '../lib/types';
import { useDebug } from '../components/Dev';
import { useRealms } from '../components/realms';
import { useAppState } from '../lib/store';
import { readListFilters, writeListFilters, type ArchivedShown, type ListFilters, type ListSort } from '../lib/listFilters';

/** The Codex's browse pages: a browse group of the type registry (`browse`), or a few types by name. */
export const BROWSE_GROUPS: Record<string, { title: string; browse?: string; types?: string[]; note?: string }> = {
  all: { title: 'All Lore' },
  regions: { title: 'Regions and Settlements', browse: 'regions' },
  landmarks: { title: 'Landmarks and Buildings', browse: 'landmarks' },
  places: { title: 'All Places', browse: 'places' },
  npcs: { title: 'NPCs', browse: 'npcs' },
  factions: { title: 'Factions and Cults', browse: 'factions' },
  artifacts: { title: 'Shards and Artifacts', browse: 'artifacts' },
  creatures: {
    title: 'Creatures',
    browse: 'creatures',
    note: 'The source library describes creatures inside overview documents (see Source Documents) rather than as individual CRE records. Create creature records here when you need them.',
  },
  events: { title: 'Historical Events', browse: 'events' },
  cosmology: { title: 'Cosmology', types: ['cosmology'] },
  pantheon: { title: 'Pantheon', browse: 'pantheon' },
  cultures: { title: 'Cultures and Peoples', browse: 'cultures' },
  magic: { title: 'Magic Systems', types: ['magic_system', 'system'] },
  rules: { title: 'Rules and Setting Mechanics', browse: 'rules' },
  hooks: { title: 'Adventure Hooks', browse: 'hooks' },
  indexes: { title: 'Indexes and Registers', types: ['index', 'register'] },
};

/** The lists of places, where a record's parent (the place it is in) is filled, so the list shows an "In" column. */
const PLACE_GROUPS = new Set(['regions', 'landmarks', 'places']);

/**
 * A list of records, by name unless sorted otherwise (1.1.23, codex-7). A column that would say the same on every row
 * (Type in a list of one type, Canon where all are alike) is left out. `showIn`: an "In" column, the place it is in.
 * `sort`/`onSort`: the page keeps the sort (in the address). `pick`: the list is in Select mode: a tick box on each
 * row, and a click on a row ticks it.
 */
/** "Creatures" as "creatures" in a sentence; a word with capitals inside ("NPCs") as it is. */
const plainWords = (s: string) =>
  s
    .split(' ')
    .map((w) => (/^.+[A-Z]/.test(w) ? w : w.toLowerCase()))
    .join(' ');

export function EntityTable({
  rows,
  showRealm = true,
  showIn = false,
  sort,
  onSort,
  pick,
}: {
  rows: EntitySummary[];
  showRealm?: boolean;
  showIn?: boolean;
  sort?: ListSort;
  onSort?: (s: ListSort) => void;
  pick?: { picked: Set<string>; toggle: (id: string) => void; all: (on: boolean) => void };
}) {
  const recordTypes = useRecordTypes();
  const nav = useNavigate();
  const debug = useDebug();
  const { index } = useAppState();
  const oneType = rows.length > 0 && rows.every((e) => e.type === rows[0].type);
  // Canon shows only what differs from the status every row shares ("CANON" 262 times says nothing; "SECRET" does).
  const common = rows.length > 0 && rows.every((e) => e.canon_status === rows[0].canon_status) ? rows[0].canon_status : '';
  const canonMarks = (e: EntitySummary) => [...new Set([e.canon_status, ...e.canon_flags])].filter((f) => f !== common);
  const oneCanon = rows.every((e) => !canonMarks(e).length);
  const parentName = (e: EntitySummary) => (e.parent_id ? (index.get(e.parent_id)?.name ?? e.parent_id) : '');
  const columns: Column<EntitySummary>[] = [
    ...(pick
      ? [
          {
            key: 'pick',
            label: <input type="checkbox" aria-label="Select all shown" checked={rows.length > 0 && rows.every((r) => pick.picked.has(r.id))} onChange={(ev) => pick.all(ev.target.checked)} />,
            headClassName: 'w-8',
            render: (e: EntitySummary) => <input type="checkbox" aria-label={`Select ${e.name}`} checked={pick.picked.has(e.id)} onChange={() => pick.toggle(e.id)} onClick={(ev) => ev.stopPropagation()} />,
          },
        ]
      : []),
    {
      key: 'name',
      label: 'Name',
      // By the name's first letter: a name in quotes ("The Grey Raven") sorts under T, not before A.
      sortValue: (e) => e.name.replace(/^[^\p{L}\p{N}]+/u, ''),
      render: (e) => (
        <>
          <Link to={`/e/${encodeURIComponent(e.id)}`} className="text-ink hover:text-gold" onClick={(ev) => ev.stopPropagation()}>
            {e.favorite && <Star size={12} className="inline text-gold mr-1 -mt-0.5" fill="currentColor" />}
            {e.name}
          </Link>
          {e.archived && <span className="text-xs text-dim ml-2">(archived)</span>}
        </>
      ),
    },
    ...(debug ? [{ key: 'id', label: 'ID', sortable: true, headClassName: 'hidden sm:table-cell', className: 'hidden sm:table-cell text-dim text-xs whitespace-nowrap' }] : []),
    ...(oneType ? [] : [{ key: 'type', label: 'Type', sortValue: (e: EntitySummary) => recordTypes.label(e.type), render: (e: EntitySummary) => <TypeBadge type={e.type} /> }]),
    ...(showIn
      ? [
          {
            key: 'in',
            label: 'In',
            sortValue: parentName,
            render: (e: EntitySummary) =>
              e.parent_id ? (
                <Link to={`/e/${encodeURIComponent(e.parent_id)}`} className="text-dim hover:text-gold" onClick={(ev) => ev.stopPropagation()}>
                  {parentName(e)}
                </Link>
              ) : null,
          },
        ]
      : []),
    ...(showRealm
      ? [
          {
            key: 'realm',
            label: 'Realm',
            sortValue: (e: EntitySummary) => e.realm,
            headClassName: 'hidden md:table-cell',
            className: 'hidden md:table-cell',
            render: (e: EntitySummary) => <RealmBadge realm={e.realm} />,
          },
        ]
      : []),
    ...(oneCanon
      ? []
      : [
          {
            key: 'canon',
            label: 'Canon',
            sortValue: (e: EntitySummary) => e.canon_status,
            headClassName: 'hidden lg:table-cell',
            className: 'hidden lg:table-cell',
            render: (e: EntitySummary) =>
              common ? (
                <span className="inline-flex flex-wrap gap-1">
                  {canonMarks(e).map((f) => (
                    <CanonBadge key={f} status={f} />
                  ))}
                </span>
              ) : (
                <CanonFlags status={e.canon_status} flags={e.canon_flags} />
              ),
          },
        ]),
    {
      key: 'players',
      label: 'Players',
      sortValue: (e) => (e.revealed ? 1 : 0),
      headClassName: 'hidden lg:table-cell',
      className: 'hidden lg:table-cell',
      render: (e) => <VisibilityBadge revealed={e.revealed} />,
    },
  ];
  return (
    <Card flush>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(e) => e.id}
        initialSort={{ key: 'name' }}
        showAtFirst={500}
        {...(onSort ? { sort, onSort } : {})}
        onRowClick={(e) => (pick ? pick.toggle(e.id) : nav(`/e/${encodeURIComponent(e.id)}`))} rowClassName={pick ? (e) => (pick.picked.has(e.id) ? 'bg-gold/10' : '') : undefined} />
    </Card>
  );
}

export function EntityList({ group: groupProp, realm: fixedRealm }: { group?: string; realm?: string }) {
  const recordTypes = useRecordTypes();
  const realms = useRealms();
  const params = useParams();
  const group = groupProp ?? params.group ?? 'all';
  const group0 = BROWSE_GROUPS[group] ?? BROWSE_GROUPS.all;
  const def = { ...group0, types: group0.types ?? (group0.browse ? recordTypes.browse(group0.browse) : undefined) };
  const debug = useDebug();
  // The filters and sort live in the address (codex-6): Back from a record finds the list as it was.
  const [sp, setSp] = useSearchParams();
  const filters = readListFilters(sp);
  const { q, canon, archived } = filters;
  const realm = fixedRealm ?? filters.realm;
  const set = (change: Partial<ListFilters>) => setSp((prev) => writeListFilters(prev, change), { replace: true });
  const typeChoices = def.types ?? recordTypes.list.filter((t) => !t.traits.meta).map((t) => t.key);
  // A type the address names that this list does not hold is not a filter here.
  const type = typeChoices.includes(filters.type) ? filters.type : '';
  const setQ = (v: string) => set({ q: v });
  const setRealm = (v: string) => set({ realm: v });
  const setType = (v: string) => set({ type: v });
  const setCanon = (v: string) => set({ canon: v });
  const setArchived = (v: ArchivedShown) => set({ archived: v });
  // Select mode (v0.9.13): tick records, then change them all at once with the bar below the list.
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const url = `/api/entities${qs({ type: type ? [type] : def.types, realm: realm || undefined, canon: canon || undefined, archived: archived ? '1' : undefined })}`;
  const { data, error, loading, reload } = useApi<EntitySummary[]>(url);
  // An Undo pressed later, after the filters changed, reloads the list as it is shown then.
  const reloadNow = useRef(reload);
  useEffect(() => {
    reloadNow.current = reload;
  }, [reload]);
  const filtered = !!(q.trim() || (!fixedRealm && filters.realm) || type || canon || archived);
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (data ?? []).filter((e) => (archived !== 'only' || e.archived) && (!n || e.name.toLowerCase().includes(n) || e.id.toLowerCase().includes(n) || e.tags.some((t) => t.includes(n))));
  }, [data, q, archived]);
  // Ticks stay after a change (trouble-11), on the records the list still holds: one archived out of it (or brought
  // back out of "Archived only") is let go. A record only hidden by the name filter keeps its tick.
  useEffect(() => {
    if (!data) return;
    const held = new Set(data.filter((e) => archived !== 'only' || e.archived).map((e) => e.id));
    setPicked((p) => {
      const left = new Set([...p].filter((id) => held.has(id)));
      return left.size === p.size ? p : left;
    });
  }, [data, archived]);
  const allArchived = picked.size > 0 && (data ?? []).filter((r) => picked.has(r.id)).every((r) => r.archived);

  return (
    <div>
      <PageHeader
        title={def.title}
        subtitle={data ? `${rows.length} of ${data.length} records` : undefined}
        actions={
          <>
            <button type="button" className="btn" aria-pressed={selecting} onClick={() => (setSelecting((v) => !v), setPicked(new Set()))}>
              <ListChecks size={14} /> {selecting ? 'Done selecting' : 'Select'}
            </button>
            <Link to={`/new${qs({ type: def.types?.[0], realm: realm || undefined })}`} className="btn-primary">
              <Plus size={14} /> New record
            </Link>
          </>
        }
      />
      {def.note && debug && <p className="text-sm text-dim mb-3">{def.note}</p>}
      <div className="flex flex-wrap gap-2 mb-4">
 <input className="input max-w-xs" placeholder="Filter by name or tag…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter" />
        {!fixedRealm && (
          <select className="input w-auto" value={realm} onChange={(e) => setRealm(e.target.value)} aria-label="Realm">
            <option value="">All realms</option>
            {realms.list.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        )}
        {typeChoices.length > 1 && (
          <select className="input w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
            <option value="">All types</option>
            {typeChoices.map((t) => (
              <option key={t} value={t}>
                {recordTypes.label(t)}
              </option>
            ))}
          </select>
        )}
        <select className="input w-auto" value={canon} onChange={(e) => setCanon(e.target.value)} aria-label="Canon status">
          <option value="">Any canon status</option>
          {[...CANON_STATUSES, 'HOMEBREW', 'UNVERIFIED'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="input w-auto" value={archived} onChange={(e) => setArchived(e.target.value as ArchivedShown)} aria-label="Archived records">
          <option value="">Current records</option>
          <option value="only">Archived only</option>
          <option value="both">Current and archived</option>
        </select>
      </div>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : rows.length ? (
        <EntityTable
          rows={rows}
          showRealm={!fixedRealm}
          showIn={PLACE_GROUPS.has(group)}
          sort={filters.sort}
          onSort={(s) => set({ sort: s })}
          pick={
            selecting
              ? {
                  picked,
                  toggle: (id) => setPicked((p) => (p.has(id) ? new Set([...p].filter((x) => x !== id)) : new Set([...p, id]))),
                  // "All" is all that the filters show now.
                  all: (on) => setPicked(on ? new Set(rows.map((r) => r.id)) : new Set()),
                }
              : undefined
          }
        />
      ) : filtered ? (
        <Empty
          title="No records match"
          action={
            <button type="button" className="btn" onClick={() => set({ q: '', realm: fixedRealm ? undefined : '', type: '', canon: '', archived: '' })}>
              Clear the filters
            </button>
          }
        />
      ) : (
        // Nothing of this kind yet (1.1.27, firstrun-11): the list's own name and the way to make the first.
        <Empty
          title={`No ${plainWords(def.title)} yet`}
          action={
            <Link to={`/new${qs({ type: def.types?.[0], realm: realm || undefined })}`} className="btn-primary">
              <Plus size={14} /> {def.types?.length === 1 ? `New ${plainWords(recordTypes.label(def.types[0]))}` : 'New record'}
            </Link>
          }
        />
      )}
      {selecting && picked.size > 0 && <BulkBar ids={[...picked]} allArchived={allArchived} onDone={() => void reloadNow.current()} onClear={() => setPicked(new Set())} />}
      {selecting && picked.size === 0 && <p className="mt-3 text-sm text-dim">Tick the records to change, or the box at the top for all {rows.length} shown.</p>}
    </div>
  );
}
