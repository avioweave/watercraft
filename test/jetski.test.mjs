import test from 'node:test';
import assert from 'node:assert/strict';
import { createJetSki } from '../src/jetski.mjs';

test('jet ski is a fitted personal watercraft with a closed bow, saddle, bars and jet outlet', () => {
  const s=createJetSki();
  for(const name of ['hull','bow-deck','saddle','footwell','handlebar','jet-nozzle']) assert.ok(s.components[name]?.length>0,name);
  assert.equal(s.faceMaterials.length,s.triangles.length);
  assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  assert.ok(s.triangles.every(t=>t.every(i=>i>=0&&i<s.vertices.length)));
  const b=name=>s.components[name].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
  assert.ok(Math.min(...b('saddle').map(v=>v[2]))>=0);
  assert.ok(Math.max(...b('bow-deck').map(v=>v[0]))>1);
  assert.ok(Math.min(...b('jet-nozzle').map(v=>v[0]))< -1.5);
  assert.ok(s.components['stem-cap']?.length>0);
  const nose=b('stem-cap');
  assert.ok(Math.max(...nose.map(v=>Math.abs(v[1])))<.15, 'bow tapers to a narrow stem');
  assert.ok(Math.max(...b('handlebar').map(v=>v[2]))>Math.max(...b('saddle').map(v=>v[2])));
});
test('jet ski scales and rejects non-finite dimensions',()=>{
  for(const beam of [.6,1.8]) for(const length of [3,6.5]) {
    const s=createJetSki({beam,length});
    assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  }
  assert.throws(()=>createJetSki({draft:NaN}),RangeError);
});
