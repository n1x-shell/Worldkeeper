/** The page for trying the plan generator in a browser: it stands alone, with no server behind it. */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLAN_KINDS, LANDS, drawPlan, madeNames, makePlan, type PlanSettings } from '../shared/plan/index.js';

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'client/src/demo/plan-main.tsx'), 'utf8');

describe('the plan generator, to try', () => {
  it('asks nothing of a server, and takes in none of the app', () => {
    expect(source).not.toMatch(/\/api\//);
    expect(source).not.toMatch(/from '\.\.\/lib\/(api|store)'/);
    // Only what draws a plan, the few plain controls, and the styles.
    const imports = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1]).filter((m) => m.startsWith('.') || m.startsWith('@shared'));
    expect(imports.sort()).toEqual(['../components/ui/inputs', '../components/ui/surfaces', '../lib/planPicture', '@shared/plan/index', '@shared/version'].sort());
    expect(source).toContain("import('../lib/planArt')");
  });

  it('is its own page, which loads nothing from elsewhere', () => {
    const page = fs.readFileSync(path.join(root, 'client/plan-demo/index.html'), 'utf8');
    expect(page).toContain("default-src 'self'");
    expect(page).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });

  it('can draw everything it offers', () => {
    const base: PlanSettings = {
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
    for (const kind of PLAN_KINDS)
      for (const land of LANDS) {
        const s = { ...base, kind, land };
        const made = kind === 'dungeon' || kind === 'cave' || kind === 'settlement';
        const plan = makePlan({ ...s, names: made ? madeNames(s, 'The Sunken Vault', kind === 'settlement' ? 0 : 8) : [] });
        expect(plan.areas.length, `${kind} ${land}`).toBeGreaterThan(0);
        expect(drawPlan(plan, { style: 'painted' }).svg.length, `${kind} ${land}`).toBeGreaterThan(1000);
      }
  });
});
