import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotorboat } from '../src/motorboat.mjs';
import * as THREE from 'three';
import { toThreeWatercraft } from '../src/three.mjs';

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
  for (const name of ['hull','deck','cabin','windshield','roof','helm','port-seat','starboard-seat','bow-rail','outboard-cowling']) {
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

test('pilothouse polish has pane divisions, roof seam, contoured seats and helm wheel',()=>{
  const s=createMotorboat();
  for(const name of ['window-frame','roof-seam','dashboard','helm-wheel','seat-seam','seat-armrest']) assert.ok(s.components[name]?.length>0,name);
  assert.ok(s.components.windshield.length>=16,'separate panes instead of one glass slab');
  assert.ok(s.components['port-seat'].length>80,'contoured seat, not only boxes');
  const part=name=>s.components[name].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
  const roof=part('roof'),seam=part('roof-seam'),deck=part('deck'),wheel=part('helm-wheel');
  const max=(p,k)=>Math.max(...p.map(v=>v[k])),min=(p,k)=>Math.min(...p.map(v=>v[k]));
  assert.ok(min(seam,2)>=min(roof,2)-.03 && max(seam,2)<=max(roof,2)+.03,'roof seam hugs roof');
  const dashboard=part('dashboard');
  assert.ok(max(wheel,0)>=min(dashboard,0),'steering column reaches dashboard');
  assert.ok(min(wheel,2)>min(deck,2) && max(wheel,2)<max(roof,2),'wheel between deck and roof');
  for(const i of s.components['bow-rail']) {
    const [a,b,c]=s.triangles[i].map(j=>s.vertices[j]);
    const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
    const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
    assert.ok(area>1e-8,'rail tubes have real surface area');
  }
  assert.ok(part('seat-seam').every(v=>v.every(Number.isFinite)));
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

test('a person can cross the full rear doorway below a standing-height roof',()=>{
  const s=createMotorboat();
  const group=toThreeWatercraft(s);
  const fixed=group.children.filter(m=>['cabin','windshield','window-frame'].includes(m.userData.component));
  const ray=new THREE.Raycaster();ray.far=1;
  const hits=(y,z)=>{
    ray.set(new THREE.Vector3(-.25,z,-y),new THREE.Vector3(1,0,0));
    return ray.intersectObjects(fixed).filter(h=>h.distance<.8);
  };
  for(const y of [-.22,0,.22]) for(const z of [.28,.65,1.1,1.55])
    assert.equal(hits(y,z).length,0,`rear entry blocked at ${y}, ${z}`);
  assert.ok(hits(.61,.8).length>0,'adjacent fixed wall remains solid');
  const roof=s.components.roof.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
  assert.ok(Math.min(...roof.map(p=>p[2]))>=1.85,'real standing clearance from the cabin floor');
  assert.ok(s.components['cabin-floor']?.length>0,'walkable cabin floor');
  for(const name of ['navigation-light','id-plate','fire-gear']) assert.ok(s.components[name]?.length>0,name);
});
