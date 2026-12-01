/**
 * The ground between places on a world map (1.1.9): ice, ruined ground and farmland painted with their brushes; fields
 * about the towns and a lone tree or a low rise on the open ground of a world the map made; and the far north of Oros
 * as the painted sheet has it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BRUSHES,
  NEW_WORLD,
  OROS_WORLD,
  SHEET,
  addLine,
  addTown,
  brushed,
  cleared,
  drawWorld,
  greatTown,
  makeWorld,
  onLand,
  paint,
  soundChanges,
  townScale,
  type WorldArt,
  type WorldMap,
} from '../shared/world/index.js';

const dir = path.resolve(__dirname, '../client/src/assets/world');
const sizes = JSON.parse(fs.readFileSync(path.join(dir, 'stamps.json'), 'utf8')) as Record<string, { file: string; w: number; h: number }[]>;
const ART = Object.fromEntries(
  Object.entries(sizes).map(([kind, list]) => [kind, list.map((s) => ({ src: `data:image/png;base64,${fs.readFileSync(path.join(dir, s.file)).toString('base64')}`, w: s.w, h: s.h }))]),
) as WorldArt;
const bare = (svg: string) => svg.replace(/href="data:[^"]*"/g, 'href=""');
const first = makeWorld(NEW_WORLD);
/** A place well inland on the first world, with room about it. */
const [x, y] = (() => {
  for (let py = 300; py < 850; py += 25) for (let px = 300; px < 1700; px += 25) if ([0, 190, -190].every((d) => onLand(first, px + d, py) && onLand(first, px, py + d))) return [px, py];
  throw new Error('no such place');
})();
const land = cleared(NEW_WORLD);
const within = (p: { x: number; y: number } | [number, number], r: number) => Math.hypot((Array.isArray(p) ? p[0] : p.x) - x, (Array.isArray(p) ? p[1] : p.y) - y) < r;
const count = (map: WorldMap) => map.cover.reduce<Record<string, number>>((n, c) => ({ ...n, [c.what]: (n[c.what] ?? 0) + 1 }), {});

describe('the ground between places (1.1.9)', () => {
  it('has three brushes more: ice, ruined ground and farmland, each taking the place of what lay there', () => {
    for (const b of ['ice', 'ruin', 'farm'] as const) expect(BRUSHES).toContain(b);
    // A land swept bare has none of them.
    expect(makeWorld(land)).toMatchObject({ ice: [], cover: [] });
    // Ice (as it is drawn from 1.1.12): the sheet of it, where it is painted and nowhere else, with drifts lying on it
    // thinly; and no scrub on it. No lines are drawn across it: until 1.1.12 it was a net of cracks.
    const iced = paint(land, brushed([[x - 90, y], [x, y], [x + 90, y]], 110, 'ice')); // prettier-ignore
    const ice = makeWorld(iced);
    expect(ice).not.toHaveProperty('cracks');
    expect(ice.ice.length).toBeGreaterThan(0);
    for (const ring of ice.ice) for (const p of ring) expect(Math.abs(p[0] - x) < 230 && Math.abs(p[1] - y) < 130, `the edge of the ice at ${p.join(',')}`).toBe(true);
    const drifts = ice.cover.filter((c) => c.what === 'drift');
    expect(drifts.length).toBeGreaterThan(1);
    expect(drifts.length).toBeLessThan(12);
    for (const d of drifts) expect(Math.abs(d.x - x) < 200 && Math.abs(d.y - y) < 110, `a drift at ${d.x},${d.y}`).toBe(true);
    expect(ice.cover.every((c) => c.what === 'drift')).toBe(true);
    expect(ice.tufts.filter((t) => within(t, 70))).toEqual([]);
    expect(makeWorld(land).tufts.filter((t) => within(t, 70)).length).toBeGreaterThan(0);
    expect(soundChanges(iced.changes)).toEqual(iced.changes);
    // A town on the ice stands in the cold north, wherever on the sheet the ice is.
    const south = makeWorld(addTown(paint(land, brushed([[x, 850]], 110, 'ice')), x, 850, 'Coldharbour')!);
    if (onLand(first, x, 850)) expect(south.ground.towns[0]).toContain('north');
    // Ruined ground: ruins, dead trees, stones and pits, thinly; and nothing of it outside the brush.
    const ruin = makeWorld(paint(land, brushed([[x, y]], 110, 'ruin')));
    expect(ruin.cover.length).toBeGreaterThan(4);
    expect(ruin.cover.every((c) => ['ruin', 'dead', 'rock', 'crater'].includes(c.what) && within(c, 135))).toBe(true);
    expect(ruin.ice).toEqual([]);
    // Farmland: hedged fields and farmhouses.
    const farm = makeWorld(paint(land, brushed([[x, y]], 110, 'farm')));
    expect(farm.cover.length).toBeGreaterThan(4);
    expect(farm.cover.every((c) => ['field', 'house'].includes(c.what) && within(c, 135))).toBe(true);
    expect(count(farm).field).toBeGreaterThan(count(farm).house ?? 0);
    // Each takes the place of the others: ice over farmland is ice; open ground over ice is open again.
    const over = makeWorld(paint(paint(land, brushed([[x, y]], 110, 'farm')), brushed([[x, y]], 110, 'ice')));
    expect(over.cover.filter((c) => within(c, 60) && c.what !== 'drift')).toEqual([]);
    expect(over.ice.length).toBeGreaterThan(0);
    const cleared2 = makeWorld(paint(iced, brushed([[x, y]], 110, 'clear')));
    expect(cleared2.cover.filter((c) => within(c, 60))).toEqual([]);
    expect(cleared2.ice.flat().length).toBeLessThan(ice.ice.flat().length + 400);
    // A wood grown over ruined ground is a wood, with no ruins in the midst of it.
    const wood = makeWorld(paint(paint(land, brushed([[x, y]], 110, 'ruin')), brushed([[x, y]], 110, 'wood')));
    expect(wood.cover.filter((c) => within(c, 60))).toEqual([]);
    expect(wood.trees.filter((t) => within(t, 60)).length).toBeGreaterThan(5);
    // It is the same every time.
    expect(makeWorld(iced).ice).toEqual(ice.ice);
    expect(makeWorld(iced).cover).toEqual(ice.cover);
  });

  it('gives the open ground of a made world its fields about the towns, and a lone tree or a low rise beyond them', () => {
    const n = count(first);
    expect(n.field).toBeGreaterThan(8);
    expect(n.house).toBeGreaterThan(0);
    expect((n.tree ?? 0) + (n.knoll ?? 0)).toBeGreaterThan(5);
    // Every field and farmhouse is within reach of a town; every lone tree and rise is beyond the fields.
    const reach = (c: { x: number; y: number }) => first.towns.some((t) => Math.hypot(t.x - c.x, (t.y - c.y) * 1.5) < 60 + 80 * townScale(t) + 60);
    for (const c of first.cover) {
      expect(onLand(first, c.x, c.y), `${c.what} at ${c.x},${c.y}`).toBe(true);
      if (c.what === 'field' || c.what === 'house') expect(reach(c), `${c.what} at ${c.x},${c.y}`).toBe(true);
    }
    // Nothing of it stands in a wood, on a mountain or under lettering.
    for (const c of first.cover) {
      expect(first.trees.some((t) => Math.hypot(t.x - c.x, t.y - c.y) < 7)).toBe(false);
      expect(first.labels.some((l) => l.kind !== 'sea' && Math.abs(l.x - c.x) < l.w * 0.4 && Math.abs(l.y - c.y) < l.h * 0.4)).toBe(false);
    }
    // A land swept bare, and a map worked on it by hand, has only what is painted: a town put there brings no fields.
    expect(makeWorld(addTown(land, x, y, 'Lonely')!).cover).toEqual([]);
    // The same world is the same ground every time, and its cities are where they were before there was any cover.
    expect(makeWorld(NEW_WORLD).cover).toEqual(first.cover);
  });

  it('draws them: the ice a pale sheet with drifts on it, and each thing on the ground an engraving of its kind', () => {
    const uses = (svg: string, kind: string) => [...svg.matchAll(new RegExp(`<use href="#w-${kind}-\\d+"`, 'g'))].length;
    expect(sizes.field.length).toBeGreaterThan(20);
    const plain = bare(drawWorld(first, { art: ART }).svg);
    expect(uses(plain, 'field')).toBe(count(first).field);
    // Ruined ground adds ruins, bare trees and stones to whatever the sheet had, and pits drawn in the ground.
    const s = paint(paint(land, brushed([[x, y]], 110, 'ruin')), brushed([[x + 260, y]], 110, 'ice'));
    const map = makeWorld(s);
    const n = count(map);
    const [with1, without] = [bare(drawWorld(map, { art: ART }).svg), bare(drawWorld(makeWorld(land), { art: ART }).svg)];
    expect(uses(with1, 'ruins') - uses(without, 'ruins')).toBe(n.ruin ?? 0);
    expect(uses(with1, 'dead') - uses(without, 'dead')).toBe(n.dead ?? 0);
    expect(uses(with1, 'rock') - uses(without, 'rock')).toBe(n.rock ?? 0);
    expect([...with1.matchAll(/<ellipse [^>]*fill="#e2c79d"/g)]).toHaveLength(n.crater ?? 0);
    // The ice: a pale sheet within the land, soft at its edge, and a drift for every drift there is. No line is drawn on it.
    expect(map.ice.length).toBeGreaterThan(0);
    expect(with1).toMatch(/<g clip-path="url\(#w-land\)"><path d="M[^"]+Z" fill="#fffaf0" opacity="0\.92" filter="url\(#w-shade\)" data-ice=""\/><\/g>/);
    expect(uses(with1, 'drift')).toBe(n.drift ?? 0);
    expect(without).not.toContain('data-ice');
    expect(sizes.drift.length).toBeGreaterThanOrEqual(20);
    // Without the engravings the ice is pale still, with nothing on it, and nothing fails.
    expect(drawWorld(map).svg).toContain('data-ice=""');
    expect(drawWorld(map).svg).not.toMatch(/NaN|Infinity|undefined/);
    expect(with1).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('draws every sheet as a drawing a browser will take: no mark says the same thing twice', () => {
    // A drawing with an attribute written twice on one mark is no drawing at all to a browser: the whole sheet is refused.
    let lined = greatTown(paint(paint(NEW_WORLD, brushed([[x, y]], 110, 'ice')), brushed([[x + 240, y]], 110, 'ruin')), 0, 2);
    for (const kind of ['river', 'road', 'track', 'seaway', 'wall', 'border'] as const) lined = addLine(lined, kind, [[x - 200, y - 100], [x, y - 60], [x + 200, y - 100]])!; // prettier-ignore
    const sheets = { oros: OROS_WORLD.settings, made: NEW_WORLD, worked: lined, bare: land };
    for (const [name, settings] of Object.entries(sheets))
      for (const art of [ART, undefined]) {
        const svg = bare(drawWorld(makeWorld(settings), { title: 'A & B <c>', art }).svg);
        for (const tag of svg.match(/<[a-zA-Z][^>]*>/g) ?? []) {
          const names = [...tag.matchAll(/\s([a-zA-Z:-]+)=("[^"]*"|'[^']*')/g)].map((m) => m[1]);
          expect(new Set(names).size, `${name}${art ? '' : ' (by lines)'}: ${tag.slice(0, 160)}`).toBe(names.length);
        }
        // Every mark that is opened is closed: as many opened as closed, counting those that close themselves.
        const opened = (svg.match(/<[a-zA-Z][^>]*[^/]>/g) ?? []).length;
        const closed = (svg.match(/<\/[a-zA-Z]+>/g) ?? []).length;
        expect(opened, name).toBe(closed);
        expect(svg, name).not.toMatch(/<c>/);
      }
  });

  it('has the far north of Oros as ice with its peaks in the north-west, and the Hollow Marches laid waste', () => {
    const oros = makeWorld(OROS_WORLD.settings);
    const strokes = OROS_WORLD.settings.changes!.strokes;
    expect(strokes.filter((t) => t.what === 'ice').length).toBeGreaterThan(40);
    expect(strokes.filter((t) => t.what === 'ruin').length).toBeGreaterThan(10);
    // The ice is the far north of Kaelmar, west of the Black Tides.
    expect(oros.ice.length).toBeGreaterThan(0);
    for (const ring of oros.ice)
      for (const p of ring) {
        expect(p[1], `the edge of the ice at ${p.join(',')}`).toBeLessThan(470);
        expect(p[0]).toBeLessThan(860);
      }
    const drifts = oros.cover.filter((c) => c.what === 'drift');
    expect(drifts.length).toBeGreaterThan(8);
    for (const d of drifts) expect(d.y < 470 && d.x < 860, `a drift at ${d.x},${d.y}`).toBe(true);
    // It was a wall of mountains from the Rift to the sea: now its peaks are in the north-west, and the east of it is ice.
    const north = oros.peaks.filter((p) => p.y < 300 && p.x < 760);
    expect(north.filter((p) => p.x > 470).length).toBeLessThan(north.filter((p) => p.x <= 470).length / 3);
    expect(north.length).toBeGreaterThan(20);
    // The Marches: ruins, dead trees and pits between the Veil and the Dominion, and none in Kaelmar.
    const n = count(oros);
    expect((n.ruin ?? 0) + (n.dead ?? 0) + (n.rock ?? 0) + (n.crater ?? 0)).toBeGreaterThan(20);
    expect(oros.cover.filter((c) => c.what !== 'drift').every((c) => c.x > 1050 && c.x < 1800 && c.y > 330 && c.y < 790)).toBe(true);
    // Oros is a land swept bare and painted: it has no fields of the map's own making.
    expect(n.field).toBeUndefined();
    expect(SHEET.w).toBe(2000);
  });
});
