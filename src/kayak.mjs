import { createCanoeHull } from './canoe.mjs';

// A narrow hull plus two deck panels. The panels meet along the centerline
// outside the cockpit; inside it their coaming edges stay apart, leaving a hole.
export function createKayakHull({
  length = 3.6, beam = 0.62, draft = 0.18, stations = 16,
  cockpitLength = 0.95, cockpitBeam = 0.42,
} = {}) {
  const base = createCanoeHull({ length, beam, draft, stations });
  if (![cockpitLength, cockpitBeam].every((value) => Number.isFinite(value) && value > 0) ||
      cockpitLength >= length || cockpitBeam >= beam) {
    throw new RangeError('cockpitLength and cockpitBeam must be positive, finite and smaller than the hull');
  }
  const vertices = base.vertices.slice();
  const triangles = base.triangles.slice();
  const cockpit = { port: [], starboard: [] };
  const rimPort = (ring) => 2 + ring * 5;
  const rimStarboard = (ring) => rimPort(ring) + 4;
  const coamingPort = (ring) => base.vertices.length + ring * 2;
  const coamingStarboard = (ring) => coamingPort(ring) + 1;
  for (let ring = 0; ring < stations - 1; ring++) {
    const x = base.vertices[rimPort(ring)][0];
    const t = (ring + 1) / stations;
    const radius = Math.abs(x) < cockpitLength / 2
      ? Math.sqrt(1 - (x / (cockpitLength / 2)) ** 2) : 0;
    const localWidth = Math.abs(base.vertices[rimPort(ring)][1]);
    const opening = Math.min(cockpitBeam / 2 * radius, localWidth * 0.7);
    const z = draft * 0.65 * Math.sin(Math.PI * t);
    const port = vertices.push([x, -opening, z]) - 1;
    const starboard = vertices.push([x, opening, z]) - 1;
    if (opening > 0) {
      cockpit.port.push(port);
      cockpit.starboard.push(starboard);
    }
  }
  // Bow and stern fans bridge the single tip to the two deck panels.
  triangles.push([0, rimPort(0), coamingPort(0)], [0, coamingStarboard(0), rimStarboard(0)]);
  const last = stations - 2;
  triangles.push([rimPort(last), 1, coamingPort(last)], [coamingStarboard(last), 1, rimStarboard(last)]);
  for (let ring = 0; ring < last; ring++) {
    const next = ring + 1;
    triangles.push(
      [rimPort(ring), rimPort(next), coamingPort(ring)],
      [coamingPort(ring), rimPort(next), coamingPort(next)],
      [coamingStarboard(ring), coamingStarboard(next), rimStarboard(ring)],
      [coamingStarboard(next), rimStarboard(next), rimStarboard(ring)],
    );
  }
  return { vertices, triangles, gunwales: base.gunwales, cockpit };
}
