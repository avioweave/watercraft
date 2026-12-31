import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCanoeHull } from './src/canoe.mjs';
import { createKayakHull } from './src/kayak.mjs';
import { createRowboatHull } from './src/rowboat.mjs';
import { createJonboatHull } from './src/jonboat.mjs';
import { createMotorboat } from './src/motorboat.mjs';
import { createSpeedboat } from './src/speedboat.mjs';
import { createPontoon } from './src/pontoon.mjs';
import { createJetSki } from './src/jetski.mjs';
import { createSailboat } from './src/sailboat.mjs';
import { toThreeWatercraft } from './src/three.mjs';
import { marineMaterials } from './src/scene.mjs';

const $ = selector => document.querySelector(selector);
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.55;
const scene=new THREE.Scene();
scene.background=new THREE.Color('#123c50');
scene.add(new THREE.HemisphereLight(0xd9f1ff,0x456b79,2.2));
const sun=new THREE.DirectionalLight(0xffe6bd,3.1);
sun.position.set(-3,9,6);scene.add(sun);
const fill=new THREE.DirectionalLight(0x9ddfff,1.7);
fill.position.set(5,4,-4);scene.add(fill);
const water=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x174659,roughness:.32,metalness:.2,transparent:true,opacity:.38,side:THREE.DoubleSide}));
water.rotation.x=-Math.PI/2;water.position.y=-.02;scene.add(water);
const camera=new THREE.PerspectiveCamera(35,1,.05,250);
camera.position.set(7,5.5,8);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true;controls.dampingFactor=.07;controls.autoRotate=true;controls.autoRotateSpeed=.9;
controls.target.set(0,.5,0);controls.update();
let current;
const query=new URLSearchParams(location.search);
let view=['quarter','side','detail'].includes(query.get('view'))?query.get('view'):'quarter';
let craft='motorboat';
const presets={
  canoe:{factory:createCanoeHull,length:4.8,beam:.9,draft:.3,stations:12,title:'A canoe, shaped in code.',description:'An open five-section canoe hull.',note:'An open-top visual hull, not a paddling simulation.'},
  kayak:{factory:createKayakHull,length:3.6,beam:.62,draft:.18,stations:16,title:'A kayak, with room to paddle.',description:'A raised deck around a real cockpit opening.',note:'Visual geometry, not water physics.'},
  rowboat:{factory:createRowboatHull,length:4.2,beam:1.4,draft:.32,stations:12,title:'A rowboat, broad and open.',description:'A pointed bow, transom and two seats.',note:'Seats and hull are visual geometry.'},
  jonboat:{factory:createJonboatHull,length:4,beam:1.5,draft:.25,stations:10,title:'A jonboat, flat and practical.',description:'Flat bottom, squared ends and open interior.',note:'Not a loading or flotation simulation.'},
  motorboat:{factory:createMotorboat,length:6,beam:2.2,draft:.35,stations:16,title:'A motorboat with a pilothouse.',description:'Sculpted chine hull, deck, upholstered seating, helm, integrated cabin glazing and roof, rails and propulsion detail.',note:'Real Three.js geometry and lit materials; stylized, with no propulsion or buoyancy simulation.'},
  speedboat:{factory:createSpeedboat,length:6.2,beam:2.1,draft:.28,stations:20,title:'A low, open speedboat.',description:'A hard-chine planing V carries a closed foredeck, fitted cockpit, curved framed windscreen, bucket seats, aft bench, grab rails and sterndrive.',note:'Textured WebGL asset; planing and propulsion are not physically simulated.'},
  pontoon:{factory:createPontoon,length:5.5,beam:2.4,draft:.33,stations:16,title:'A pontoon on twin floats.',description:'Two tapered flotation tubes support an open deck, upholstered lounge and side seating, rails, helm, bimini canopy and aft outboard.',note:'Visual buoyancy tubes and equipment; no load or stability simulation.'},
  jetski:{factory:createJetSki,length:3.2,beam:1.15,draft:.2,stations:16,title:'A jet ski built for one or two.',description:'Closed bow, recessed footwells, padded saddle, handlebars and jet nozzle.',note:'Stylized personal watercraft, not a wake simulation.'},
  sailboat:{factory:createSailboat,length:5.2,beam:1.7,draft:.3,stations:16,title:'A sailboat with a working silhouette.',description:'A cockpit, fin keel, mast, boom, mainsail, jib and rigging.',note:'Sails do not trim or generate force.'},
};
const sliders=['length','beam','draft'].map(id=>$('#'+id));
function setView(next){
  view=next;
  const bounds=new THREE.Box3().setFromObject(current);
  const center=bounds.getCenter(new THREE.Vector3());
  const size=bounds.getSize(new THREE.Vector3());
  const distance=Math.max(4.5,Math.max(size.x,size.y,size.z)*1.85);
  const direction=(view==='side'?new THREE.Vector3(.04,.28,1):new THREE.Vector3(.58,.45,.67)).normalize();
  const target=view==='detail'&&craft==='motorboat'?new THREE.Vector3(.45,.65,0):center;
  controls.target.copy(target);
  camera.position.copy(target).addScaledVector(direction,view==='detail'?Math.max(3.3,distance*.46):distance);
  controls.autoRotate=view==='quarter';
  $('#spin-state').textContent=controls.autoRotate?'ON':'OFF';
  $('#spin').innerHTML=controls.autoRotate?'Pause rotation <span>Ⅱ</span>':'Resume rotation <span>↻</span>';
  for(const button of document.querySelectorAll('[data-view]')){const active=button.dataset.view===view;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  controls.update();
}
function rebuild(){
  const [length,beam,draft]=sliders.map(input=>Number(input.value));
  const raw=presets[craft].factory({length,beam,draft,stations:presets[craft].stations});
  const model=raw.materials?raw:{...raw,faceMaterials:raw.triangles.map(t=>t.map(i=>raw.vertices[i][2]).reduce((a,b)=>a+b,0)/3<-.13?'bottom':'gelcoat'),materials:marineMaterials,components:{hull:raw.triangles.map((_,i)=>i)}};
  if(current){scene.remove(current);current.traverse(obj=>obj.geometry?.dispose());for(const m of new Set(current.children.map(obj=>obj.material))){for(const key of ['map','normalMap','roughnessMap'])m?.[key]?.dispose();m?.dispose();}}
  current=toThreeWatercraft(model);scene.add(current);
  $('#stations').textContent=presets[craft].stations;
  $('#faces').textContent=raw.triangles.length;
  ['length','beam','draft'].forEach((key,i)=>$('#'+key+'-value').value=`${Number(sliders[i].value).toFixed(i===0?1:2)} m`);
  setView(view);
}
function selectCraft(next){
  if(!Object.hasOwn(presets,next))return;
  craft=next;const config=presets[craft];
  sliders.forEach((input,i)=>{input.max=i===1?(['motorboat','speedboat','sailboat','pontoon'].includes(craft)?'3':'1.8'):'6.5';input.value=config[['length','beam','draft'][i]];});
  $('#craft-title').textContent=config.title;$('#craft-description').textContent=config.description;$('#craft-note').textContent=config.note;
  $('#craft-number').textContent=String(Object.keys(presets).indexOf(craft)+1).padStart(2,'0');
  $('#craft-label').textContent=`/ ${craft.toUpperCase()}`;
  canvas.setAttribute('aria-label',`Interactive WebGL 3D ${craft} model`);
  for(const button of document.querySelectorAll('[data-craft]')){const active=button.dataset.craft===craft;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  rebuild();
}
for(const input of sliders)input.addEventListener('input',rebuild);
for(const button of document.querySelectorAll('[data-craft]'))button.addEventListener('click',()=>selectCraft(button.dataset.craft));
for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>setView(button.dataset.view));
$('#craft-search').addEventListener('input',event=>{const term=event.target.value.trim().toLowerCase();for(const button of document.querySelectorAll('[data-craft]'))button.hidden=!button.textContent.toLowerCase().includes(term);});
$('#spin').addEventListener('click',()=>{controls.autoRotate=!controls.autoRotate;$('#spin-state').textContent=controls.autoRotate?'ON':'OFF';$('#spin').innerHTML=controls.autoRotate?'Pause rotation <span>Ⅱ</span>':'Resume rotation <span>↻</span>';});
canvas.addEventListener('pointerdown',()=>{controls.autoRotate=false;$('#spin-state').textContent='OFF';$('#spin').innerHTML='Resume rotation <span>↻</span>';});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);
selectCraft(Object.hasOwn(presets,query.get('craft'))?query.get('craft'):'motorboat');resize();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}
animate();
