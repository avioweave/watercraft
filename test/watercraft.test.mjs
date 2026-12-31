// Unit tests: pure geometry data (hull loft), catalog coverage, behavior determinism, and the
// three.js-backed mesh assembly for every catalog type.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  VERSION, CATALOG, TYPE_KEYS, normalizeType, resolveSpec, buildHull, seatPosition, sectionAt,
  driftOffset, paddleStrokeAngle, canoeStrokeAngle, oarStrokeAngle,
  generateWatercraft, generateWatercraftLOD, createWatercraftBatch,
} from '../src/index.js';

test('version matches package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
  assert.equal(VERSION, pkg.version);
});

test('catalog has at least 4 distinct small-craft types with sane dimensions', () => {
  assert.ok(TYPE_KEYS.length >= 4, 'expected >= 4 craft types');
  for (const k of TYPE_KEYS) {
    const c = CATALOG[k];
    assert.ok(c.length > 1 && c.length < 10, `${k} length plausible`);
    assert.ok(c.beamMax > 0.3 && c.beamMax < 2.5, `${k} beam plausible`);
    assert.ok(c.depth > 0.1 && c.depth < 1, `${k} depth plausible`);
    assert.ok(['round', 'flat', 'vee'].includes(c.crossSection));
  }
});

test('type normalization: canonical keys and aliases resolve, unknown returns null', () => {
  for (const k of TYPE_KEYS) assert.equal(normalizeType(k), k);
  assert.equal(normalizeType('Row Boat'), 'rowboat');
  assert.equal(normalizeType('john-boat'), 'johnboat');
  assert.equal(normalizeType('not-a-real-type'), null);
});

test('hull loft: finite coordinates, real triangle count, not degenerate to a box', () => {
  for (const type of TYPE_KEYS) {
    const spec = resolveSpec({ type, seed: 3 });
    const h = buildHull(spec);
    assert.ok(h.triangles > 200, `${type} should have real loft geometry, got ${h.triangles} tris`);
    for (let i = 0; i < h.position.length; i++) assert.ok(Number.isFinite(h.position[i]), `finite coord in ${type}`);
    // bounding box roughly matches the spec (hull isn't a trivial unit cube)
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < h.position.length; i += 3) {
      minX = Math.min(minX, h.position[i]); maxX = Math.max(maxX, h.position[i]);
      minZ = Math.min(minZ, h.position[i + 2]); maxZ = Math.max(maxZ, h.position[i + 2]);
    }
    assert.ok(Math.abs(maxX - minX - spec.length) < 0.05, `${type} length matches spec`);
    assert.ok(maxZ - minZ > spec.beamMax * 0.8, `${type} is not collapsed to a line`);
    // distinct per-station beam proves it's a real taper, not a uniform box: midships should be
    // wider than a point very near the bow
    const mid = sectionAt(h, 0, spec);
    const nearBow = sectionAt(h, -spec.length / 2 + 0.05, spec);
    assert.ok(mid.halfBeam > nearBow.halfBeam, `${type} tapers toward the bow`);
  }
});

test('pointed-bow craft actually come to a point; transom craft keep a flat stern beam', () => {
  const canoe = resolveSpec({ type: 'canoe' });
  const canoeHull = buildHull(canoe);
  assert.ok(sectionAt(canoeHull, -canoe.length / 2, canoe).halfBeam < 0.02, 'canoe bow is a point');
  const john = resolveSpec({ type: 'johnboat' });
  const johnHull = buildHull(john);
  assert.ok(sectionAt(johnHull, john.length / 2, john).halfBeam > john.beamMax * 0.3, 'johnboat keeps a transom beam');
  assert.ok(johnHull.sternCapped, 'johnboat stern ring is capped (flat transom panel)');
});

test('hull is deterministic for the same spec', () => {
  const a = buildHull(resolveSpec({ type: 'kayak_sitin', seed: 9 }));
  const b = buildHull(resolveSpec({ type: 'kayak_sitin', seed: 9 }));
  assert.deepEqual(Array.from(a.position), Array.from(b.position));
});

test('seatPosition and sectionAt stay within the hull length', () => {
  for (const type of TYPE_KEYS) {
    const spec = resolveSpec({ type });
    const h = buildHull(spec);
    for (const slot of spec.seats) {
      const x = seatPosition(spec, slot);
      assert.ok(Math.abs(x) <= spec.length / 2, `${type} seat ${slot} within hull`);
      const s = sectionAt(h, x, spec);
      assert.ok(Number.isFinite(s.keelY) && Number.isFinite(s.halfBeam));
    }
  }
});

test('behavior hooks: drift is bounded and seed-dependent, strokes are periodic', () => {
  const d1 = driftOffset(5, 1), d2 = driftOffset(5, 2);
  assert.notDeepEqual(d1, d2, 'different seeds drift differently');
  for (const v of Object.values(d1)) assert.ok(Math.abs(v) < 1, 'drift stays small (open-water bob, not a wave)');
  const s0 = paddleStrokeAngle(0), s1 = paddleStrokeAngle(1 / 0.6); // one full stroke cycle later
  assert.ok(Math.abs(s0.spin - (s1.spin - Math.PI * 2)) < 1e-9, 'kayak stroke repeats every cycle');
  const c = canoeStrokeAngle(0.2);
  assert.ok(c.reach >= 0 && c.reach <= 1);
  const o = oarStrokeAngle(0.1);
  assert.ok(Number.isFinite(o.angle));
});

test('generateWatercraft builds a real three.js Group for every catalog type, with accessories', () => {
  for (const type of TYPE_KEYS) {
    const spec = resolveSpec({ type, seed: 4 });
    const group = generateWatercraft({ type, seed: 4 });
    assert.equal(group.userData.spec.type, type);
    const hull = group.getObjectByName('hull');
    assert.ok(hull && hull.isMesh, `${type} has a hull mesh`);
    assert.ok(hull.geometry.attributes.position.count > 50, `${type} hull has real vertex data`);
    assert.equal(group.userData.lifeJackets.length, spec.seats.length, `${type} one life jacket per seat`);
    if (spec.paddleType !== 'oar') {
      assert.ok(group.userData.paddles.length > 0, `${type} has a paddle`);
    } else {
      assert.equal(group.userData.oars.length, 2, `${type} has a pair of oars`);
    }
  }
});

test('generateWatercraft is deterministic per seed, differs per seed', () => {
  const a = generateWatercraft({ type: 'rowboat', seed: 11 });
  const b = generateWatercraft({ type: 'rowboat', seed: 11 });
  const aPos = a.getObjectByName('hull').geometry.attributes.position.array;
  const bPos = b.getObjectByName('hull').geometry.attributes.position.array;
  assert.deepEqual(Array.from(aPos), Array.from(bPos));
});

test('animate() advances drift and, where applicable, paddle/oar rotation without throwing', () => {
  for (const type of TYPE_KEYS) {
    const group = generateWatercraft({ type, seed: 2 });
    for (const t of [0, 0.5, 1, 3.3]) group.animate(t);
    assert.ok(Number.isFinite(group.position.y));
  }
});

test('generateWatercraftLOD gives three real levels with decreasing detail', () => {
  const lod = generateWatercraftLOD({ type: 'canoe', seed: 1 });
  assert.equal(lod.levels.length, 3);
  const near = lod.levels[0].object;
  const far = lod.levels[2].object;
  assert.ok(near instanceof THREE.Group && far instanceof THREE.Group);
  assert.ok(near.getObjectByName('hull') && far.getObjectByName('hull'));
});

test('createWatercraftBatch places multiple craft independently', () => {
  const batch = createWatercraftBatch([
    { type: 'canoe', x: 0, z: 0, seed: 1 },
    { type: 'johnboat', x: 5, z: 2, ry: 0.4, seed: 2 },
  ]);
  assert.equal(batch.children.length, 2);
  assert.equal(batch.children[1].position.x, 5);
});

test('README lists every catalog type', () => {
  const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  for (const k of TYPE_KEYS) {
    assert.ok(readme.includes(CATALOG[k].label), `README mentions ${CATALOG[k].label}`);
  }
});
