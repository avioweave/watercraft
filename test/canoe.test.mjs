import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanoeHull } from '../src/canoe.mjs';

test('rejects invalid dimensions and section counts', () => {
  for (const options of [
    { length: 0 }, { beam: -1 }, { draft: Infinity },
    { length: NaN }, { stations: 3 }, { stations: 8.5 },
  ]) {
    assert.throws(() => createCanoeHull(options), RangeError);
  }
});

test('exposes continuous gunwales for the open rim', () => {
  const hull = createCanoeHull({ stations: 8 });
  assert.deepEqual(hull.gunwales.port, [0, 2, 7, 12, 17, 22, 27, 32, 1]);
  assert.deepEqual(hull.gunwales.starboard, [0, 6, 11, 16, 21, 26, 31, 36, 1]);
});

test('canoe hull has symmetric open sides and the requested dimensions', () => {
  const hull = createCanoeHull({ length: 4.8, beam: 0.9, draft: 0.3, stations: 12 });
  assert.equal(hull.vertices.length, 2 + 11 * 5);
  assert.equal(hull.triangles.length, 2 * 4 + 10 * 4 * 2);
  assert.deepEqual(hull.vertices[0], [-2.4, 0, 0.12]);
  assert.deepEqual(hull.vertices[1], [2.4, 0, 0.12]);
  const middle = hull.vertices.slice(2 + 5 * 5, 2 + 6 * 5);
  assert.ok(Math.abs(middle[0][1] + middle[4][1]) < 1e-9);
  assert.ok(Math.abs(middle[1][1] + middle[3][1]) < 1e-9);
  assert.equal(middle[2][1], 0);
  assert.ok(Math.abs(Math.abs(middle[0][1]) * 2 - 0.9) < 1e-9);
  assert.ok(Math.abs(middle[2][2] + 0.3) < 1e-9);
  for (const face of hull.triangles) {
    assert.equal(face.length, 3);
    assert.ok(face.every((index) => Number.isInteger(index) && index >= 0 && index < hull.vertices.length));
    const [a, b, c] = face.map((index) => hull.vertices[index]);
    const u = b.map((v, i) => v - a[i]);
    const v = c.map((value, i) => value - a[i]);
    const area2 = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    assert.ok(area2 > 1e-9, `degenerate face ${face}`);
  }
});
