import test from 'node:test';
import assert from 'node:assert/strict';
import { createRowboatHull } from '../src/rowboat.mjs';

test('rowboat has a pointed bow, broad transom, open rim and two crosswise seats', () => {
  const hull = createRowboatHull({ length: 4.2, beam: 1.4, draft: 0.32, stations: 12 });
  assert.equal(hull.vertices.length, 12 * 5 + 1);
  assert.equal(hull.gunwales.port.length, 13);
  assert.equal(hull.gunwales.starboard.length, 13);
  assert.equal(hull.seats.length, 2);
  assert.equal(hull.vertices[0][0], -2.1);
  assert.equal(hull.vertices[0][1], 0);
  const stern = hull.vertices.slice(-5);
  assert.ok(stern.every(([x]) => Math.abs(x - 2.1) < 1e-9));
  assert.ok(stern[4][1] - stern[0][1] > 0.5);
  for (const [port, starboard] of hull.seats) {
    assert.ok(hull.vertices[port][1] < 0);
    assert.ok(hull.vertices[starboard][1] > 0);
    assert.equal(hull.vertices[port][0], hull.vertices[starboard][0]);
  }
  for (const face of hull.triangles) {
    assert.ok(face.every((index) => Number.isInteger(index) && index >= 0 && index < hull.vertices.length));
    const [a, b, c] = face.map((index) => hull.vertices[index]);
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const vertical = (b[2] - a[2]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[2] - a[2]);
    assert.ok(Math.hypot(cross, vertical) > 1e-9);
  }
});

test('rowboat scales and rejects invalid parameters', () => {
  const hull = createRowboatHull({ length: 5, beam: 1.6, draft: 0.4, stations: 8 });
  assert.equal(hull.vertices.at(-1)[0], 2.5);
  assert.ok(Math.max(...hull.vertices.map((v) => v[1])) <= 0.8);
  for (const options of [{ beam: 0 }, { length: Infinity }, { draft: -1 }, { stations: 3 }, { stations: 8.5 }]) {
    assert.throws(() => createRowboatHull(options), RangeError);
  }
});