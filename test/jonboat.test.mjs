import test from 'node:test';
import assert from 'node:assert/strict';
import { createJonboatHull } from '../src/jonboat.mjs';

test('jonboat has a flat floor, square transom and open shallow sides', () => {
  const hull = createJonboatHull({ length: 4, beam: 1.5, draft: 0.25, stations: 10 });
  assert.equal(hull.vertices.length, 66);
  assert.equal(hull.gunwales.port.length, 11);
  assert.equal(hull.gunwales.starboard.length, 11);
  assert.equal(hull.triangles.length, 10 * 5 * 2 + 8);
  const bow = hull.vertices.slice(0, 6);
  const middle = hull.vertices.slice(30, 36);
  const stern = hull.vertices.slice(-6);
  assert.ok(bow.every(([x]) => x === -2));
  assert.ok(stern.every(([x]) => x === 2));
  assert.ok(stern[5][1] - stern[0][1] > 1);
  assert.ok(middle[5][1] - middle[0][1] > bow[5][1] - bow[0][1]);
  for (let station = 0; station <= 10; station++) {
    const section = hull.vertices.slice(station * 6, station * 6 + 6);
    assert.equal(section[2][2], -0.25);
    assert.equal(section[3][2], -0.25);
    assert.equal(section[2][1], -section[3][1]);
  }
  for (const face of hull.triangles) {
    assert.ok(face.every((i) => Number.isInteger(i) && i >= 0 && i < hull.vertices.length));
    const [a, b, c] = face.map((i) => hull.vertices[i]);
    const cross = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    assert.ok(Math.hypot(...cross) > 1e-9);
  }
});

test('jonboat scales and validates its dimensions', () => {
  const hull = createJonboatHull({ length: 5, beam: 1.8, draft: 0.3, stations: 6 });
  assert.equal(hull.vertices.at(-1)[0], 2.5);
  assert.equal(hull.vertices[2][2], -0.3);
  for (const options of [{ length: 0 }, { beam: NaN }, { draft: Infinity }, { stations: 3 }, { stations: 7.5 }]) {
    assert.throws(() => createJonboatHull(options), RangeError);
  }
});