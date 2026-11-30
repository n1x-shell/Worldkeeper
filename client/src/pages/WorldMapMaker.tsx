/**
 * A world map, drawn (1.1.0): choose the shape of the world and how much of it is sea, heights and woods, and the app
 * draws a sheet in the manner of an old engraving. Draw another until it suits; take it away as a picture, or make it a
 * map in the Atlas, to pin places on like any other.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Map as MapIcon, RefreshCw } from 'lucide-react';
import { AMOUNTS, LAYOUTS, LAYOUT_LABELS, NEW_WORLD, drawWorld, makeWorld, type Amount, type Layout, type WorldDrawOptions, type WorldSettings } from '@shared/world/index';
import { api } from '../lib/api';
import { toPng } from '../lib/planPicture';
import { saveFile } from '../lib/saveFile';
import { Card, Check, Field, PageHeader } from '../components/ui';

const KEY = 'wk.world.map';
const WIDTHS = [2000, 3000, 4000] as const;
const AMOUNT_WORDS: Record<'sea' | 'mountains' | 'woods', Record<Amount, string>> = {
  sea: { few: 'Little', some: 'Some', many: 'Much' },
  mountains: { few: 'Few', some: 'Some', many: 'Many' },
  woods: { few: 'Few', some: 'Some', many: 'Many' },
};
interface Kept {
  settings: WorldSettings;
  title: string;
  borders: boolean;
  roads: boolean;
  px: number;
}
const FRESH: Kept = { settings: NEW_WORLD, title: 'The World', borders: true, roads: true, px: 2000 };
/** What was chosen last time on this device, if it still makes sense. */
function remembered(): Kept {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>;
    const s = (k.settings ?? {}) as Partial<WorldSettings>;
    const amount = (v: unknown, or: Amount) => (AMOUNTS.includes(v as Amount) ? (v as Amount) : or);
    const whole = (v: unknown, low: number, high: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(low, Math.min(high, Math.round(v))) : or);
    return {
      settings: {
        seed: whole(s.seed, 1, 2147483647, NEW_WORLD.seed),
        layout: LAYOUTS.includes(s.layout as Layout) ? (s.layout as Layout) : NEW_WORLD.layout,
        sea: amount(s.sea, NEW_WORLD.sea),
        mountains: amount(s.mountains, NEW_WORLD.mountains),
        woods: amount(s.woods, NEW_WORLD.woods),
        realms: whole(s.realms, 1, 10, NEW_WORLD.realms),
        towns: whole(s.towns, 0, 14, NEW_WORLD.towns),
      },
      title: typeof k.title === 'string' ? k.title.slice(0, 40) : FRESH.title,
      borders: k.borders !== false,
      roads: k.roads !== false,
      px: WIDTHS.includes(k.px as (typeof WIDTHS)[number]) ? (k.px as number) : FRESH.px,
    };
  } catch {
    return FRESH;
  }
}

export function WorldMapMaker() {
  const navigate = useNavigate();
  const [kept, setKept] = useState<Kept>(remembered);
  const { settings, title, borders, roads, px } = kept;
  const set = (more: Partial<WorldSettings>) => setKept((k) => ({ ...k, settings: { ...k.settings, ...more } }));
  const [fonts, setFonts] = useState<WorldDrawOptions['fonts']>();
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const [made, setMade] = useState<{ id: number; name: string } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      /* not remembered on this device */
    }
  }, [kept]);
  useEffect(() => {
    let live = true;
    void import('../lib/worldFonts').then((m) => live && setFonts(m.WORLD_FONTS)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const map = useMemo(() => makeWorld(settings), [settings]);
  const drawing = useMemo(() => drawWorld(map, { title, borders, roads, px, fonts }), [map, title, borders, roads, px, fonts]);
  // Shown from a file of its own in the browser's keeping: a sheet is a couple of megabytes, too long for an address.
  const [src, setSrc] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([drawing.svg], { type: 'image/svg+xml' }));
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [drawing]);

  const file = (title.trim() || 'World map').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const run = async (what: string, fn: () => Promise<void>) => {
    setBusy(what);
    setSaid('');
    try {
      await fn();
    } catch (e) {
      setSaid((e as Error).message);
    } finally {
      setBusy('');
    }
  };
  const count = (label: string, value: number, low: number, high: number, change: (n: number) => void, hint?: string) => (
    <Field label={label} hint={hint}>
      <input className="input w-24" type="number" min={low} max={high} value={value} onChange={(e) => change(Math.max(low, Math.min(high, Math.round(Number(e.target.value)) || low)))} />
    </Field>
  );
  const amount = (label: string, which: 'sea' | 'mountains' | 'woods') => (
    <Field label={label}>
      <select className="input" value={settings[which]} onChange={(e) => set({ [which]: e.target.value as Amount })}>
        {AMOUNTS.map((a) => (
          <option key={a} value={a}>
            {AMOUNT_WORDS[which][a]}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <div className="space-y-3">
      <PageHeader
        title="Draw a world map"
        subtitle="A sheet in the manner of an old engraving, made from a few choices. Its names are made up, and nothing on it is a record yet: make it a map in the Atlas to pin your places on it."
        actions={
          <Link className="btn" to="/atlas">
            <MapIcon size={14} /> The Atlas
          </Link>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title="The world">
            <div className="space-y-3">
              <Field label="Its title" hint="Written in the frame at the top. Leave it empty for none.">
                <input className="input" value={title} maxLength={40} onChange={(e) => setKept((k) => ({ ...k, title: e.target.value }))} />
              </Field>
              <Field label="The shape of it" hint={LAYOUT_LABELS[settings.layout].hint}>
                <select className="input" value={settings.layout} onChange={(e) => set({ layout: e.target.value as Layout })}>
                  {LAYOUTS.map((l) => (
                    <option key={l} value={l}>
                      {LAYOUT_LABELS[l].label}
                    </option>
                  ))}
                </select>
              </Field>
              {amount('Sea', 'sea')}
              {amount('Mountains', 'mountains')}
              {amount('Woods', 'woods')}
              <div className="flex flex-wrap gap-3">
                {count('Realms', settings.realms, 1, 10, (realms) => set({ realms }), 'Each with its chief city.')}
                {count('Lesser towns', settings.towns, 0, 14, (towns) => set({ towns }))}
              </div>
              <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
                <button type="button" className="btn-primary" onClick={() => set({ seed: 1 + Math.floor(Math.random() * 2147483646) })} data-testid="world-another">
                  <RefreshCw size={14} /> Draw another
                </button>
                {count('Map number', settings.seed, 1, 2147483647, (seed) => set({ seed }), 'The same number and choices always give the same map.')}
              </div>
            </div>
          </Card>
          <Card title="What is shown">
            <div className="flex flex-col gap-1.5">
              <Check checked={borders} onChange={(v) => setKept((k) => ({ ...k, borders: v }))}>
                The lines between realms
              </Check>
              <Check checked={roads} onChange={(v) => setKept((k) => ({ ...k, roads: v }))}>
                Roads and sea ways
              </Check>
            </div>
          </Card>
          <Card title="Take it away">
            <div className="space-y-3">
              <Field label="Pixels across">
                <select className="input w-32" value={px} onChange={(e) => setKept((k) => ({ ...k, px: Number(e.target.value) }))}>
                  {WIDTHS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('png', async () => saveFile(await toPng(drawing.svg, drawing.width, drawing.height), `${file}.png`))}
                  data-testid="world-png"
                >
                  <Download size={14} /> {busy === 'png' ? 'Making it…' : 'Picture (PNG)'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('svg', () => saveFile(new Blob([drawing.svg], { type: 'image/svg+xml' }), `${file}.svg`))}
                  data-testid="world-svg"
                >
                  <Download size={14} /> Drawing (SVG)
                </button>
              </div>
              <button
                type="button"
                className="btn"
                disabled={!!busy}
                onClick={() =>
                  void run('atlas', async () => {
                    const name = title.trim() || 'World map';
                    const m = await api.post<{ id: number; name: string }>('/api/maps', { name, kind: 'image' });
                    await api.upload(`/api/maps/${m.id}/image`, 'image', new File([await toPng(drawing.svg, drawing.width, drawing.height)], `${file}.png`, { type: 'image/png' }));
                    setMade({ id: m.id, name: m.name });
                  })
                }
                data-testid="world-atlas"
              >
                <MapIcon size={14} /> {busy === 'atlas' ? 'Making it…' : 'Make it a map in the Atlas'}
              </button>
              <p className="text-xs text-dim" role="status">
                {said ||
                  (made
                    ? `“${made.name}” is in the Atlas, for you only until you show it to the players.`
                    : `The picture is ${drawing.width} × ${drawing.height} pixels. In the Atlas you can pin your places on it and measure across it.`)}
              </p>
              {made && (
                <button type="button" className="btn-primary" onClick={() => navigate(`/atlas/${made.id}`)} data-testid="world-open">
                  <MapIcon size={14} /> Open it in the Atlas
                </button>
              )}
            </div>
          </Card>
        </div>
        <div className="min-w-0">
          <div className="panel elev-1 overflow-auto p-2">
            {src && (
              <img
                src={src}
                alt={`A world map${title.trim() ? ` titled ${title.trim()}` : ''}: ${LAYOUT_LABELS[settings.layout].label.toLowerCase()}, ${map.towns.length} cities and towns`}
                className="mx-auto block h-auto w-full"
                data-testid="world-drawing"
              />
            )}
          </div>
          <p className="mt-2 text-xs text-dim">
            {map.towns.filter((t) => t.capital).length} realms, {map.towns.length} cities and towns, {map.rivers.length} rivers. What you draw here is yours to use as you like.
          </p>
        </div>
      </div>
    </div>
  );
}
