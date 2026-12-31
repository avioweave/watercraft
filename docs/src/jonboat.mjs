// Shallow, open jonboat mesh with a flat floor and squared-off ends.
export function createJonboatHull({ length = 4, beam = 1.5, draft = 0.25, stations = 10 } = {}) {
  if (![length, beam, draft].every((v) => Number.isFinite(v) && v > 0) ||
      !Number.isInteger(stations) || stations < 4) {
    throw new RangeError('length, beam and draft must be positive finite numbers; stations must be an integer >= 4');
  }
  const vertices = [];
  const triangles = [];
  for (let ring = 0; ring <= stations; ring++) {
    const t = ring / stations;
    const width = beam / 2 * (0.64 + 0.36 * Math.min(1, t * 3));
    const x = length * (t - 0.5);
    vertices.push(
      [x, -width, 0.08], [x, -width * 0.88, -draft * 0.55],
      [x, -width * 0.65, -draft], [x, width * 0.65, -draft],
      [x, width * 0.88, -draft * 0.55], [x, width, 0.08],
    );
  }
  for (let ring = 0; ring < stations; ring++) {
    const a = ring * 6;
    const b = a + 6;
    for (let side = 0; side < 5; side++) {
      triangles.push([a + side, a + side + 1, b + side]);
      triangles.push([a + side + 1, b + side + 1, b + side]);
    }
  }
  for (const start of [0, stations * 6]) {
    for (let side = 1; side < 5; side++) triangles.push([start, start + side, start + side + 1]);
  }
  const port = [];
  const starboard = [];
  for (let ring = 0; ring <= stations; ring++) {
    port.push(ring * 6);
    starboard.push(ring * 6 + 5);
  }
  return { vertices, triangles, gunwales: { port, starboard } };
}