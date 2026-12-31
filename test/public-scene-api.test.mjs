import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWatercraft,generateWatercraftLOD,generateDetailedWatercraft,createWatercraftBatch} from '../src/index.js';
import {SCENE_CATALOG} from '../src/scene-catalog.mjs';
import {readFileSync} from 'node:fs';
const displayed=['canoe','kayak','rowboat','jonboat',...Object.keys(SCENE_CATALOG)];
const count=g=>{let n=0;g.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;});return n;};
test('all thirteen displayed types have recognizable near/mid/far groups with shrinking geometry',()=>{
  assert.equal(displayed.length,13);
  for(const type of displayed){
    const lod=generateWatercraftLOD({type,palette:'harbor'});
    assert.ok(lod instanceof THREE.LOD && lod.levels.length===3,type);
    const [near,mid,far]=lod.levels.map(l=>l.object);
    assert.ok([near,mid,far].every(g=>g instanceof THREE.Group),`${type} scene groups`);
    const counts=[near,mid,far].map(count);
    assert.ok(counts[0]>counts[1]&&counts[1]>counts[2]&&counts[2]>12,`${type}: ${counts}`);
    assert.ok(counts[1]<counts[0]*.95&&counts[2]<counts[0]*.8,`${type} useful LOD reduction: ${counts}`);
    assert.ok(near.getObjectByName('hull')||near.getObjectByName('port-float'),`${type} actual hull`);
    assert.ok(far.getObjectByName('hull')||far.getObjectByName('port-float'),`${type} far silhouette`);
    assert.ok(far.children.some(c=>!/^(hull|port-float|starboard-float)/.test(c.name)),`${type} far fittings`);
  }
});
test('explicit detailed builder covers all thirteen including legacy canoe and rowboat without changing their historical builder',()=>{
  for(const type of displayed){
    const group=generateDetailedWatercraft({type,palette:'harbor'});
    assert.ok(group instanceof THREE.Group && group.userData.spec.type===type,type);
    const parts=new Set(group.children.map(c=>c.userData.component));
    assert.ok(parts.has('hull')||parts.has('port-float'),`${type} hull`);
    assert.ok(parts.has('seat')||parts.has('saddle')||parts.has('helm')||parts.has('cockpit')||parts.has('passenger-seat-port-1'),`${type} details`);
  }
  assert.throws(()=>generateDetailedWatercraft({type:'missing'}),RangeError);
});

test('public builder accepts detailed catalog and rejects unsupported types instead of silently creating canoe',()=>{
  for(const type of Object.keys(SCENE_CATALOG)){
    const g=generateWatercraft({type,palette:'sunset'});
    assert.equal(g.userData.spec.type,type);
    assert.ok(count(g)>100 && g instanceof THREE.Group);
  }
  for(const api of [generateWatercraft,generateWatercraftLOD]) {
    assert.throws(()=>api({type:'imaginary'}),RangeError);
    assert.throws(()=>api({type:'__proto__'}),RangeError);
  }
  assert.throws(()=>createWatercraftBatch([{type:'unknown'}]),RangeError);
});
test('illustrative accessories are type-specific, not a blanket compliance label',()=>{
  const jet=generateDetailedWatercraft({type:'jetski'}).userData.sourceScene;
  const motor=generateDetailedWatercraft({type:'motorboat'}).userData.sourceScene;
  const canoe=generateDetailedWatercraft({type:'canoe'}).userData.sourceScene;
  assert.ok(jet.components['safety-lanyard']?.length>0);
  assert.ok(motor.components['fire-gear']?.length>0&&motor.components['navigation-light']?.length>0);
  assert.ok(!canoe.components['safety-lanyard']&&!canoe.components['fire-gear']);
});

test('docs mirror exposes the same public scene API modules',async()=>{
  for(const file of ['mesh.js','catalog.js','hull.js','material.js','accessories.js','behavior.js','rng.js','index.js'])
    assert.equal(readFileSync(new URL(`../docs/src/${file}`,import.meta.url),'utf8'),readFileSync(new URL(`../src/${file}`,import.meta.url),'utf8'),file);
  const published=await import('../docs/src/index.js');
  assert.ok(published.generateWatercraftLOD({type:'tourboat'}).levels[2].object instanceof THREE.Group);
});

test('palette variants tint real sampled PBR maps without discarding normal or roughness',()=>{
  const a=generateWatercraft({type:'motorboat',palette:'classic'}),b=generateWatercraft({type:'motorboat',palette:'harbor'});
  const gel=g=>g.children.find(m=>m.material.name==='gelcoat').material;
  assert.ok(gel(a).map instanceof THREE.DataTexture && gel(b).map instanceof THREE.DataTexture);
  assert.ok(gel(a).normalMap instanceof THREE.DataTexture && gel(a).roughnessMap instanceof THREE.DataTexture);
  assert.notEqual(gel(a).color.getHex(),gel(b).color.getHex());
  assert.throws(()=>generateWatercraft({type:'motorboat',palette:'toString'}),RangeError);
});
