import test from 'node:test';
import assert from 'node:assert/strict';
import {createSailboat} from '../src/sailboat.mjs';

test('sailboat scene includes an attached mast, shaped sails, boom, keel and cockpit',()=>{
  const s=createSailboat();
  for(const name of ['hull','deck','cockpit','mast','mainsail','jib','boom','rigging','keel']) assert.ok(s.components[name]?.length>0,name);
  assert.equal(s.triangles.length,s.faceMaterials.length);
  assert.ok(s.faceMaterials.includes('sailcloth'));
  assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  const part=name=>s.components[name].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
  const range=(name,k)=>[Math.min(...part(name).map(v=>v[k])),Math.max(...part(name).map(v=>v[k]))];
  assert.ok(range('keel',2)[0]<range('hull',2)[0]);
  assert.ok(range('mast',2)[0]<=range('deck',2)[1]+.1);
  assert.ok(range('mainsail',2)[1]>range('hull',2)[1]+2);
  assert.ok(range('boom',2)[0]>range('deck',2)[0]);
  assert.ok(range('cockpit',2)[0]<=range('deck',2)[1]);
});
test('sailboat validates dimensions and scales without nonfinite points',()=>{
  for(const length of [3,6.5]) for(const beam of [.6,2.2]) {
    const s=createSailboat({length,beam,draft:.3});
    assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  }
  assert.throws(()=>createSailboat({stations:0}),RangeError);
});
