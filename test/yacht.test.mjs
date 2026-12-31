import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {SCENE_CATALOG,generateDetailedWatercraft,generateWatercraftLOD} from '../src/index.js';
import {previewWaterHeight} from '../src/preview-water.mjs';
const meshes=g=>{const a=[];g.traverse(o=>{if(o.isMesh)a.push(o);});return a;};
const part=(g,name)=>meshes(g).filter(m=>m.userData.component===name);
const verts=(g,name)=>part(g,name).flatMap(m=>{const a=m.geometry.attributes.position;return Array.from({length:a.count},(_,i)=>[a.getX(i),a.getY(i),a.getZ(i)]);});
const ray=(g,names,a,b)=>{
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),r=new THREE.Raycaster(start,end.clone().sub(start).normalize());r.far=start.distanceTo(end);
  return r.intersectObjects(meshes(g).filter(m=>names.includes(m.userData.component)));
};
const triangles=g=>meshes(g).reduce((n,m)=>n+m.geometry.attributes.position.count/3,0);

test('inspection water stays below the keel for yachts, never through a berth',()=>{
  for(const draft of [.75,1.2,1.8])assert.ok(previewWaterHeight('yacht',draft)<-draft-.05);
  assert.ok(previewWaterHeight('canoe',.3)<=-.55);
  assert.equal(previewWaterHeight('motorboat',.3),-.02);
  const demo=readFileSync(new URL('../docs/demo.mjs',import.meta.url),'utf8');
  assert.match(demo,/water\.position\.y=previewWaterHeight\(craft,draft\)/);
  assert.match(demo,/non-physical|nonphysical/i);
});

test('yacht silhouette has a rising bow, tapered tiered house and attached bow deck gear',()=>{
  const g=generateDetailedWatercraft({type:'yacht',interior:'near'});
  const hull=verts(g,'hull'),aft=hull.filter(v=>v[0]<-5),forward=hull.filter(v=>v[0]>5);
  assert.ok(Math.max(...forward.map(v=>v[1]))-Math.max(...aft.map(v=>v[1]))>.15,'bow sheer rises visibly');
  const roof=verts(g,'roof');
  assert.ok(new Set(roof.map(v=>v[1].toFixed(2))).size>2,'roof has real longitudinal slope and fascia');
  assert.ok(Math.max(...roof.filter(v=>v[0]<0).map(v=>Math.abs(v[2])))-Math.max(...roof.filter(v=>v[0]>1).map(v=>Math.abs(v[2])))>.12,'house narrows toward bow');
  for(const name of ['bow-rail','bow-stanchion','deck-cleat','hanging-fender','window-mullion','sliding-door','door-handle'])assert.ok(part(g,name).length,name);
  assert.ok(part(g,'bow-stanchion').every(m=>m.geometry.attributes.position.count>=6));
  assert.ok(part(g,'hull').some(m=>m.material.normalMap&&m.material.roughnessMap),'gelcoat uses sampled PBR finish');
  assert.ok(part(g,'foredeck').some(m=>m.material.normalMap&&m.material.roughnessMap),'deck uses sampled PBR finish');
});

test('yacht sheer paint stands clear of hull skin across its full height',()=>{
  for(const stations of [8,28,64]){
    const g=generateDetailedWatercraft({type:'yacht',stations});
    const hull=verts(g,'hull'),stripe=verts(g,'sheer-band');
    for(const [x,y,z] of stripe){
      const section=hull.filter(v=>Math.abs(v[0]-x)<1e-4&&Math.sign(v[2])===Math.sign(z)&&Math.abs(v[2])>0);
      const rim=section.reduce((a,b)=>b[1]>a[1]?b:a);
      const shoulder=section.find(v=>Math.abs(v[1]-.38)<1e-4);
      assert.ok(rim&&shoulder,`hull section exists at ${x}`);
      const skinBeam=shoulder[2]+(rim[2]-shoulder[2])*(y-.38)/(rim[1]-.38);
      assert.ok(Math.abs(z)-Math.abs(skinBeam)>.008,`stripe at ${x},${y} clears hull by 8 mm`);
    }
  }
});

test('yacht helm and optional lower room have readable instruments, cabinetry and warm lights',()=>{
  const near=generateDetailedWatercraft({type:'yacht',interior:'near'}),hidden=generateDetailedWatercraft({type:'yacht'});
  for(const name of ['helm-display','helm-throttle','galley-cabinet','galley-drawer','cabin-light','berth-storage']){
    assert.ok(part(near,name).length,name);
    if(['galley-cabinet','galley-drawer','cabin-light','berth-storage'].includes(name))assert.equal(part(hidden,name).length,0,`${name} remains optional`);
  }
  assert.ok(part(near,'cabin-light').every(m=>m.parent.name==='below-deck-interior'));
});

test('a yacht is a sealed, fitted fourteen-metre scene with exterior identity',()=>{
  assert.ok(SCENE_CATALOG.yacht);
  const g=generateDetailedWatercraft({type:'yacht',identifier:'NX-742'}),s=g.userData.sourceScene;
  assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  for(const n of ['hull','transom','stem','foredeck','cockpit-deck','house-wall','house-glass','roof','helm-wheel','boarding-platform','navigation-light','navigation-white-lens','identifier-mark','companion-stair','lower-sole'])assert.ok(part(g,n).length,n);
  assert.equal(s.identifier,'NX-742');
  const other=generateDetailedWatercraft({type:'yacht',identifier:'NX-788'});
  assert.notEqual(verts(g,'identifier-mark').length,verts(other,'identifier-mark').length,'marking changes actual strokes');
  assert.throws(()=>generateDetailedWatercraft({type:'yacht',identifier:'bad!'}),RangeError);
});

test('boarding-to-helm-to-lower-room route has cut walls and a human-sized stairwell',()=>{
  const g=generateDetailedWatercraft({type:'yacht',interior:'near'});
  for(const z of [.85,1.2,2.0])for(const y of [-.23,0,.23]){
    assert.equal(ray(g,['house-wall','house-glass'],[-1.7,z,-y],[-1.0,z,-y]).length,0,`aft door ${z},${y}`);
    assert.equal(ray(g,['house-wall','house-glass'],[1.5,z,-y],[2.1,z,-y]).length,0,`forward companionway ${z},${y}`);
  }
  assert.ok(ray(g,['house-wall'],[-1.7,1.1,-.9],[-1,1.1,-.9]).length>0,'aft fixed wall flanks doorway');
  assert.ok(ray(g,['house-wall'],[1.5,1.1,-.9],[2.1,1.1,-.9]).length>0,'forward fixed wall flanks doorway');
  assert.equal(ray(g,['helm','helm-seat'],[-2.5,1.0,0],[1.4,1.0,0]).length,0,'center helm aisle');
  for(const z of [1.2,1.5,1.8])assert.equal(ray(g,['foredeck'],[2.7,z,0],[2.7,-.2,0]).length,0,'open hatch above stairs');
  const stairs=verts(g,'companion-stair'),steps=[...new Set(stairs.map(v=>v[1].toFixed(3)))].map(Number).sort((a,b)=>a-b);
  const risers=verts(g,'companion-riser');
  const treadHalfBeam=Math.max(...stairs.map(v=>Math.abs(v[2])));
  const stringerInboard=Math.min(...verts(g,'stair-stringer').map(v=>Math.abs(v[2])));
  assert.ok(treadHalfBeam>=stringerInboard-.005,'treads meet the stair stringers without sky-blue edge gaps');
  assert.ok(risers.length>=7*12,'seven opaque risers screen hull paint behind open treads');
  const stairLiner=verts(g,'stairwell-liner');
  assert.ok(stairLiner.length>=6,'dry sloped backing prevents seeing blue hull through steps');
  assert.ok(Math.min(...stairLiner.map(v=>v[1]))>-.75,'stairwell backing stays above minimum-draft keel');
  assert.ok(verts(g,'stairwell-wall').length>=12,'both solid stairwell sidewalls screen blue hull paint');
  for(const side of [-1,1]){
    const hits=ray(g,['stairwell-wall'],[2.65,.35,0],[2.65,.35,side*.75]);
    assert.ok(hits.length,`stairwell ${side<0?'port':'starboard'} wall faces the walking route`);
  }
  assert.ok(steps.length>=8,'individual grounded treads');
  const treadTops=steps.filter(z=>z>=-.53&&z<=.7);
  assert.ok(treadTops.length>=7);
  for(let i=1;i<treadTops.length;i++)assert.ok(treadTops[i]-treadTops[i-1]<=.19,'human-scale riser');
  const landing=verts(g,'lower-sole');assert.ok(Math.min(...landing.map(v=>v[1]))<-.5);
  assert.ok(Math.max(...verts(g,'foredeck').map(v=>v[1]))-Math.max(...landing.map(v=>v[1]))>1.8,'standing room below foredeck');
  const bed=verts(g,'berth'),galley=verts(g,'galley');
  assert.ok(Math.max(...bed.map(v=>v[0]))-Math.min(...bed.map(v=>v[0]))>=1.9,'adult-length berth');
  assert.ok(Math.max(...galley.map(v=>v[1]))-Math.min(...landing.map(v=>v[1]))>=.8,'usable counter height');
  assert.ok(Math.max(...galley.map(v=>v[2]))<.82,'galley inside port liner, not buried in wall');
  assert.ok(Math.min(...galley.map(v=>v[2]))>.35,'galley leaves center passage clear');
  assert.equal(part(g,'berth-pillow').length>0,true,'separate pillows distinguish adult berth from floor');
  assert.ok(verts(g,'berth-pillow').every(v=>v[1]>-.15&&v[1]<.12),'pillow sits on mattress');
});

test('furniture is deferred outside near/occupied views; structure survives every LOD',()=>{
  const hidden=generateDetailedWatercraft({type:'yacht'}),near=generateDetailedWatercraft({type:'yacht',interior:'auto',cameraPosition:[4.2,.45,0]});
  const deckCamera=generateDetailedWatercraft({type:'yacht',interior:'auto',cameraPosition:[4.2,2.1,0]});
  assert.equal(part(hidden,'berth').length+part(hidden,'galley').length,0);
  assert.equal(deckCamera.getObjectByName('below-deck-interior').visible,false);
  assert.ok(part(near,'berth').length>0&&part(near,'galley').length>0);
  assert.equal(near.getObjectByName('below-deck-interior').visible,true);
  assert.ok(meshes(near).some(m=>m.parent.name==='below-deck-interior'));
  const lod=generateWatercraftLOD({type:'yacht',interior:'auto',inside:true});
  assert.ok(part(lod.levels[0].object,'berth').length>0);
  for(const {object:g} of lod.levels){for(const n of ['hull','foredeck','house-wall','roof','companion-stair','lower-sole'])assert.ok(part(g,n).length,n);}
  for(const {object:g} of lod.levels.slice(1))assert.equal(part(g,'berth').length+part(g,'galley').length,0);
  assert.ok(triangles(lod.levels[0].object)>triangles(lod.levels[1].object)&&triangles(lod.levels[1].object)>triangles(lod.levels[2].object));
});

test('minimum twelve-metre sliders keep stairs, cabin sole and berth inside the hull envelope',()=>{
  for(const [length,beam,draft] of [[12,3.5,.75],[14.4,4.2,1.2],[16.5,5.5,1.8]]){
    const g=generateDetailedWatercraft({type:'yacht',length,beam,draft,interior:'near'});
    for(const n of ['companion-stair','lower-sole','berth','galley']){
      const pts=verts(g,n);
      assert.ok(pts.length&&pts.every(v=>v.every(Number.isFinite)),`${length} ${n} finite`);
      assert.ok(Math.max(...pts.map(v=>v[0]))<length/2-.18,`${length} ${n} extends through bow`);
    }
    assert.ok(Math.min(...verts(g,'lower-sole').map(v=>v[1]))> -draft+.12,'dry floor above keel');
  }
});

test('docs build mirrors yacht builder and demo exposes near/inside review without falsely claiming compliance',async()=>{
  const src=readFileSync(new URL('../src/yacht.mjs',import.meta.url));
  assert.deepEqual(readFileSync(new URL('../docs/src/yacht.mjs',import.meta.url)),src);
  assert.deepEqual(readFileSync(new URL('../docs/src/preview-water.mjs',import.meta.url)),readFileSync(new URL('../src/preview-water.mjs',import.meta.url)));
  const demo=readFileSync(new URL('../docs/demo.mjs',import.meta.url),'utf8');
  assert.match(demo,/yacht:\{\.\.\.SCENE_CATALOG\.yacht/);
  assert.match(demo,/query\.get\('inside'\)/);
  assert.match(demo,/view==='cabin'/);
  assert.match(demo,/yacht\?\['12','3\.5','\.75'\]/,'minimum slider bounds support a full-size yacht');
  assert.match(demo,/yacht\?\['20','5\.5','1\.8'\]/,'maximum slider bounds do not clamp the default');
  assert.match(demo,/room\.name='below-deck-interior'/);
  assert.match(demo,/updateYachtInteriorVisibility\(current,current\.worldToLocal/);
  const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  assert.match(html,/data-craft="yacht"/);
  assert.match(html,/data-view="cabin"/);
  assert.ok((await import('../docs/src/yacht.mjs')).createYacht().components['companion-stair']);
});
