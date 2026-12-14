import { buildPart, commonRoot, listZip, measure, planParts, type ZipEntry, type ZipSource } from '@shared/zipParts';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Archive, Check, Download, RotateCcw, Upload, AlertTriangle, X, Pencil } from 'lucide-react';
import { packsChanged, usePacks } from '../lib/packs';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import { Badge, Card, Check as CheckBox, DataTable, Empty, EntityLink, ErrorBox, Field, KeyValue, Loading, PageHeader, Segmented, Tabs, Toggle, TypeBadge, ask, askText, toast, useToast, type Tone } from '../components/ui';
import { DiffView } from './EntityPage';
import { Dev, useDebug } from '../components/Dev';
import type { Entity } from '../lib/types';
import { backupWhen, backupWhy, sizeText } from '@shared/backups';
import { RulesPacksPanel } from './RulesPacks';
import { ModulesPanel } from './ModulesPanel';
import { RemoteAccessPanel } from '../components/RemoteAccess';
import { UpdatesPanel } from '../components/Updates';
import { HelpPanel } from '../components/Help';
import { NotesImport, NotesReportCard, type NotesReport } from '../components/NotesImport';

// ------------------------------------------------------------------ Import & export
interface PreviewResp {
  token: string;
  summary: {
    sourceName: string;
    fileCount: number;
    filesByKind: Record<string, number>;
    entityCount: number;
    counts: { byType: Record<string, number>; byRealm: Record<string, number>; byAction: Record<string, number> };
    skipped: { id: string; file: string; line: number; reason: string }[];
    duplicates: { id: string; candidates: string[]; chosen: string; reason: string }[];
    brokenRefs: { from: string; ref: string }[];
    protectedDocs: { path: string; note: string }[];
    missingFromSource: string[];
    conflicts: { id: string; name: string; note: string }[];
    updates: { id: string; name: string }[];
    templates: number;
    timelineRows: number;
    warnings: string[];
  };
  entities: { id: string; name: string; type: string; realm: string; action: string; note?: string }[];
}

/** A large archive imported in parts (v0.6.7): the parts, which one is showing, and what every part names. */
interface PartsRun {
  parts: ZipEntry[][];
  index: number;
  root: string;
  pack: string | null;
}
interface ImportCheck {
  large: boolean;
  possible: boolean;
  reason: string | null;
  partTextBytes: number;
  parts: number;
  pack?: string | null;
  everyPart?: string[];
}

const fileSource = (f: File): ZipSource => ({ size: f.size, read: async (o, l) => new Uint8Array(await f.slice(o, o + l).arrayBuffer()) });

export function ImportExportPage() {
  const debug = useDebug();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResp | null>(null);
  // Large archives: what the check found, and the parts being imported.
  const [large, setLarge] = useState<{ check: ImportCheck; entries: ZipEntry[]; root: string } | null>(null);
  const [run, setRun] = useState<PartsRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Error | string | null>(null);
  const [resolutions, setResolutions] = useState<Record<string, 'keep-local' | 'take-source'>>({});
  const [done, setDone] = useState<ReactNode | null>(null);
  // Bumped after an addition is confirmed: the forms start empty again, so nothing is added twice by mistake.
  const [formKey, setFormKey] = useState(0);
  // A preview that came from the GM's own notes: what the conversion left out, shown with it.
  const [notesReport, setNotesReport] = useState<NotesReport | null>(null);
  const [tab, setTab] = useState<'import' | 'export'>('import');
  const { reloadIndex, reloadMeta } = useAppState();
  const { data: runs, reload: reloadRuns } = useApi<{ id: number; source_name: string; status: string; started_at: string; backup_file: string | null }[]>('/api/import/runs');
  /** Build one part in the browser (its files' compressed bytes copied as they are) and preview it. */
  const previewPart = async (r: PartsRun) => {
    const chunks = await buildPart(fileSource(file!), r.parts[r.index]);
    const part = new File(chunks as BlobPart[], file!.name, { type: 'application/zip' });
    const q = `root=${encodeURIComponent(r.root)}&part=${r.index + 1}/${r.parts.length}${r.pack ? `&pack=${encodeURIComponent(r.pack)}` : ''}`;
    setPreview(await api.upload<PreviewResp>(`/api/import/preview?${q}`, 'archive', part));
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Add and Share" note="What you add is previewed, checked and confirmed before anything is written, after an automatic backup. Share your world, a campaign or what players may see as files." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'import', label: 'Add' },
          { id: 'export', label: 'Share' },
        ]}
      />
      {err && <ErrorBox error={err} />}
      {done && (
        <div data-testid="import-done">
          <Card className="border-ok/50 bg-ok/10 text-sm">{done}</Card>
        </div>
      )}
      {tab === 'import' && (
        <div className="space-y-4">
          <p className="text-sm text-dim" data-testid="import-doors">
            A backup? Restore it in{' '}
            <Link to="/backups" className="text-arcane underline">
              Backups
            </Link>
            . A .worldbook? Add it in{' '}
            <Link to="/worldbooks" className="text-arcane underline">
              Worldbooks
            </Link>
            . Your books&apos; rules?{' '}
            <Link to="/settings#rules" className="text-arcane underline">
              Settings, Rules packs
            </Link>
            .
          </p>
          <Card className="flex flex-wrap items-end gap-3" key={`records-${formKey}`}>
            <Field label="Records from files (a .zip of Markdown files)">
              <input type="file" accept=".zip,application/zip" onChange={(e) => (setFile(e.target.files?.[0] ?? null), setPreview(null), setNotesReport(null), setDone(null), setErr(null), setLarge(null), setRun(null))} />
            </Field>
            <button
              className="btn-primary"
              disabled={!file || busy}
              onClick={async () => {
                setBusy(true);
                setErr(null);
                try {
                  // First the archive's listing (read from the end of the file; nothing is unpacked or uploaded): is
                  // it too big to import in one go on this computer?
                  let entries: ZipEntry[] | null = null;
                  try {
                    entries = await listZip(fileSource(file!));
                  } catch {
                    entries = null; // not readable here: let the server say what's wrong with it
                  }
                  if (entries) {
                    const root = commonRoot(entries);
                    const check = await api.post<ImportCheck>('/api/import/check', { ...measure(entries, file!.size), root, paths: entries.map((e) => e.name) });
                    if (check.large) {
                      setLarge({ check, entries, root });
                      return;
                    }
                  }
                  setNotesReport(null);
                  setPreview(await api.upload<PreviewResp>('/api/import/preview', 'archive', file!));
                } catch (x) {
                  setErr(x as Error);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Upload size={14} /> {busy ? 'Reading…' : 'Preview'}
            </button>
            <p className={`text-xs text-dim w-full ${debug ? '' : 'hidden'}`}>
              Also available from the command line: <code>npm run import -- path/to/archive.zip</code> (add <code>--dry-run</code> to preview only).
            </p>
          </Card>
          <NotesImport
            key={`notes-${formKey}`}
            onReset={() => {
              if (notesReport) (setPreview(null), setNotesReport(null));
            }}
            onPreview={(p, report) => (setRun(null), setLarge(null), setDone(null), setResolutions({}), setPreview(p as PreviewResp), setNotesReport(report))}
          />
          {large && !run && (
            <div data-testid="large-import">
              <Card className="space-y-2 border-warn/50">
                <div className="font-display text-gold">A large archive</div>
                <p className="text-sm">
                  {large.check.reason}{' '}
                  {large.check.possible
                    ? `Add it in ${planParts(large.entries, { textBytes: large.check.partTextBytes, root: large.root, everyPart: large.check.everyPart }).length} parts: each is previewed and confirmed like any addition, one after another, and the links between records in different parts are made at the end.`
                    : 'It can’t be added as it is.'}
                </p>
                <div className="flex gap-2">
                  {large.check.possible && (
                    <button
                      className="btn-primary"
                      disabled={busy}
                      onClick={async () => {
                        const r: PartsRun = {
                          parts: planParts(large.entries, { textBytes: large.check.partTextBytes, root: large.root, everyPart: large.check.everyPart }),
                          index: 0,
                          root: large.root,
                          pack: large.check.pack ?? null,
                        };
                        setBusy(true);
                        setErr(null);
                        try {
                          setRun(r);
                          await previewPart(r);
                        } catch (x) {
                          setErr((x as Error).message);
                          setRun(null);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      <Upload size={14} /> Add in parts
                    </button>
                  )}
                  <button className="btn" onClick={() => setLarge(null)}>
                    Cancel
                  </button>
                </div>
              </Card>
            </div>
          )}
          {run && preview && (
            <div className="text-sm text-gold" data-testid="import-part">
              Part {run.index + 1} of {run.parts.length}
            </div>
          )}
          {preview && <ImportPreview p={preview} notes={!!notesReport} resolutions={resolutions} setResolutions={setResolutions} />}
          {preview && notesReport && <NotesReportCard report={notesReport} />}
          {preview && (
            <div className="flex gap-2">
              <button
                className="btn-primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setErr(null);
                  try {
                    const r = await api.post<CommitResp>('/api/import/commit', { token: preview.token, resolutions, ...(run ? { part: run.index + 1 } : {}) });
                    if (run && run.index + 1 < run.parts.length) {
                      // On to the next part: built and previewed the same way.
                      const next = { ...run, index: run.index + 1 };
                      setRun(next);
                      setResolutions({});
                      await previewPart(next);
                      return;
                    }
                    if (run) {
                      // The last part: links between records in different parts are made now.
                      await api.post('/api/import/relink', {});
                      setRun(null);
                      setLarge(null);
                    }
                    setDone(<AddedResult r={r} source={preview.summary.sourceName} parts={run?.parts.length} debug={debug} />);
                    setPreview(null);
                    setNotesReport(null);
                    setFile(null);
                    setFormKey((k) => k + 1);
                    await reloadIndex();
                    await reloadMeta();
                    // A setting's archive installs its pack (its realms, types and tools).
                    await packsChanged();
                    void reloadRuns();
                  } catch (x) {
                    setErr(`Nothing was added (the library is as it was): ${(x as Error).message}`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Check size={14} /> {run ? (run.index + 1 < run.parts.length ? `Confirm part ${run.index + 1} and go on` : 'Confirm the last part') : 'Confirm and add'}
              </button>
              <button className="btn" onClick={() => (setPreview(null), setNotesReport(null), run && (setRun(null), setLarge(null), void api.post('/api/import/relink', {})))}>
                {run ? 'Stop here' : 'Cancel'}
              </button>
            </div>
          )}
          <SharedFileCard />
          <Card title="Added before" flush>
            {!runs ? (
              <Loading inline />
            ) : (
              <DataTable
                rows={runs}
                rowKey={(r) => r.id}
                empty="Nothing added yet."
                columns={[
                  { key: 'started_at', label: 'When', sortable: true, className: 'text-xs whitespace-nowrap', render: (r) => new Date(r.started_at).toLocaleString() },
                  { key: 'source_name', label: 'Source', sortable: true },
                  {
                    key: 'status',
                    label: 'Status',
                    sortable: true,
                    render: (r) => <span className={r.status === 'failed' ? 'text-danger' : r.status === 'completed' ? 'text-ok' : ''}>{r.status}</span>,
                  },
                  { key: 'backup_file', label: 'Backup', className: 'text-xs text-dim', render: (r) => r.backup_file ?? '' },
                ]}
              />
            )}
          </Card>
        </div>
      )}
      {tab === 'export' && <ExportPanel />}
    </div>
  );
}

/** What happens to a record, in the GM's words. */
const ACTION_WORD: Record<string, string> = { create: 'New', update: 'Changed', unchanged: 'Unchanged', conflict: 'You changed it too' };

function ImportPreview({
  p,
  notes,
  resolutions,
  setResolutions,
}: {
  p: PreviewResp;
  /** From the GM's own notes, not a Worldkeeper archive. */
  notes: boolean;
  resolutions: Record<string, 'keep-local' | 'take-source'>;
  setResolutions: (r: Record<string, 'keep-local' | 'take-source'>) => void;
}) {
  const debug = useDebug();
  const s = p.summary;
  const [show, setShow] = useState<'actions' | 'skipped' | 'duplicates' | 'broken' | 'files'>('actions');
  const n = (k: string) => s.counts.byAction[k] ?? 0;
  const said = [n('create') && `${n('create')} new`, n('update') && `${n('update')} changed`, n('conflict') && `${n('conflict')} you changed too`, n('unchanged') && `${n('unchanged')} unchanged`].filter(Boolean);
  return (
    <div className="space-y-3">
      <p className="text-sm" data-testid="import-preview-summary">
        {s.entityCount} {s.entityCount === 1 ? 'record' : 'records'} in {s.sourceName.replace(/ \(your notes\)$/, '')}
        {said.length ? `: ${said.join(', ')}` : ''}. Nothing is added until you confirm.
      </p>
      <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${debug ? '' : 'hidden'}`}>
        <Stat
          label="Files"
          value={s.fileCount}
          sub={Object.entries(s.filesByKind)
            .map(([k, v]) => `${k} ${v}`)
            .join(' · ')}
        />
        <Stat
          label="Records"
          value={s.entityCount}
          sub={Object.entries(s.counts.byRealm)
            .map(([k, v]) => `${k} ${v}`)
            .join(' · ')}
        />
        <Stat
          label="Actions"
          value={Object.values(s.counts.byAction).reduce((a, b) => a + b, 0)}
          sub={Object.entries(s.counts.byAction)
            .map(([k, v]) => `${k} ${v}`)
            .join(' · ')}
        />
        <Stat label="Broken references" value={s.brokenRefs.length} sub={`${s.duplicates.length} duplicate IDs resolved · ${s.skipped.length} skipped blocks`} />
      </div>
      {s.warnings.map((w, i) => (
        <div key={i} className="text-sm text-warn flex gap-1">
          <AlertTriangle size={14} /> {w}
        </div>
      ))}
      {s.protectedDocs.map((d) => (
        <div key={d.path} className="text-sm text-warn">
          Protected: {d.path}. {d.note}
        </div>
      ))}
      {s.missingFromSource.length > 0 && !notes && (
        <div className="text-sm text-dim">
          {s.missingFromSource.length} {s.missingFromSource.length === 1 ? 'record' : 'records'} added from an earlier copy of these files {s.missingFromSource.length === 1 ? 'is' : 'are'} not in this one.{' '}
          {s.missingFromSource.length === 1 ? 'It is' : 'They are'} kept, never deleted.
        </div>
      )}
      {s.conflicts.length > 0 && (
        <Card className="border-warn/50 space-y-1">
          <div className="text-warn text-sm font-medium">Conflicts: you edited these records and the source also changed. Default keeps your version.</div>
          {s.conflicts.map((c) => (
            <div key={c.id} className="flex items-center gap-2 text-sm">
              <span className="flex-1">
                {c.name}{' '}
                <span className="text-xs text-dim">
                  {debug ? `${c.id} · ` : ''}
                  {c.note}
                </span>
              </span>
              <select className="input w-auto" value={resolutions[c.id] ?? 'keep-local'} onChange={(e) => setResolutions({ ...resolutions, [c.id]: e.target.value as 'keep-local' | 'take-source' })}>
                <option value="keep-local">Keep my version</option>
                <option value="take-source">Take source (mine kept in history)</option>
              </select>
            </div>
          ))}
        </Card>
      )}
      {debug && <Segmented size="sm" label="Show" value={show} onChange={setShow} options={(['actions', 'skipped', 'duplicates', 'broken', 'files'] as const).map((k) => ({ value: k, label: k }))} />}
      <Card flush>
        {show === 'actions' && (
          <DataTable
            maxHeight="50vh"
            rows={p.entities.filter((e) => e.action !== 'unchanged')}
            rowKey={(e) => e.id}
            empty="Every record is unchanged. Adding these files again changes nothing."
            columns={[
              ...(debug ? [{ key: 'id', label: 'ID', sortable: true, className: 'text-xs' }] : []),
              { key: 'name', label: 'Name', sortable: true },
              { key: 'type', label: 'Type', sortable: true, render: (e) => <TypeBadge type={e.type} /> },
              {
                key: 'action',
                label: 'What happens',
                sortable: true,
                render: (e) => <span className={e.action === 'conflict' ? 'text-warn' : e.action === 'create' ? 'text-ok' : ''}>{ACTION_WORD[e.action] ?? e.action}</span>,
              },
            ]}
          />
        )}
        {show === 'skipped' && (
          <DataTable
            maxHeight="50vh"
            rows={s.skipped}
            rowKey={(_, i) => i}
            columns={[
              { key: 'id', label: 'ID', sortable: true, className: 'text-xs' },
              { key: 'file', label: 'Where', sortable: true, className: 'text-xs', render: (k) => `${k.file}:${k.line}` },
              { key: 'reason', label: 'Reason', className: 'text-sm' },
            ]}
          />
        )}
        {show === 'duplicates' && (
          <DataTable
            maxHeight="50vh"
            rows={s.duplicates}
            rowKey={(d) => d.id}
            columns={[
              { key: 'id', label: 'ID', sortable: true, className: 'text-xs' },
              { key: 'candidates', label: 'Candidates', className: 'text-xs', render: (d) => d.candidates.join(', ') },
              { key: 'chosen', label: 'Kept', className: 'text-sm', render: (d) => `kept ${d.chosen} (${d.reason})` },
            ]}
          />
        )}
        {show === 'broken' && (
          <DataTable
            maxHeight="50vh"
            rows={s.brokenRefs}
            rowKey={(_, i) => i}
            columns={[
              { key: 'from', label: 'From', sortable: true },
              { key: 'ref', label: 'Missing', sortable: true, className: 'text-danger', render: (b) => `→ ${b.ref}` },
            ]}
          />
        )}
        {show === 'files' && (
          <DataTable
            maxHeight="50vh"
            rows={Object.entries(s.filesByKind).map(([kind, count]) => ({ kind, count }))}
            rowKey={(f) => f.kind}
            columns={[
              { key: 'kind', label: 'Kind', sortable: true },
              { key: 'count', label: 'Files', sortable: true, num: true },
            ]}
          />
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <Card>
      <div className="text-xs uppercase tracking-wider text-dim">{label}</div>
      <div className="text-2xl font-display text-gold num">{value}</div>
      {sub && <div className="text-[11px] text-dim mt-1">{sub}</div>}
    </Card>
  );
}

function ExportPanel() {
  const { data: campaigns } = useApi<{ id: number; title: string }[]>('/api/campaigns');
  const items: [string, string, string][] = [
    ['/api/export/full', 'Full world ZIP', 'Markdown library + complete JSON data + every original source file + map images.'],
    ['/api/export/markdown', 'Markdown library', 'One file per record in the library format. Can be added to any library.'],
    ['/api/export/json', 'JSON data export', 'Every table (records, history, campaigns, maps). Loads into an empty library.'],
    ['/api/export/player', 'Player-safe export', 'Only revealed records, published maps, visible quests and published recaps. No secrets.'],
  ];
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        {items.map(([href, t, d]) => (
          <a key={href} href={href} className="panel p-4 hover:border-gold/60 block">
            <div className="flex items-center gap-2 text-gold font-display">
              <Download size={15} /> {t}
            </div>
            <p className="text-sm text-dim mt-1">{d}</p>
          </a>
        ))}
      </div>
      <Card title="One campaign">
        <div className="flex flex-wrap gap-2">
          {campaigns?.map((c) => (
            <a key={c.id} className="btn" href={`/api/export/campaign/${c.id}`}>
              <Download size={13} /> {c.title}
            </a>
          ))}
          {campaigns && !campaigns.length && <Empty compact title="No campaigns." />}
        </div>
      </Card>
    </div>
  );
}

/** Bringing in a campaign or a whole world someone shared (moved here from Share, which is all downloads: library-2). */
function SharedFileCard() {
  const [jsonErr, setJsonErr] = useState<Error | null>(null);
  return (
    <Card title="A campaign or a whole world someone shared (.json or .zip)">
      <p className="text-xs text-dim mb-2">
        A campaign is added as a new campaign; anything it refers to that this library doesn&apos;t have is listed. A whole world (Full world ZIP, or JSON data) loads only into an empty library: to
        keep this one, open it as a new library in{' '}
        <Link to="/libraries" className="text-arcane underline">
          Libraries
        </Link>
        .
      </p>
      {jsonErr && <ErrorBox error={jsonErr} />}
      <input
        type="file"
        accept="application/json,.json,.zip,application/zip"
        aria-label="Shared file"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const r = await api.upload<{ missing?: { world: string | null; packs: string[]; records: string[]; maps: string[] } }>('/api/import/json', 'file', f);
            const m = r.missing;
            const lines = m
              ? [
                  m.world && `its world, ${m.world}`,
                  m.packs.length && `the worldbooks ${m.packs.join(', ')}`,
                  m.records.length && `${m.records.length} record${m.records.length === 1 ? '' : 's'} it refers to (${m.records.slice(0, 8).join(', ')}${m.records.length > 8 ? '…' : ''})`,
                  m.maps.length && `the maps ${m.maps.join(', ')} (its travel on them was left out)`,
                ].filter(Boolean)
              : [];
            if (lines.length) window.alert(`The campaign was added. This library doesn't have:\n\n- ${lines.join('\n- ')}`);
            location.reload();
          } catch (x) {
            setJsonErr(x as Error);
          }
        }}
      />
    </Card>
  );
}

interface CommitResp {
  result: { created: number; updated: number; unchanged: number; conflictsKept: number; conflictsReplaced: number; relationships: number };
  backup: { file: string } | null;
  pictures?: number;
  /** The first few records made or changed, by name. */
  records?: { id: string; name: string; created: boolean }[];
  /** How many of them wait as Proposed for the GM's approval. */
  proposed?: number;
}

/** What adding made, in words, with the way to the records (library-8). */
function AddedResult({ r, source, parts, debug }: { r: CommitResp; source: string; parts?: number; debug: boolean }) {
  const made = r.result.created;
  const changed = r.result.updated + r.result.conflictsReplaced;
  const names = r.records ?? [];
  const total = made + changed;
  const from = source.replace(/ \(your notes\)$/, '').replace(/ \(part \d+ of \d+\)$/, '');
  const counts = [made && `${made} ${made === 1 ? 'record' : 'records'} added`, changed && `${changed} changed`].filter(Boolean).join(' and ');
  const one = total === 1 && names.length === 1 ? names[0] : null;
  return (
    <div className="space-y-1">
      <p className="text-ok font-medium">
        {parts ? `All ${parts} parts added, and the links between them made. ` : ''}
        {total ? `${counts} from ${from}` : `Nothing changed: ${from} matches what the library has`}
        {names.length > 0 && (
          <>
            {': '}
            {names.map((x, i) => (
              <span key={x.id}>
                {i > 0 && ', '}
                <EntityLink id={x.id}>{x.name}</EntityLink>
              </span>
            ))}
            {total > names.length ? ` and ${total - names.length} more` : ''}
          </>
        )}
        .
      </p>
      {!!r.proposed && (
        <p>
          {r.proposed === total ? (total === 1 ? 'It is' : 'They are') : `${r.proposed} of them are`} Proposed until you approve {r.proposed === 1 ? 'it' : 'them'}:{' '}
          <Link to="/review" className="btn ml-1">
            Review {r.proposed === 1 ? 'it' : 'them'}
          </Link>{' '}
          <Link to="/browse/all?canon=PROPOSED" className="btn-ghost">
            See them in All Lore
          </Link>
        </p>
      )}
      {!r.proposed && total > 0 && !one && (
        <p>
          <Link to="/browse/all" className="text-arcane underline">
            See them in All Lore
          </Link>
        </p>
      )}
      <p className="text-dim">
        {r.pictures ? `${r.pictures} ${r.pictures === 1 ? 'picture' : 'pictures'} put on their records. ` : ''}
        {r.result.conflictsKept ? `${r.result.conflictsKept} ${r.result.conflictsKept === 1 ? 'record you had changed was' : 'records you had changed were'} kept as yours. ` : ''}
        {r.backup ? `A backup was made first${debug ? ` (${r.backup.file})` : ''}.` : ''}
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ Canon review
interface Review {
  modified: { id: string; name: string; type: string; updated_at: string }[];
  /** Proposed records with no proposal open for them (from files or notes): approved or rejected beside the proposals. */
  proposed: { id: string; name: string; type: string; origin: string; created_at: string }[];
  conflicts: { id: string; name: string }[];
  missingSources: { id: string; name: string; origin: string }[];
  duplicates: { records: { id: string; name: string; type: string }[]; acknowledgedDualRole: boolean }[];
  broken: { references: { from: string; from_name: string; ref: string; where: string }[] };
  proposals: { id: number; kind: string; entity_id: string | null; entity_name: string | null; title: string; reason: string; status: string; payload: Record<string, unknown>; created_at: string }[];
  importDuplicates: { id: string; candidates: string[]; chosen: string; reason: string }[];
  importWarnings: string[];
}

export function ReviewPage() {
  const debug = useDebug();
  const { roles } = usePacks();
  const { data, reload, error } = useApi<Review>('/api/review');
  const [tab, setTab] = useState<'proposals' | 'modified' | 'duplicates' | 'conflicts' | 'sources'>('proposals');
  const [diffFor, setDiffFor] = useState<string | null>(null);
  const { toast, node } = useToast();
  const { reloadIndex } = useAppState();
  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const decide = async (id: number, decision: string) => {
    const note = decision === 'approved' ? '' : ((await askText({ title: decision === 'revise' ? 'What needs revising?' : 'Reason for rejecting (optional)', multiline: true })) ?? '');
    await api.post(`/api/proposals/${id}`, { decision, note });
    toast(`Proposal ${decision}`);
    void reload();
    void reloadIndex();
  };
  /** Proposed records (library-1): approve as canon, or reject (set aside, archived; its history keeps it). */
  const decideRecords = async (ids: string[], decision: 'approve' | 'reject', what: string) => {
    if (decision === 'reject' && !(await ask({ title: `Reject ${what}?`, body: 'Rejected records are set aside (archived): they leave the lists. Nothing is deleted; tick Include archived in All Lore to find them again.', confirmLabel: 'Reject', danger: true })))
      return;
    if (decision === 'approve' && ids.length > 1 && !(await ask({ title: `Approve ${what}?`, body: 'They become canon.', confirmLabel: `Approve ${ids.length}` }))) return;
    const r = await api.post<{ changed: number }>('/api/review/records', { ids, decision });
    toast(`${r.changed} ${r.changed === 1 ? 'record' : 'records'} ${decision === 'approve' ? 'approved as canon' : 'rejected and set aside'}`);
    void reload();
    void reloadIndex();
  };
  const waiting = data.proposals.length + data.proposed.length;
  // Everything Approve all covers: the proposed records, and new-record proposals (a campaign's change is looked at one by one).
  const approveAllIds = [...data.proposed.map((r) => r.id), ...data.proposals.filter((p) => p.kind === 'new_entity' && p.entity_id).map((p) => p.entity_id!)];
  return (
    <div className="space-y-4">
      {node}
      <PageHeader title="Canon Review" subtitle="Nothing becomes canon without your approval here." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'proposals', label: `Awaiting approval (${waiting})` },
          { id: 'modified', label: `Changed canon (${data.modified.length})` },
          { id: 'duplicates', label: `Possible duplicates (${data.duplicates.length})` },
          { id: 'conflicts', label: `Conflicts (${data.conflicts.length})` },
          ...(debug ? [{ id: 'sources' as const, label: `Missing sources (${data.missingSources.length})` }] : []),
        ]}
      />
      {tab === 'proposals' && (
        <div className="space-y-2">
          {approveAllIds.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-primary" onClick={() => void decideRecords(approveAllIds, 'approve', `all ${approveAllIds.length} records`)} data-testid="approve-all">
                <Check size={14} /> Approve all ({approveAllIds.length})
              </button>
              <span className="text-xs text-dim">Every new record waiting here becomes canon.</span>
            </div>
          )}
          {data.proposals.map((p) => (
            <Card key={p.id} className="flex flex-wrap gap-3 items-start">
              <div className="flex-1 min-w-60">
                <div className="text-xs text-dim">
                  {p.kind === 'new_entity' ? 'New record' : p.kind === 'campaign_promotion' ? 'From a campaign' : p.kind} · {new Date(p.created_at).toLocaleString()}{' '}
                  {p.status === 'revise' && '· needs revision'}
                </div>
                <div className="font-medium">{p.title}</div>
                {p.entity_id && <EntityLink id={p.entity_id}>{p.entity_name ?? p.entity_id}</EntityLink>}
                {p.kind === 'campaign_promotion' && (
                  <div className="text-sm mt-1">
                    From campaign <strong>{String(p.payload.campaign)}</strong>: set <em>{String(p.payload.field)}</em> to <strong>{String(p.payload.value)}</strong> in the world record.
                  </div>
                )}
                {p.reason && <div className="text-xs text-dim mt-1">Reason: {p.reason}</div>}
              </div>
              <div className="flex gap-1">
                <button className="btn-primary" onClick={() => decide(p.id, 'approved')}>
                  <Check size={14} /> Approve
                </button>
                <button className="btn" onClick={() => decide(p.id, 'revise')}>
                  <Pencil size={14} /> Revise
                </button>
                <button className="btn-danger" onClick={() => decide(p.id, 'rejected')}>
                  <X size={14} /> Reject
                </button>
              </div>
            </Card>
          ))}
          {data.proposed.map((r) => (
            <div key={r.id} data-testid="proposed-record">
            <Card className="flex flex-wrap gap-3 items-start">
              <div className="flex-1 min-w-60">
                <div className="text-xs text-dim">
                  {r.origin === 'import' ? 'Brought in from files' : 'Proposed record'} · {new Date(r.created_at).toLocaleString()}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <EntityLink id={r.id} className="font-medium">
                    {r.name}
                  </EntityLink>
                  <TypeBadge type={r.type} />
                  {debug && <span className="text-xs text-dim">{r.id}</span>}
                </div>
              </div>
              <div className="flex gap-1">
                <button className="btn-primary" onClick={() => void decideRecords([r.id], 'approve', r.name)} aria-label={`Approve ${r.name}`}>
                  <Check size={14} /> Approve
                </button>
                <button className="btn-danger" onClick={() => void decideRecords([r.id], 'reject', r.name)} aria-label={`Reject ${r.name}`}>
                  <X size={14} /> Reject
                </button>
              </div>
            </Card>
            </div>
          ))}
          {!waiting && <Empty title="Nothing awaiting approval." />}
        </div>
      )}
      {tab === 'modified' && (
        <div className="space-y-2">
          <p className="text-sm text-dim">Records you or a campaign changed since their text was last approved. Approve the change, or go back to the approved text. A worldbook&apos;s own corrections aren&apos;t listed.</p>
          {data.modified.map((m) => (
            <Card key={m.id}>
              <div className="flex flex-wrap items-center gap-2">
                <EntityLink id={m.id}>{m.name}</EntityLink>
                <span className="text-xs text-dim">
                  {debug ? `${m.id} · ` : ''}edited {new Date(m.updated_at).toLocaleString()}
                </span>
                <div className="ml-auto flex gap-1">
                  <button className="btn" onClick={() => setDiffFor(diffFor === m.id ? null : m.id)}>
                    Show changes
                  </button>
                  <button
                    className="btn-primary"
                    onClick={async () => {
                      await api.post(`/api/review/${m.id}`, { decision: 'approve', note: (await askText({ title: 'Approval note (optional)', multiline: true })) ?? '' });
                      void reload();
                    }}
                  >
                    <Check size={14} /> Approve
                  </button>
                  <button
                    className="btn-danger"
                    onClick={async () => {
                      if (!(await ask({ body: 'Revert to the last reviewed text? The edited version stays in history.', danger: true, confirmLabel: 'Revert' }))) return;
                      await api.post(`/api/review/${m.id}`, { decision: 'revert' });
                      void reload();
                    }}
                  >
                    <RotateCcw size={14} /> Revert
                  </button>
                </div>
              </div>
              {diffFor === m.id && <ModifiedDiff id={m.id} />}
            </Card>
          ))}
          {!data.modified.length && <Empty title="No canon records have unreviewed edits." />}
        </div>
      )}
      {tab === 'duplicates' && (
        <div className="space-y-2">
          <p className="text-sm text-dim">Records that share a name. Many are deliberate, such as a city and the faction of the same name; link them with “Same being as” instead of merging. Where two really are the same thing, open the one to keep and choose <b>More → Merge another record into this</b>.</p>
          {data.duplicates.map((d, i) => (
            <Card key={i} className="text-sm flex flex-wrap gap-3">
              {d.records.map((r) => (
                <span key={r.id}>
                  <EntityLink id={r.id}>{r.name}</EntityLink> {debug && <span className="text-xs text-dim">{r.id}</span>} <TypeBadge type={r.type} />
                </span>
              ))}
              {d.acknowledgedDualRole && <Badge tone="ok">linked dual role</Badge>}
            </Card>
          ))}
          {debug && data.importDuplicates.length > 0 && (
            <details className="panel p-3 text-sm">
              <summary className="cursor-pointer">Duplicate IDs resolved during the last import ({data.importDuplicates.length})</summary>
              {data.importDuplicates.map((d) => (
                <div key={d.id} className="text-xs mt-1">
                  {d.id}: kept {d.chosen} ({d.reason})
                </div>
              ))}
            </details>
          )}
        </div>
      )}
      {tab === 'conflicts' && (
        <div className="space-y-2">
          <SimpleList rows={data.conflicts.map((r) => ({ id: r.id, name: r.name }))} empty="No records are marked CONFLICT." />
          <p className="text-sm">
            {roles['register.conflicts'] && (
              <>
                See also <EntityLink id={roles['register.conflicts']} />
                {roles['register.decisions-required'] && (
                  <>
                    {' '}
                    and <EntityLink id={roles['register.decisions-required']} />
                  </>
                )}
                .
              </>
            )}
            {debug && (
              <>
                {' '}
                <Link to="/broken" className="text-arcane underline">
                  Broken references
                </Link>{' '}
                ({data.broken.references.length}).
              </>
            )}
          </p>
        </div>
      )}
      {tab === 'sources' && <SimpleList rows={data.missingSources.map((r) => ({ id: r.id, name: r.name, extra: r.origin }))} empty="Every record has a source reference." />}
    </div>
  );
}

function ModifiedDiff({ id }: { id: string }) {
  const { data } = useApi<{ entity: Entity; baseline: { revisionId: number } | null }>(`/api/entities/${id}`);
  const { data: rev } = useApi<{ snapshot: Entity }>(data?.baseline ? `/api/revisions/${data.baseline.revisionId}` : null);
  if (!data || !rev) return <Loading />;
  const fieldsChanged = JSON.stringify(rev.snapshot.fields) !== JSON.stringify(data.entity.fields) || rev.snapshot.name !== data.entity.name || rev.snapshot.canon_status !== data.entity.canon_status;
  return (
    <div className="mt-2 space-y-2">
      {fieldsChanged && (
        <div className="text-xs">
          Metadata changed: name “{rev.snapshot.name}” → “{data.entity.name}”, status {rev.snapshot.canon_status} → {data.entity.canon_status}, fields {JSON.stringify(rev.snapshot.fields)} →{' '}
          {JSON.stringify(data.entity.fields)}
        </div>
      )}
      <DiffView before={rev.snapshot.body} after={data.entity.body} />
    </div>
  );
}

function SimpleList({ rows, empty }: { rows: { id: string; name: string; extra?: string }[]; empty: string }) {
  const debug = useDebug();
  if (!rows.length) return <Empty title={empty} />;
  return (
    <Card className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1 text-sm">
      {rows.map((r) => (
        <div key={r.id}>
          <EntityLink id={r.id}>{r.name}</EntityLink>{' '}
          {debug && (
            <span className="text-xs text-dim">
              {r.id} {r.extra}
            </span>
          )}
        </div>
      ))}
    </Card>
  );
}

// ------------------------------------------------------------------ Broken references
export function BrokenPage() {
  const { data } = useApi<{ references: { from: string; from_name: string; ref: string; where: string }[]; danglingRelationships: unknown[] }>('/api/broken');
  return (
    <div className="space-y-4">
      <PageHeader
        title="Broken References"
        subtitle="Links in your records to records that no longer exist, such as a worldbook's after it is removed."
        note="@[Name] mentions, `Name [ID]` references and relationships that point at a record that does not exist."
      />
      {!data ? (
        <Loading />
      ) : !data.references.length && !data.danglingRelationships.length ? (
        <Empty icon={<Check size={20} className="text-ok" />} title="No broken references.">
          Every cross-reference resolves.
        </Empty>
      ) : (
        <Card flush>
          <DataTable
            rows={data.references}
            rowKey={(_, i) => i}
            columns={[
              { key: 'from', label: 'From', sortValue: (r) => r.from_name, render: (r) => <EntityLink id={r.from}>{r.from_name}</EntityLink> },
              { key: 'ref', label: 'Points at', sortable: true, className: 'text-danger' },
              { key: 'where', label: 'Where', sortable: true, className: 'text-xs text-dim' },
            ]}
          />
          {data.danglingRelationships.length > 0 && <p className="p-3 text-sm text-danger">{data.danglingRelationships.length} relationships point to deleted records.</p>}
        </Card>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Consistency
interface Problem {
  check: string;
  severity: 'error' | 'warning';
  message: string;
  ids: string[];
}

/** Things in the library that don't agree with each other. A report only: fix each by hand from its links. */
export function ConsistencyPage() {
  const { data, reload, loading } = useApi<{ checked: number; problems: Problem[] }>('/api/library/consistency');
  // Links in the text to records that are gone (after a worldbook is removed, say) are listed on their own page (library-15).
  const { data: broken } = useApi<{ references: unknown[]; danglingRelationships: unknown[] }>('/api/broken');
  const goneLinks = broken ? broken.references.length + broken.danglingRelationships.length : 0;
  const groups = new Map<string, Problem[]>();
  for (const p of data?.problems ?? []) groups.set(p.check, [...(groups.get(p.check) ?? []), p]);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Consistency Check"
        subtitle="Things in the library that don't agree with each other."
        note="A report only: nothing is changed. Missing records, broken links, people with two homes, duplicate names, campaign tools pointing at records that are gone, and revealed pages players would see as empty."
        actions={
          <button className="btn" onClick={reload} disabled={loading}>
            Check again
          </button>
        }
      />
      {goneLinks > 0 && (
        <div data-testid="broken-links-line">
        <Card className="border-warn/50 text-sm flex flex-wrap items-center gap-2">
          <AlertTriangle size={14} className="text-warn" aria-hidden />
          <span className="flex-1">
            {goneLinks} {goneLinks === 1 ? 'link leads' : 'links lead'} to records that no longer exist.
          </span>
          <Link to="/broken" className="btn">
            See them
          </Link>
        </Card>
        </div>
      )}
      {!data ? (
        <Loading />
      ) : !data.problems.length ? (
        <Empty icon={<Check size={20} className="text-ok" />} title={`All ${data.checked} records agree with each other.`} />
      ) : (
        <>
          <p className="text-sm text-dim">
            {data.checked} records checked. {data.problems.filter((p) => p.severity === 'error').length} problems and {data.problems.filter((p) => p.severity === 'warning').length} things to look at.
          </p>
          {[...groups.entries()].map(([check, list]) => (
            <details key={check} className="panel" open={list.length <= 8}>
              <summary className="px-4 py-2 cursor-pointer flex items-center gap-2">
                <span className={list[0].severity === 'error' ? 'text-danger' : 'text-gold'}>{check}</span>
                <span className="text-xs text-dim">{list.length}</span>
              </summary>
              <ul className="divide-y divide-line text-sm">
                {list.map((p, i) => (
                  <li key={i} className="px-4 py-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="flex-1 min-w-[16rem]">{p.message}</span>
                    {p.ids.map((id) => (
                      <EntityLink key={id} id={id} className="text-xs" />
                    ))}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Open questions
type QuestionStatus = 'kept' | 'filled' | 'todo';
interface OpenQuestion {
  id: string;
  name: string;
  type: string;
  section: string;
  text: string;
  status: QuestionStatus;
  by: string[];
  note?: string;
}
const QUESTION_LABEL: Record<QuestionStatus, string> = { todo: 'Still to do', filled: 'Filled by an addition', kept: 'Open on purpose' };
const QUESTION_TONE: Record<QuestionStatus, Tone> = { todo: 'gold', filled: 'ok', kept: 'arcane' };

export function OpenQuestionsPage() {
  const { data, error } = useApi<{ questions: OpenQuestion[]; counts: Record<QuestionStatus, number> }>('/api/library/open-questions');
  const [tab, setTab] = useState<QuestionStatus | 'all'>('todo');
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const list = (data?.questions ?? []).filter(
    (x) => (tab === 'all' || x.status === tab) && (!needle || `${x.name} ${x.section} ${x.text} ${x.note ?? ''}`.toLowerCase().includes(needle)),
  );
  const groups = new Map<string, OpenQuestion[]>();
  for (const x of list) groups.set(x.type, [...(groups.get(x.type) ?? []), x]);
  const total = data ? data.questions.length : 0;
  return (
    <div className="space-y-4">
      <PageHeader
        title="Open Questions"
        subtitle="Everything the library leaves undefined, and where each one stands."
        note="A report only: nothing is changed. Some questions are open on purpose (the world's mysteries). Some have been answered by Worldkeeper's additions, linked here. The rest are still to do. The Undefined Lore Register lists the subjects the archive left open deliberately."
      />
      {error ? (
        <Empty title="Open Questions come with the Oros worldbook" action={<Link className="btn" to="/worldbooks">Worldbooks</Link>}>
          They track what the setting's archive leaves undefined. Add the Oros worldbook to this library (Library → Worldbooks) to use them.
        </Empty>
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <p className="text-sm text-dim">
            {total} open questions: {data.counts.todo} still to do, {data.counts.filled} filled by an addition, {data.counts.kept} open on purpose.
          </p>
          <Tabs
            tabs={[
              { id: 'todo', label: `Still to do (${data.counts.todo})` },
              { id: 'filled', label: `Filled (${data.counts.filled})` },
              { id: 'kept', label: `Open on purpose (${data.counts.kept})` },
              { id: 'all', label: `All (${total})` },
            ]}
            value={tab}
            onChange={setTab}
          />
          <input className="input w-full max-w-md" placeholder="Search the questions" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the questions" />
          {!list.length ? (
            <Empty title="Nothing here." />
          ) : (
            [...groups.entries()].map(([type, items]) => (
              <details key={type} className="panel" open={items.length <= 12}>
                <summary className="px-4 py-2 cursor-pointer flex items-center gap-2">
                  <TypeBadge type={type} />
                  <span className="text-xs text-dim">{items.length}</span>
                </summary>
                <ul className="divide-y divide-line text-sm">
                  {items.map((x, i) => (
                    <li key={`${x.id}-${i}`} className="px-4 py-2 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <EntityLink id={x.id} className="font-medium" />
                        <span className="text-xs text-dim">{x.section}</span>
                        <Badge tone={QUESTION_TONE[x.status]}>{QUESTION_LABEL[x.status]}</Badge>
                      </div>
                      {x.text && <p className="text-dim">{x.text}</p>}
                      {(x.note || x.by.length > 0) && (
                        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          {x.note && <span>{x.note}</span>}
                          {x.by.length > 0 && (
                            <span className="text-xs text-dim">
                              {x.status === 'todo' ? 'Partly filled by' : 'Filled by'}{' '}
                              {x.by.map((id, j) => (
                                <span key={id}>
                                  {j > 0 && ', '}
                                  <EntityLink id={id} />
                                </span>
                              ))}
                            </span>
                          )}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            ))
          )}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ History
/** A reason as the GM reads it: without the project's decision numbers ("(owner decision, X-123)"), unless technical details are on. */
const plainReason = (reason: string, debug: boolean) => (debug ? reason : reason.replace(/\s*\((?:owner decision, )?[A-Z]{2,5}-\d+\)/g, ''));
const HISTORY_CHANGE: Record<string, string> = {
  edit: 'Edited',
  create: 'Created',
  revert: 'Restored',
  import: 'From a worldbook or file',
  'pre-import': 'Before an update',
  worldbook: 'Worldbook correction',
  bulk: 'Changed with others',
  merge: 'Merged',
  approved: 'Approved',
  'canon-approval': 'Approved as canon',
};

export function HistoryPage() {
  const debug = useDebug();
  // ?all=1 (from a worldbook's update): the worldbook's changes shown too.
  const { search } = useLocation();
  const [all, setAll] = useState(() => new URLSearchParams(search).get('all') === '1');
  const { data } = useApi<{ id: number; entity_id: string; name: string | null; version: number; change_type: string; reason: string; created_at: string }[]>(
    `/api/history?limit=300${all ? '&all=1' : ''}`,
  );
  return (
    <div className="space-y-4">
      <PageHeader title="Change History" subtitle="Every change to every record: what, when and why." />
      <CheckBox checked={all} onChange={setAll}>
        Also show changes made by worldbooks and updates
      </CheckBox>
      <Card flush>
        {!data ? (
          <Loading />
        ) : (
          <DataTable
            rows={data}
            rowKey={(r) => r.id}
            empty="No edits yet."
            columns={[
              { key: 'created_at', label: 'When', sortable: true, className: 'text-xs whitespace-nowrap', render: (r) => new Date(r.created_at).toLocaleString() },
              {
                key: 'name',
                label: 'Record',
                sortValue: (r) => r.name ?? r.entity_id,
                render: (r) => (
                  <>
                    <EntityLink id={r.entity_id}>{r.name ?? r.entity_id}</EntityLink> <span className="text-xs text-dim num">v{r.version}</span>
                  </>
                ),
              },
              { key: 'change_type', label: 'Change', sortable: true, render: (r) => (debug ? r.change_type : (HISTORY_CHANGE[r.change_type] ?? r.change_type)) },
              { key: 'reason', label: 'Reason', className: 'text-sm', render: (r) => plainReason(r.reason, debug) },
            ]}
          />
        )}
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Backups
interface Backup {
  file: string;
  size: number;
  created_at: string;
  reason: string;
}

export function BackupsPage() {
  const { data, reload } = useApi<Backup[]>('/api/backups');
  const { data: session } = useApi<{ remote: boolean }>('/api/remote/session');
  const debug = useDebug();
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  // The backup just made (1.1.32, library-17, jobs-14): said in words, with where it is and a way to save a copy.
  const [made, setMade] = useState<(Backup & { folder?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const { reloadIndex, reloadMeta } = useAppState();
  const afterRestore = async (r: { safetyBackup: string }) => {
    setMade(null);
    setMsg(`Restored. What was here before is kept as a backup made just now (${backupWhen(new Date().toISOString())}), so this can be undone.${debug ? ` (${r.safetyBackup})` : ''}`);
    await reloadIndex();
    await reloadMeta();
    void reload();
  };
  const restore = async (b: Backup) => {
    if (
      !(await ask({
        title: 'Restore backup?',
        body: `Everything in this library will be replaced by the backup from ${backupWhen(b.created_at)}. A backup of what is here now is made first, so this can be undone.`,
        danger: true,
        confirmLabel: 'Restore',
      }))
    )
      return;
    try {
      await afterRestore(await api.post(`/api/backups/${encodeURIComponent(b.file)}/restore`));
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  const backUp = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      setMade(await api.post<Backup & { folder?: string }>('/api/backups', { reason: 'manual' }));
      void reload();
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const where = session?.remote ? 'on the computer the app runs on' : 'on this computer';
  return (
    <div className="space-y-4">
      <PageHeader
        title="Backups"
        subtitle={`A backup of this library is made automatically every day, before every import and before every restore. They are kept ${where}.`}
        actions={
          <>
            <button className="btn-primary" disabled={busy} onClick={() => void backUp()} data-testid="back-up-library">
              <Archive size={14} /> {busy ? 'Backing up…' : 'Back up this library'}
            </button>
            <a className="btn" href="/api/libraries/everything" download title="Every library, your books’ rules and worldbooks, in one file to keep somewhere else (not your publishing token)">
              <Download size={14} /> Back up everything <span className="text-dim">(one file to keep elsewhere)</span>
            </a>
          </>
        }
      />
      {err && <ErrorBox error={err} />}
      {made && (
        <Card className="border-ok/50 bg-ok/10 text-sm space-y-2">
          <p role="status">
            <b className="text-ok">Backed up just now</b> ({sizeText(made.size)}). It is kept {where}
            {made.folder ? (
              <>
                , in <code className="break-all">{made.folder}</code>
              </>
            ) : null}
            . To keep a copy somewhere else, such as a USB stick or another computer:
          </p>
          <a className="btn" href={`/api/backups/${encodeURIComponent(made.file)}`} download>
            <Download size={14} /> Save a copy
          </a>
        </Card>
      )}
      {msg && <Card className="border-ok/50 bg-ok/10 text-sm text-ok">{msg}</Card>}
      <Card flush>
        {!data ? (
          <Loading />
        ) : (
          <DataTable
            rows={data}
            rowKey={(b) => b.file}
            empty="No backups yet."
            columns={[
              {
                key: 'file',
                label: 'Made',
                sortValue: (b) => b.created_at,
                render: (b) => (
                  <>
                    <div className={`text-sm ${made?.file === b.file ? 'text-ok font-medium' : ''}`}>
                      {backupWhen(b.created_at)}
                      {made?.file === b.file && ' (just now)'}
                    </div>
                    <div className="text-xs text-dim">{backupWhy(b.file)}</div>
                    {debug && <div className="text-xs text-dim font-mono break-all">{b.file}</div>}
                  </>
                ),
              },
              { key: 'size', label: 'Size', sortable: true, num: true, className: 'text-xs whitespace-nowrap', render: (b) => sizeText(b.size) },
              {
                key: 'actions',
                label: <span className="sr-only">Actions</span>,
                align: 'right',
                className: 'whitespace-nowrap',
                render: (b) => (
                  <>
                    <a className="btn" href={`/api/backups/${encodeURIComponent(b.file)}`} download title="Download this backup, to keep it somewhere else" aria-label={`Save a copy of the backup from ${backupWhen(b.created_at)}`}>
                      <Download size={13} /> Save a copy
                    </a>{' '}
                    <button className="btn" onClick={() => void restore(b)} aria-label={`Restore the backup from ${backupWhen(b.created_at)}`}>
                      <RotateCcw size={13} /> Restore
                    </button>
                  </>
                ),
              },
            ]}
          />
        )}
      </Card>
      <Card>
        <Field label="Restore from a backup file (.wkbackup.zip)">
          <input
            type="file"
            accept=".zip"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f || !(await ask({ title: 'Restore backup?', body: 'Replace everything in this library with this backup? A backup of what is here now is made first.', danger: true, confirmLabel: 'Replace' }))) return;
              try {
                await afterRestore(await api.upload('/api/backups/restore-upload', 'backup', f));
              } catch (x) {
                setErr((x as Error).message);
              }
            }}
          />
        </Field>
        <p className="text-xs text-dim mt-2">
          These backups are this library’s own. <b>Back up everything</b> keeps every library, your books’ rules and worldbooks in one file, to move it all to a new computer; open it again in{' '}
          <Link to="/libraries" className="text-arcane underline">
            Libraries
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Settings
/**
 * The parts of Settings, in order, for the contents list beside them and /settings#<id> from elsewhere (homebrew-9;
 * 1.1.32, library-3, layout-13). What a GM comes for first is first: how the app looks, their books, the optional
 * modules and the version.
 */
const SETTINGS_PARTS: [id: string, label: string][] = [
  ['appearance', 'Appearance'],
  ['rules-packs', 'Rules packs (your books)'],
  ['modules', 'Modules'],
  ['updates', 'Version and updates'],
  ['canon', 'Canon'],
  ['devices', 'Other devices'],
  ['help', 'Help and bug reports'],
  ['technical', 'Technical details'],
];
/** Other names a link may use for a part. */
const SETTINGS_ALIAS: Record<string, string> = { rules: 'rules-packs', books: 'rules-packs', device: 'devices', version: 'updates' };

/** The box that scrolls the page (the app's own, not the window: scrolling the window moves the app's frame as well). */
function scroller(el: HTMLElement): HTMLElement | null {
  let box = el.parentElement;
  while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
  return box;
}

/** Room to leave above a part: clear of the list of parts where it runs across the top of the page (a narrow window). */
function roomAbove(el: HTMLElement): number {
  const parts = document.querySelector<HTMLElement>('[data-testid=settings-jump]');
  return parts && parts.getBoundingClientRect().right > el.getBoundingClientRect().left ? parts.offsetHeight + 12 : 16;
}

/** Bring a part of Settings to the top and mark it for a moment, so the GM sees what the link named. */
function showPart(id: string, mark = true) {
  const el = document.getElementById(id);
  if (!el) return;
  const box = scroller(el);
  if (box) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - roomAbove(el);
  else el.scrollIntoView({ block: 'start' });
  if (!mark) return;
  el.dataset.shown = 'true';
  window.setTimeout(() => delete el.dataset.shown, 1600);
}

/**
 * Go to the part of the page the address names (/settings#rules-packs), on arrival and on every change of the #part
 * (also the same part again). The panels load their own data, so the part may be empty at first: wait for it to have
 * something in it, then go, and once more when the panels above have filled.
 */
function useScrollToHash() {
  const { hash, key } = useLocation();
  useEffect(() => {
    const raw = decodeURIComponent(hash.slice(1));
    const id = SETTINGS_ALIAS[raw] ?? raw;
    if (!id) return;
    let tries = 0;
    let again = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el && el.offsetHeight > 0) {
        window.clearInterval(timer);
        showPart(id);
        again = window.setTimeout(() => showPart(id, false), 500);
      } else if (++tries > 50) window.clearInterval(timer);
    }, 100);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(again);
    };
  }, [hash, key]);
}

/** Which part is at the top of the page now, for the contents list. */
function useCurrentPart(): string {
  const [current, setCurrent] = useState(SETTINGS_PARTS[0][0]);
  useEffect(() => {
    const first = document.getElementById(SETTINGS_PARTS[0][0]);
    const box = first && scroller(first);
    if (!box) return;
    const on = () => {
      const top = box.getBoundingClientRect().top + roomAbove(first) + 32;
      let at = SETTINGS_PARTS[0][0];
      for (const [id] of SETTINGS_PARTS) {
        const el = document.getElementById(id);
        if (el && el.offsetHeight > 0 && el.getBoundingClientRect().top <= top) at = id;
      }
      // At the very bottom, the last part is the one being read, however short.
      if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4) {
        const shown = SETTINGS_PARTS.filter(([id]) => (document.getElementById(id)?.offsetHeight ?? 0) > 0);
        if (shown.length) at = shown[shown.length - 1][0];
      }
      setCurrent(at);
    };
    on();
    box.addEventListener('scroll', on, { passive: true });
    return () => box.removeEventListener('scroll', on);
  }, []);
  return current;
}

/** One part of Settings: an id to link to, room above it when scrolled to, and a gold ring for a moment when a link brings the GM here. */
function Part({ id, children, hideEmpty }: { id: string; children: ReactNode; hideEmpty?: boolean }) {
  return (
    <section id={id} aria-label={SETTINGS_PARTS.find(([p]) => p === id)?.[1]} className={`rounded-lg transition-shadow data-shown:ring-2 data-shown:ring-gold/70 ${hideEmpty ? 'empty:hidden' : ''}`}>
      {children}
    </section>
  );
}

export function SettingsPage() {
  useScrollToHash();
  const current = useCurrentPart();
  const { data, reload } = useApi<Record<string, string>>('/api/settings');
  const { data: meta } = useApi<{ schemaVersion: number; dataDir: string; library?: { id: string; name: string; dir: string }; entities: number }>('/api/meta');
  const { reloadMeta } = useAppState();
  const nav = useNavigate();
  return (
    // Relative, so the hidden inputs of the switches are placed inside the page's scrolling box, not past the window's
    // bottom (where they made the whole window scroll, top bar and all, on a link to a part).
    <div className="relative">
      <PageHeader title="Settings" subtitle="Each choice here takes effect as you make it." />
      <div className="xl:grid xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-8 items-start">
        {/* The parts, always in sight: a column beside them on a wide window, a row above them on a narrow one. */}
        <nav aria-label="Parts of Settings" className="sticky top-0 z-10 -mx-1 mb-4 bg-bg border-b border-line py-2 px-1 xl:top-2 xl:mb-0 xl:bg-transparent xl:border-0" data-testid="settings-jump">
          <ul className="flex flex-wrap gap-x-1 gap-y-1 xl:flex-col">
            {SETTINGS_PARTS.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={current === id ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    void nav(`#${id}`, { replace: true });
                  }}
                  className={`block rounded-md px-2 py-1 text-sm min-h-6 ${current === id ? 'bg-gold/10 text-gold font-medium' : 'text-ink/80 hover:bg-raised hover:text-ink'}`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-4 min-w-0 max-w-4xl">
          <Part id="appearance">
            <AppearancePanel saved={data?.app_name} onSaved={async () => (await reload(), await reloadMeta())} />
          </Part>
          {/* Where the GM's books come in: second, so it is not two screens down (homebrew-9, library-3). */}
          <Part id="rules-packs">
            <RulesPacksPanel />
          </Part>
          <Part id="modules">
            <ModulesPanel />
          </Part>
          {/* The version, near the top (jobs-13). */}
          <Part id="updates" hideEmpty>
            <UpdatesPanel />
          </Part>
          <Part id="canon">
            <CanonPanel settings={data} onChange={async () => (await reload(), await reloadMeta())} />
          </Part>
          <Part id="devices" hideEmpty>
            <RemoteAccessPanel />
          </Part>
          <Part id="help" hideEmpty>
            <HelpPanel />
          </Part>
          <Part id="technical">
            <DebugToggle />
          </Part>
          <Dev>
            <Card title="Installation" className="text-sm space-y-1">
              <KeyValue
                items={[
                  ['Data folder', <code key="d">{meta?.dataDir}</code>],
                  ['Open library', meta?.library && <span key="l">{meta.library.name} <code>{meta.library.dir}</code></span>],
                  ['Database schema version', meta?.schemaVersion],
                  ['Records', meta?.entities],
                ]}
              />
              <div className="text-dim text-xs pt-2">
                Keyboard: Ctrl+K or / search · Alt+D GM screen · Ctrl+\ collapse sidebar. Player view: open <code>/player</code>, or open the table from a campaign's overview (or run <code>npm run start:player</code>) for a separate
                player-only server.
              </div>
            </Card>
          </Dev>
        </div>
      </div>
    </div>
  );
}

/**
 * How the app looks (1.1.32, library-16): the name in the top bar, kept when the field is left, as every other choice on
 * the page is kept when made; the theme and the paper texture.
 */
function AppearancePanel({ saved, onSaved }: { saved: string | undefined; onSaved: () => Promise<unknown> }) {
  const { theme, setTheme } = useAppState();
  const [name, setName] = useState<string | null>(null);
  const shown = name ?? saved ?? 'The Worldkeeper';
  const [texture, setTexture] = useState(() => {
    try {
      return localStorage.getItem('wk.texture') !== 'off';
    } catch {
      return true;
    }
  });
  const toggleTexture = (on: boolean) => {
    setTexture(on);
    try {
      localStorage.setItem('wk.texture', on ? 'on' : 'off');
    } catch {
      /* preference only */
    }
    document.documentElement.classList.toggle('no-texture', !on);
  };
  const keep = async () => {
    if (name === null) return;
    const value = name.trim() || 'The Worldkeeper';
    if (value === (saved ?? 'The Worldkeeper')) return setName(null);
    try {
      await api.put('/api/settings', { app_name: value });
      await onSaved();
      setName(null);
      toast(`Name kept: ${value}`, 'ok');
    } catch (x) {
      toast((x as Error).message, 'danger');
    }
  };
  return (
    <Card title="Appearance" className="space-y-3">
      <Field label="Name shown in the top bar" hint="Kept when you leave the box.">
        <input className="input" value={shown} onChange={(e) => setName(e.target.value)} onBlur={() => void keep()} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </Field>
      <div>
        <span className="label">Theme</span>
        <Segmented
          label="Theme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: 'Warm Parchment (default)' },
            { value: 'dark', label: 'Dark Codex' },
          ]}
        />
      </div>
      {theme === 'light' && (
        <div>
          <Toggle checked={!texture} onChange={(v) => toggleTexture(!v)}>
            Reduce texture <span className="text-dim">(no paper grain on the background)</span>
          </Toggle>
        </div>
      )}
    </Card>
  );
}

/**
 * Settings → Canon (docs/OWN_WORLD_PLAN.md §2.5): whether new records go through Canon Review. Off for your own world,
 * where new records are Canon at once; on for a library built from an imported archive, which protects the source.
 * Three plain choices (1.1.32, library-16), the first of which follows where the library came from.
 */
const CANON_CHOICES: [value: 'auto' | 'on' | 'off', label: string][] = [
  ['auto', 'Decide for me (from how this library began)'],
  ['on', 'Approve new records first'],
  ['off', 'New records are canon at once'],
];
function CanonPanel({ settings, onChange }: { settings: Record<string, string> | undefined; onChange: () => Promise<unknown> }) {
  const { canonReview } = useAppState();
  // The choice shows at once; the page's settings catch up when kept.
  const [picked, setPicked] = useState<string | null>(null);
  const value = picked ?? (settings?.canon_review === 'on' || settings?.canon_review === 'off' ? settings.canon_review : 'auto');
  return (
    <Card title="Canon" className="space-y-2">
      <fieldset className="space-y-1">
        <legend className="text-sm mb-1">When you make a new record:</legend>
        {CANON_CHOICES.map(([v, label]) => (
          <label key={v} className="flex items-center gap-2 min-h-6 text-sm cursor-pointer">
            <input
              type="radio"
              name="canon_review"
              className="accent-gold h-4 w-4"
              checked={value === v}
              disabled={!settings}
              onChange={async () => {
                setPicked(v);
                try {
                  await api.put('/api/settings', { canon_review: v });
                  await onChange();
                } catch (x) {
                  toast((x as Error).message, 'danger');
                } finally {
                  setPicked(null);
                }
              }}
            />
            {label}
            {v === 'auto' && value === 'auto' && <span className="text-dim">: now {canonReview ? 'approve first' : 'canon at once'}</span>}
          </label>
        ))}
      </fieldset>
      <p className="text-xs text-dim">
        {canonReview
          ? 'New records start as Proposed, and wait for you in Canon Review. This protects an imported archive from changes you have not approved.'
          : 'New records are Canon at once. You can still make one Proposed, for an idea you are not sure of yet.'}
      </p>
    </Card>
  );
}

function DebugToggle() {
  const { debug, debugForced, setDebug } = useAppState();
  return (
    <Card title="Technical details" className="space-y-2">
      <Toggle
        className="flex"
        checked={debug}
        disabled={debugForced}
        onChange={(v) => void setDebug(v)}
        hint={
          <>
            Record IDs, source files and citations, tags, import reports and notes on how the app works. Leave off for normal play.
            {debugForced && ' Turned on by the WORLDKEEPER_DEBUG setting on this computer.'}
          </>
        }
      >
        Show technical details
      </Toggle>
    </Card>
  );
}

