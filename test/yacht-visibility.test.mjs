import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as api from '../src/index.js';
const {generateDetailedWatercraft,generateWatercraftLOD,isYachtInteriorVisible,updateYachtInteriorVisibility}=api;

const room=g=>g.getObjectByName('below-deck-interior');
const count=(g,name)=>{let n=0;g.traverse(m=>{if(m.isMesh&&m.userData.component===name)n++;});return n;};
const tris=g=>{let n=0;g.traverse(m=>{if(m.isMesh)n+=m.geometry.attributes.position.count/3;});return n;};

test('exports a spatial yacht occupancy predicate and live visibility control',()=>{
  assert.equal(typeof isYachtInteriorVisible,'function');
  assert.equal(typeof updateYachtInteriorVisibility,'function');
});

test('yacht-local camera occupancy distinguishes cabin, deck and dock at similar radial range',()=>{
  const cabin=[4.2,.45,0],deck=[4.2,2.1,0],dock=[4.2,.45,2];
  assert.equal(isYachtInteriorVisible(cabin),true);
  assert.equal(isYachtInteriorVisible(deck),false);
  assert.equal(isYachtInteriorVisible(dock),false);
  assert.equal(isYachtInteriorVisible([2.7,.5,0]),true,'companion stair is inside');
  assert.equal(isYachtInteriorVisible([0,1.6,0]),false,'pilot house is not below deck');
  assert.equal(isYachtInteriorVisible([4.2,-1.5,0]),false,'underwater is not a room');
  assert.equal(isYachtInteriorVisible(deck,{inside:true}),true,'explicit occupancy overrides coordinates');
  assert.equal(isYachtInteriorVisible([3.3,.45,0],{length:12}),true,'short yacht room shifts aft');
  assert.equal(isYachtInteriorVisible([6.5,.45,0],{length:12}),false,'short yacht has no room through its bow');
});

test('auto furnishings toggle in place as a camera walks from deck to cabin and back',()=>{
  const g=generateDetailedWatercraft({type:'yacht',interior:'auto',cameraPosition:[4.2,2.1,0]});
  const furniture=room(g);
  assert.ok(furniture&&count(g,'berth')&&count(g,'galley'),'room is optional and independently cullable');
  assert.equal(furniture.visible,false,'no deck rendering');
  assert.equal(updateYachtInteriorVisibility(g,[4.2,.45,0]),true);
  assert.equal(room(g),furniture,'no structural rebuild when camera moves');
  assert.equal(furniture.visible,true);
  assert.equal(updateYachtInteriorVisibility(g,[4.2,.45,2]),false,'dock culls room at same distance');
  assert.equal(count(g,'companion-stair')>0,true,'structural stair remains');
  assert.equal(count(g,'hull')>0,true,'outer shell remains');
  assert.equal(updateYachtInteriorVisibility(g,[4.2,2.1,0],{inside:true}),true);
  assert.equal(generateDetailedWatercraft({type:'yacht',interior:'auto',cameraPosition:[4.2,.45,0]}).getObjectByName('below-deck-interior').visible,true);
  assert.equal(room(generateDetailedWatercraft({type:'yacht',interior:'hidden'})),undefined,'hidden mode avoids furniture allocation');
});

test('far LOD excludes interior, near visibility is spatial and triangles remain monotonic',()=>{
  const lod=generateWatercraftLOD({type:'yacht',interior:'auto',cameraPosition:[4.2,2.1,0]});
  const [near,mid,far]=lod.levels.map(({object})=>object);
  assert.ok(room(near));assert.equal(room(near).visible,false);
  assert.equal(room(mid),undefined);assert.equal(room(far),undefined);
  assert.ok(tris(near)>tris(mid)&&tris(mid)>tris(far));
  assert.equal(updateYachtInteriorVisibility(near,[4.2,.45,0]),true);
  assert.equal(updateYachtInteriorVisibility(mid,[4.2,.45,0]),false);
  assert.ok(count(mid,'companion-stair')&&count(far,'hull'));
});

test('demo reevaluates local-camera occupancy in animation, not only preset view changes',()=>{
  const demo=readFileSync(new URL('../docs/demo.mjs',import.meta.url),'utf8');
  assert.match(demo,/worldToLocal\(camera\.position\.clone\(\)\)/);
  assert.match(demo,/function animate\(\)[\s\S]*updateRoom\(\)/);
  assert.match(demo,/function updateRoom\(\)[\s\S]*updateYachtInteriorVisibility/);
  assert.doesNotMatch(demo,/interiorGroup\.visible=craft==='yacht'&&\(view==='cabin'/);
});
