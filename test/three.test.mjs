import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createMotorboat} from '../src/motorboat.mjs';
import {createJetSki} from '../src/jetski.mjs';
import {createSailboat} from '../src/sailboat.mjs';
import {toThreeWatercraft} from '../src/three.mjs';

test('Three adapter creates a fitted Group with real lit material meshes',()=>{
  const source=createMotorboat();
  const group=toThreeWatercraft(source);
  assert.ok(group instanceof THREE.Group);
  const named=new Map(group.children.map(c=>[c.name,c]));
  for(const n of ['cabin','windshield','roof','port-seat','starboard-seat','bow-rail','hull']) assert.ok(named.has(n),n);
  for(const child of group.children) {
    assert.ok(child instanceof THREE.Mesh);
    assert.ok(child.geometry instanceof THREE.BufferGeometry);
    assert.ok(child.material instanceof THREE.MeshStandardMaterial);
    assert.ok(child.geometry.getAttribute('normal').count>0);
    assert.ok(child.geometry.getAttribute('position').array.every(Number.isFinite));
  }
  assert.equal(named.get('windshield').material.transparent,true);
  assert.ok(named.get('windshield').material.opacity<1);
  assert.equal(named.get('port-seat').material.roughness,source.materials.upholstery.roughness);
  const seatBox=new THREE.Box3();
  for(const mesh of group.children.filter(c=>c.userData.component==='port-seat')) seatBox.union(new THREE.Box3().setFromObject(mesh));
  const deckBox=new THREE.Box3().setFromObject(named.get('deck'));
  assert.ok(seatBox.min.y>=deckBox.min.y && seatBox.min.y<=deckBox.max.y+.12);
  const hullBox=new THREE.Box3().setFromObject(named.get('hull'));
  assert.ok(hullBox.min.y<0 && hullBox.max.z>1);
});

test('procedural marine materials are sampled on UV-mapped geometry',()=>{
  const group=toThreeWatercraft(createMotorboat());
  for(const key of ['gelcoat','deck','upholstery']) {
    const mesh=group.children.find(c=>c.material.name===key);
    assert.ok(mesh,key);
    assert.ok(mesh.material.map instanceof THREE.DataTexture,key+' color map');
    assert.ok(mesh.material.normalMap instanceof THREE.DataTexture,key+' normal map');
    assert.ok(mesh.material.roughnessMap instanceof THREE.DataTexture,key+' roughness map');
    assert.equal(mesh.geometry.getAttribute('uv').count,mesh.geometry.getAttribute('position').count);
    assert.ok(mesh.geometry.getAttribute('uv').array.every(Number.isFinite));
    const pixels=mesh.material.map.image.data;
    assert.ok(new Set(pixels.filter((_,i)=>i%4===0)).size>4,key+' varied texels');
  }
  const a=group.children.find(c=>c.material.name==='deck').material.map.image.data;
  const b=toThreeWatercraft(createMotorboat()).children.find(c=>c.material.name==='deck').material.map.image.data;
  assert.deepEqual(a,b,'maps are reproducible');
});

test('Three adapter works for jet ski and sailboat using independent scenes',()=>{
  for(const factory of [createJetSki,createSailboat]) {
    const group=toThreeWatercraft(factory());
    assert.ok(group.children.length>=5);
    assert.ok(group.children.every(c=>c.geometry.getAttribute('position').array.every(Number.isFinite)));
  }
  assert.throws(()=>toThreeWatercraft({vertices:[[0,0,0]],triangles:[[0,1,2]],faceMaterials:['gelcoat'],components:{hull:[0]},materials:{gelcoat:{color:'#fff',roughness:.5}}}),RangeError);
});
