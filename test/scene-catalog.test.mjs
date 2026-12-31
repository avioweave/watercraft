import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENE_CATALOG} from '../src/scene-catalog.mjs';
import {CATALOG,TYPE_KEYS} from '../src/catalog.js';
import {SCENE_CATALOG as rootCatalog,createTourBoat as rootTourBoat} from '../src/index.js';
import {createTourBoat} from '../src/tourboat.mjs';

test('detailed Three scene catalog includes the tour boat without changing legacy small-craft keys',()=>{
  assert.deepEqual(Object.keys(SCENE_CATALOG),['motorboat','speedboat','pontoon','jetski','sailboat','tourboat']);
  assert.equal(SCENE_CATALOG.tourboat.factory,createTourBoat);
  assert.equal(rootCatalog,SCENE_CATALOG);
  assert.equal(rootTourBoat,createTourBoat);
  assert.ok(SCENE_CATALOG.tourboat.length>SCENE_CATALOG.motorboat.length);
  assert.equal(TYPE_KEYS.length,Object.keys(CATALOG).length);
  assert.ok(!TYPE_KEYS.includes('tourboat'),'legacy hull-only catalog is intentionally separate');
  for(const [key,entry] of Object.entries(SCENE_CATALOG)){
    assert.equal(typeof entry.factory,'function',key);
    assert.ok(entry.length>0&&entry.beam>0&&entry.draft>0,key);
    const s=entry.factory({length:entry.length,beam:entry.beam,draft:entry.draft,stations:entry.stations});
    assert.ok(s.vertices.length>0&&s.triangles.length>0,key);
  }
});
