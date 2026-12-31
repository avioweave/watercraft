// Catalog of small-craft types: pure data, no three.js. Each entry is a hull spec plus
// accessory/seat metadata consumed by mesh.js. Lengths/beams are realistic ballpark figures
// for the named real-world craft class, in metres (not any specific manufacturer's model).

export const CROSS_SECTIONS = ['round', 'flat', 'vee'];

export const CATALOG = {
  canoe: {
    label: 'Canoe', length: 4.6, beamMax: 0.85, depth: 0.33, crossSection: 'round',
    bowPower: 1.3, sternPower: 1.3, midBeamT: 0.5, transomBow: false, transomStern: false,
    transomBeamFrac: 0, rocker: 0.12, hullColor: 0x2f6b4f, deckColor: 0x2f6b4f,
    seats: ['bow', 'stern'], paddleType: 'canoe', paddleCount: 2, hasMotor: false, openTop: true,
  },
  kayak_sitin: {
    label: 'Kayak (sit-in)', length: 3.6, beamMax: 0.62, depth: 0.28, crossSection: 'round',
    bowPower: 1.6, sternPower: 1.5, midBeamT: 0.48, transomBow: false, transomStern: false,
    transomBeamFrac: 0, rocker: 0.08, hullColor: 0xd94f2b, deckColor: 0xd94f2b,
    seats: ['center'], paddleType: 'kayak', paddleCount: 1, hasMotor: false, cockpit: true, openTop: false,
  },
  kayak_sitontop: {
    label: 'Kayak (sit-on-top)', length: 3.3, beamMax: 0.74, depth: 0.22, crossSection: 'round',
    bowPower: 1.5, sternPower: 1.4, midBeamT: 0.47, transomBow: false, transomStern: false,
    transomBeamFrac: 0, rocker: 0.1, hullColor: 0xf2c200, deckColor: 0xf2c200,
    seats: ['center'], paddleType: 'kayak', paddleCount: 1, hasMotor: false, sitOnTop: true, openTop: false,
  },
  johnboat: {
    label: 'Johnboat', length: 3.66, beamMax: 1.22, depth: 0.4, crossSection: 'flat',
    bowPower: 1.1, sternPower: 1, midBeamT: 0.42, transomBow: false, transomStern: true,
    transomBeamFrac: 0.82, rocker: 0.05, hullColor: 0x7c8a86, deckColor: 0x6a7672,
    seats: ['bow', 'mid', 'stern'], paddleType: 'oar', paddleCount: 2, hasMotor: true, openTop: true,
  },
  rowboat: {
    label: 'Rowboat', length: 3.0, beamMax: 1.3, depth: 0.45, crossSection: 'vee',
    bowPower: 1.4, sternPower: 1, midBeamT: 0.45, transomBow: false, transomStern: true,
    transomBeamFrac: 0.55, rocker: 0.08, hullColor: 0xb5651d, deckColor: 0x9a5319,
    seats: ['bow', 'mid'], paddleType: 'oar', paddleCount: 2, hasMotor: false, openTop: true,
  },
};

export const TYPE_KEYS = Object.keys(CATALOG);

export const TYPE_ALIASES = {
  row_boat: 'rowboat', john_boat: 'johnboat', sit_in_kayak: 'kayak_sitin', sit_on_top_kayak: 'kayak_sitontop',
  sot_kayak: 'kayak_sitontop', sik_kayak: 'kayak_sitin',
};

export function normalizeType(type) {
  if (!type) return null;
  const t = String(type).toLowerCase().replace(/[\s-]+/g, '_');
  if (Object.hasOwn(CATALOG,t)) return t;
  if (Object.hasOwn(TYPE_ALIASES,t)) return TYPE_ALIASES[t];
  return null;
}

export function resolveSpec(input = {}) {
  const type=input.type==null?'canoe':normalizeType(input.type);
  if(!type)throw new RangeError('Unknown watercraft type');
  const base = CATALOG[type];
  const spec = {
    ...base,
    type,
    length: input.length || base.length,
    beamMax: input.beamMax || base.beamMax,
    depth: input.depth || base.depth,
    seed: Number.isFinite(input.seed) ? input.seed >>> 0 : 1,
    hasMotor: input.hasMotor != null ? Boolean(input.hasMotor) : base.hasMotor,
    paddles: input.paddles != null ? Boolean(input.paddles) : true,
    lifeJackets: input.lifeJackets != null ? Boolean(input.lifeJackets) : true,
    segmentsLength: input.segmentsLength || 28,
  };
  return spec;
}
