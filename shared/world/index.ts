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
  addTown,
  changeLandmark,
  cleared,
  brushed,
  fromChoices,
  greatTown,
  letterAll,
  letterTown,
  lookTown,
  moveLabel,
  moveTown,
  onLand,
  paint,
  removeLabel,
  removeLandmark,
  removeTown,
  sizeLandmarks,
  sizeTown,
  soundChanges,
} from './edit.js';
export { OROS_WORLD } from './oros.js';
