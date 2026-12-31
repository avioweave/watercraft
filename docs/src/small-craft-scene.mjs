import {createCanoeHull} from './canoe.mjs';
import {createKayakHull} from './kayak.mjs';
import {createRowboatHull} from './rowboat.mjs';
import {createJonboatHull} from './jonboat.mjs';
import {createScene,marineMaterials} from './scene.mjs';

const factories={canoe:createCanoeHull,kayak:createKayakHull,rowboat:createRowboatHull,jonboat:createJonboatHull};
/** Add fitted inner shells and furniture without changing the dependency-free legacy hull API. */
export function createSmallCraftScene(type,options={}) {
  if(!Object.hasOwn(factories,type)) throw new RangeError('Unknown small craft');
  const raw=factories[type](options);
  const {scene,face,quad,box,tube}=createScene({
    ...marineMaterials,
    liner:{color:'#d0d6d0',roughness:.78,finish:'opaque molded inner liner'},
  });
  const length=options.length??{canoe:4.8,kayak:3.6,rowboat:4.2,jonboat:4}[type];
  const beam=options.beam??{canoe:.9,kayak:.62,rowboat:1.4,jonboat:1.5}[type];
  const draft=options.draft??{canoe:.3,kayak:.18,rowboat:.32,jonboat:.25}[type];
  const hullFaces=type==='kayak'?createCanoeHull({length,beam,draft,stations:options.stations??16}).triangles.length:raw.triangles.length;
  scene.vertices.push(...raw.vertices.map(p=>[...p]));
  raw.triangles.forEach((tri,i)=>{
    scene.triangles.push([...tri]);
    scene.faceMaterials.push(i>=hullFaces?'gelcoat':tri.some(j=>raw.vertices[j][2]<-draft*.6)?'bottom':'gelcoat');
    (scene.components[i<hullFaces?'hull':'deck-cover']??=[]).push(i);
  });
  // The interior lies inside the exterior shell: bottom paint never faces the rider.
  const inset=p=>[p[0]*.998,p[1]*.94,p[2]+Math.max(.024,draft*.1)];
  for(let i=0;i<hullFaces;i++) face(raw.triangles[i].map(j=>inset(raw.vertices[j])),'liner','liner');
  scene.gunwales=raw.gunwales;
  const seatHeight=type==='kayak'?-.025:type==='jonboat'?.018:.025;
  const floorZ=-draft*.38;
  const span=type==='kayak'?length*.15:length*.33;
  const floorBeam=type==='kayak'?beam*.19:beam*.26;
  quad([-span,-floorBeam,floorZ],[span,-floorBeam,floorZ],[span,floorBeam,floorZ],[-span,floorBeam,floorZ],'deck','floor');
  if(type==='kayak') {
    box([-.24,-beam*.17,seatHeight-.055],[.24,beam*.17,seatHeight],'upholstery','seat');
    for(const side of [-1,1]) {
      const edge=raw.cockpit[side<0?'port':'starboard'];
      for(let i=1;i<edge.length;i++) tube(raw.vertices[edge[i-1]],raw.vertices[edge[i]],.018,'shadow','coaming');
    }
  } else {
    for(const x of (type==='canoe'?[-length*.21,length*.21]:[-length*.17,length*.17])) {
      const width=type==='canoe'?beam*.36:beam*.39;
      box([x-.065,-width,seatHeight-.045],[x+.065,width,seatHeight],'deck','seat');
      if(type==='rowboat') for(const side of [-1,1]) tube([x,side*width,seatHeight],[x,side*width*1.12,seatHeight+.055],.012,'metal','oarlock');
    }
  }
  // Rolled rim separates the open top from the inner shell without closing it.
  for(const key of ['port','starboard']) {
    const edge=raw.gunwales[key];
    for(let i=1;i<edge.length;i++) {
      const a=raw.vertices[edge[i-1]],b=raw.vertices[edge[i]];
      if(Math.hypot(...a.map((v,j)=>v-b[j]))>1e-6) tube(a,b,.018,'gelcoat','gunwale');
    }
  }
  return scene;
}
