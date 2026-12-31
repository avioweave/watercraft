import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTugboat} from '../src/tugboat.mjs';
import {toThreeWatercraft} from '../src/three.mjs';
const points=(s,n)=>s.components[n].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
const range=(p,k)=>[Math.min(...p.map(v=>v[k])),Math.max(...p.map(v=>v[k]))];
const area=(a,b,c)=>{
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
  return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
};

test('tug is a compact deep displacement hull with an attached high wheelhouse and working tow deck',()=>{
  const s=createTugboat();
  for(const n of ['hull','foredeck','aft-deck','wheelhouse','cabin-glass','window-frame','roof','captain-seat','helm','winch','winch-drum','bitts','hawser','fairlead','rubber-fender','stack','deck-rail','nav-light','drive']) assert.ok(s.components[n]?.length>0,n);
  const hull=points(s,'hull'),deck=points(s,'aft-deck'),cabin=points(s,'wheelhouse'),roof=points(s,'roof');
  assert.ok(range(hull,0)[0]<-4 && range(hull,0)[1]>4,'short stout hull');
  assert.ok(range(hull,1)[1]>1.6 && range(hull,2)[0]<-.7,'wide deep working hull');
  assert.ok(range(cabin,0)[0]>range(points(s,'winch'),0)[1],'wheelhouse ahead of towing machinery');
  assert.ok(range(cabin,2)[0]<=range(deck,2)[1]+.03,'wheelhouse rooted on deck');
  assert.ok(range(points(s,'cabin-glass'),2)[1]>=range(roof,2)[0]-.03,'glazing joins roof');
  assert.ok(range(points(s,'captain-seat'),2)[0]<=range(points(s,'cabin-glass'),2)[0]+.04,'chair rests inside cabin');
  assert.ok(range(points(s,'winch'),2)[0]<=range(deck,2)[1]+.03,'winch frame grounded');
  assert.ok(range(points(s,'bitts'),2)[0]<=range(deck,2)[1]+.03,'bitts grounded');
  assert.ok(range(points(s,'hawser'),0)[0]<=range(points(s,'bitts'),0)[1] && range(points(s,'hawser'),0)[1]>=range(points(s,'winch-drum'),0)[0],'line bridges drum and bitts');
  assert.ok(range(points(s,'rubber-fender'),1)[1]>range(hull,1)[1]-.05,'fenders stand proud of hull');
  assert.ok(range(points(s,'stack'),2)[0]<=range(deck,2)[1]+.03 && range(points(s,'stack'),2)[1]>range(roof,2)[0],'stack planted and tall');
  assert.ok(range(points(s,'nav-light'),2)[1]>range(roof,2)[1]);
  assert.ok(range(points(s,'drive'),0)[0]<range(hull,0)[0]);
  for(const n of ['winch-drum','bitts','deck-rail','rubber-fender','stack']) assert.ok(s.components[n].every(i=>area(...s.triangles[i].map(j=>s.vertices[j]))>1e-9),n+' nondegenerate');
  assert.ok(s.gunwales.port.length>10&&s.gunwales.starboard.length>10);
});

test('tug material assignments reach textured Three meshes and geometry scales safely',()=>{
  const s=createTugboat(),g=toThreeWatercraft(s);
  assert.ok(g instanceof THREE.Group);
  assert.equal(s.faceMaterials.length,s.triangles.length);
  assert.ok(s.vertices.every(v=>v.length===3&&v.every(Number.isFinite)));
  assert.ok(s.triangles.every(t=>t.length===3&&t.every(i=>Number.isInteger(i)&&i>=0&&i<s.vertices.length)));
  assert.ok(s.faceMaterials.every(m=>s.materials[m]));
  for(const m of ['gelcoat','deck','glass','metal','rubber','rope','soot']) assert.ok(g.children.some(c=>c.material.name===m),m);
  assert.ok(g.children.some(c=>c.material.name==='workPaint'&&c.material.map instanceof THREE.DataTexture&&c.material.roughnessMap instanceof THREE.DataTexture));
  assert.ok(g.children.some(c=>c.material.name==='rubber'&&c.material.normalMap instanceof THREE.DataTexture));
  assert.ok(g.children.some(c=>c.material.name==='rope'&&c.material.map instanceof THREE.DataTexture));
  assert.ok(g.children.some(c=>c.material.name==='gelcoat'&&c.material.normalMap instanceof THREE.DataTexture));
  assert.ok(g.children.some(c=>c.material.name==='deck'&&c.material.map instanceof THREE.DataTexture));
  assert.ok(g.children.some(c=>c.material.name==='glass'&&c.material.transparent));
  for(const length of [6,12])for(const beam of [2.4,4.2])for(const draft of [.45,1]){
    const v=createTugboat({length,beam,draft});
    assert.ok(v.vertices.every(p=>p.every(Number.isFinite)));
    assert.ok(v.triangles.every(t=>t.every(i=>i>=0&&i<v.vertices.length)));
  }
  assert.throws(()=>createTugboat({beam:Infinity}),RangeError);
  assert.throws(()=>createTugboat({stations:4}),RangeError);
});
