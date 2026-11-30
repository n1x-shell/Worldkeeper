/** World maps (1.1.0): made from a number and a few choices, and drawn as an old engraving. */
export * from './model.js';
export { makeWorld } from './make.js';
export { drawWorld, type WorldDrawOptions } from './draw.js';
export { NO_LINKS, NO_NAMES, fillNames, roomFor, worldPins, type WorldRecords } from './names.js';
export { BRUSH_SIZES, addLandmark, addTown, changeLandmark, brushed, fromChoices, moveLabel, moveTown, onLand, paint, removeLandmark, removeTown, sizeLandmarks, soundChanges } from './edit.js';
