import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createSmallCraftScene } from './src/small-craft-scene.mjs';
import { SCENE_CATALOG } from './src/scene-catalog.mjs';
import { toThreeWatercraft, MARINE_PALETTES } from './src/three.mjs';
import { updateYachtInteriorVisibility, updateHouseboatInteriorVisibility } from './src/mesh.js';
import { previewWaterHeight } from './src/preview-water.mjs';

const $ = selector => document.querySelector(selector);
const query=new URLSearchParams(location.search);
const lighting=query.get('lighting')==='night'?'night':'day';
const motors=['0','1','2'].includes(query.get('motors'))?Number(query.get('motors')):1;
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.55;
const scene=new THREE.Scene();
scene.background=new THREE.Color(lighting==='night'?'#071724':'#123c50');
scene.add(new THREE.HemisphereLight(0xd9f1ff,0x456b79,lighting==='night'?.22:2.2));
const sun=new THREE.DirectionalLight(0xffe6bd,lighting==='night'?.1:3.1);
sun.position.set(-3,9,6);scene.add(sun);
const fill=new THREE.DirectionalLight(0x9ddfff,lighting==='night'?.35:1.7);
fill.position.set(5,4,-4);scene.add(fill);
const water=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x174659,roughness:.32,metalness:.2,transparent:true,opacity:.38,side:THREE.DoubleSide}));
water.rotation.x=-Math.PI/2;water.position.y=-.02;scene.add(water);
const camera=new THREE.PerspectiveCamera(35,1,.05,250);
camera.position.set(7,5.5,8);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true;controls.dampingFactor=.07;controls.autoRotate=true;controls.autoRotateSpeed=.9;
controls.target.set(0,.5,0);controls.update();
let current;
const palette=Object.hasOwn(MARINE_PALETTES,query.get('palette'))?query.get('palette'):'classic';
let view=['quarter','side','detail','entry','aft','deck','cabin'].includes(query.get('view'))?query.get('view'):'quarter';
let craft='motorboat';
const presets={
  canoe:{factory:o=>createSmallCraftScene('canoe',o),length:4.8,beam:.9,draft:.3,stations:12,title:'A canoe, shaped in code.',description:'Open fitted liner, two thwarts and a dry floor.',note:'Visual hull, not paddling or buoyancy simulation.'},
  kayak:{factory:o=>createSmallCraftScene('kayak',o),length:3.6,beam:.62,draft:.18,stations:16,title:'A kayak, with room to paddle.',description:'A closed deck around an open coamed cockpit and fitted seat.',note:'Visual geometry, not water physics.'},
  rowboat:{factory:o=>createSmallCraftScene('rowboat',o),length:4.2,beam:1.4,draft:.32,stations:12,title:'A rowboat, broad and open.',description:'Raised hull sides, dry liner, floor and two rowing seats.',note:'Seats and hull are visual geometry; no rowing forces.'},
  jonboat:{factory:o=>createSmallCraftScene('jonboat',o),length:4,beam:1.5,draft:.25,stations:10,title:'A jonboat, flat and practical.',description:'Shallow open hull with fitted liner, floor and bench seats.',note:'Not a loading or flotation simulation.'},
  motorboat:{...SCENE_CATALOG.motorboat,title:'A motorboat with a pilothouse.',description:'Sculpted chine hull, deck, upholstered seating, helm, integrated cabin glazing and roof, rails and propulsion detail.',note:'Real Three.js geometry and lit materials; stylized, with no propulsion or buoyancy simulation.'},
  speedboat:{...SCENE_CATALOG.speedboat,title:'A low, open speedboat.',description:'A hard-chine planing V carries a closed foredeck, fitted cockpit, curved framed windscreen, bucket seats, aft bench, grab rails and sterndrive.',note:'Textured WebGL asset; planing and propulsion are not physically simulated.'},
  pontoon:{...SCENE_CATALOG.pontoon,title:'A pontoon on twin floats.',description:'Two tapered flotation tubes support an open deck, upholstered lounge and side seating, rails, helm, bimini canopy and aft outboard.',note:'Visual buoyancy tubes and equipment; no load or stability simulation.'},
  jetski:{...SCENE_CATALOG.jetski,title:'A jet ski built for one or two.',description:'Closed bow, recessed footwells, padded saddle, handlebars and jet nozzle.',note:'Stylized personal watercraft, not a wake simulation.'},
  sailboat:{...SCENE_CATALOG.sailboat,title:'A sailboat with a working silhouette.',description:'A cockpit, fin keel, mast, boom, mainsail, jib and rigging.',note:'Sails do not trim or generate force.'},
  tourboat:{...SCENE_CATALOG.tourboat,title:'A covered sightseeing launch.',description:'A broad displacement hull with eight deck seats, forward glazed wheelhouse, arched shade, boarding gangway, rails and navigation lights.',note:'Detailed visual model; passenger loading, navigation and propulsion are not simulated.'},
  tugboat:{...SCENE_CATALOG.tugboat,title:'A harbor tug built to pull.',description:'A deep workboat hull carries a high wheelhouse, rubber fenders, towing winch and hawser, bitts, stack, rails and navigation lights.',note:'Tow gear and work surfaces are visual geometry; no thrust, towing or stability simulation.'},
  yacht:{...SCENE_CATALOG.yacht,title:'A motor yacht with a lower cabin.',description:'A fourteen-metre hull with aft boarding, pilothouse, open companionway and seven steps down to an optionally furnished berth and galley.',note:'Inspection water is non-physical and drawn below the keel to keep the cabin dry; no certification, collision, buoyancy or driveable physics.'},
  trawler:{...SCENE_CATALOG.trawler,title:'A stern fishing trawler.',description:'A nineteen-metre displacement hull with open work deck, paired trawl gallows, net drum and warps, a walk-in wheelhouse and helm.',note:'Stowed fishing gear and lights are illustrative; no towing, catch, stability or navigation-compliance simulation.'},
  houseboat:{...SCENE_CATALOG.houseboat,title:'A small home afloat.',description:'A ten-metre shallow-draft houseboat with an open aft boarding deck, connected single-level cabin, panoramic windows, helm, berth and galley.',note:'Illustrative visual geometry; no collision, driveable physics, buoyancy or navigation-compliance claim.'},
};
const sliders=['length','beam','draft'].map(id=>$('#'+id));
function updateRoom(){
  if(craft==='yacht'&&current)updateYachtInteriorVisibility(current,current.worldToLocal(camera.position.clone()),{inside:query.get('inside')==='1'});
  if(craft==='houseboat'&&current)updateHouseboatInteriorVisibility(current,current.worldToLocal(camera.position.clone()),{inside:query.get('inside')==='1'});
}
function setView(next){
  view=next;
  const bounds=new THREE.Box3().setFromObject(current);
  const center=bounds.getCenter(new THREE.Vector3());
  const size=bounds.getSize(new THREE.Vector3());
  const distance=Math.max(4.5,Math.max(size.x,size.y,size.z)*1.85);
  const direction=(view==='cabin'&&craft==='houseboat'?new THREE.Vector3(-1,.05,0):view==='cabin'&&craft==='yacht'?new THREE.Vector3(-1,.42,0):view==='aft'?new THREE.Vector3(-1,.2,.3):view==='deck'&&craft==='yacht'?new THREE.Vector3(.3,1,.3):view==='deck'&&craft==='trawler'?new THREE.Vector3(-1,.8,.5):view==='deck'?new THREE.Vector3(-1,.25,.25):view==='entry'?craft==='pontoon'?new THREE.Vector3(0,.12,-1):new THREE.Vector3(-1,.12,0):view==='side'?new THREE.Vector3(.04,.28,1):craft==='tugboat'&&view==='detail'?new THREE.Vector3(.58,.45,-.67):new THREE.Vector3(.58,.45,.67)).normalize();
  const target=view==='cabin'&&craft==='houseboat'?new THREE.Vector3(0,1.75,0):view==='cabin'&&craft==='yacht'?new THREE.Vector3(4.8,.20,0):view==='deck'?craft==='yacht'?new THREE.Vector3(2.9,.3,0):craft==='trawler'?new THREE.Vector3(-4,.65,0):craft==='houseboat'?new THREE.Vector3(-3.9,.8,0):new THREE.Vector3(.5,.65,0):view==='entry'?new THREE.Vector3(craft==='yacht'?-1.4:craft==='houseboat'?-3.4:craft==='trawler'?-1:craft==='tourboat'?Number($('#length').value)*.21:craft==='tugboat'?Number($('#length').value)*.05:0,craft==='pontoon'?.35:1.1,0):view==='detail'?(craft==='motorboat'?new THREE.Vector3(.45,.65,0):craft==='trawler'?new THREE.Vector3(-size.x*.28,1.2,0):craft==='tugboat'?new THREE.Vector3(-size.x*.25,.8,0):center):center;
  controls.target.copy(target);
  const reviewDistance=view==='cabin'&&craft==='houseboat'?2.0:view==='cabin'&&craft==='yacht'?2.5:view==='entry'?2.4:view==='deck'?craft==='yacht'?3.3:craft==='houseboat'?4.5:craft==='trawler'?8:3.8:view==='aft'?Math.max(4.5,distance*.55):view==='detail'?Math.max(3.3,distance*(craft==='tugboat'?.35:.46)):distance;
  camera.position.copy(target).addScaledVector(direction,reviewDistance);
  controls.autoRotate=view==='quarter';
  $('#spin-state').textContent=controls.autoRotate?'ON':'OFF';
  $('#spin').innerHTML=controls.autoRotate?'Pause rotation <span>Ⅱ</span>':'Resume rotation <span>↻</span>';
  for(const button of document.querySelectorAll('[data-view]')){const active=button.dataset.view===view;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  controls.update();
  updateRoom();
}
function rebuild(){
  const [length,beam,draft]=sliders.map(input=>Number(input.value));
  water.position.y=previewWaterHeight(craft,draft);
  const id=query.get('id');
  const raw=presets[craft].factory({length,beam,draft,stations:presets[craft].stations,outboards:craft==='houseboat'?Math.min(1,motors):motors,...craft==='yacht'?{interior:'near',identifier:/^[A-Z0-9-]{2,12}$/.test(id??'')?id:'AV-120'}:craft==='houseboat'?{interior:'near'}:{}});
  const model=raw;
  if(current){scene.remove(current);const oldMaterials=new Set();current.traverse(obj=>{obj.geometry?.dispose();if(obj.material)oldMaterials.add(obj.material);});for(const m of oldMaterials){for(const key of ['map','normalMap','roughnessMap'])m?.[key]?.dispose();m?.dispose();}}
  current=toThreeWatercraft(model,{palette});
  if(craft==='yacht'||craft==='houseboat'){
    const room=new THREE.Group();if(craft==='yacht')room.name='below-deck-interior';else room.name='houseboat-room';
    for(const m of [...current.children])if(raw.interiorComponents.includes(m.userData.component))room.add(m);
    current.add(room);room.visible=false;current.userData.spec={type:craft,length};
  }
  if(lighting==='night')for(const m of current.children)if(['portLens','starboardLens','whiteLens'].includes(m.material.name))m.material.emissiveIntensity=2;
  scene.add(current);
  $('#stations').textContent=presets[craft].stations;
  $('#faces').textContent=raw.triangles.length;
  ['length','beam','draft'].forEach((key,i)=>$('#'+key+'-value').value=`${Number(sliders[i].value).toFixed(i===0?1:2)} m`);
  setView(view);
}
function selectCraft(next){
  if(!Object.hasOwn(presets,next))return;
  craft=next;const config=presets[craft];
  sliders.forEach((input,i)=>{
    const large=craft==='tourboat',workboat=craft==='tugboat',yacht=craft==='yacht',trawler=craft==='trawler',houseboat=craft==='houseboat';
    input.min=(houseboat?['8','3','.3']:trawler?['15','4.2','.8']:yacht?['12','3.5','.75']:large?['7','2','.3']:workboat?['6','2.4','.45']:['3','.6','.15'])[i];
    input.max=(houseboat?['13','4.5','.8']:trawler?['25','7','2']:yacht?['20','5.5','1.8']:large?['14','4','.8']:workboat?['12','4.2','1']:['6.5',(['motorboat','speedboat','sailboat','pontoon'].includes(craft)?'3':'1.8'),'.45'])[i];
    input.value=config[['length','beam','draft'][i]];
  });
  $('#craft-title').textContent=config.title;$('#craft-description').textContent=config.description;$('#craft-note').textContent=config.note;
  $('#craft-number').textContent=String(Object.keys(presets).indexOf(craft)+1).padStart(2,'0');
  $('#craft-label').textContent=`/ ${craft.toUpperCase()}`;
  canvas.setAttribute('aria-label',`Interactive WebGL 3D ${craft} model`);
  const cabinButton=document.querySelector('[data-view="cabin"]');if(cabinButton)cabinButton.hidden=!['yacht','houseboat'].includes(craft);
  if(!['yacht','houseboat'].includes(craft)&&view==='cabin')view='quarter';
  for(const button of document.querySelectorAll('[data-craft]')){const active=button.dataset.craft===craft;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  rebuild();
}
for(const input of sliders)input.addEventListener('input',rebuild);
for(const button of document.querySelectorAll('[data-craft]'))button.addEventListener('click',()=>selectCraft(button.dataset.craft));
for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>{const next=button.dataset.view;if(['yacht','houseboat'].includes(craft)){view=next;rebuild();}else setView(next);});
$('#craft-search').addEventListener('input',event=>{const term=event.target.value.trim().toLowerCase();for(const button of document.querySelectorAll('[data-craft]'))button.hidden=!button.textContent.toLowerCase().includes(term);});
$('#spin').addEventListener('click',()=>{controls.autoRotate=!controls.autoRotate;$('#spin-state').textContent=controls.autoRotate?'ON':'OFF';$('#spin').innerHTML=controls.autoRotate?'Pause rotation <span>Ⅱ</span>':'Resume rotation <span>↻</span>';});
canvas.addEventListener('pointerdown',()=>{controls.autoRotate=false;$('#spin-state').textContent='OFF';$('#spin').innerHTML='Resume rotation <span>↻</span>';});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);
selectCraft(Object.hasOwn(presets,query.get('craft'))?query.get('craft'):'motorboat');resize();
function animate(){requestAnimationFrame(animate);controls.update();updateRoom();renderer.render(scene,camera);}
animate();
