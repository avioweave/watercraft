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

test('Three adapter works for jet ski and sailboat using independent scenes',()=>{
  for(const factory of [createJetSki,createSailboat]) {
    const group=toThreeWatercraft(factory());
    assert.ok(group.children.length>=5);
    assert.ok(group.children.every(c=>c.geometry.getAttribute('position').array.every(Number.isFinite)));
  }
  assert.throws(()=>toThreeWatercraft({vertices:[[0,0,0]],triangles:[[0,1,2]],faceMaterials:['gelcoat'],components:{hull:[0]},materials:{gelcoat:{color:'#fff',roughness:.5}}}),RangeError);
});
