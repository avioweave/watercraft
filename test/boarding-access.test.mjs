import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTourBoat} from '../src/tourboat.mjs';
import {createTugboat} from '../src/tugboat.mjs';
import {createPontoon} from '../src/pontoon.mjs';
import {createSpeedboat} from '../src/speedboat.mjs';
import {createSailboat} from '../src/sailboat.mjs';
import {toThreeWatercraft} from '../src/three.mjs';

const points=(s,n)=>s.components[n]?.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]))??[];
const rayHits=(s,parts,from,to)=>{
  const group=toThreeWatercraft(s),ray=new THREE.Raycaster();
  const a=new THREE.Vector3(from[0],from[2],-from[1]),b=new THREE.Vector3(to[0],to[2],-to[1]);
  ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
  return ray.intersectObjects(group.children.filter(m=>parts.includes(m.userData.component)));
};
test('tour boarding ramp has no crossbar across the walking surface',()=>{
  const s=createTourBoat(),x=-11.4*.1;
  for(const z of [.25,.27,.35,.8])
    assert.equal(rayHits(s,['gangway-hinge','gangway-rail','port-rail'],[x,-2.6,z],[x,-1.2,z]).length,0,`ramp passage at ${z}`);
  assert.ok(points(s,'gangway-rail').length>0,'both handrails remain');
});
for(const [type,make,cabA,deck,glass] of [
  ['tour boat',createTourBoat,11.4*.20,.24,'windows'],
  ['tugboat',createTugboat,8.8*.04,.39,'cabin-glass'],
]) test(`${type} aft wheelhouse entrance is open from floor to standing height`,()=>{
  const s=make();
  for(const y of [-.25,0,.25])for(const z of [deck+.12,.85,1.3,1.7])
    assert.equal(rayHits(s,['wheelhouse',glass,'window-frame','access-door'],[cabA-.3,y,z],[cabA+.4,y,z]).length,0,`${type} passage ${y},${z}`);
  assert.ok(rayHits(s,['wheelhouse',glass],[cabA-.3,.78,.9],[cabA+.4,.78,.9]).length>0,'solid flanking wall');
  assert.ok(Math.min(...points(s,'roof').map(v=>v[2]))-deck>1.75,'standing clearance');
  assert.ok(points(s,'cabin-floor').length>0,'grounded cabin floor');
  const aisleStart=type==='tour boat'?-1.5:-.24;
  for(const z of [deck+.35,.95]) assert.equal(rayHits(s,['wheelhouse',glass,'window-frame','captain-seat','helm'],[aisleStart,0,z],[cabA+.65,0,z]).length,0,`${type} aisle to helm`);
  if(type==='tugboat') {
    for(const z of [.68,1.05]) assert.equal(rayHits(s,['winch','winch-drum','bitts','hawser','stack','deck-rail'],[-3.65,.93,z],[-.24,.93,z]).length,0,'starboard route past tow gear');
  } else for(const z of [.55,.9])
    assert.equal(rayHits(s,Object.keys(s.components).filter(n=>n.startsWith('passenger-seat')),[ -1.5,-1.25,z],[-1.5,0,z]).length,0,'port gangway into aisle');
});
test('speedboat swim step connects through a central opening in the aft bench to the helm aisle',()=>{
  const s=createSpeedboat();
  for(const z of [.29,.38,.52]) assert.equal(rayHits(s,['aft-bench','port-seat','starboard-seat'],[-3,0,z],[-.05,0,z]).length,0,`blocked aisle at ${z}`);
  assert.ok(points(s,'swim-step').length && points(s,'cockpit-sole').length);
  assert.ok(rayHits(s,['aft-bench'],[-2.8,.52,.38],[-1.8,.52,.38]).length>0,'bench still flanks entry');
});
test('sailboat aft cockpit has an open floor and raised boom over a central route',()=>{
  const s=createSailboat();
  assert.ok(s.components.cockpit.some(i=>s.faceMaterials[i]==='deck'&&s.triangles[i].every(j=>Math.abs(s.vertices[j][2]-.07)<1e-8)),'dry textured cockpit sole');
  assert.ok(points(s,'boarding-step').length,'stern access step');
  for(const z of [.24,.65,1.55])
    assert.equal(rayHits(s,['cockpit','deck','boom'],[-2.2,0,z],[.3,0,z]).length,0,`cockpit route at ${z}`);
  const above=rayHits(s,['cockpit','deck'],[-.4,0,1],[-.4,0,-.5]);
  assert.ok(above.length && above[0].object.userData.component==='cockpit','sole is not roofed over by deck');
});
test('pontoon side boarding gate reaches the dry deck without an intervening rail',()=>{
  const s=createPontoon();
  for(const z of [.38,.49,.59]) assert.equal(rayHits(s,['side-rail'],[0,1.55,z],[0,.82,z]).length,0,`gate clear at ${z}`);
  assert.ok(rayHits(s,['side-rail'],[1.2,1.55,.5],[1.2,.82,.5]).length>0,'rail persists next to gate');
  const boarding=points(s,'boarding-step'),deck=points(s,'deck');
  assert.ok(boarding.length>0 && Math.min(...boarding.map(v=>v[1]))<1.2 && Math.max(...boarding.map(v=>v[1]))>1.5);
  assert.ok(Math.max(...boarding.map(v=>v[2]))>=Math.max(...deck.map(v=>v[2]))-.02);
});
