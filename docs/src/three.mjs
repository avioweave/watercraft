import * as THREE from 'three';
import { createMarineMaps } from './textures.mjs';

export const MARINE_PALETTES=Object.freeze({
  classic:Object.freeze({gelcoat:'#ffffff',deck:'#ffffff',upholstery:'#ffffff'}),
  harbor:Object.freeze({gelcoat:'#a7d2df',deck:'#d4e1dc',upholstery:'#b8d2db'}),
  sunset:Object.freeze({gelcoat:'#ffcf9e',deck:'#f4dfc0',upholstery:'#edc3a8'}),
});
export function validateMarinePalette(name='classic') {
  if(!Object.hasOwn(MARINE_PALETTES,name))throw new RangeError('Unknown marine palette');
  return name;
}

/** Convert the dependency-free scene to actual Three.js meshes. Source +Z maps to Three +Y. */
export function toThreeWatercraft(scene,{palette='classic'}={}) {
  validateMarinePalette(palette);
  if(!scene?.vertices||!scene?.triangles||!scene?.components||!scene?.materials||scene.triangles.length!==scene.faceMaterials?.length) throw new RangeError('Invalid watercraft scene');
  const group=new THREE.Group();
  group.name='watercraft';
  const materialCache=new Map();
  for(const [name,faceIndices] of Object.entries(scene.components)) {
    const batches=new Map();
    const uvs=new Map();
    for(const i of faceIndices) {
      const tri=scene.triangles[i],key=scene.faceMaterials[i],desc=scene.materials[key];
      if(!tri||tri.length!==3||!desc||!tri.every(index=>Number.isInteger(index)&&scene.vertices[index]?.length===3&&scene.vertices[index].every(Number.isFinite))) throw new RangeError('Invalid watercraft face');
      const arr=batches.get(key)??[],uv=uvs.get(key)??[];
      for(const index of tri) {
        const [x,y,z]=scene.vertices[index];
        arr.push(x,z,-y);
        uv.push(x*(key==='deck'?.35:.8), (key==='gelcoat'||key==='workPaint'?z:y)*1.5);
      }
      batches.set(key,arr);uvs.set(key,uv);
    }
    let first=true;
    for(const [key,positions] of [...batches].sort(([a],[b])=> (a==='upholstery'?-1:0)-(b==='upholstery'?-1:0))) {
      const desc=scene.materials[key];
      let material=materialCache.get(key);
      if(!material) {
        const maps=createMarineMaps(key);
        material=new THREE.MeshStandardMaterial({color:maps?MARINE_PALETTES[palette][key]??'#ffffff':desc.color,roughness:desc.roughness,metalness:key==='metal'?.67:.03,emissive:desc.emissive??'#000000',emissiveIntensity:desc.emissiveIntensity??0,opacity:desc.opacity??1,transparent:(desc.opacity??1)<1,side:THREE.DoubleSide,depthWrite:(desc.opacity??1)>=1,...maps});
        material.name=key;
        material.userData.finish=desc.finish;
        materialCache.set(key,material);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs.get(key),2));
      geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=first?name:`${name}:${key}`;
      mesh.userData.component=name;
      group.add(mesh);
      first=false;
    }
  }
  group.userData.sourceScene=scene;
  return group;
}
