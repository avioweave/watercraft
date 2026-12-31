import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTourBoat} from '../src/tourboat.mjs';
import {createTugboat} from '../src/tugboat.mjs';
import {createPontoon} from '../src/pontoon.mjs';
import {toThreeWatercraft} from '../src/three.mjs';

const points=(s,n)=>s.components[n]?.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]))??[];
const rayHits=(s,parts,from,to)=>{
  const group=toThreeWatercraft(s),ray=new THREE.Raycaster();
  const a=new THREE.Vector3(from[0],from[2],-from[1]),b=new THREE.Vector3(to[0],to[2],-to[1]);
  ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);
  return ray.intersectObjects(group.children.filter(m=>parts.includes(m.userData.component)));
};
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
test('pontoon side boarding gate reaches the dry deck without an intervening rail',()=>{
  const s=createPontoon();
  for(const z of [.38,.49,.59]) assert.equal(rayHits(s,['side-rail'],[0,1.55,z],[0,.82,z]).length,0,`gate clear at ${z}`);
  assert.ok(rayHits(s,['side-rail'],[1.2,1.55,.5],[1.2,.82,.5]).length>0,'rail persists next to gate');
  const boarding=points(s,'boarding-step'),deck=points(s,'deck');
  assert.ok(boarding.length>0 && Math.min(...boarding.map(v=>v[1]))<1.2 && Math.max(...boarding.map(v=>v[1]))>1.5);
  assert.ok(Math.max(...boarding.map(v=>v[2]))>=Math.max(...deck.map(v=>v[2]))-.02);
});
