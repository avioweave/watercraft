import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPontoon} from '../src/pontoon.mjs';
import {toThreeWatercraft} from '../src/three.mjs';
const points=(s,n)=>s.components[n].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
const bound=(pts,k)=>[Math.min(...pts.map(v=>v[k])),Math.max(...pts.map(v=>v[k]))];

test('pontoon is two independent tapered flotation tubes carrying an attached deck and furniture',()=>{
  const s=createPontoon();
  for(const n of ['port-float','starboard-float','crossbeams','deck','bow-rail','side-rail','aft-bench','helm','helm-wheel','outboard-cowling','canopy','canopy-post']) assert.ok(s.components[n]?.length>0,n);
  const port=points(s,'port-float'),star=points(s,'starboard-float'),deck=points(s,'deck'),posts=points(s,'canopy-post'),roof=points(s,'canopy');
  assert.ok(bound(port,1)[1]<0 && bound(star,1)[0]>0,'separate floats with open center channel');
  assert.ok(bound(port,0)[1]>2 && bound(star,0)[1]>2,'tapered bows reach forward');
  assert.ok(bound(port,2)[0]<-.2 && bound(port,2)[1]<bound(deck,2)[0],'deck stands above pontoons');
  assert.ok(bound(posts,2)[0]<=bound(deck,2)[1]+.02 && bound(posts,2)[1]>=bound(roof,2)[0]-.03,'canopy posts bridge deck and roof');
  assert.ok(s.components['lounge-seam']?.length>0,'seamed lounge pads');
  assert.ok(s.components['aft-bench'].length>90,'multiple shaped cushions rather than one slab');
  assert.ok(s.components['side-seat'].length>40,'side lounge has shaped upholstery');
  assert.ok(bound(points(s,'aft-bench'),2)[0]<=bound(deck,2)[1]+.05,'bench rooted in deck');
  assert.ok(bound(points(s,'outboard-cowling'),0)[0]<bound(deck,0)[0],'outboard behind deck');
  assert.ok(s.vertices.every(v=>v.length===3&&v.every(Number.isFinite)));
  assert.equal(s.faceMaterials.length,s.triangles.length);
  assert.ok(s.triangles.every(t=>t.every(i=>Number.isInteger(i)&&i>=0&&i<s.vertices.length)));
  assert.ok(s.faceMaterials.every(m=>s.materials[m]));
});
test('pontoon converts to textured lit meshes and scales at slider extremes',()=>{
  const group=toThreeWatercraft(createPontoon());
  assert.ok(group instanceof THREE.Group);
  assert.ok(group.children.filter(c=>c.userData.component==='port-float').length);
  assert.ok(group.children.some(c=>c.material.name==='deck'&&c.material.map instanceof THREE.DataTexture));
  assert.ok(group.children.some(c=>c.material.name==='upholstery'&&c.material.normalMap instanceof THREE.DataTexture));
  for(const length of [3,6.5])for(const beam of [.6,3])for(const draft of [.15,.45]) {
    const s=createPontoon({length,beam,draft});
    assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  }
  assert.throws(()=>createPontoon({length:Infinity}),RangeError);
  assert.throws(()=>createPontoon({stations:3}),RangeError);
});
