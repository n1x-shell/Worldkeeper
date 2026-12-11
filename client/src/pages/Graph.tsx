import { useRecordTypes } from '../components/recordTypes';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ReactFlow, Background, Controls, MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import { CANON_STATUSES, RELATIONSHIP_LABELS, RELATIONSHIP_TYPES, type RelationshipType } from '@shared/domain';
import { qs, useApi } from '../lib/api';
import { Card, Check, Empty, ErrorBox, Loading, PageHeader } from '../components/ui';
import { EntityPicker } from '../components/EntityPicker';
import { useAppState } from '../lib/store';
import type { Relationship } from '../lib/types';
import { REALM_COLORS } from '@shared/realms';
import { useRealms } from '../components/realms';
import type { RecordTypes } from '../components/recordTypes';
import { ringGroups } from '../lib/graphRing';

interface GraphData {
  focus: string;
  nodes: { id: string; name: string; type: string; realm: string; canon_status: string; depth: number }[];
  edges: Relationship[];
  truncated: boolean;
}

/** The theme's colours, read from the CSS variables (React Flow draws markers with plain colours, not var()). */
interface Palette {
  /** Realm colours (by palette key) as "r, g, b", so they can take an alpha. */
  realm: Record<string, string>;
  fallback: string;
  panel: string;
  raised: string;
  focusBg: string;
  ink: string;
  line: string;
  edge: string;
  gold: string;
}
function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const triplet = (name: string) => v(name).split(/\s+/).join(', ') || '128, 128, 128';
  const rgb = (name: string, alpha?: number) => (alpha == null ? `rgb(${triplet(name)})` : `rgba(${triplet(name)}, ${alpha})`);
  return {
    realm: Object.fromEntries(REALM_COLORS.map((c) => [c, triplet(`--rc-${c}`)])),
    fallback: triplet('--dim'),
    panel: rgb('--panel'),
    raised: rgb('--raised'),
    focusBg: rgb('--gold', 0.18),
    ink: rgb('--ink'),
    line: rgb('--line'),
    edge: rgb('--edge'),
    gold: rgb('--gold'),
  };
}
/** The palette, read again whenever the theme class on <html> changes. */
function usePalette(theme: string): Palette {
  const [p, setP] = useState(readPalette);
  useEffect(() => {
    setP(readPalette());
    const obs = new MutationObserver(() => setP(readPalette()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => obs.disconnect();
  }, [theme]);
  return p;
}
/** The graph's type filter: groups from the type registry's traits and categories. */
const graphGroups = (t: RecordTypes): Record<string, string[]> => ({
  People: t.with('person'),
  Groups: t.with('group'),
  Places: t.with('place'),
  Things: t.with('holdable'),
  'Peoples and species': t.with('folk'),
  'Myth and history': t.of('myth'),
  Creatures: t.of('creature'),
});

/** A group's name: plain text, with no handles to link from. */
function Heading({ data }: { data: { label: string } }) {
  return <div>{data.label}</div>;
}
const NODE_TYPES = { heading: Heading };

/** A group's name beside its records: a label node, not a record (it cannot be clicked). */
const GROUP_NODE = 'group:';
const BOX_W = 170;
/** At most this many records in a column; a longer group takes more columns. */
const COLUMN_ROWS = 8;
/** A column's step from one record to the next: room for a name on two lines. */
const ROW = 64;

/**
 * The layout, the focus in the middle (1.1.23, codex-14). One step out, the linked records stand in columns either side
 * of it, one column (or more) per kind of link ("Home of", "Contains"), each under its name, so the whole reads at
 * full size. Further out, each step is a ring around the focus, the first grouped by link with a name per group, the
 * others by type.
 */
function layout(d: GraphData, debug: boolean, pal: Palette, realmColor: (id: string) => string, typeLabel: (t: string) => string): { nodes: Node[]; edges: Edge[] } {
  const byDepth = new Map<number, GraphData['nodes']>();
  for (const n of d.nodes) byDepth.set(n.depth, [...(byDepth.get(n.depth) ?? []), n]);
  const deepest = Math.max(0, ...d.nodes.map((n) => n.depth));
  const pos = new Map<string, { x: number; y: number }>();
  // In columns, a record's links leave from the side that faces the focus.
  const sideOf = new Map<string, 'right' | 'left'>();
  const nodes: Node[] = [];
  const label = (key: string, text: string, x: number, y: number, align: 'center' | 'left') =>
    nodes.push({
      id: `${GROUP_NODE}${key}`,
      // A heading, not a record: drawn without link handles.
      type: 'heading',
      position: { x, y },
      data: { label: text },
      selectable: false,
      draggable: false,
      connectable: false,
      style: { background: 'transparent', border: 'none', boxShadow: 'none', color: pal.gold, width: BOX_W, padding: 0, fontSize: 13, fontWeight: 600, textAlign: align, pointerEvents: 'none' },
    });
  for (const n of byDepth.get(0) ?? []) pos.set(n.id, { x: -BOX_W / 2, y: -20 });
  if (deepest <= 1) {
    // Each column on the side with fewer so far, outward from the focus; a group's name over its first column on each side.
    const used = { right: 0, left: 0 };
    for (const g of ringGroups(d.focus, byDepth.get(1) ?? [], d.edges)) {
      const named = new Set<string>();
      for (let i = 0; i < g.nodes.length; i += COLUMN_ROWS) {
        const col = g.nodes.slice(i, i + COLUMN_ROWS);
        const side = used.right <= used.left ? 'right' : 'left';
        const k = used[side]++;
        const x = side === 'right' ? BOX_W / 2 + 110 + k * (BOX_W + 50) : -BOX_W / 2 - 110 - BOX_W - k * (BOX_W + 50);
        const top = (-col.length * ROW) / 2;
        if (!named.has(side)) label(`${g.label}:${side}`, `${g.label} (${g.nodes.length})`, x, top - 30, 'left');
        named.add(side);
        col.forEach((n, j) => (pos.set(n.id, { x, y: top + j * ROW }), sideOf.set(n.id, side)));
      }
    }
  } else {
    for (const [depth, list] of byDepth) {
      if (depth === 0) continue;
      // The first ring by link to the focus, a slot left empty between groups; the others by type.
      const groups = depth === 1 ? ringGroups(d.focus, list, d.edges) : [{ label: '', nodes: [...list].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)) }];
      const gap = groups.length > 1 ? 1 : 0;
      const slots = groups.reduce((n, g) => n + g.nodes.length + gap, 0);
      const r = Math.max(260 * depth, (slots * 150) / (2 * Math.PI));
      const angleOf = (slot: number) => (2 * Math.PI * slot) / Math.max(1, slots) - Math.PI / 2;
      let at = 0;
      for (const g of groups) {
        g.nodes.forEach((n, i) => pos.set(n.id, { x: Math.cos(angleOf(at + i)) * r - BOX_W / 2, y: Math.sin(angleOf(at + i)) * r - 20 }));
        if (groups.length > 1) {
          const mid = angleOf(at + (g.nodes.length - 1) / 2);
          label(`${depth}:${g.label}`, `${g.label} (${g.nodes.length})`, Math.cos(mid) * (r + 130) - BOX_W / 2, Math.sin(mid) * (r + 130) - 10, 'center');
        }
        at += g.nodes.length + gap;
      }
    }
  }
  for (const n of d.nodes) {
    const tone = pal.realm[realmColor(n.realm)] ?? pal.fallback;
    const color = `rgb(${tone})`;
    nodes.push({
      id: n.id,
      position: pos.get(n.id) ?? { x: 0, y: 0 },
      ...(sideOf.has(n.id) ? { sourcePosition: sideOf.get(n.id) === 'right' ? Position.Left : Position.Right, targetPosition: sideOf.get(n.id) === 'right' ? Position.Left : Position.Right } : {}),
      data: {
        label: (
          <div className="text-left">
            <div className="font-medium leading-tight text-[12px]">{n.name}</div>
            <div className="text-[10px] opacity-70">
              {typeLabel(n.type)}
              {debug ? ` · ${n.id}` : ''}
            </div>
          </div>
        ),
      },
      style: {
        background: n.depth === 0 ? `linear-gradient(${pal.focusBg}, ${pal.focusBg}), ${pal.raised}` : pal.panel,
        color: pal.ink,
        border: `1.5px solid ${color}`,
        borderRadius: 8,
        width: BOX_W,
        padding: 6,
        boxShadow: n.depth === 0 ? `0 0 0 3px rgba(${tone}, 0.33)` : undefined,
      },
    });
  }
  const edges: Edge[] = d.edges.map((e) => ({
    id: String(e.id),
    source: e.source_id,
    target: e.target_id,
    // A link to the focus is named by its group; other links say their own.
    label: e.type === 'references' || e.source_id === d.focus || e.target_id === d.focus ? undefined : RELATIONSHIP_LABELS[e.type as RelationshipType] ?? e.type,
    animated: e.origin === 'user',
    style: { stroke: e.type === 'references' ? pal.edge : pal.gold, strokeDasharray: e.type === 'references' ? '4 4' : undefined },
    labelStyle: { fill: pal.ink, fontSize: 10 },
    labelBgStyle: { fill: pal.panel },
    markerEnd: e.directed ? { type: MarkerType.ArrowClosed, color: pal.gold } : undefined,
  }));
  return { nodes, edges };
}

export function GraphPage() {
  const recordTypes = useRecordTypes();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const realms = useRealms();
  // Without a record picked, start from the first world's own record.
  const focus = sp.get('focus') ?? realms.list.find((r) => r.kind === 'world' && r.intro_id)?.intro_id ?? '';
  const [depth, setDepth] = useState(1);
  // Mentions off at first (codex-14): with them a place shows a hundred boxes; the GM ticks them on to see more.
  const [refs, setRefs] = useState(false);
  const [group, setGroup] = useState('');
  const [realm, setRealm] = useState('');
  const [canon, setCanon] = useState('');
  const [rel, setRel] = useState('');
  const [era, setEra] = useState('');
  const { data: eras } = useApi<{ key: string; name: string }[]>('/api/eras');
  const url = `/api/graph${qs({ focus, depth, refs: refs ? undefined : '0', types: group ? graphGroups(recordTypes)[group] : undefined, realms: realm, canon, rel, eras: era })}`;
  const { data, error, loading } = useApi<GraphData>(focus ? url : null);
  const { debug, theme } = useAppState();
  const pal = usePalette(theme);
  // The canvas reaches to the foot of the window and no further, so its zoom buttons are in view (codex-14).
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(480);
  useLayoutEffect(() => {
    const fit = () => box.current && setHeight(Math.max(320, Math.round(window.innerHeight - box.current.getBoundingClientRect().top - 16)));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [data?.truncated]);
  const flow = useMemo(() => (data ? layout(data, debug, pal, (id) => realms.get(id).color, recordTypes.label) : null), [data, debug, pal, realms, recordTypes]);

  return (
    <div className="space-y-3">
      <PageHeader title="Relationships" subtitle="Click a record to centre on it; double-click to open it." note="Dotted lines are mentions in the text; gold lines are structured relationships." />
      <div className="flex flex-wrap gap-2 items-end">
        <div className="w-72">
          <span className="label">Focus</span>
          <EntityPicker value={focus} allowClear={false} onChange={(id) => id && setSp({ focus: id })} />
        </div>
        <label>
          <span className="label">Depth</span>
          <select className="input w-auto" value={depth} onChange={(e) => setDepth(Number(e.target.value))}>
            <option value={1}>1 step</option>
            <option value={2}>2 steps</option>
            <option value={3}>3 steps</option>
          </select>
        </label>
        <label>
          <span className="label">Type</span>
          <select className="input w-auto" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All</option>
            {Object.keys(graphGroups(recordTypes)).map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Realm</span>
          <select className="input w-auto" value={realm} onChange={(e) => setRealm(e.target.value)}>
            <option value="">All</option>
            {realms.list.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Canon</span>
          <select className="input w-auto" value={canon} onChange={(e) => setCanon(e.target.value)}>
            <option value="">All</option>
            {CANON_STATUSES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Relationship</span>
          <select className="input w-auto" value={rel} onChange={(e) => setRel(e.target.value)}>
            <option value="">All</option>
            {RELATIONSHIP_TYPES.map((t) => (
              <option key={t} value={t}>
                {RELATIONSHIP_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Historical era</span>
          <select className="input w-auto" value={era} onChange={(e) => setEra(e.target.value)}>
            <option value="">All</option>
            {eras?.map((x) => (
              <option key={x.key} value={x.key}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <Check checked={refs} onChange={setRefs} className="pb-2 text-dim">
          Include mentions
        </Check>
      </div>
      {error && <ErrorBox error={error} />}
      {data?.truncated && <p className="text-xs text-warn">Showing the first {data.nodes.length} records. Narrow the filters for a full view.</p>}
      <div ref={box} style={{ height }}>
      <Card flush className="h-full">
        {loading && !flow ? (
          <Loading />
        ) : flow ? (
          <ReactFlow
            key={url}
            nodes={flow.nodes}
            edges={flow.edges}
            fitView
            nodeTypes={NODE_TYPES}
            // Open near full size, the focus in the middle, so the names can be read (11px or more); the GM pans out.
            fitViewOptions={{ nodes: [{ id: focus }], minZoom: 0.95, maxZoom: 0.95 }}
            minZoom={0.1}
            nodesConnectable={false}
            onNodeClick={(_, n) => n.id !== focus && !n.id.startsWith(GROUP_NODE) && setSp({ focus: n.id })}
            onNodeDoubleClick={(_, n) => !n.id.startsWith(GROUP_NODE) && nav(`/e/${encodeURIComponent(n.id)}`)}
            forceColorMode={theme}
          >
            <Background gap={24} color={pal.line} />
            <Controls />
          </ReactFlow>
        ) : !focus ? (
          <Empty title="Pick a record to start from">Pick a record in Focus above, or open a record and choose More → Graph.</Empty>
        ) : null}
      </Card>
      </div>
    </div>
  );
}
