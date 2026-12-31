// AvioWeave Watercraft: procedural small-craft (canoes, kayaks, johnboats, rowboats) for three.js,
// built from a lofted hull cross-section, with attachable paddles/oars/life jackets and simple
// on-water drift/paddling animation hooks. Part of the AvioWeave family.
export const VERSION = '0.1.0';

export { CATALOG, TYPE_KEYS, TYPE_ALIASES, normalizeType, resolveSpec, CROSS_SECTIONS } from './catalog.js';
export { SCENE_CATALOG } from './scene-catalog.mjs';
export { createSmallCraftScene } from './small-craft-scene.mjs';
export { toThreeWatercraft, MARINE_PALETTES } from './three.mjs';
export { createTourBoat } from './tourboat.mjs';
export { createTugboat } from './tugboat.mjs';
export { createYacht, isYachtInteriorVisible } from './yacht.mjs';
export { createTrawler } from './trawler.mjs';
export { createHouseboat, isHouseboatInteriorVisible } from './houseboat.mjs';
export { buildHull, seatPosition, sectionAt } from './hull.js';
export { driftOffset, paddleStrokeAngle, canoeStrokeAngle, oarStrokeAngle } from './behavior.js';
export { makeRng, mixSeed, hashString } from './rng.js';

// three.js-dependent exports (require the `three` peer dependency to be resolvable).
export { generateWatercraft, generateDetailedWatercraft, generateWatercraftLOD, createWatercraftBatch, toHullGeometry, updateYachtInteriorVisibility, updateHouseboatInteriorVisibility } from './mesh.js';
export { getHullMaterial, getWaterMaterial } from './material.js';
export {
  buildCanoePaddle, buildKayakPaddle, buildOar, buildLifeJacket, buildThwart,
  buildCockpitCoaming, buildSeatPad, buildMotor,
} from './accessories.js';
