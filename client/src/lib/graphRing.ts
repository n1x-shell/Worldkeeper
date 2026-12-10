/**
 * The Relationships graph's first ring, grouped by how each record is linked to the one in the middle (1.1.23, UX
 * review codex-14): "Home of", "Contains", "Related to"..., read from the middle record. A structured relationship
 * names the group before a mention does.
 */
import { relationshipLabel } from '../../../shared/domain';

type Link = { source_id: string; target_id: string; type: string };

/** How `id` is linked to `focus`, as the focus reads it ("Home of" for a person who lives there); '' for no link. */
export function relationToFocus(focus: string, id: string, edges: Link[]): string {
  const own = edges.filter((e) => (e.source_id === focus && e.target_id === id) || (e.source_id === id && e.target_id === focus));
  const e = own.find((x) => x.type !== 'references') ?? own[0];
  return e ? relationshipLabel(e.type, e.source_id === focus) : '';
}

/** The ring's records in groups by their link to the focus, each group by name; the groups by size, largest first. */
export function ringGroups<T extends { id: string; name: string }>(focus: string, ring: T[], edges: Link[]): { label: string; nodes: T[] }[] {
  const by = new Map<string, T[]>();
  for (const n of ring) {
    const label = relationToFocus(focus, n.id, edges) || 'Linked';
    by.set(label, [...(by.get(label) ?? []), n]);
  }
  return [...by.entries()]
    .map(([label, nodes]) => ({ label, nodes: nodes.sort((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => b.nodes.length - a.nodes.length || a.label.localeCompare(b.label));
}
