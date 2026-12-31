// three.js objects: one watercraft (Group) assembled from the lofted hull plus seats, paddles/oars,
// life jackets, a cockpit coaming or seat pad, and (for the johnboat) an optional outboard motor.
import * as THREE from 'three';
import { resolveSpec, CATALOG } from './catalog.js';
import { buildHull, seatPosition, sectionAt } from './hull.js';
import { getHullMaterial } from './material.js';
import {
  buildCanoePaddle, buildKayakPaddle, buildOar, buildLifeJacket, buildThwart,
  buildCockpitCoaming, buildSeatPad, buildMotor,
} from './accessories.js';
import { driftOffset, paddleStrokeAngle, canoeStrokeAngle, oarStrokeAngle } from './behavior.js';
import { SCENE_CATALOG } from './scene-catalog.mjs';
import { createSmallCraftScene } from './small-craft-scene.mjs';
import { toThreeWatercraft, validateMarinePalette } from './three.mjs';
import {isYachtInteriorVisible} from './yacht.mjs';
import {isHouseboatInteriorVisible} from './houseboat.mjs';

const smallScenes=new Set(['canoe','kayak','rowboat','jonboat']);
const smallDefaults={canoe:[4.8,.9,.3],kayak:[3.6,.62,.18],rowboat:[4.2,1.4,.32],jonboat:[4,1.5,.25]};
const sceneType=value=>String(value??'canoe').toLowerCase().replace(/[\s_-]+/g,'');
function sceneFor(type,input,stations,level='near'){
  if(Object.hasOwn(SCENE_CATALOG,type)) {
    const spec=SCENE_CATALOG[type];
    if(['yacht','houseboat'].includes(type) && !['hidden','near','auto'].includes(input.interior??'hidden'))throw new RangeError('Unknown interior visibility');
    const mode=input.interior??(input.inside===true?'auto':'hidden');
    const visible=['yacht','houseboat'].includes(type)&&level==='near'&&(mode==='near'||mode==='auto');
    return spec.factory({...input,interior:['yacht','houseboat'].includes(type)?(visible?'near':'hidden'):input.interior,length:input.length??spec.length,beam:input.beam??input.beamMax??spec.beam,draft:input.draft??input.depth??spec.draft,stations});
  }
  if(smallScenes.has(type)){
    const defaults=smallDefaults[type];
    return createSmallCraftScene(type,{length:input.length??defaults[0],beam:input.beam??input.beamMax??defaults[1],draft:input.draft??input.depth??defaults[2],stations});
  }
  return null;
}
function sceneGroup(type,input,stations,level='near') {
  const scene=sceneFor(type,input,stations,level);
  if(!scene)return null;
  // Preserve identity-bearing fittings at distance, but leave stitching and tiny rails out.
  if(level!=='near'){
    const omit=level==='far'?/(?:seam|frame|rail|oarlock|instrument|dashboard|grip|rigging|rope|coaming|gunwale|seat-armrest|fairlead|fender-hanger)/:/(?:seam|roof-seam|oarlock|gunwale)/;
    scene.components=Object.fromEntries(Object.entries(scene.components).filter(([name])=>!omit.test(name)));
  }
  const group=toThreeWatercraft(scene,{palette:input.palette??'classic'});
  if(type==='yacht' && scene.interiorComponents.some(name=>scene.components[name]?.length)){
    const room=new THREE.Group();room.name='below-deck-interior';
    for(const m of [...group.children])if(scene.interiorComponents.includes(m.userData.component))room.add(m);
    group.add(room);
    room.visible=input.inside===true||input.interior==='near'&&input.cameraPosition==null||isYachtInteriorVisible(input.cameraPosition,{length:input.length??SCENE_CATALOG.yacht.length});
  }
  if(type==='houseboat' && scene.interiorComponents.some(name=>scene.components[name]?.length)){
    const room=new THREE.Group();room.name='houseboat-room';
    for(const m of [...group.children])if(scene.interiorComponents.includes(m.userData.component))room.add(m);
    group.add(room);
    room.visible=input.inside===true||input.interior==='near'&&input.cameraPosition==null||isHouseboatInteriorVisible(input.cameraPosition,{length:input.length??SCENE_CATALOG.houseboat.length});
  }
  group.name=`watercraft:${type}:${level}`;
  group.userData.spec={type,length:input.length??SCENE_CATALOG[type]?.length??smallDefaults[type]?.[0],seed:Number.isFinite(input.seed)?input.seed>>>0:1,palette:input.palette??'classic'};
  group.animate=(t,{drift=true}={})=>{
    if(drift){const d=driftOffset(t,group.userData.spec.seed);group.position.set(d.x,d.y,d.z);group.rotation.set(d.rotX,d.rotY,d.rotZ);}
  };
  return group;
}

/** Toggle optional furnishings without rebuilding shell or stairs. Pass yacht-local Three coordinates. */
export function updateYachtInteriorVisibility(group,cameraPosition,{inside=false}={}){
  const room=group?.getObjectByName?.('below-deck-interior');
  if(!room||group.userData.spec?.type!=='yacht')return false;
  room.visible=isYachtInteriorVisible(cameraPosition,{length:group.userData.spec.length,inside});
  return room.visible;
}

/** Toggle single-level furnishings using houseboat-local Three coordinates. */
export function updateHouseboatInteriorVisibility(group,cameraPosition,{inside=false}={}){
  const room=group?.getObjectByName?.('houseboat-room');
  if(!room||group.userData.spec?.type!=='houseboat')return false;
  room.visible=isHouseboatInteriorVisible(cameraPosition,{length:group.userData.spec.length,inside});
  return room.visible;
}

/** Appearance-complete scene for every workbench type; legacy builder stays compatible. */
export function generateDetailedWatercraft(input={}) {
  validateMarinePalette(input.palette??'classic');
  const type=sceneType(input.type);
  if(!Object.hasOwn(SCENE_CATALOG,type)&&!smallScenes.has(type))throw new RangeError('Unknown detailed watercraft type');
  return sceneGroup(type,input,Math.max(12,input.stations??SCENE_CATALOG[type]?.stations??{canoe:12,kayak:16,rowboat:12,jonboat:12}[type]));
}

export function toHullGeometry(hullData) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(hullData.position, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(hullData.uv, 2));
  g.setIndex(new THREE.BufferAttribute(hullData.index, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

function addPaddleFor(spec, group, seatX, halfBeam) {
  let paddle;
  if (spec.paddleType === 'kayak') paddle = buildKayakPaddle();
  else if (spec.paddleType === 'canoe') paddle = buildCanoePaddle();
  else return null;
  paddle.position.set(seatX, spec.depth * 0.55, 0);
  paddle.rotation.x = Math.PI / 2.1;
  paddle.userData.seatX = seatX;
  group.add(paddle);
  return paddle;
}

function addOarsFor(spec, group, seatX, halfBeam) {
  const oars = [];
  for (const side of [-1, 1]) {
    const oar = buildOar();
    oar.position.set(seatX, spec.depth * 0.75, side * (halfBeam + 0.05));
    oar.rotation.y = side > 0 ? -0.5 : 0.5;
    oar.userData.side = side;
    group.add(oar);
    oars.push(oar);
  }
  return oars;
}

/**
 * Build one watercraft. Returns a THREE.Group with:
 *   group.userData.spec        -- the resolved spec used to build it
 *   group.userData.hullData    -- raw loft data (centreline, rows/cols) for placement elsewhere
 *   group.userData.paddles/oars/lifeJackets -- arrays of attached accessory groups, for animation
 *   group.animate(t)           -- advances drift + stroke animation hooks to time t (seconds)
 */
export function generateWatercraft(input = {}) {
  validateMarinePalette(input.palette??'classic');
  const type=sceneType(input.type);
  if(Object.hasOwn(SCENE_CATALOG,type)||type==='kayak'||type==='jonboat')
    return sceneGroup(type,input,Math.max(12,input.stations??SCENE_CATALOG[type]?.stations??16));
  const spec = resolveSpec(input);
  const hullData = buildHull(spec);
  const hullMesh = new THREE.Mesh(toHullGeometry(hullData), getHullMaterial(spec.hullColor));
  hullMesh.castShadow = true; hullMesh.receiveShadow = true;
  hullMesh.name = 'hull';

  const group = new THREE.Group();
  group.name = `watercraft:${spec.type}`;
  group.add(hullMesh);

  const paddles = [];
  const oars = [];
  const lifeJackets = [];

  const seatSlots = spec.seats || [];
  for (const slot of seatSlots) {
    const x = seatPosition(spec, slot);
    const { keelY, halfBeam } = sectionAt(hullData, x, spec);
    if (!spec.sitOnTop && !spec.cockpit) {
      const thwart = buildThwart(halfBeam, spec.deckColor);
      thwart.position.set(x, keelY + spec.depth * 0.78, 0);
      group.add(thwart);
    }
    if (spec.lifeJackets) {
      const vest = buildLifeJacket({ color: [0xff6a00, 0xffcc00, 0xff3b30][seatSlots.indexOf(slot) % 3] });
      vest.position.set(x, keelY + spec.depth * 1.05, 0);
      vest.rotation.y = Math.PI / 2;
      group.add(vest);
      lifeJackets.push(vest);
    }
    if (spec.paddles && spec.paddleType !== 'oar') {
      const p = addPaddleFor(spec, group, x, halfBeam);
      if (p) paddles.push(p);
    } else if (spec.paddles && spec.paddleType === 'oar' && slot === seatSlots[Math.floor(seatSlots.length / 2)]) {
      oars.push(...addOarsFor(spec, group, x, halfBeam));
    }
  }

  if (spec.cockpit) {
    const { keelY, halfBeam } = sectionAt(hullData, seatPosition(spec, 'center'), spec);
    const coaming = buildCockpitCoaming(halfBeam * 0.82, halfBeam * 0.62);
    coaming.position.set(seatPosition(spec, 'center'), keelY + spec.depth * 0.98, 0);
    group.add(coaming);
  }
  if (spec.sitOnTop) {
    const { keelY, halfBeam } = sectionAt(hullData, seatPosition(spec, 'center'), spec);
    const pad = buildSeatPad(halfBeam * 1.1);
    pad.position.set(seatPosition(spec, 'center'), keelY + spec.depth + 0.02, 0);
    group.add(pad);
  }
  if (spec.hasMotor) {
    const { keelY, halfBeam } = sectionAt(hullData, spec.length / 2 - 0.02, spec);
    const motor = buildMotor();
    motor.position.set(spec.length / 2 - 0.02, keelY + spec.depth * 0.85, 0);
    group.add(motor);
  }

  group.userData.spec = spec;
  group.userData.hullData = hullData;
  group.userData.paddles = paddles;
  group.userData.oars = oars;
  group.userData.lifeJackets = lifeJackets;
  group.userData.basePosition = { x: 0, y: 0, z: 0 };

  group.animate = (t, { drift = true, stroke = true } = {}) => {
    if (drift) {
      const d = driftOffset(t, spec.seed);
      group.position.set(d.x, d.y, d.z);
      group.rotation.set(d.rotX, d.rotY, d.rotZ);
    }
    if (stroke) {
      if (spec.paddleType === 'kayak') {
        const s = paddleStrokeAngle(t);
        for (const p of paddles) p.rotation.z = s.spin;
      } else if (spec.paddleType === 'canoe') {
        const s = canoeStrokeAngle(t);
        for (const p of paddles) p.rotation.x = Math.PI / 2.1 + s.lean * 0.3;
      } else if (spec.paddleType === 'oar') {
        const s = oarStrokeAngle(t);
        for (const o of oars) o.rotation.z = s.angle * o.userData.side;
      }
    }
  };
  return group;
}

/** Three recognizable scene levels. Coarse levels retain each craft's characteristic fittings. */
export function generateWatercraftLOD(input = {}) {
  validateMarinePalette(input.palette??'classic');
  const type=sceneType(input.type);
  const lod = new THREE.LOD();
  let near,mid,far;
  if(Object.hasOwn(SCENE_CATALOG,type)||smallScenes.has(type)){
    const stations=Math.max(12,input.stations??SCENE_CATALOG[type]?.stations??{canoe:12,kayak:16,rowboat:12,jonboat:12}[type]);
    near=sceneGroup(type,input,stations);
    mid=sceneGroup(type,input,Math.max(10,Math.floor(stations*.68)),'mid');
    far=sceneGroup(type,input,8,'far');
  } else {
    // Historical five-key catalog remains available, without a box impostor at distance.
    resolveSpec(input);
    near=generateWatercraft({...input,segmentsLength:28});
    mid=generateWatercraft({...input,segmentsLength:14});
    far=generateWatercraft({...input,segmentsLength:8});
  }
  lod.addLevel(near, 0);
  lod.addLevel(mid, 15);
  lod.addLevel(far, 45);
  lod.userData.spec = near.userData.spec;
  return lod;
}

/** Many craft placed from an array of {type, x, z, ry, seed}, merged where possible is overkill for
 * small counts -- this just returns a Group of individually generated craft (cheap enough: a
 * dozen-boat marina or river scene is nowhere near buildings-repo's tens-of-thousands scale). */
export function createWatercraftBatch(placements = []) {
  const group = new THREE.Group();
  group.name = 'watercraft-batch';
  for (const p of placements) {
    const craft = generateWatercraft(p);
    craft.position.set(p.x || 0, p.y || 0, p.z || 0);
    craft.rotation.y = p.ry || 0;
    craft.userData.placement = p;
    group.add(craft);
  }
  return group;
}
