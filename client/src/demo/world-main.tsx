/**
 * World maps, to try in a browser (the project's own demonstration page, beside the Player Handbook on GitHub Pages).
 * It is the app's own maker and nothing else: there is no server here, so a map is not kept, its parts are not records,
 * and there is no Atlas to put it in. Those are in the app. It is not part of a handbook a GM publishes.
 */
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NO_LINKS, OROS_WORLD, type KeptWorld } from '@shared/world/index';
import { APP_VERSION } from '@shared/version';
import { WorldMapStudio } from '../components/WorldMapStudio';
import '../styles/index.css';

const REPO = 'https://github.com/n1x-shell/Worldkeeper';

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
  // It opens on the map of Oros, the world that comes with the app, drawn by the maker's own means.
  const [kept, setKept] = useState<KeptWorld>({ ...OROS_WORLD, links: NO_LINKS });
  return (
    <div className="mx-auto max-w-[1700px] space-y-4 p-4">
      <header className="space-y-1">
        <p className="label">The Worldkeeper {APP_VERSION}: to try</p>
        <h1 className="font-display text-3xl">World maps</h1>
        <p className="max-w-3xl text-sm text-dim">
          A world drawn in the manner of an old engraving, to work on by hand: pick anything on it to name it, drag it to move it, paint its land, add to it, clear it, or start another from a few
          choices; then take it away as a picture. This is the maker alone, running in your browser, and nothing here is kept when you leave. In{' '}
          <a className="underline" href={REPO}>
            the app
          </a>{' '}
          a map&rsquo;s parts are the records of your world, and it is kept in the Atlas with a pin on each one.
        </p>
      </header>
      <WorldMapStudio kept={kept} onKept={setKept} save={save} />
      <p className="text-xs text-dim">
        The Worldkeeper is free and runs on your own computer.{' '}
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
        {' · '}The engravings are cut from K. M. Alexander&rsquo;s historical map brushes (CC0), and the great trees from J. G. Strutt&rsquo;s Sylva Britannica of 1826.
      </p>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
