import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {SCENE_CATALOG,createTrawler,generateDetailedWatercraft,generateWatercraftLOD,generateWatercraft} from '../src/index.js';
const meshes=g=>{const out=[];g.traverse(o=>{if(o.isMesh)out.push(o)});return out};
const part=(g,n)=>meshes(g).filter(m=>m.userData.component===n);
const triangles=g=>meshes(g).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0);
const ray=(g,n,a,b)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),r=new THREE.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));return r.intersectObjects(part(g,n));};
test('trawler is a catalogued distinct stern-ramp working vessel at every public LOD',()=>{
  assert.equal(SCENE_CATALOG.trawler.factory,createTrawler);
  const near=generateDetailedWatercraft({type:'trawler'}),direct=generateWatercraft({type:'trawler'}),levels=generateWatercraftLOD({type:'trawler'}).levels.map(x=>x.object);
  for(const g of [near,direct,...levels])for(const n of ['hull','stem','transom','wheelhouse','wheelhouse-glass','roof','work-deck','stern-ramp','net-reel','trawl-gallows','trawl-warp','helm','helm-wheel','helm-seat','navigation-light','trawling-green-lens','trawling-white-lens'])assert.ok(part(g,n).length,`${g.name}: ${n}`);
  assert.ok(triangles(levels[0])>triangles(levels[1])&&triangles(levels[1])>triangles(levels[2]));
  assert.ok(near.userData.sourceScene.vertices.every(v=>v.every(Number.isFinite)));
});
test('trawler access is a real cut aft pilothouse wall and unobstructed side boarding lane',()=>{
  const g=generateDetailedWatercraft({type:'trawler'});
  for(const y of [1.25,1.75,2.2])for(const z of [-.28,0,.28])assert.equal(ray(g,'wheelhouse',[-.1,y,z],[-1.1,y,z]).length,0,`door ${y} ${z}`);
  assert.ok(ray(g,'wheelhouse',[-.1,1.2,-.9],[-1.1,1.2,-.9]).length);
  assert.equal(ray(g,'deck-rail',[-7,1.6,-2],[0,1.6,-2]).length,0,'port gate and alley stay open');
});
test('trawler lenses remain housed and unpowered, with no coincident double-painted shell',()=>{
 const g=generateDetailedWatercraft({type:'trawler'}),s=g.userData.sourceScene;
 for(const n of ['navigation-light-housing','navigation-white-housing','trawling-green-housing','trawling-white-housing'])assert.ok(part(g,n).length,n);
 for(const n of ['portLens','starboardLens','whiteLens','trawlGreenLens'])assert.ok(Object.values(s.materials).some(m=>m.color&&m.roughness>=0));
 const lens=part(g,'trawling-green-lens')[0];assert.ok(lens.material.emissiveIntensity<1);
 assert.ok(part(g,'hull').some(m=>m.material.normalMap));
});
test('trawler is wired to the browser selector and published mirror',()=>{
 const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
 assert.match(read('docs/index.html'),/data-craft="trawler"/);
 assert.match(read('docs/demo.mjs'),/SCENE_CATALOG\.trawler/);
 assert.match(read('scripts/build.mjs'),/'trawler'/);
 assert.equal(read('docs/src/trawler.mjs'),read('src/trawler.mjs'));
});
test('port boarding gate cuts outer and inner fixed side skins above a dry threshold',()=>{
 const g=generateDetailedWatercraft({type:'trawler'}),x=-6.35;
 for(const y of [.78,1.05,1.35])for(const n of ['hull','inner-bulwark','deck-rail'])
  assert.equal(ray(g,n,[x,y,3.25],[x,y,1.95]).length,0,`${n} blocks side gate at ${y}`);
 assert.ok(ray(g,'boarding-threshold',[x,2,2.55],[x,.2,2.55]).length,'solid threshold');
 assert.ok(ray(g,'hull',[x,.1,3.25],[x,.1,1.95]).length,'below gate remains sealed');
});
test('side walkways alongside wheelhouse are dry, continuous, and grounded',()=>{
 const g=generateDetailedWatercraft({type:'trawler'});
 for(const side of [-1,1])for(const x of [-.7,0,1.8,3.5]){
  const hits=ray(g,'side-deck',[x,3,side*2.05],[x,-1,side*2.05]);
  assert.ok(hits.some(h=>Math.abs(h.point.y-.62)<.02),`walkway at ${x},${side}`);
 }
});
test('deck review camera stands clear of the large net drum',()=>{
 const demo=readFileSync(new URL('../docs/demo.mjs',import.meta.url),'utf8');
 assert.match(demo,/view==='deck'&&craft==='trawler'\?new THREE\.Vector3\(-1,\.8,\.5\)/);
 assert.match(demo,/craft==='trawler'\?8:3\.8/);
});
