/** The page for trying the world map maker in a browser: it stands alone, with no server behind it. */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'client/src/demo/world-main.tsx'), 'utf8');

describe('the world map maker, to try', () => {
  it('asks nothing of a server, and takes in none of the app', () => {
    expect(source).not.toMatch(/\/api\//);
    expect(source).not.toMatch(/from '\.\.\/lib\/(api|store|saveFile)'/);
    expect(source).not.toMatch(/EntityPicker|useAppState|localStorage/);
    // Only what makes and draws a map, the tools for changing one by hand, the few plain controls, and the styles.
    const imports = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1]).filter((m) => m.startsWith('.') || m.startsWith('@shared'));
    expect(imports.sort()).toEqual(['../components/WorldHand', '../components/ui/inputs', '../components/ui/surfaces', '../lib/planPicture', '@shared/version', '@shared/world/index'].sort());
    expect(source).toContain("import('../lib/worldFonts')");
    // The tools it borrows from the app ask nothing of a server either.
    const tools = fs.readFileSync(path.join(root, 'client/src/components/WorldHand.tsx'), 'utf8');
    expect([...tools.matchAll(/from '([^']+)'/g)].map((m) => m[1]).sort()).toEqual(['@shared/world/index', 'lucide-react', 'react']);
  });

  it('is its own page, which loads nothing from elsewhere', () => {
    const page = fs.readFileSync(path.join(root, 'client/world-demo/index.html'), 'utf8');
    expect(page).toContain("default-src 'self'");
    // The sheet is shown from a file in the browser's keeping, and its lettering is carried in it.
    expect(page).toMatch(/img-src[^;]*blob:/);
    expect(page).toMatch(/font-src[^;]*data:/);
    expect(page).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect(page).toContain('world-main.tsx');
  });

  it('is built with the plan generator and put beside the handbook, each page leading to the other', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
    expect(pkg.scripts['build:demo']).toContain('vite.demo.config.ts');
    expect(pkg.scripts['build:demo']).toContain('vite.world-demo.config.ts');
    const publish = fs.readFileSync(path.join(root, 'scripts/build-player-tagged-handbook.ts'), 'utf8');
    expect(publish).toContain("'world-maps'");
    expect(source).toContain('href="../plans/"');
    expect(fs.readFileSync(path.join(root, 'client/src/demo/plan-main.tsx'), 'utf8')).toContain('href="../world-maps/"');
  });
});
