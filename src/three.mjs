import * as THREE from 'three';
import { createMarineMaps } from './textures.mjs';

/** Convert the dependency-free scene to actual Three.js meshes. Source +Z maps to Three +Y. */
export function toThreeWatercraft(scene) {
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
        material=new THREE.MeshStandardMaterial({color:maps?'#ffffff':desc.color,roughness:desc.roughness,metalness:key==='metal'?.67:.03,opacity:desc.opacity??1,transparent:(desc.opacity??1)<1,side:THREE.DoubleSide,depthWrite:(desc.opacity??1)>=1,...maps});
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
