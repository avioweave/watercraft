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
