import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWatercraftLOD,SCENE_CATALOG} from '../src/index.js';

const small=['canoe','kayak','rowboat','jonboat'];
const types=[...small,...Object.keys(SCENE_CATALOG)];
const p=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)];
const key=v=>v.map(n=>Math.round(n*1e5)).join(',');
test('walkable deck surfaces face upward rather than relying on DoubleSide',()=>{
  const probes={motorboat:['deck',-1],speedboat:['cockpit-sole',-1],pontoon:['deck',0],jetski:['boarding-platform',-1.48],sailboat:['cockpit',-.4],tourboat:['passenger-deck',0],tugboat:['aft-deck',-2],yacht:['cockpit-deck',-3],trawler:['work-deck',-3],houseboat:['cabin-floor',0],canoe:['floor',0],kayak:['floor',0],rowboat:['floor',0],jonboat:['floor',0]};
  const bad=[];
  for(const type of types)for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries()){
    const [component,x]=probes[type],ray=new THREE.Raycaster(new THREE.Vector3(x,6,0),new THREE.Vector3(0,-1,0));ray.far=10;
    const hit=ray.intersectObjects(g.children.filter(m=>m.userData.component===component))[0];
    if(!hit || hit.face.normal.y<=.1)bad.push(`${type}:${level}:${component}`);
  }
  assert.deepEqual(bad,[]);
});
test('pilothouse outer skins face outward from both beam directions at every LOD',()=>{
  const specs={motorboat:{part:'cabin',x:1.1,z:.3,beam:2.2},tourboat:{part:'wheelhouse',x:3.3,z:.55,beam:3.2},tugboat:{part:'wheelhouse',x:1.5,z:.7,beam:3.5}};
  const bad=[];
  for(const [type,{part,x,z,beam}] of Object.entries(specs))for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries())for(const side of [-1,1]){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,z,-side*beam),new THREE.Vector3(0,0,side));ray.far=beam;
    const hit=ray.intersectObjects(g.children.filter(m=>m.userData.component===part))[0];
    if(!hit || hit.face.normal.dot(ray.ray.direction)>=0)bad.push(`${type}:${level}:${side}`);
  }
  assert.deepEqual(bad,[]);
});
test('glazed side panels face out on both sides in all LODs',()=>{
  const specs={motorboat:{part:'windshield',x:1.1,z:1.1,beam:2.2},tourboat:{part:'windows',x:3.3,z:1.3,beam:3.2},tugboat:{part:'cabin-glass',x:1.5,z:1.5,beam:3.5}};
  const bad=[];
  for(const [type,{part,x,z,beam}] of Object.entries(specs))for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries())for(const side of [-1,1]){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,z,-side*beam),new THREE.Vector3(0,0,side));ray.far=beam;
    const hit=ray.intersectObjects(g.children.filter(m=>m.userData.component===part))[0];
    if(!hit || hit.face.normal.dot(ray.ray.direction)>=0)bad.push(`${type}:${level}:${side}`);
  }
  assert.deepEqual(bad,[]);
});
test('visible port and starboard hull normals face the exterior in every LOD',()=>{
  const defaultBeam={canoe:.9,kayak:.62,rowboat:1.4,jonboat:1.5};
  const defaultDraft={canoe:.3,kayak:.18,rowboat:.32,jonboat:.25};
  const reversed=[];
  for(const type of types){
    const beam=defaultBeam[type]??SCENE_CATALOG[type].beam,draft=defaultDraft[type]??SCENE_CATALOG[type].draft;
    for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries())for(const side of [-1,1]){
      const part=type==='pontoon'?(side<0?'port-float':'starboard-float'):'hull';
      const hull=g.children.filter(m=>m.userData.component===part);
      const ray=new THREE.Raycaster(new THREE.Vector3(0,-draft*.25,-side*beam),new THREE.Vector3(0,0,side));ray.far=beam;
      const hit=ray.intersectObjects(hull)[0];
      if(!hit || hit.face.normal.dot(ray.ray.direction)>=0)reversed.push(`${type}:${level}:${side}`);
    }
  }
  assert.deepEqual(reversed,[]);
});
const area2=poly=>poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-b[0]*a[1];},0);
function overlap2(a,b){
  let poly=a,sign=Math.sign(area2(b));
  for(let i=0;i<3;i++){
    const u=b[i],v=b[(i+1)%3],old=poly;poly=[];
    const d=q=>sign*((v[0]-u[0])*(q[1]-u[1])-(v[1]-u[1])*(q[0]-u[0]));
    for(let j=0;j<old.length;j++){
      const p=old[j],q=old[(j+1)%old.length],dp=d(p),dq=d(q);
      if(dp>=-1e-8)poly.push(p);
      if((dp<0&&dq>0)||(dp>0&&dq<0)){const t=dp/(dp-dq);poly.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}
    }
    if(poly.length<3)return 0;
  }
  return Math.abs(area2(poly))/2;
}

test('horizontal walking skins do not overlap at near-coincident heights across any LOD',()=>{
  const bad=[];
  const walking=new Set(['deck','cockpit-sole','swim-step','passenger-deck','cabin-floor','aft-deck','bow-deck','foredeck','boarding-step','cockpit','cockpit-deck','house-floor','lower-sole','companion-stair']);
  for(const type of types)for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries()){
    const faces=[];
    for(const m of g.children){
      if(m.material.transparent||!walking.has(m.userData.component))continue;
      const a=m.geometry.attributes.position;
      for(let i=0;i<a.count;i+=3){
        const v=[p(a,i),p(a,i+1),p(a,i+2)];
        if(Math.max(...v.map(q=>q[1]))-Math.min(...v.map(q=>q[1]))>.0001)continue;
        const polygon=v.map(q=>[q[0],q[2]]),area=Math.abs(area2(polygon))/2;
        if(area<.004)continue;
        faces.push({z:v[0][1],poly:polygon,part:m.userData.component,box:[Math.min(...polygon.map(q=>q[0])),Math.max(...polygon.map(q=>q[0])),Math.min(...polygon.map(q=>q[1])),Math.max(...polygon.map(q=>q[1]))]});
      }
    }
    for(let i=0;i<faces.length;i++)for(let j=i+1;j<faces.length;j++){
      const a=faces[i],b=faces[j];
      if(Math.abs(a.z-b.z)>.004||a.box[1]<=b.box[0]||b.box[1]<=a.box[0]||a.box[3]<=b.box[2]||b.box[3]<=a.box[2])continue;
      if(overlap2(a.poly,b.poly)>.003)bad.push(`${type}:${level}:${a.part}/${b.part}`);
    }
  }
  assert.deepEqual([...new Set(bad)],[]);
});

test('every displayed LOD has no coincident opaque triangle pair between exterior components',()=>{
  const duplicates=[];
  for(const type of types){
    for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries()){
      const seen=new Map();
      for(const mesh of g.children){
        if(mesh.material.transparent)continue;
        const a=mesh.geometry.attributes.position;
        for(let i=0;i<a.count;i+=3){
          const verts=[p(a,i),p(a,i+1),p(a,i+2)];
          const edge1=new THREE.Vector3(...verts[1]).sub(new THREE.Vector3(...verts[0]));
          const edge2=new THREE.Vector3(...verts[2]).sub(new THREE.Vector3(...verts[0]));
          if(edge1.cross(edge2).length()<1e-7)continue;
          const tri=verts.map(key).sort().join('|'),other=seen.get(tri);
          if(other && other!==mesh.userData.component)duplicates.push(`${type}:${level}:${other}/${mesh.userData.component}`);
          seen.set(tri,mesh.userData.component);
        }
      }
    }
  }
  assert.deepEqual([...new Set(duplicates)],[]);
});

test('submerged end caps on blunt hulls face outward at each LOD',()=>{
  const blunt=['motorboat','speedboat','sailboat','tourboat','tugboat','yacht'];
  const bad=[];
  for(const type of blunt)for(const [level,{object:g}] of generateWatercraftLOD({type}).levels.entries()){
    for(const mesh of g.children.filter(m=>['bow-cap','stem','transom'].includes(m.userData.component))){
      const end=mesh.userData.component==='transom'?-1:1;
      const a=mesh.geometry.attributes.position;
      for(let i=0;i<a.count;i+=3){
        const v=[p(a,i),p(a,i+1),p(a,i+2)];
        if(Math.max(...v.map(q=>q[0]))-Math.min(...v.map(q=>q[0]))>1e-5)continue;
        const normal=new THREE.Vector3(...v[1]).sub(new THREE.Vector3(...v[0])).cross(new THREE.Vector3(...v[2]).sub(new THREE.Vector3(...v[0])));
        if(normal.length()>1e-7 && normal.x*end < -1e-7)bad.push(`${type}:${level}:${mesh.userData.component}`);
      }
    }
  }
  assert.deepEqual([...new Set(bad)],[]);
});
