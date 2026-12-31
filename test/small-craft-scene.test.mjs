import test from 'node:test';
import assert from 'node:assert/strict';
import {createSmallCraftScene} from '../src/small-craft-scene.mjs';
import {readFileSync} from 'node:fs';

const points=(s,name)=>s.components[name]?.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]))??[];
test('open small craft have opaque fitted liners, floors and usable crosswise furniture',()=>{
  for(const type of ['canoe','kayak','rowboat','jonboat']) {
    const s=createSmallCraftScene(type);
    for(const name of ['hull','liner','floor','seat']) assert.ok(points(s,name).length,`${type} ${name}`);
    assert.ok(s.components.liner.every(i=>s.faceMaterials[i]==='liner'),`${type} inner finish`);
    assert.ok(s.components.floor.every(i=>s.faceMaterials[i]!=='bottom'),`${type} floor finish`);
    assert.ok(s.materials.liner.color!=='#1c7084');
    assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
    assert.equal(s.faceMaterials.length,s.triangles.length);
    assert.ok(Math.max(...points(s,'seat').map(v=>v[2]))>Math.max(...points(s,'floor').map(v=>v[2])));
  }
});
test('published demo uses fitted small-craft scenes instead of blue raw-hull fallback',()=>{
  const demo=readFileSync(new URL('../docs/demo.mjs',import.meta.url),'utf8');
  assert.match(demo,/createSmallCraftScene/);
  assert.doesNotMatch(demo,/raw\.triangles\.map\(t=>t\.map/);
});
