// Open rowboat: pointed bow, rounded beam, and a broad, closed stern transom.
// X runs bow to stern, Y across the beam and Z above the waterline.
export function createRowboatHull({ length = 4.2, beam = 1.4, draft = 0.32, stations = 12 } = {}) {
  if (![length, beam, draft].every((value) => Number.isFinite(value) && value > 0) ||
      !Number.isInteger(stations) || stations < 6) {
    throw new RangeError('length, beam and draft must be positive finite numbers; stations must be an integer >= 6');
  }
  const vertices = [[-length / 2, 0, draft * 0.3]];
  const triangles = [];
  for (let ring = 1; ring <= stations; ring++) {
    const t = ring / stations;
    const width = beam / 2 * (0.45 + 0.55 * Math.sin(Math.PI * t / 1.65)) * Math.min(1, t * stations / 2);
    const x = length * (t - 0.5);
    const fullness = Math.sin(Math.PI * (0.1 + 0.8 * t));
    const rim = draft * 0.3 * (1 - fullness);
    vertices.push(
      [x, -width, rim], [x, -width * 0.85, -draft * 0.55 * fullness],
      [x, 0, -draft * fullness], [x, width * 0.85, -draft * 0.55 * fullness],
      [x, width, rim],
    );
  }
  for (let side = 0; side < 4; side++) triangles.push([0, 2 + side, 1 + side]);
  for (let ring = 0; ring < stations - 1; ring++) {
    const a = 1 + ring * 5;
    const b = a + 5;
    for (let side = 0; side < 4; side++) {
      triangles.push([a + side, a + side + 1, b + side]);
      triangles.push([a + side + 1, b + side + 1, b + side]);
    }
  }
  const stern = 1 + (stations - 1) * 5;
  for (let side = 1; side < 4; side++) triangles.push([stern, stern + side, stern + side + 1]);
  const port = [0];
  const starboard = [0];
  for (let ring = 0; ring < stations; ring++) {
    port.push(1 + ring * 5);
    starboard.push(5 + ring * 5);
  }
  const seats = [Math.floor(stations * 0.35), Math.floor(stations * 0.7)]
    .map((ring) => [1 + ring * 5, 5 + ring * 5]);
  return { vertices, triangles, gunwales: { port, starboard }, seats };
}