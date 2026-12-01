/**
 * The engravings a world map is made of (1.1.5): mountains, hills, woods, trees, cities, towns, reeds, ships and a
 * compass, cut from K. M. Alexander's sets of brushes after maps of the seventeenth and eighteenth centuries, which he
 * has given to the public domain (CC0). Each is a small picture with the paper's colour under its shape. They are loaded
 * only when a world map is first drawn, and go into the drawing itself, so that a saved picture needs nothing else.
 */
import type { WorldArt } from '@shared/world/index';
import sizes from '../assets/world/stamps.json';

const pictures = import.meta.glob<string>('../assets/world/*.png', { eager: true, query: '?inline', import: 'default' });

export const WORLD_ART = Object.fromEntries(Object.entries(sizes).map(([kind, list]) => [kind, list.map((s) => ({ src: pictures[`../assets/world/${s.file}`], w: s.w, h: s.h }))])) as WorldArt;
