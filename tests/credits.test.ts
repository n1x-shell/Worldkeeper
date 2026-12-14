/**
 * Credits and licences (1.1.36, release plan step 4): every picture, font and body of text that comes with the app is
 * named in docs/CREDITS.md (the engravings in their own list, which the credits point to), with the credit the SRD
 * 5.2.1 asks for. Something added later without a word there fails here.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GUIDES } from '../shared/help.js';

const root = path.resolve(import.meta.dirname, '..');
const credits = fs.readFileSync(path.join(root, 'docs/CREDITS.md'), 'utf8');
const sources = fs.readFileSync(path.join(root, 'client/src/assets/world/SOURCES.md'), 'utf8');
const files = (dir: string, re: RegExp) => (fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter((f) => re.test(f)) : []);
const PICTURE = /\.(png|jpe?g|webp|gif|svg|ico|icns|avif)$/i;

describe('the credits', () => {
  it('name every picture that comes with the app', () => {
    const missing: string[] = [];
    for (const dir of ['client/src/assets/plan', 'src-tauri/icons', 'client/player-site/public', 'desktop'])
      for (const f of files(dir, PICTURE)) if (!credits.includes(`\`${f}\``) && !credits.includes(`${dir}/${f}`)) missing.push(`${dir}/${f}`);
    for (const pack of files('packs', /^[\w-]+$/)) for (const f of files(`packs/${pack}/maps`, PICTURE)) if (!credits.includes(`packs/${pack}/maps/${f}`)) missing.push(`packs/${pack}/maps/${f}`);
    // The engravings, each in their own list, which the credits point to.
    for (const f of files('client/src/assets/world', PICTURE)) if (!sources.includes(`\`${f}\``)) missing.push(`client/src/assets/world/${f} (in SOURCES.md)`);
    expect(credits).toContain('(../client/src/assets/world/SOURCES.md)');
    expect(missing).toEqual([]);
    // No picture folder that the credits don't know of.
    expect(files('client/src/assets', /^[^.]+$/).sort()).toEqual(['plan', 'world']);
  });

  it('name every font, with its licence', () => {
    const css = fs.readFileSync(path.join(root, 'client/src/styles/index.css'), 'utf8') + fs.readFileSync(path.join(root, 'client/src/lib/worldFonts.ts'), 'utf8');
    const fonts = new Set([...css.matchAll(/@fontsource\/([\w-]+)/g)].map((m) => m[1]));
    expect(fonts.size).toBeGreaterThan(0);
    for (const f of fonts) expect(credits, f).toContain(`\`@fontsource/${f}\``);
    expect(credits).toContain('SIL OPEN FONT LICENSE Version 1.1');
    // No font file of any other kind, anywhere in the app's own folders.
    const stray: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
        const p = `${d}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (/\.(woff2?|ttf|otf|eot)$/i.test(e.name)) stray.push(p);
      }
    };
    for (const d of ['client', 'shared', 'packs', 'desktop']) walk(d);
    expect(stray).toEqual([]);
  });

  it('give the SRD 5.2.1 the credit it asks for, and name every file of it', () => {
    expect(credits.replace(/\s+/g, ' ')).toContain(
      'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.',
    );
    for (const f of files('shared/srd', /\.json$/)) expect(credits, f).toContain(f);
    expect(credits).toContain("The Oros worldbook's rules, by the Worldkeeper contributors, CC BY 4.0.");
    for (const f of files('shared/placenames', /\.json$/)) expect(credits, f).toContain(f);
  });

  it('name every library the app is built on whose licence is not MIT, ISC or BSD', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
    for (const dep of Object.keys(pkg.dependencies)) {
      const lic = (JSON.parse(fs.readFileSync(path.join(root, 'node_modules', dep, 'package.json'), 'utf8')) as { license?: string }).license ?? '';
      if (!/^(MIT|ISC|BSD-2-Clause|BSD-3-Clause|Apache-2\.0|0BSD|CC0-1\.0)$/.test(lic)) expect(credits, `${dep} (${lic})`).toContain(`\`${dep}\``);
    }
  });

  it('are in the app, among the guides', () => {
    expect(GUIDES.find((g) => g.slug === 'credits')?.file).toBe('CREDITS.md');
  });
});
