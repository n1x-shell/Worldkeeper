import type { DB } from '../db/connection.js';
import { z } from 'zod';
import { rowToEntity, type EntityRow, contentHash, getEntity, getEntityRow, revertToRevision, acceptAsBaseline, updateEntity } from './entities.js';
import { brokenReferences } from './relationships.js';
import { listProposals } from './campaigns.js';
import { parseJson } from '../lib/json.js';
import { badRequest } from '../lib/errors.js';

/**
 * Imported records that read exactly as their reviewed text but were marked as edited: until 1.1.32 the importer took
 * a record's baseline before settling its realm, so a domain's records waited in "Changed canon" though nobody had
 * touched them (UX review library-11). Their baseline is set right. Returns how many.
 */
export function settleBaselines(db: DB): number {
  const rows = db.prepare(`SELECT * FROM entities WHERE origin = 'import' AND import_content_hash IS NOT NULL AND type != 'redirect'`).all() as EntityRow[];
  const set = db.prepare('UPDATE entities SET import_content_hash = ? WHERE id = ?');
  let n = 0;
  for (const r of rows) {
    const e = rowToEntity(r);
    if (!e.modified_since_import) continue;
    const base = baselineFor(db, e.id);
    const now = contentHash(e);
    if (base && contentHash(base.snapshot as Parameters<typeof contentHash>[0]) === now) n += set.run(now, e.id).changes;
  }
  return n;
}

/** Everything the Canon Review screen needs, computed from stored data. */
export function canonReview(db: DB) {
  settleBaselines(db);
  const rows = db.prepare(`SELECT * FROM entities WHERE type != 'redirect'`).all() as EntityRow[];
  const entities = rows.map(rowToEntity);
  const modified = entities
    .filter((e) => e.modified_since_import)
    .map((e) => ({ id: e.id, name: e.name, type: e.type, canon_status: e.canon_status, updated_at: e.updated_at, version: e.version }));
  // Proposed records with no proposal open for them (brought in from files or notes, or set to Proposed by hand): they
  // wait in "Awaiting approval" beside the proposals, with Approve and Reject of their own (library-1).
  const open = new Set(
    (db.prepare(`SELECT entity_id FROM proposals WHERE status IN ('pending','revise') AND entity_id IS NOT NULL`).all() as { entity_id: string }[]).map((r) => r.entity_id),
  );
  const proposed = entities
    .filter((e) => e.canon_status === 'PROPOSED' && !e.archived && !open.has(e.id))
    .map((e) => ({ id: e.id, name: e.name, type: e.type, origin: e.origin, created_at: e.created_at }));
  const conflicts = entities
    .filter((e) => e.canon_status === 'CONFLICT' || e.canon_flags.includes('CONFLICT'))
    .map((e) => ({ id: e.id, name: e.name, type: e.type }));
  const missingSources = entities
    .filter((e) => !e.source_raw || /^\s*(undefined|none)?\s*$/i.test(e.source_raw))
    .map((e) => ({ id: e.id, name: e.name, origin: e.origin }));

  // Possible duplicates: identical normalised names across different IDs (dual-role entries are flagged, not merged).
  const byName = new Map<string, { id: string; name: string; type: string }[]>();
  for (const e of entities) {
    const k = e.name.toLowerCase().replace(/^the\s+/, '').replace(/\s*\(.*?\)\s*/g, '').trim();
    const list = byName.get(k) ?? [];
    list.push({ id: e.id, name: e.name, type: e.type });
    byName.set(k, list);
  }
  const duplicates = [...byName.values()].filter((l) => l.length > 1);
  const dualRoles = new Set(
    (db.prepare(`SELECT source_id, target_id FROM relationships WHERE type = 'same_as'`).all() as { source_id: string; target_id: string }[]).flatMap((r) => [
      r.source_id,
      r.target_id,
    ]),
  );

  const lastRun = db.prepare(`SELECT report FROM import_runs WHERE status = 'completed' ORDER BY id DESC LIMIT 1`).get() as { report: string } | undefined;
  const importReport = lastRun ? parseJson<{ plan?: { duplicates?: unknown[]; skipped?: unknown[]; warnings?: string[] } }>(lastRun.report, {}).plan : undefined;

  return {
    modified,
    proposed,
    conflicts,
    missingSources,
    duplicates: duplicates.map((l) => ({ records: l, acknowledgedDualRole: l.every((r) => dualRoles.has(r.id)) })),
    broken: brokenReferences(db),
    proposals: listProposals(db, 'pending').concat(listProposals(db, 'revise')),
    importDuplicates: importReport?.duplicates ?? [],
    importSkipped: importReport?.skipped ?? [],
    importWarnings: importReport?.warnings ?? [],
  };
}

/** Diff an imported record against its last reviewed (import/approved) revision. */
export function baselineFor(db: DB, id: string) {
  const rev = db
    .prepare(`SELECT * FROM entity_revisions WHERE entity_id = ? AND change_type IN ('import','approved') ORDER BY id DESC LIMIT 1`)
    .get(id) as { id: number; snapshot: string; created_at: string; change_type: string } | undefined;
  if (!rev) return null;
  return { revisionId: rev.id, created_at: rev.created_at, change_type: rev.change_type, snapshot: parseJson(rev.snapshot, {}) };
}

export function reviewDecision(db: DB, id: string, decision: 'approve' | 'revert', note: string) {
  const e = getEntity(db, id);
  if (!e.modified_since_import) throw badRequest('This record has no unreviewed changes');
  if (decision === 'approve') {
    acceptAsBaseline(db, id, note);
    return getEntity(db, id);
  }
  const base = baselineFor(db, id);
  if (!base) throw badRequest('No reviewed baseline to revert to');
  const reverted = revertToRevision(db, id, base.revisionId, note || 'Reverted to reviewed canon in Canon Review');
  return reverted;
}

const decideSchema = z.object({
  ids: z.array(z.string().min(1).max(40)).min(1).max(20000),
  decision: z.enum(['approve', 'reject']),
  note: z.string().max(2000).default(''),
});

/**
 * Approve Proposed records as canon, or reject them (set aside: archived, so they leave the lists and the review; each
 * keeps its history, and Include archived in a list brings it back). A new-record proposal open for one is decided with
 * it. Records that aren't Proposed are passed over. Returns how many changed.
 */
export function decideProposedRecords(db: DB, input: unknown): { changed: number } {
  const { ids, decision, note } = decideSchema.parse(input);
  return db.transaction(() => {
    let changed = 0;
    const close = db.prepare(`UPDATE proposals SET status = ?, decision_note = ?, decided_at = ? WHERE entity_id = ? AND kind = 'new_entity' AND status IN ('pending','revise')`);
    for (const id of [...new Set(ids)]) {
      const row = getEntityRow(db, id);
      if (!row || row.canon_status !== 'PROPOSED' || row.type === 'redirect') continue;
      const e = getEntity(db, id);
      if (decision === 'approve')
        updateEntity(
          db,
          id,
          {
            canon_status: 'CANON',
            canon_flags: e.canon_flags.filter((f) => f !== 'PROPOSED').concat(e.canon_flags.includes('CANON') ? [] : ['CANON']),
            tags: e.tags.some((t) => t.startsWith('status/')) ? e.tags.filter((t) => !t.startsWith('status/')).concat('status/canon') : e.tags,
            reason: `Approved as canon in Canon Review. ${note}`.trim(),
          },
          'canon-approval',
        );
      else if (!e.archived) updateEntity(db, id, { archived: true, reason: `Rejected in Canon Review. ${note}`.trim() }, 'canon-approval');
      close.run(decision === 'approve' ? 'approved' : 'rejected', note, new Date().toISOString(), id);
      changed++;
    }
    return { changed };
  })();
}
