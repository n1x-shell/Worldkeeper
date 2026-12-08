/**
 * Ways in (1.1.15): every map maker has a door where a GM looks. The sidebar lights the page the GM is on, the battle map
 * maker has its own page in the Atlas, and Getting started sends the GM to the Atlas tab's choices.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tempContext } from './helpers.js';
import { gettingStarted } from '../server/src/repo/setup.js';

const app = fs.readFileSync(new URL('../client/src/App.tsx', import.meta.url), 'utf8');
const generators = fs.readFileSync(new URL('../client/src/pages/Generators.tsx', import.meta.url), 'utf8');

describe('ways in to the map makers', () => {
  it('Getting started sends the GM to the Atlas tab, which offers drawing a map, a picture and a worldbook', () => {
    const ctx = tempContext();
    const map = gettingStarted(ctx.db).items.find((i) => i.key === 'map');
    expect(map?.to).toBe('/atlas/explore');
  });
  it('has a page for battle maps in the Atlas, and the old generators tab leads there', () => {
    expect(app).toContain('path="atlas/battle-map"');
    expect(app).toMatch(/title="Battle maps"/);
    expect(generators).toMatch(/tab'\) === 'places'\) return <Navigate to="\/atlas\/battle-map" replace \/>/);
  });
});
