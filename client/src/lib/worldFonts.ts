/**
 * The two lettering faces of a world map, as data: they go into the drawing itself, so that a saved picture is lettered
 * the same on any computer. Loaded only when a world map is first drawn.
 */
import caps from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?inline';
import hand from '@fontsource/eb-garamond/files/eb-garamond-latin-500-italic.woff2?inline';

export const WORLD_FONTS = { caps, hand };
