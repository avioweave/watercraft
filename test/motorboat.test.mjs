import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotorboat } from '../src/motorboat.mjs';

const bounds = (vertices) => vertices.reduce((b, [x,y,z]) => ({
  minX: Math.min(b.minX,x), maxX: Math.max(b.maxX,x), minY: Math.min(b.minY,y), maxY: Math.max(b.maxY,y), minZ: Math.min(b.minZ,z), maxZ: Math.max(b.maxZ,z),
}), {minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity,minZ:Infinity,maxZ:-Infinity});

test('motorboat scene has material-fed, attached visible fittings and a sculpted hull', () => {
  const scene = createMotorboat({length:6,beam:2.2,draft:0.35});
  assert.ok(scene.vertices.length > 150);
  assert.ok(scene.triangles.length > 200);
  assert.ok(scene.materials.gelcoat && scene.materials.glass && scene.materials.upholstery && scene.materials.metal && scene.materials.deck);
  assert.equal(scene.triangles.length, scene.faceMaterials.length);
  for (const [i, tri] of scene.triangles.entries()) {
    assert.equal(tri.length,3);
    assert.ok(tri.every(j => Number.isInteger(j) && j >= 0 && j < scene.vertices.length), `triangle ${i}`);
    assert.ok(scene.materials[scene.faceMaterials[i]], `material ${i}`);
    assert.ok(tri.some(j => scene.vertices[j].some(Number.isFinite)));
  }
  assert.ok(scene.vertices.every(v => v.length === 3 && v.every(Number.isFinite)));
  for (const name of ['hull','deck','cabin','windshield','roof','helm','port-seat','starboard-seat','bow-rail','propulsion']) {
    assert.ok(scene.components[name]?.length > 0, name);
    assert.ok(scene.components[name].every(i => i >= 0 && i < scene.triangles.length), name);
  }
  const hull = bounds(scene.components.hull.flatMap(i => scene.triangles[i].map(j => scene.vertices[j])));
  const deck = bounds(scene.components.deck.flatMap(i => scene.triangles[i].map(j => scene.vertices[j])));
  const roof = bounds(scene.components.roof.flatMap(i => scene.triangles[i].map(j => scene.vertices[j])));
  const glass = bounds(scene.components.windshield.flatMap(i => scene.triangles[i].map(j => scene.vertices[j])));
  const seats = bounds([...scene.components['port-seat'],...scene.components['starboard-seat']].flatMap(i => scene.triangles[i].map(j => scene.vertices[j])));
  assert.ok(hull.minZ < -0.3 && hull.maxY > 1 && hull.minY < -1);
  assert.ok(deck.minZ >= 0 && seats.minZ >= deck.minZ && seats.minZ <= deck.maxZ + 0.12, 'seats rest on deck');
  assert.ok(glass.minZ >= deck.minZ && glass.maxZ >= roof.minZ - 0.03, 'glazing connects cabin to roof');
  assert.ok(roof.maxZ > 0.9 && roof.minX > hull.minX && roof.maxX < hull.maxX);
  assert.ok(scene.components['bow-deck']?.length > 0);
  const bowDeck = bounds(scene.components['bow-deck'].flatMap(i => scene.triangles[i].map(j => scene.vertices[j])));
  assert.ok(bowDeck.maxX > hull.maxX - 0.05 && bowDeck.minX < roof.maxX, 'bow deck meets cabin and stem');
  assert.ok(scene.gunwales.port.length > 5);
});

test('motorboat finite across slider extremes and invalid inputs rejected', () => {
  for (const length of [3,6.5]) for (const beam of [0.6,1.8]) for (const draft of [0.15,0.45]) {
    const scene = createMotorboat({length,beam,draft});
    assert.ok(scene.vertices.every(v => v.every(Number.isFinite)));
    assert.ok(scene.triangles.every(t => t.every(i => i >= 0 && i < scene.vertices.length)));
  }
  assert.throws(() => createMotorboat({beam:Infinity}), RangeError);
  assert.throws(() => createMotorboat({stations:3}), RangeError);
});
