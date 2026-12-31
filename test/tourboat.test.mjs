import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTourBoat} from '../src/tourboat.mjs';
import {toThreeWatercraft} from '../src/three.mjs';
const pts=(s,n)=>s.components[n].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
const range=(p,k)=>[Math.min(...p.map(v=>v[k])),Math.max(...p.map(v=>v[k]))];

test('tour boat is a broad passenger displacement hull with a walkable deck, eight attached seats and wheelhouse',()=>{
  const s=createTourBoat();
  for(const n of ['hull','passenger-deck','bow-deck','wheelhouse','windows','window-frame','roof','canopy','canopy-post','port-rail','starboard-rail','gangway','gangway-hinge','helm','captain-seat','navigation-light','drive']) assert.ok(s.components[n]?.length>0,n);
  assert.ok(s.faceMaterials.includes('seatBacking'),'contrasting rear upholstery panels');
  const seats=Object.keys(s.components).filter(n=>/^passenger-seat-(port|starboard)-\d+$/.test(n));
  assert.equal(seats.length,8);
  assert.ok(range(pts(s,'hull'),0)[1]>5 && range(pts(s,'hull'),0)[0]<-5,'larger than small-craft hulls');
  assert.ok(range(pts(s,'hull'),1)[1]>1.3 && range(pts(s,'hull'),2)[0]<-.45,'broad displacement sections');
  const deck=pts(s,'passenger-deck'),roof=pts(s,'roof'),glass=pts(s,'windows');
  assert.ok(range(deck,2)[0]>0 && range(deck,2)[1]<range(glass,2)[0]);
  assert.ok(range(glass,2)[1]>=range(roof,2)[0]-.04,'glazing meets wheelhouse roof');
  const captain=pts(s,'captain-seat'),helm=pts(s,'helm');
  assert.ok(range(captain,0)[1]<range(helm,0)[1],'captain sits aft of forward helm');
  assert.ok(range(captain,0)[0]>=range(pts(s,'wheelhouse'),0)[0]-.05 && range(captain,0)[1]<=range(pts(s,'wheelhouse'),0)[1]+.05,'captain chair inside cabin');
  assert.ok(range(captain,2)[0]<=range(glass,2)[0]+.03 && range(captain,2)[1]<range(roof,2)[0],'chair rooted in lower shell, beneath roof');
  for(const seat of seats)assert.ok(range(pts(s,seat),2)[0]<=range(deck,2)[1]+.04,seat+' planted on deck');
  const gang=pts(s,'gangway'),hinge=pts(s,'gangway-hinge');
  assert.ok(range(gang,1)[0]<range(deck,1)[0]-.4,'boarding ramp reaches outside port edge');
  assert.ok(range(hinge,2)[0]<=range(deck,2)[1]+.04 && range(hinge,1)[1]>=range(deck,1)[0]-.05,'hinge attached to deck');
  const posts=pts(s,'canopy-post'),canopy=pts(s,'canopy');
  assert.ok(range(posts,2)[0]<=range(deck,2)[1]+.04 && range(posts,2)[1]>=range(canopy,2)[0]-.04);
  assert.ok(range(pts(s,'navigation-light'),2)[1]>range(roof,2)[1]);
  assert.ok(range(pts(s,'drive'),0)[0]<range(pts(s,'hull'),0)[0]);
});

test('tour boat is finite, materially complete and consumable as Three meshes across dimensions',()=>{
  const s=createTourBoat(),group=toThreeWatercraft(s);
  assert.ok(group instanceof THREE.Group);
  assert.equal(s.faceMaterials.length,s.triangles.length);
  assert.ok(s.vertices.every(v=>v.length===3&&v.every(Number.isFinite)));
  assert.ok(s.triangles.every(t=>t.length===3&&t.every(i=>Number.isInteger(i)&&i>=0&&i<s.vertices.length)));
  assert.ok(s.faceMaterials.every(m=>s.materials[m]));
  assert.ok(group.children.some(m=>m.material.name==='deck'&&m.material.map instanceof THREE.DataTexture));
  assert.ok(group.children.some(m=>m.material.name==='upholstery'&&m.material.normalMap instanceof THREE.DataTexture));
  assert.ok(group.children.some(m=>m.material.name==='glass'&&m.material.transparent));
  for(const length of [7,14])for(const beam of [2,4])for(const draft of [.3,.8]){
    const variant=createTourBoat({length,beam,draft});
    assert.ok(variant.vertices.every(v=>v.every(Number.isFinite)));
    assert.ok(variant.triangles.every(t=>t.every(i=>i>=0&&i<variant.vertices.length)));
  }
  assert.throws(()=>createTourBoat({length:Infinity}),RangeError);
  assert.throws(()=>createTourBoat({stations:4}),RangeError);
});
