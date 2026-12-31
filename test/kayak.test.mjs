import test from 'node:test';
import assert from 'node:assert/strict';
import { createKayakHull } from '../src/kayak.mjs';

const area2 = (a, b, c) => {
  const u = b.map((value, i) => value - a[i]);
  const v = c.map((value, i) => value - a[i]);
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
};

test('kayak adds a raised deck around a real open cockpit', () => {
  const hull = createKayakHull({ length: 3.6, beam: 0.62, draft: 0.18, stations: 16, cockpitLength: 0.95, cockpitBeam: 0.42 });
  assert.equal(hull.vertices.length, 2 + 15 * 7);
  assert.equal(hull.gunwales.port.length, 17);
  assert.ok(hull.triangles.length > 120);
  assert.ok(hull.cockpit.port.length >= 3);
  assert.equal(hull.cockpit.port.length, hull.cockpit.starboard.length);
  const port = hull.cockpit.port.map((i) => hull.vertices[i]);
  const starboard = hull.cockpit.starboard.map((i) => hull.vertices[i]);
  assert.ok(port.some((point) => point[1] < -0.1));
  for (let i = 0; i < port.length; i++) {
    assert.equal(port[i][0], starboard[i][0]);
    assert.ok(Math.abs(port[i][1] + starboard[i][1]) < 1e-9);
  }
  for (const face of hull.triangles) {
    assert.ok(face.every((index) => Number.isInteger(index) && index >= 0 && index < hull.vertices.length));
    assert.ok(area2(...face.map((index) => hull.vertices[index])) > 1e-9);
  }
});

test('kayak rejects cockpit dimensions that cannot fit the hull', () => {
  for (const opts of [{ cockpitLength: 0 }, { cockpitLength: 4 }, { cockpitBeam: 0.8 }, { cockpitBeam: NaN }]) {
    assert.throws(() => createKayakHull(opts), RangeError);
  }
});
