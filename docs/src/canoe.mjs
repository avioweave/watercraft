// A small, dependency-free canoe mesh. X runs bow to stern, Y across the beam,
// and Z is up from the calm-water line. The five-point sections leave the top open.
export function createCanoeHull({ length = 4.8, beam = 0.9, draft = 0.3, stations = 12 } = {}) {
  if (![length, beam, draft].every((value) => Number.isFinite(value) && value > 0) ||
      !Number.isInteger(stations) || stations < 4) {
    throw new RangeError('length, beam and draft must be positive finite numbers; stations must be an integer >= 4');
  }
  const vertices = [[-length / 2, 0, draft * 0.4], [length / 2, 0, draft * 0.4]];
  const triangles = [];
  for (let i = 1; i < stations; i++) {
    const t = i / stations;
    const fullness = Math.sin(Math.PI * t);
    const width = (beam / 2) * Math.pow(fullness, 0.8);
    const x = length * (t - 0.5);
    const rim = draft * 0.4 * (1 - fullness);
    const chine = -draft * 0.7 * fullness;
    const keel = -draft * fullness;
    vertices.push(
      [x, -width, rim], [x, -width * 0.75, chine], [x, 0, keel],
      [x, width * 0.75, chine], [x, width, rim],
    );
  }
  const last = 2 + (stations - 2) * 5;
  for (let side = 0; side < 4; side++) {
    triangles.push([0, 2 + side + 1, 2 + side]);
    triangles.push([last + side, last + side + 1, 1]);
  }
  for (let ring = 0; ring < stations - 2; ring++) {
    const a = 2 + ring * 5;
    const b = a + 5;
    for (let side = 0; side < 4; side++) {
      triangles.push([a + side, a + side + 1, b + side]);
      triangles.push([a + side + 1, b + side + 1, b + side]);
    }
  }
  const port = [0];
  const starboard = [0];
  for (let ring = 0; ring < stations - 1; ring++) {
    port.push(2 + ring * 5);
    starboard.push(6 + ring * 5);
  }
  port.push(1);
  starboard.push(1);
  return { vertices, triangles, gunwales: { port, starboard } };
}
