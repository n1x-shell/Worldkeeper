/**
 * World maps, to try in a browser (the project's own demonstration page, beside the Player Handbook on GitHub Pages).
 * It is the maker, its drawing and the tools for changing a map by hand, and nothing else: there is no server here, so
 * a map is not kept, its parts are not records, and there is no Atlas to put it in. Those are in the app. It is not
 * part of a handbook a GM publishes.
 */
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Download, RefreshCw, RotateCcw } from 'lucide-react';
import {
  AMOUNTS,
  LANDMARKS,
  LANDMARK_LABELS,
  LANDMARK_SIZES,
  LAYOUTS,
  LAYOUT_LABELS,
  MOST_LANDMARKS,
  MOST_REALMS,
  MOST_TOWNS,
  NAME_LENGTH,
  NEW_WORLD,
  NO_NAMES,
  addLandmark,
  addTown,
  changeLandmark,
  drawWorld,
  fromChoices,
  makeWorld,
  moveLabel,
  moveTown,
  onLand,
  paint,
  removeLandmark,
  removeTown,
  sizeLandmarks,
  type Amount,
  type LandmarkKind,
  type LandmarkSize,
  type Layout,
  type WorldDrawOptions,
  type WorldSettings,
} from '@shared/world/index';
import { APP_VERSION } from '@shared/version';
import { WorldHandOverlay, WorldHandTools, type BrushSize, type HandTool } from '../components/WorldHand';
import { Check, Field } from '../components/ui/inputs';
import { Card } from '../components/ui/surfaces';
import { toPng } from '../lib/planPicture';
import '../styles/index.css';

const REPO = 'https://github.com/n1x-shell/Worldkeeper';
const WIDTHS = [2000, 3000, 4000] as const;
const AMOUNT_WORDS: Record<'sea' | 'mountains' | 'woods', Record<Amount, string>> = {
  sea: { few: 'Little', some: 'Some', many: 'Much' },
  mountains: { few: 'Few', some: 'Some', many: 'Many' },
  woods: { few: 'Few', some: 'Some', many: 'Many' },
};
const SIZE_NAMES: Record<LandmarkSize, string> = { small: 'Small', medium: 'Medium', large: 'Large' };
type Part = 'lands' | 'realms' | 'towns';

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Demo() {
  const [settings, setSettings] = useState<WorldSettings>(NEW_WORLD);
  const [title, setTitle] = useState('The World');
  const [shown, setShown] = useState({ borders: true, roads: true });
  const [px, setPx] = useState<number>(2000);
  const [fonts, setFonts] = useState<WorldDrawOptions['fonts']>();
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const set = (more: Partial<WorldSettings>) => setSettings((s) => ({ ...s, ...more }));
  const names = settings.names ?? NO_NAMES;
  const byHand = !!settings.changes;

  // ---- Changing it by hand ---------------------------------------------------------------------------------------------------
  const [tool, setTool] = useState<HandTool>('none');
  const [size, setSize] = useState<BrushSize>('medium');
  const [brushRealm, setBrushRealm] = useState(0);
  const [mark, setMark] = useState<LandmarkKind>('tree');
  const [markSize, setMarkSize] = useState<LandmarkSize>('medium');
  const [past, setPast] = useState<WorldSettings[]>([]);
  const [future, setFuture] = useState<WorldSettings[]>([]);
  const hand = (next: WorldSettings | null) => {
    if (!next) return;
    setPast((p) => [...p.slice(-29), settings]);
    setFuture([]);
    setSettings(next);
    setSaid('');
  };
  const undo = () => {
    setPast(past.slice(0, -1));
    setFuture([settings, ...future]);
    setSettings(past[past.length - 1]);
  };
  const redo = () => {
    setPast([...past, settings]);
    setFuture(future.slice(1));
    setSettings(future[0]);
  };

  useEffect(() => {
    let live = true;
    void import('../lib/worldFonts').then((m) => live && setFonts(m.WORLD_FONTS)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const map = useMemo(() => makeWorld(settings), [settings]);
  const drawing = useMemo(() => drawWorld(map, { title, ...shown, px, fonts }), [map, title, shown, px, fonts]);
  // Shown from a file of its own in the browser's keeping: a sheet is a couple of megabytes, too long for an address.
  const [src, setSrc] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([drawing.svg], { type: 'image/svg+xml' }));
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [drawing]);

  // ---- Names: each part with the name it has ---------------------------------------------------------------------------------
  const written = (kind: 'land' | 'realm' | 'sea', slot: number) =>
    map.labels
      .find((l) => l.kind === kind && l.slot === slot)
      ?.lines.join(' ')
      .toLowerCase()
      .replace(/(^|[\s-])\S/g, (c) => c.toUpperCase()) ?? '';
  const parts: Record<Part, { title: string; rows: string[] }> = {
    lands: { title: 'Lands', rows: map.labels.filter((l) => l.kind === 'land').map((l) => written('land', l.slot)) },
    realms: { title: 'Regions', rows: map.towns.filter((t) => t.capital).map((_, k) => written('realm', k)) },
    towns: { title: 'Cities and towns', rows: map.towns.map((t) => t.name) },
  };
  const setName = (part: Part, i: number, text: string) =>
    setSettings((s) => {
      const list = [...(s.names ?? NO_NAMES)[part]];
      while (list.length <= i) list.push('');
      list[i] = text.slice(0, NAME_LENGTH);
      return { ...s, names: { ...(s.names ?? NO_NAMES), [part]: list } };
    });
  const realmNames = parts.realms.rows.map((name, k) => name || `Region ${k + 1}`);
  const marks = settings.changes?.landmarks ?? [];
  const putMark = (x: number, y: number) => {
    const next = addLandmark(settings, mark, x, y, '', markSize);
    if (!next) return setSaid(`A sheet takes ${MOST_LANDMARKS} landmarks, and this one has them.`);
    hand(next);
  };
  const putTown = (x: number, y: number) => {
    if (!onLand(map, x, y)) return setSaid('That is the sea. Put the town on land, or paint land there first.');
    const next = addTown(settings, x, y, '');
    if (!next) return setSaid(`A sheet takes ${MOST_TOWNS} lesser towns, and this one has them.`);
    hand(next);
  };
  const takeTown = (i: number) => {
    const next = removeTown(settings, i);
    if (!next) return setSaid('A region’s chief city stays on the map. Move it instead.');
    hand(next);
  };

  const file = (title.trim() || 'World map').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const run = async (what: string, fn: () => Promise<void> | void) => {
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
      <input
        className="input w-24"
        type="number"
        min={low}
        max={high}
        value={value}
        disabled={byHand}
        onChange={(e) => change(Math.max(low, Math.min(high, Math.round(Number(e.target.value)) || low)))}
      />
    </Field>
  );
  const amount = (label: string, which: 'sea' | 'mountains' | 'woods') => (
    <Field label={label}>
      <select className="input" value={settings[which]} disabled={byHand} onChange={(e) => set({ [which]: e.target.value as Amount })}>
        {AMOUNTS.map((a) => (
          <option key={a} value={a}>
            {AMOUNT_WORDS[which][a]}
          </option>
        ))}
      </select>
    </Field>
  );
  const sizes = (value: LandmarkSize, change: (z: LandmarkSize) => void, label?: string) => (
    <select className="input w-28" aria-label={label} value={value} onChange={(e) => change(e.target.value as LandmarkSize)}>
      {(Object.keys(LANDMARK_SIZES) as LandmarkSize[]).map((z) => (
        <option key={z} value={z}>
          {SIZE_NAMES[z]}
        </option>
      ))}
    </select>
  );
  const kinds = (value: LandmarkKind, change: (k: LandmarkKind) => void, label?: string) => (
    <select className="input w-48" aria-label={label} value={value} onChange={(e) => change(e.target.value as LandmarkKind)}>
      {LANDMARKS.map((k) => (
        <option key={k} value={k}>
          {LANDMARK_LABELS[k]}
        </option>
      ))}
    </select>
  );

  return (
    <div className="mx-auto max-w-[1700px] space-y-4 p-4">
      <header className="space-y-1">
        <p className="label">The Worldkeeper {APP_VERSION}: to try</p>
        <h1 className="font-display text-3xl">World maps</h1>
        <p className="max-w-3xl text-sm text-dim">
          Draw a world in the manner of an old engraving from a few choices, change it by hand, put landmarks on it, and take it away as a picture. This page is the maker alone, running in your
          browser: nothing here is kept when you leave. In{' '}
          <a className="underline" href={REPO}>
            the app
          </a>{' '}
          a map is named from the records of your world, kept in the Atlas with a pin on each one, and opened again to change.
        </p>
      </header>

      <div className="grid gap-4 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title="The world">
            <div className="space-y-3">
              <Field label="Its title" hint="Written in the frame at the top. Leave it empty for none.">
                <input className="input" value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="The shape of it" hint={LAYOUT_LABELS[settings.layout].hint}>
                <select className="input" value={settings.layout} disabled={byHand} onChange={(e) => set({ layout: e.target.value as Layout })}>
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
                {count('Regions', settings.realms, 1, MOST_REALMS, (n) => set({ realms: n }), 'Each with its chief city.')}
                {count('Lesser towns', settings.towns, 0, MOST_TOWNS, (n) => set({ towns: n }))}
              </div>
              <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
                <button type="button" className="btn-primary" disabled={byHand} onClick={() => set({ seed: 1 + Math.floor(Math.random() * 2147483646) })} data-testid="demo-another">
                  <RefreshCw size={14} /> Draw another
                </button>
                {count('Map number', settings.seed, 1, 2147483647, (seed) => set({ seed }), 'The same number and choices always give the same map.')}
              </div>
              {byHand && (
                <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3" data-testid="demo-by-hand">
                  <p className="text-xs text-dim">This map is changed by hand, so these choices are held as they were: changing them would move the land under what you have placed.</p>
                  <button type="button" className="btn" onClick={() => hand(fromChoices(settings))} data-testid="demo-start-again">
                    <RotateCcw size={14} /> Start again from the choices
                  </button>
                  <p className="text-xs text-dim">That gives up what was moved, painted and placed. The names stay, and Undo brings it back.</p>
                </div>
              )}
            </div>
          </Card>

          <Card title="Names" aside="Made up, until you say">
            <div className="space-y-3" data-testid="demo-names">
              {(Object.keys(parts) as Part[]).map((part) =>
                parts[part].rows.length ? (
                  <details key={part} className="rounded-sm border border-line" data-testid={`demo-names-${part}`}>
                    <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                      {parts[part].title} <span className="font-normal text-dim">({parts[part].rows.length})</span>
                    </summary>
                    <ol className="space-y-2 border-t border-line p-3">
                      {parts[part].rows.map((made, i) => (
                        <li key={i}>
                          <label className="block">
                            <span className="label">{i + 1}</span>
                            <input className="input" value={names[part][i] ?? ''} maxLength={NAME_LENGTH} placeholder={made} onChange={(e) => setName(part, i, e.target.value)} />
                          </label>
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : null,
              )}
              <details className="rounded-sm border border-line" data-testid="demo-names-landmarks">
                <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                  Landmarks <span className="font-normal text-dim">({marks.length})</span>
                </summary>
                <div className="space-y-3 border-t border-line p-3">
                  <p className="text-xs text-dim">
                    The single places a map is remembered by. Put one down with “Add a landmark” over the sheet, or here; then drag it, or move it with the arrow keys, with the Move tool.
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <Field label="A landmark">{kinds(mark, setMark)}</Field>
                    <Field label="Size">{sizes(markSize, setMarkSize)}</Field>
                    <button type="button" className="btn" onClick={() => putMark(1000, 600)} data-testid="demo-landmark-add">
                      Put one in the middle
                    </button>
                  </div>
                  {marks.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Make every landmark one size">
                      <span className="text-dim">Make them all</span>
                      {(Object.keys(LANDMARK_SIZES) as LandmarkSize[]).map((z) => (
                        <button key={z} type="button" className="chip border-line" onClick={() => hand(sizeLandmarks(settings, z))}>
                          {SIZE_NAMES[z]}
                        </button>
                      ))}
                    </div>
                  )}
                  {marks.length > 0 && (
                    <ol className="space-y-3">
                      {marks.map((l, i) => (
                        <li key={i} className="space-y-1">
                          <label className="block">
                            <span className="label">
                              {i + 1} · {LANDMARK_LABELS[l.kind]}
                            </span>
                            <input
                              className="input"
                              value={l.name}
                              maxLength={NAME_LENGTH}
                              placeholder="Its name, if it is to have one"
                              onChange={(e) => setSettings((s) => changeLandmark(s, i, { name: e.target.value }))}
                            />
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            {kinds(l.kind, (kind) => setSettings((s) => changeLandmark(s, i, { kind })), `What landmark ${i + 1} is`)}
                            {sizes(l.size ?? 'medium', (z) => setSettings((s) => changeLandmark(s, i, { size: z })), `How large landmark ${i + 1} is`)}
                            <button type="button" className="btn" onClick={() => hand(removeLandmark(settings, i))}>
                              Take it away
                            </button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </details>
              {map.labels.some((l) => l.kind === 'sea') && (
                <Field label="The sea">
                  <input
                    className="input"
                    value={names.sea}
                    maxLength={NAME_LENGTH}
                    placeholder={written('sea', 0)}
                    onChange={(e) => setSettings((s) => ({ ...s, names: { ...(s.names ?? NO_NAMES), sea: e.target.value.slice(0, NAME_LENGTH) } }))}
                  />
                </Field>
              )}
            </div>
          </Card>

          <Card title="What is shown">
            <div className="flex flex-col gap-1.5">
              <Check checked={shown.borders} onChange={(borders) => setShown((v) => ({ ...v, borders }))}>
                The lines between regions
              </Check>
              <Check checked={shown.roads} onChange={(roads) => setShown((v) => ({ ...v, roads }))}>
                Roads and sea ways
              </Check>
            </div>
          </Card>

          <Card title="Take it away">
            <div className="space-y-3">
              <Field label="Pixels across">
                <select className="input w-32" value={px} onChange={(e) => setPx(Number(e.target.value))}>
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
                  className="btn-primary"
                  disabled={!!busy}
                  onClick={() => void run('png', async () => save(await toPng(drawing.svg, drawing.width, drawing.height), `${file}.png`))}
                  data-testid="demo-png"
                >
                  <Download size={14} /> {busy === 'png' ? 'Making it…' : 'Picture (PNG)'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('svg', () => save(new Blob([drawing.svg], { type: 'image/svg+xml' }), `${file}.svg`))}
                  data-testid="demo-svg"
                >
                  <Download size={14} /> Drawing (SVG)
                </button>
              </div>
              <p className="text-xs text-dim" role="status" data-testid="demo-said">
                {said || `The picture is ${drawing.width} × ${drawing.height} pixels. What you draw here is yours to use as you like.`}
              </p>
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-4 xl:sticky xl:top-4 xl:self-start">
          <div className="panel elev-1 overflow-auto p-2">
            <WorldHandTools
              tool={tool}
              setTool={(t) => {
                setTool(t);
                setSaid('');
              }}
              size={size}
              setSize={setSize}
              realm={Math.min(brushRealm, realmNames.length - 1)}
              setRealm={setBrushRealm}
              realms={realmNames}
              mark={mark}
              setMark={setMark}
              markSize={markSize}
              setMarkSize={setMarkSize}
              undo={past.length ? undo : undefined}
              redo={future.length ? redo : undefined}
            />
            <div className="relative">
              {src && (
                <img
                  src={src}
                  alt={`A world map${title.trim() ? ` titled ${title.trim()}` : ''}: ${LAYOUT_LABELS[settings.layout].label.toLowerCase()}, ${map.towns.length} cities and towns, ${map.landmarks.length} landmarks`}
                  className="mx-auto block h-auto w-full"
                  data-testid="demo-drawing"
                />
              )}
              {tool !== 'none' && (
                <WorldHandOverlay
                  map={map}
                  tool={tool}
                  size={size}
                  realm={Math.min(brushRealm, realmNames.length - 1)}
                  onMoveTown={(i, x, y) => hand(moveTown(settings, i, x, y))}
                  onMoveLabel={(kind, slot, x, y) => hand(moveLabel(settings, kind, slot, x, y))}
                  onPaint={(strokes) => strokes.length && hand(paint(settings, strokes))}
                  onAdd={putTown}
                  onRemove={takeTown}
                  onMoveLandmark={(i, x, y) => hand(changeLandmark(settings, i, { x, y }))}
                  onAddLandmark={putMark}
                  onRemoveLandmark={(i) => hand(removeLandmark(settings, i))}
                />
              )}
            </div>
          </div>
          <p className="text-xs text-dim">
            {map.towns.filter((t) => t.capital).length} regions, {map.towns.length} cities and towns, {map.rivers.length} rivers, {map.landmarks.length} landmarks. The Worldkeeper is free and runs on
            your own computer.{' '}
            <a className="underline" href={`${REPO}/releases/latest`}>
              Get the app
            </a>
            {' · '}
            <a className="underline" href="../plans/">
              Draw a plan of a place
            </a>
            {' · '}
            <a className="underline" href="../">
              The Player Handbook of its world, Oros
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
