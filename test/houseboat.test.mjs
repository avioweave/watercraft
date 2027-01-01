import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {SCENE_CATALOG,createHouseboat,generateDetailedWatercraft,generateWatercraft,generateWatercraftLOD,updateHouseboatInteriorVisibility} from '../src/index.js';
import {previewWaterHeight} from '../src/preview-water.mjs';
const part=(g,n)=>{const a=[];g.traverse(o=>{if(o.isMesh&&o.userData.component===n)a.push(o)});return a};
const tris=g=>{let n=0;g.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count/3});return n};
const hits=(g,n,a,b)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);return new THREE.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end)).intersectObjects(part(g,n))};
test('houseboat exposes a shaped closed hull, fitted house and open stern passage at every public LOD',()=>{
 assert.equal(SCENE_CATALOG.houseboat.factory,createHouseboat);
 const near=generateDetailedWatercraft({type:'houseboat'}),direct=generateWatercraft({type:'houseboat'}),levels=generateWatercraftLOD({type:'houseboat'}).levels.map(l=>l.object);
 for(const g of [near,direct,...levels])for(const name of ['hull','transom','stem','cabin-floor','aft-deck','cabin-wall','cabin-window','roof','roof-fascia','door-jamb','helm','helm-wheel','navigation-light','navigation-white-lens'])assert.ok(part(g,name).length,`${g.name} ${name}`);
 assert.ok(tris(levels[0])>tris(levels[1])&&tris(levels[1])>tris(levels[2]));
 assert.ok(near.userData.sourceScene.vertices.every(v=>v.every(Number.isFinite)));
 for(const z of [-.35,0,.35])for(const y of [1.5,2.1])assert.equal(hits(near,'cabin-wall',[-3.9,y,z],[-2.9,y,z]).length,0,`door ${y} ${z}`);
 assert.ok(hits(near,'cabin-wall',[-3.9,1.1,1],[-2.9,1.1,1]).length);
});
test('houseboat cabin furnishings cull off deck and at distance without removing shell',()=>{
 const g=generateDetailedWatercraft({type:'houseboat',interior:'near'}),room=g.getObjectByName('houseboat-room');
 assert.ok(room&&part(room,'berth').length&&part(room,'galley').length);
 assert.equal(updateHouseboatInteriorVisibility(g,new THREE.Vector3(0,1.8,0)),true);
 assert.equal(updateHouseboatInteriorVisibility(g,new THREE.Vector3(0,3.5,0)),false);
 assert.equal(updateHouseboatInteriorVisibility(g,new THREE.Vector3(-4,1.8,0)),false);
 assert.ok(part(g,'cabin-wall').length);
 for(const l of generateWatercraftLOD({type:'houseboat',interior:'near'}).levels.slice(1))assert.equal(part(l.object,'berth').length,0);
});
test('houseboat furnishings are recognizable and human-scaled rather than slabs',()=>{
 const g=generateDetailedWatercraft({type:'houseboat',interior:'near'});
 for(const name of ['berth-mattress','berth-pillow','galley-cabinet-door','galley-sink','galley-burner','helm-seat-cushion','helm-seat-back','helm-display','helm-control','dinette-cushion'])assert.ok(part(g,name).length,name);
 const bounds=name=>new THREE.Box3().setFromObject(part(g,name)[0]).getSize(new THREE.Vector3());
 assert.ok(bounds('helm-seat-cushion').x>.4&&bounds('helm-seat-cushion').x<.9);
 assert.ok(bounds('berth-mattress').x>1.7);
 const galleyBounds=new THREE.Box3().setFromObject(part(g,'galley')[0]);
 assert.ok(galleyBounds.min.x>-1.5,'galley is visible ahead of the aft cabin camera');
 const back=new THREE.Box3().setFromObject(part(g,'helm-seat-back')[0]);
 assert.ok(back.max.y<1.75,'helm seat back stays below the wheel sightline');
});
test('aft boarding to helm retains a person-width clear central passage and unobstructed doorway',()=>{
 for(const length of [8,10,13])for(const beam of [3,3.6,4.5]){
  const g=generateDetailedWatercraft({type:'houseboat',length,beam,interior:'near'});
  const room=g.getObjectByName('houseboat-room');
  const corridor=new THREE.Box3(new THREE.Vector3(-length/2+1.7,.81,-.53),new THREE.Vector3(length/2-2.85,2.48,.53));
  room.traverse(o=>{if(o.isMesh){const bounds=new THREE.Box3().setFromObject(o);assert.equal(bounds.intersectsBox(corridor),false,`${length}m × ${beam}m: ${o.userData.component} obstructs the aisle`);}});
 }
 const g=generateDetailedWatercraft({type:'houseboat',interior:'near'});
 for(const z of [-.43,0,.43])for(const y of [.88,1.4,2.2])for(const name of ['cabin-wall','cabin-window','transom'])assert.equal(hits(g,name,[-5.25,y,z],[-2.95,y,z]).length,0,`${name} blocks route ${y} ${z}`);
});
test('houseboat removable motor and light fittings are explicit',()=>{
 const bare=createHouseboat({outboards:0}),fitted=createHouseboat({outboards:1});
 assert.equal(bare.outboards.length,0);assert.equal(fitted.outboards.length,1);
 assert.ok(fitted.components['outboard-cowling'].length&&fitted.components['outboard-prop'].length);
 assert.ok(generateDetailedWatercraft({type:'houseboat',outboards:0}).userData.sourceScene.outboards.length===0);
 assert.throws(()=>createHouseboat({outboards:2}),RangeError);
});
test('houseboat demo and docs mirror are integrated',()=>{
 const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
 assert.match(read('docs/index.html'),/data-craft="houseboat"/);
 assert.match(read('docs/demo.mjs'),/SCENE_CATALOG\.houseboat/);
 assert.match(read('scripts/build.mjs'),/'houseboat'/);
 assert.equal(read('docs/src/houseboat.mjs'),read('src/houseboat.mjs'));
});
test('inspection water remains below the enclosed houseboat hull at slider extremes',()=>{
 for(const draft of [.3,.48,.8])assert.ok(previewWaterHeight('houseboat',draft)<-draft);
});
test('boarding step meets a genuinely cut transom opening, not a painted-over wall',()=>{
 const g=generateDetailedWatercraft({type:'houseboat'});
 for(const z of [-.4,0,.4])for(const y of [.8,.92])assert.equal(hits(g,'transom',[-5.3,y,z],[-4.8,y,z]).length,0);
 assert.ok(hits(g,'transom',[-5.3,.4,0],[-4.8,.4,0]).length,'immersed transom remains closed');
});
