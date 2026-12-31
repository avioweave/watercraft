import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createMotorboat} from '../src/motorboat.mjs';
import {createPontoon} from '../src/pontoon.mjs';
import {createTourBoat} from '../src/tourboat.mjs';
import {createTugboat} from '../src/tugboat.mjs';
import {generateWatercraftLOD} from '../src/index.js';
import {SCENE_CATALOG} from '../src/scene-catalog.mjs';
import {toThreeWatercraft} from '../src/three.mjs';
const vertices=(s,name)=>s.components[name]?.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]))??[];
const range=(pts,k)=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))];
const count=(g,name)=>g.children.filter(o=>o.userData.component===name).reduce((n,m)=>n+m.geometry.attributes.position.count/3,0);

test('all displayed LODs have both underwater side skins and closed submerged ends',()=>{
  const defaults={canoe:[4.8,.9,.3],kayak:[3.6,.62,.18],rowboat:[4.2,1.4,.32],jonboat:[4,1.5,.25]};
  const blunt={rowboat:[1],jonboat:[-1,1],motorboat:[-1,1],speedboat:[-1,1],sailboat:[-1,1],tourboat:[-1,1],tugboat:[-1,1]};
  const missing=[];
  for(const type of [...Object.keys(defaults),...Object.keys(SCENE_CATALOG)]){
    const [length,beam,draft]=defaults[type]??Object.values(SCENE_CATALOG[type]).slice(1,4);
    const lod=generateWatercraftLOD({type});
    for(const [level,{object:g}] of lod.levels.entries()){
      const sideRay=(side)=>{
        const hull=g.children.filter(m=>m.userData.component===(type==='pontoon'?(side<0?'port-float':'starboard-float'):'hull'));
        const ray=new THREE.Raycaster(new THREE.Vector3(0,-draft*.3,-side*beam),new THREE.Vector3(0,0,side));ray.far=beam;
        return ray.intersectObjects(hull).length>0;
      };
      if(!sideRay(-1)||!sideRay(1))missing.push(`${type} LOD ${level} underwater sides`);
      if(type==='pontoon')continue;
      for(const end of blunt[type]??[]){
        const ray=new THREE.Raycaster(new THREE.Vector3(end*(length*.5+.3),-draft*.35,-.03),new THREE.Vector3(-end,0,0));ray.far=.55;
        const shell=g.children.filter(m=>['hull','transom','stem','stem-cap','bow-cap'].includes(m.userData.component));
        if(!ray.intersectObjects(shell).length)missing.push(`${type} LOD ${level} ${end<0?'stern':'bow'} submerged closure`);
      }
    }
  }
  assert.deepEqual(missing,[]);
});

test('review URL can inspect one/twin motors from aft and dim lights at night',()=>{
  const source=readFileSync(new URL('../docs/demo.mjs',import.meta.url),'utf8');
  assert.match(source,/query\.get\('motors'\)/);
  assert.match(source,/view==='aft'/);
  assert.match(source,/query\.get\('lighting'\)/);
});
test('published motorboat mirror includes its reusable fittings dependency',async()=>{
  const local=await import('../docs/src/motorboat.mjs');
  assert.ok(local.createMotorboat({outboards:2}).components['outboard-prop'].length>0);
});


test('port and starboard lamps are scaled curved lenses in backed housings, not cubes',()=>{
  const s=createMotorboat();
  const lenses=vertices(s,'navigation-light'),housing=vertices(s,'navigation-light-housing');
  assert.ok(lenses.length>=24&&housing.length>=48,'curved lens and mounted cup');
  const port=lenses.filter(p=>p[1]<0),starboard=lenses.filter(p=>p[1]>0);
  assert.ok(port.length&&starboard.length);
  for(const side of [port,starboard]){
    const dx=range(side,0),dy=range(side,1),dz=range(side,2);
    assert.ok(dx[1]-dx[0]>=.045&&dx[1]-dx[0]<=.13,'lens diameter at boat scale');
    assert.ok(dz[1]-dz[0]>=.045&&dz[1]-dz[0]<=.13,'round rather than rectangular strip');
    assert.ok(dy[1]-dy[0]>0,'lens has a surface, not a flat decal');
  }
  assert.ok(s.components['navigation-light'].some(i=>s.faceMaterials[i]==='portLens'));
  assert.ok(s.components['navigation-light'].some(i=>s.faceMaterials[i]==='starboardLens'));
  assert.ok(housing.every(p=>p[2]>.45),'fixtures root on the sheer, not floating beside hull');
});

test('removable one/twin outboards mount behind the transom with cowl, leg, plate and real propeller',()=>{
  for(const n of [0,1,2]){
    const s=createMotorboat({outboards:n});
    assert.equal(s.outboards?.length,n);
    for(const part of ['outboard-cowling','outboard-clamp','outboard-shaft','outboard-gearcase','outboard-plate','outboard-prop'])
      assert.equal(Boolean(s.components[part]),n>0,`${n} ${part}`);
    if(n){
      const prop=vertices(s,'outboard-prop'),cowling=vertices(s,'outboard-cowling');
      assert.ok(prop.length>=30&&cowling.length>=80,'not a box or two flat blades');
      assert.ok(range(prop,2)[0]<-.2&&range(prop,2)[1]<.05,'prop underwater');
      assert.ok(range(cowling,2)[1]>.45,'cowl above transom');
      for(const m of s.outboards)assert.ok(m.x<-3&&Math.abs(m.y)<1.1,'attached to stern');
      if(n===2)assert.ok(s.outboards[0].y<-.25&&s.outboards[1].y>.25,'separated twin mounts');
    }
  }
  assert.throws(()=>createMotorboat({outboards:3}),RangeError);
  const lod=generateWatercraftLOD({type:'motorboat',outboards:2});
  for(const level of lod.levels)assert.ok(count(level.object,'outboard-cowling')>0&&count(level.object,'outboard-prop')>0,'motors survive every LOD');
});

test('wheelhouse craft reuse backed lamps and keep them through every LOD',()=>{
  for(const [type,factory] of [['motorboat',createMotorboat],['tourboat',createTourBoat],['tugboat',createTugboat]]){
    const s=factory();
    assert.ok(vertices(s,'navigation-light-housing').length>=48,`${type} housing`);
    assert.ok(s.components['navigation-light'].some(i=>s.faceMaterials[i]==='portLens'),`${type} red`);
    assert.ok(s.components['navigation-light'].some(i=>s.faceMaterials[i]==='starboardLens'),`${type} green`);
    assert.ok(vertices(s,'navigation-white-lens').length>=36,`${type} roof white lens`);
    for(const level of generateWatercraftLOD({type}).levels){
      assert.ok(count(level.object,'navigation-light-housing')>0,`${type} LOD housing`);
      assert.ok(count(level.object,'navigation-light')>0,`${type} LOD lens`);
      assert.ok(count(level.object,'navigation-white-lens')>0,`${type} LOD white lens`);
    }
  }
});
test('pontoon transom board supports the same removable one/twin outboard assemblies',()=>{
  for(const n of [0,1,2]){
    const s=createPontoon({outboards:n});
    assert.equal(s.outboards.length,n);
    assert.ok(vertices(s,'motor-board').length>0,'structural board, not hovering engines');
    for(const name of ['outboard-cowling','outboard-plate','outboard-prop'])
      assert.equal(Boolean(s.components[name]),n>0,`${name} for ${n}`);
  }
  for(const level of generateWatercraftLOD({type:'pontoon',outboards:2}).levels)
    assert.ok(count(level.object,'outboard-prop')>0,'twin fitting survives LOD');
});
test('boarding passage avoids each configured engine arrangement at walking height',()=>{
  for(const n of [0,1,2]){
    const g=toThreeWatercraft(createMotorboat({outboards:n})),ray=new THREE.Raycaster();
    const y=n===1?-.55:0;
    const obstacles=g.children.filter(m=>['transom','outboard-cowling','outboard-clamp','outboard-shaft'].includes(m.userData.component));
    for(const z of [.32,.48,.6]){
      ray.set(new THREE.Vector3(-4,z,-y),new THREE.Vector3(1,0,0));ray.far=1.4;
      assert.equal(ray.intersectObjects(obstacles).length,0,`engine count ${n}, passage ${y},${z}`);
    }
  }
});


test('jerry can has an actual open handle, cap and spout, not a red block',()=>{
  const s=createMotorboat();
  for(const part of ['fuel-can-shell','fuel-can-handle','fuel-can-cap']) assert.ok(vertices(s,part).length>12,part);
  const shell=vertices(s,'fuel-can-shell'),handle=vertices(s,'fuel-can-handle');
  assert.ok(range(shell,0)[1]-range(shell,0)[0]>.13&&range(shell,2)[1]-range(shell,2)[0]>.2);
  assert.ok(range(handle,2)[0]>range(shell,2)[1]-.1,'grip over shoulder');
});

test('pilothouse controls and driver seat are shaped and grounded without blocking the doorway',()=>{
  const s=createMotorboat(),seat=vertices(s,'cabin-seat'),dashboard=vertices(s,'dashboard-controls');
  assert.ok(s.components['cabin-seat'].length>45,'upholstered shaped pan and backed seat');
  assert.ok(s.components['cabin-seat'].some(i=>s.faceMaterials[i]==='upholstery'));
  assert.ok(dashboard.length>80,'multiple recessed dials and throttle, not a blank slab');
  assert.ok(range(seat,2)[0]<=.09+.01&&range(seat,2)[1]>.85,'seat anchored to sole and supports back');
  assert.ok(range(dashboard,2)[0]>.65&&range(dashboard,2)[1]<1.2,'controls at seated human reach');
});


test('bow deck is not coplanar with cap strips and aft side skin remains solid around a boarding opening',()=>{
  const s=createMotorboat(),g=toThreeWatercraft(s),ray=new THREE.Raycaster();
  const cap=vertices(s,'bulwark-cap');
  assert.ok(range(cap,0)[1]<=6*.29+.04,'cap ends where foredeck begins rather than overlaying it');
  const transom=g.children.filter(m=>m.userData.component==='transom');
  const hit=(y,z)=>{ray.set(new THREE.Vector3(-3.5,z,-y),new THREE.Vector3(1,0,0));ray.far=1;return ray.intersectObjects(transom).length>0;};
  assert.ok(hit(-.8,.42)&&hit(.8,.42),'side transom skin');
  assert.ok(!hit(-.55,.42),'port stern boarding gap');
  assert.ok(hit(0,-.14),'submerged transom stays closed');
  const floors=g.children.filter(m=>['deck','cabin-floor'].includes(m.userData.component));
  ray.set(new THREE.Vector3(.7,1.5,0),new THREE.Vector3(0,-1,0));ray.far=2;
  const floorHits=ray.intersectObjects(floors).filter(h=>Math.abs(h.point.y-.09)<.001);
  assert.equal(floorHits.length,1,'one walkable surface, not two coplanar flickering floors');
});
