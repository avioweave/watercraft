import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSpeedboat} from '../src/speedboat.mjs';
import {toThreeWatercraft} from '../src/three.mjs';

const points=(scene,name)=>scene.components[name].flatMap(i=>scene.triangles[i].map(j=>scene.vertices[j]));
const bounds=(pts,k)=>[Math.min(...pts.map(v=>v[k])),Math.max(...pts.map(v=>v[k]))];

test('speedboat has a low planing V hull, closed bow and open fitted cockpit',()=>{
  const s=createSpeedboat();
  for(const name of ['hull','bow-deck','cockpit-sole','windscreen','windscreen-frame','helm','helm-wheel','port-seat','starboard-seat','aft-bench','grab-rail','drive']) assert.ok(s.components[name]?.length>0,name);
  assert.equal(s.faceMaterials.length,s.triangles.length);
  assert.ok(s.vertices.every(v=>v.length===3&&v.every(Number.isFinite)));
  assert.ok(s.triangles.every(t=>t.length===3&&t.every(i=>Number.isInteger(i)&&i>=0&&i<s.vertices.length)));
  assert.ok(s.faceMaterials.every(key=>s.materials[key]));
  const h=points(s,'hull'),deck=points(s,'bow-deck'),glass=points(s,'windscreen'),sole=points(s,'cockpit-sole');
  assert.ok(bounds(h,0)[0]<-3 && bounds(h,0)[1]>3);
  assert.ok(bounds(h,2)[0]<-.2 && bounds(h,2)[1]<.5,'low planing sheer');
  assert.ok(bounds(deck,0)[1]>3 && bounds(deck,0)[0]<1,'foredeck reaches stem and cockpit');
  assert.ok(bounds(sole,2)[0]>=0 && bounds(sole,2)[1]<bounds(glass,2)[0], 'screen rooted at cockpit forward edge');
  assert.ok(bounds(glass,2)[1]>.65 && bounds(glass,2)[1]<1.2);
  assert.ok(bounds(points(s,'port-seat'),2)[0]<=bounds(sole,2)[1]+.1,'seat pedestal touches sole');
  assert.ok(bounds(points(s,'aft-bench'),2)[1]<.65,'aft backrest stays below windscreen');
  assert.ok(bounds(points(s,'aft-bench'),2)[0]<=bounds(sole,2)[1]+.1,'bench rooted in sole');
  assert.ok(bounds(points(s,'drive'),0)[0]<bounds(h,0)[0],'drive behind transom');
  assert.ok(s.gunwales.port.length>=12);
});

test('speedboat produces textured Three meshes with attached glass and validates scale',()=>{
  const s=createSpeedboat();const group=toThreeWatercraft(s);
  assert.ok(group instanceof THREE.Group);
  const named=n=>group.children.filter(m=>m.userData.component===n);
  for(const n of ['windscreen','port-seat','drive']) assert.ok(named(n).length,n);
  assert.ok(named('windscreen')[0].material.transparent);
  assert.ok(group.children.some(m=>m.material.name==='upholstery'&&m.material.normalMap instanceof THREE.DataTexture));
  assert.ok(group.children.some(m=>m.material.name==='gelcoat'&&m.material.roughnessMap instanceof THREE.DataTexture));
  for(const length of [3,6.5])for(const beam of [.6,3])for(const draft of [.15,.45]) {
    const variant=createSpeedboat({length,beam,draft});
    assert.ok(variant.vertices.every(v=>v.every(Number.isFinite)));
    assert.ok(variant.triangles.every(t=>t.every(i=>i>=0&&i<variant.vertices.length)));
  }
  assert.throws(()=>createSpeedboat({beam:Infinity}),RangeError);
  assert.throws(()=>createSpeedboat({stations:4}),RangeError);
});
