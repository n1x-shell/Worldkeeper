/**
 * Plans of places, to try in a browser (the project's own demonstration page, beside the Player Handbook on GitHub
 * Pages). It is the generator and its drawing and nothing else: there is no server here, so nothing is kept, keyed or
 * changed by hand. Those are in the app. It is not part of a handbook a GM publishes.
 */
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Download, RefreshCw } from 'lucide-react';
import {
  BUILDING_USES,
  DISTRICTS,
  DRAW_DEFAULTS,
  LANDS,
  LAND_LABELS,
  PLAN_KINDS,
  PLAN_LABELS,
  TOWN_LABELS,
  drawPlan,
  madeNames,
  makePlan,
  planKey,
  type DrawOptions,
  type Land,
  type PlanArt,
  type PlanKind,
  type PlanSettings,
  type TownSize,
} from '@shared/plan/index';
import { APP_VERSION } from '@shared/version';
import { Check, Field } from '../components/ui/inputs';
import { Card } from '../components/ui/surfaces';
import { toPng } from '../lib/planPicture';
import '../styles/index.css';

const REPO = 'https://github.com/n1x-shell/Worldkeeper';
const PIXELS = [50, 70, 100, 140] as const;
const START: PlanSettings = {
  kind: 'dungeon',
  seed: 20261127,
  names: [],
  size: 'medium',
  rough: false,
  ways: 'some',
  secrets: true,
  traps: true,
  use: 'tavern',
  town: 'town',
  water: 'river',
  walled: true,
  around: 'fields',
  districts: true,
};
type View = Pick<DrawOptions, 'gm' | 'grid' | 'style' | 'dressing' | 'furnishings' | 'px'>;

function Pick<T extends string>({ label, value, onChange, options, hint }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][]; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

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
  const [settings, setSettings] = useState<PlanSettings>(START);
  const [called, setCalled] = useState('The Sunken Vault');
  const [rooms, setRooms] = useState(8);
  const [view, setView] = useState<View>({ gm: true, grid: 'floor', style: 'painted', dressing: true, furnishings: true, px: 70 });
  const [art, setArt] = useState<PlanArt | null>(null);
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const set = (more: Partial<PlanSettings>) => setSettings((s) => ({ ...s, ...more }));
  const painted = view.style === 'painted';
  const made = settings.kind === 'dungeon' || settings.kind === 'cave' || settings.kind === 'settlement';

  // The photographs of the painted style come when it is first chosen; until then it is drawn in flat colours.
  useEffect(() => {
    if (!painted || art) return;
    let live = true;
    void import('../lib/planArt').then((m) => live && setArt(m.PLAN_ART)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [painted, art]);

  // A building and a ship have their own usual rooms; the rest are named to suit what the place is called.
  const full = useMemo<PlanSettings>(() => ({ ...settings, names: made ? madeNames(settings, called, settings.kind === 'settlement' ? 0 : rooms) : [] }), [settings, called, rooms, made]);
  const plan = useMemo(() => makePlan(full), [full]);
  const drawing = useMemo(() => drawPlan(plan, { ...DRAW_DEFAULTS, ...view, numbers: view.gm, title: called.trim(), ...(painted && art ? { art } : {}) }), [plan, view, called, painted, art]);
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawing.svg)}`, [drawing]);
  const key = useMemo(() => planKey(plan, full.names), [plan, full.names]);
  const file = (called.trim() || PLAN_LABELS[settings.kind]).replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const sizes: [PlanSettings['size'], string][] =
    settings.kind === 'ship'
      ? [
          ['small', 'A boat (two decks, 70 ft)'],
          ['medium', 'A ship (three decks, 110 ft)'],
          ['large', 'A great ship (four decks, 150 ft)'],
        ]
      : settings.kind === 'building'
        ? [
            ['small', 'Small'],
            ['medium', 'As usual'],
            ['large', 'Large'],
          ]
        : [
            ['small', 'Cramped'],
            ['medium', 'As usual'],
            ['large', 'Grand'],
          ];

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

  return (
    <div className="mx-auto max-w-[1500px] space-y-4 p-4">
      <header className="space-y-1">
        <p className="label">The Worldkeeper {APP_VERSION}: to try</p>
        <h1 className="font-display text-3xl">Battle maps</h1>
        <p className="max-w-3xl text-sm text-dim">
          Lay out a dungeon, a cave, a building, a town or a ship, and take it away as a picture that lines up with a virtual tabletop&rsquo;s grid. This page is the generator alone, running in your
          browser. In{' '}
          <a className="underline" href={REPO}>
            the app
          </a>{' '}
          a battle map is drawn from the record of the place, kept with it, keyed room by room, changed by hand and joined to others.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title="The place">
            <div className="space-y-3">
              <Field label="What it is called" hint="For the title on the battle map, and to suit the rooms to the place.">
                <input className="input" value={called} onChange={(e) => setCalled(e.target.value)} maxLength={80} />
              </Field>
              <Pick label="A battle map of a" value={settings.kind} onChange={(kind: PlanKind) => set({ kind })} options={PLAN_KINDS.map((k) => [k, PLAN_LABELS[k]])} />
              {settings.kind === 'building' && (
                <Pick label="What it is for" value={settings.use} onChange={(use) => set({ use })} options={Object.entries(BUILDING_USES).map(([k, v]) => [k, v.label])} />
              )}
              {settings.kind === 'settlement' ? (
                <>
                  <Pick label="How big it is" value={settings.town} onChange={(town: TownSize) => set({ town })} options={Object.entries(TOWN_LABELS) as [TownSize, string][]} />
                  <Pick
                    label="Water"
                    value={settings.water}
                    onChange={(water) => set({ water })}
                    options={[
                      ['none', 'None'],
                      ['river', 'A river'],
                      ['coast', 'The sea, or a lake'],
                    ]}
                  />
                  <Pick
                    label="Around it"
                    value={settings.around}
                    onChange={(around) => set({ around })}
                    options={[
                      ['fields', 'Fields'],
                      ['woods', 'Woods'],
                      ['open', 'Open ground'],
                    ]}
                  />
                  <div className="flex flex-col gap-1.5">
                    <Check checked={settings.walled} onChange={(walled) => set({ walled })} disabled={settings.town === 'hamlet'}>
                      Walled
                    </Check>
                    <Check checked={!!settings.districts && DISTRICTS[settings.town] > 0} onChange={(districts) => set({ districts })} disabled={!DISTRICTS[settings.town]}>
                      In districts
                    </Check>
                  </div>
                </>
              ) : (
                <Pick label={settings.kind === 'ship' ? 'What kind of ship' : 'How much room'} value={settings.size} onChange={(size) => set({ size })} options={sizes} />
              )}
              {(settings.kind === 'dungeon' || settings.kind === 'cave') && (
                <>
                  <Pick
                    label="Ways through it"
                    value={settings.ways}
                    onChange={(ways) => set({ ways })}
                    options={[
                      ['one', 'One way, with side rooms'],
                      ['some', 'A few ways round'],
                      ['many', 'Many ways round'],
                    ]}
                  />
                  <Field label={settings.kind === 'cave' ? 'Chambers' : 'Rooms'}>
                    <input className="input w-24" type="number" min={1} max={24} value={rooms} onChange={(e) => setRooms(Math.max(1, Math.min(24, Math.round(Number(e.target.value)) || 1)))} />
                  </Field>
                </>
              )}
              {settings.kind === 'dungeon' && (
                <div className="flex flex-col gap-1.5">
                  <Check checked={settings.rough} onChange={(rough) => set({ rough })}>
                    Roughly cut
                  </Check>
                  <Check checked={settings.secrets} onChange={(secrets) => set({ secrets })}>
                    Secret doors
                  </Check>
                  <Check checked={settings.traps} onChange={(traps) => set({ traps })}>
                    Traps
                  </Check>
                </div>
              )}
              <Pick
                label="The lie of the land"
                value={settings.land ?? 'plain'}
                onChange={(land: Land) => set({ land: land === 'plain' ? undefined : land })}
                options={LANDS.map((l) => [l, settings.kind === 'ship' && l === 'plain' ? 'At sea' : LAND_LABELS[l].label])}
                hint={LAND_LABELS[settings.land ?? 'plain'].hint || undefined}
              />
              <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
                <button type="button" className="btn-primary" onClick={() => set({ seed: 1 + Math.floor(Math.random() * 2147483646) })} data-testid="demo-another">
                  <RefreshCw size={14} /> Draw another
                </button>
                <Field label="Plan number" hint="The same number and choices always give the same plan.">
                  <input
                    className="input w-36"
                    type="number"
                    min={1}
                    max={2147483647}
                    value={settings.seed}
                    onChange={(e) => set({ seed: Math.max(1, Math.min(2147483647, Math.round(Number(e.target.value)) || 1)) })}
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="How it is drawn">
            <div className="space-y-3">
              <Pick
                label="Style"
                value={view.style}
                onChange={(style) => setView((v) => ({ ...v, style }))}
                options={[
                  ['painted', 'Painted'],
                  ['ink', 'Ink'],
                ]}
                hint={painted ? 'For a picture to play on. Ink is the one to print.' : undefined}
              />
              <Pick
                label="Whose copy"
                value={view.gm ? 'gm' : 'players'}
                onChange={(who) => setView((v) => ({ ...v, gm: who === 'gm' }))}
                options={[
                  ['gm', 'The GM’s: numbers, secret doors and traps'],
                  ['players', 'The players’: none of them'],
                ]}
              />
              <Pick
                label="Grid"
                value={view.grid}
                onChange={(grid) => setView((v) => ({ ...v, grid }))}
                options={[
                  ['floor', settings.kind === 'settlement' ? 'Over the whole sheet' : 'On the floors'],
                  ...(settings.kind === 'settlement' ? [] : ([['all', 'Over the whole sheet']] as ['all', string][])),
                  ['none', 'None'],
                ]}
              />
              <div className="flex flex-col gap-1.5">
                {settings.kind !== 'settlement' && (
                  <Check checked={view.furnishings} onChange={(furnishings) => setView((v) => ({ ...v, furnishings }))}>
                    Furnishings
                  </Check>
                )}
                {painted && (settings.kind === 'settlement' || view.furnishings) && (
                  <Check checked={view.dressing} onChange={(dressing) => setView((v) => ({ ...v, dressing }))} hint="Torchlight, rugs and wear; stalls and boats in a town. Drawing only.">
                    Dressing
                  </Check>
                )}
              </div>
            </div>
          </Card>

          <Card title="Take it away">
            <div className="space-y-3">
              <Pick label="Pixels to a square" value={String(view.px)} onChange={(px) => setView((v) => ({ ...v, px: Number(px) }))} options={PIXELS.map((p) => [String(p), String(p)])} />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('png', async () => save(await toPng(drawing.svg, drawing.width, drawing.height), `${file}${view.gm ? '' : ' (players)'}.png`))}
                  data-testid="demo-png"
                >
                  <Download size={14} /> {busy === 'png' ? 'Making it…' : 'Picture (PNG)'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('svg', () => save(new Blob([drawing.svg], { type: 'image/svg+xml' }), `${file}${view.gm ? '' : ' (players)'}.svg`))}
                  data-testid="demo-svg"
                >
                  <Download size={14} /> Drawing (SVG)
                </button>
              </div>
              <p className="text-xs text-dim" role="status">
                {said || `${drawing.width} × ${drawing.height} pixels. Set the grid in a virtual tabletop to ${view.px} pixels and it lines up.`}
              </p>
              <p className="text-xs text-dim">What you draw here is yours to use as you like.</p>
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="panel elev-1 overflow-auto p-2">
            <img
              src={src}
              alt={`A battle map of ${called.trim() || 'a place'}: ${PLAN_LABELS[settings.kind].toLowerCase()}, ${key.length} numbered places`}
              className="mx-auto block h-auto max-w-full"
              style={{ width: drawing.width }}
              data-testid="demo-drawing"
            />
          </div>
          <Card title="Its places" aside={`${key.length} numbered`}>
            <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2" data-testid="demo-key">
              {key.map((k) => (
                <li key={k.n}>
                  <span className="font-medium">
                    {k.n}. {k.name}
                  </span>
                  {k.detail ? <span className="text-dim"> · {k.detail}</span> : null}
                </li>
              ))}
            </ol>
          </Card>
          <p className="text-xs text-dim">
            The Worldkeeper is free and runs on your own computer.{' '}
            <a className="underline" href={`${REPO}/releases/latest`}>
              Get the app
            </a>
            {' · '}
            <a className="underline" href="../world-maps/">
              Draw a world map
            </a>
            {' · '}
            <a className="underline" href="../">
              The Player Handbook of its world, Oros
            </a>
            {' · '}The painted style&rsquo;s textures are from Poly Haven (CC0).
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
