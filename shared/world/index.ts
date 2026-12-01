/** World maps (1.1.0): made from a number and a few choices, and drawn as an old engraving. */
export * from './model.js';
export { MANNER_LABELS, NAME_MANNERS, type NameManner } from '../placenames/index.js';
export { makeWorld } from './make.js';
export { drawWorld, looksOf, type WorldArt, type WorldDrawOptions } from './draw.js';
export { NO_LINKS, NO_NAMES, fillNames, roomFor, worldPins, type WorldRecords } from './names.js';
export {
  BRUSH_SIZES,
  addLabel,
  addLandmark,
  addLine,
  addTown,
  changeLandmark,
  changeLine,
  cleared,
  findsOwn,
  brushed,
  fromChoices,
  greatTown,
  letterAll,
  letterTown,
  lookTown,
  moveLabel,
  moveLine,
  moveTown,
  onLand,
  otherNames,
  otherPlaces,
  ownLines,
  paint,
  removeLabel,
  removeLandmark,
  removeLine,
  removeTown,
  sizeLandmarks,
  sizeTown,
  soundChanges,
  soundView,
} from './edit.js';
export { OROS_WORLD } from './oros.js';
export { CLOSER_TIMES, closerSheet, closerWindow, type CloserAbout } from './closer.js';
export { planOfTown, terrainOf, unrecorded, type Unrecorded } from './down.js';
