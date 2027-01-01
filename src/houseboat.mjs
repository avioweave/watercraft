import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';
import {addSideLight,addWhiteLight,addOutboards} from './fittings.mjs';

// Illustrative 10 m shallow-draft displacement houseboat. +X bow, +Y starboard, +Z up.
// Single-level cabin: there is no below-deck room or fictitious stairwell.
export function createHouseboat({length=10,beam=3.6,draft=.48,stations=24,outboards=1,interior='hidden'}={}){
 if(!Number.isFinite(length)||length<8||length>13||!Number.isFinite(beam)||beam<3||beam>4.5||!Number.isFinite(draft)||draft<.3||draft>.8||!Number.isInteger(stations)||stations<8||stations>128||![0,1].includes(outboards)||!['hidden','near','auto'].includes(interior))throw new RangeError('Invalid houseboat dimensions or options');
 const materials={...marineMaterials,housePaint:{color:'#ece2cb',roughness:.57,finish:'warm painted cabin'},trim:{color:'#285e62',roughness:.48,finish:'marine accent paint'},rubber:{color:'#333f42',roughness:.9,finish:'rubbing strake'},wood:{color:'#97704e',roughness:.72,finish:'finished joinery'},joinery:{color:'#bc9568',roughness:.68,finish:'cabinet fronts'},linen:{color:'#e6d9bf',roughness:.86,finish:'berth linen'},cushion:{color:'#547c79',roughness:.85,finish:'marine vinyl cushions'},counter:{color:'#d2c7ad',roughness:.46,finish:'solid-surface counter'},portLens:{color:'#c84e48',roughness:.22,emissive:'#5c1719',emissiveIntensity:.3},starboardLens:{color:'#49a17a',roughness:.22,emissive:'#1a4835',emissiveIntensity:.3},whiteLens:{color:'#f4e9ce',roughness:.2,emissive:'#e1d3ad',emissiveIntensity:.3},outboardPaint:{color:'#323e44',roughness:.42,finish:'outboard cowling'}};
 const {scene,face,quad,box,tube}=createScene(materials),stern=-length/2,bow=length/2,half=beam/2,floor=.76,houseA=stern+1.6,houseB=bow-1.8,houseY=half-.44,wallTop=2.92,roof=3.07,door=.58;
 const width=x=>{const t=(x-stern)/length;return half*(.86+.14*Math.sin(Math.PI*t))*Math.max(.32,Math.pow(Math.min(1,(1-t)/.18),.44));};
 const sheer=x=>.98+.12*Math.pow((x-stern)/length,2);
 const xs=[...Array.from({length:stations+1},(_,i)=>stern+i*length/stations),houseA,houseB].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-6);
 const rings=xs.map(x=>{const w=width(x),s=sheer(x);return [[x,-w,s],[x,-w*.99,.15],[x,-w*.82,-draft*.50],[x,-w*.55,-draft*.91],[x,0,-draft],[x,w*.55,-draft*.91],[x,w*.82,-draft*.50],[x,w*.99,.15],[x,w,s]];});
 for(let i=0;i<rings.length-1;i++){
  const a=rings[i],b=rings[i+1];for(let j=0;j<8;j++)quad(a[j+1],b[j+1],b[j],a[j],j>=3&&j<=4?'bottom':'gelcoat','hull');
  for(const side of [-1,1]){const k=side<0?0:8;const p=a[k],q=b[k];tube([p[0],p[1]+side*.024,p[2]-.16],[q[0],q[1]+side*.024,q[2]-.16],.035,'rubber','rubbing-strake');}
 }
 // Cap only to the boarding sole in the middle, leaving a real open stern gate.
 const aftRing=rings[0].map(v=>[...v]);aftRing[0][2]=floor;aftRing[8][2]=floor;
 sealHullEnd(face,aftRing,'gelcoat','transom',-1);
 for(const side of [-1,1])quad([stern,side*width(stern),floor],[stern,side*.73,floor],[stern,side*.73,sheer(stern)],[stern,side*width(stern),sheer(stern)],'gelcoat','transom');
 sealHullEnd(face,rings.at(-1),'gelcoat','stem',1);
 // Decks share edges, not overlapping faces. Stern boarding is an open, continuous platform.
 for(let i=0;i<xs.length-1;i++){
  const a=xs[i],b=xs[i+1];
  if(a>=houseA-1e-6&&b<=houseB+1e-6){
   quad([a,-houseY,floor],[b,-houseY,floor],[b,houseY,floor],[a,houseY,floor],'deck','cabin-floor');
   for(const side of [-1,1])quad([a,side*houseY,floor],[b,side*houseY,floor],[b,side*width(b),floor],[a,side*width(a),floor],'deck','side-deck');
  }else quad([a,-width(a),floor],[b,-width(b),floor],[b,width(b),floor],[a,width(a),floor],'deck',a<houseA?'aft-deck':'foredeck');
 }
 box([stern-.22,-.73,floor-.13],[stern,.73,floor],'deck','boarding-step');
 // Low solid walls, high clerestory and framed panoramic windows occupy disjoint height bands.
 const low=1.37,glassTop=2.64;
 for(const side of [-1,1]){
  const y=side*houseY;
  quad([houseA,y,floor],[houseB,y,floor],[houseB,y,low],[houseA,y,low],'housePaint','cabin-wall');
  quad([houseA,y,glassTop],[houseB,y,glassTop],[houseB,y,wallTop],[houseA,y,wallTop],'housePaint','cabin-wall');
  const windows=4;
  for(let k=0;k<windows;k++){
   const a=houseA+.28+(houseB-houseA-.56)*k/windows,b=houseA+.28+(houseB-houseA-.56)*(k+1)/windows-.045;
   quad([a,y,low+.045],[b,y,low+.045],[b,y,glassTop-.045],[a,y,glassTop-.045],'glass','cabin-window');
   for(const x of [a,b])tube([x,y,low],[x,y,glassTop],.023,'metal','window-frame');
  }
  tube([houseA,y,low],[houseB,y,low],.027,'trim','window-sill');
  // Waist-high side rails, leaving the aft boarding platform open.
  const railY=side*(houseY+.17);
  for(const x of [houseA+.1,(houseA+houseB)/2,houseB-.1])tube([x,railY,floor],[x,railY,1.30],.023,'metal','side-rail');
  tube([houseA+.1,railY,1.30],[houseB-.1,railY,1.30],.023,'metal','side-rail');
 }
 // Aft wall is physically segmented through the full 1.16 m-wide center door.
 for(const [a,b] of [[-houseY,-door],[door,houseY]]){
  quad([houseA,a,floor],[houseA,b,floor],[houseA,b,low],[houseA,a,low],'housePaint','cabin-wall');
  quad([houseA,a,low],[houseA,b,low],[houseA,b,glassTop],[houseA,a,glassTop],'glass','cabin-window');
  quad([houseA,a,glassTop],[houseA,b,glassTop],[houseA,b,wallTop],[houseA,a,wallTop],'housePaint','cabin-wall');
 }
 quad([houseA,-houseY,wallTop],[houseA,houseY,wallTop],[houseA,houseY,roof],[houseA,-houseY,roof],'trim','roof-fascia');
 for(const y of [-door,door])tube([houseA,y,floor],[houseA,y,wallTop],.035,'wood','door-jamb');
 tube([houseA,-door,wallTop],[houseA,door,wallTop],.035,'wood','door-jamb');
 // Bow wall has a real lower skin and two windows, not glass painted over opaque geometry.
 quad([houseB,-houseY,floor],[houseB,houseY,floor],[houseB,houseY,low],[houseB,-houseY,low],'housePaint','cabin-wall');
 for(const [a,b] of [[-houseY,-.035],[.035,houseY]])quad([houseB,a,low],[houseB,b,low],[houseB,b,glassTop],[houseB,a,glassTop],'glass','cabin-window');
 quad([houseB,-houseY,glassTop],[houseB,houseY,glassTop],[houseB,houseY,wallTop],[houseB,-houseY,wallTop],'housePaint','cabin-wall');
 // Gently crowned roof with finite thickness, capped fascia and slight eaves.
 const ra=houseA-.17,rb=houseB+.17,ry=houseY+.16;
 for(const side of [-1,1]){
  const y=side*ry;
  quad([ra,0,roof+.16],[rb,0,roof+.16],[rb,y,roof],[ra,y,roof],'housePaint','roof');
  quad([ra,y,roof-.12],[rb,y,roof-.12],[rb,0,roof+.04],[ra,0,roof+.04],'housePaint','roof-underside');
  quad([ra,y,roof-.12],[rb,y,roof-.12],[rb,y,roof],[ra,y,roof],'trim','roof-fascia');
 }
 for(const x of [ra,rb]){
  for(const side of [-1,1])quad([x,0,roof+.04],[x,side*ry,roof-.12],[x,side*ry,roof],[x,0,roof+.16],'trim','roof-fascia');
 }
 // Permanent helm faces aft, with a legible dark display and small reachable controls.
 box([houseB-.52,.65,floor],[houseB-.10,houseY-.12,1.52],'wood','helm');
 box([houseB-.52,.65,1.52],[houseB-.11,houseY-.13,1.58],'counter','helm');
 box([houseB-.47,.76,1.585],[houseB-.28,1.15,1.60],'shadow','helm-display');
 for(const y of [.79,.94,1.09])box([houseB-.46,y,1.603],[houseB-.43,y+.025,1.609],'metal','helm-control');
 const c=[houseB-.72,.96,1.73],r=.23;
 tube([houseB-.43,.96,1.55],c,.022,'metal','helm-wheel');
 for(let i=0;i<12;i++){const point=a=>[c[0],c[1]+r*Math.cos(a),c[2]+r*Math.sin(a)];tube(point(i*Math.PI/6),point((i+1)*Math.PI/6),.012,'metal','helm-wheel');if(i%3===0)tube(c,point(i*Math.PI/6),.01,'metal','helm-wheel');}
 const room=['berth','berth-mattress','berth-pillow','galley','galley-cabinet-door','galley-sink','galley-burner','galley-handle','galley-faucet','cabin-seat','dinette-cushion','dinette-back','table','helm-seat','helm-seat-cushion','helm-seat-back'];scene.interiorComponents=room;
 if(interior!=='hidden'){
  // Port-side berth, well clear of the central standing and boarding aisle.
  box([houseB-2.38,-houseY+.10,floor],[houseB-.31,-.57,1.05],'wood','berth');
  box([houseB-2.34,-houseY+.14,1.05],[houseB-.35,-.61,1.18],'linen','berth-mattress');
  box([houseB-2.27,-houseY+.18,1.18],[houseB-1.92,-.68,1.27],'cushion','berth-pillow');
  box([houseB-1.87,-houseY+.18,1.18],[houseB-1.52,-.68,1.27],'cushion','berth-pillow');
  // Starboard galley: contrasting cabinet fronts, divided drawers, sink and hob.
  const ga=houseB-2.94,gb=houseB-1.67;
  box([ga,.64,floor],[gb,houseY-.08,1.44],'wood','galley');
  box([ga-.02,.62,1.44],[gb+.02,houseY-.06,1.51],'counter','galley');
  for(let i=0;i<3;i++){
   const a=ga+.05+i*(gb-ga-.1)/3,b=ga+.03+(i+1)*(gb-ga-.1)/3;
   box([a,.614,.87],[b,.629,1.35],'joinery','galley-cabinet-door');
   tube([(a+b)/2,.603,1.27],[(a+b)/2,.603,1.33],.01,'metal','galley-handle');
  }
  box([ga+.13,.69,1.512],[ga+.54,1.12,1.517],'shadow','galley-sink');
  box([ga+.17,.73,1.519],[ga+.50,1.08,1.524],'metal','galley-sink');
  tube([ga+.37,1.13,1.52],[ga+.37,1.13,1.67],.013,'metal','galley-faucet');
  tube([ga+.37,1.13,1.67],[ga+.37,.98,1.67],.013,'metal','galley-faucet');
  for(const x of [gb-.46,gb-.22])for(const y of [.83,1.10]){
   const p=a=>[x+.07*Math.cos(a),y+.07*Math.sin(a),1.525];
   for(let i=0;i<12;i++)tube(p(i*Math.PI/6),p((i+1)*Math.PI/6),.008,'shadow','galley-burner');
  }
  // A compact port dinette is beside, not across, the straight passage.
  box([houseA+.32,-houseY+.09,floor],[houseA+1.55,-.70,1.12],'wood','cabin-seat');
  box([houseA+.36,-houseY+.12,1.12],[houseA+1.51,-.72,1.22],'cushion','dinette-cushion');
  box([houseA+.36,-houseY+.12,1.19],[houseA+1.51,-houseY+.27,1.63],'cushion','dinette-back');
  box([houseA+1.82,-.87,floor],[houseA+1.94,-.74,1.26],'wood','table');
  box([houseA+1.66,-1.12,1.26],[houseA+2.14,-.58,1.33],'counter','table');
  // Pedestal helm chair with a seat and a raised back, sized for one operator.
  box([houseB-1.39,.80,floor],[houseB-1.22,1.04,1.19],'metal','helm-seat');
  box([houseB-1.57,.67,1.19],[houseB-.99,1.25,1.29],'wood','helm-seat');
  box([houseB-1.54,.70,1.29],[houseB-1.02,1.22,1.39],'cushion','helm-seat-cushion');
  box([houseB-1.59,.70,1.29],[houseB-1.49,1.22,1.71],'wood','helm-seat');
  box([houseB-1.605,.73,1.39],[houseB-1.59,1.19,1.69],'cushion','helm-seat-back');
 }
 // Small mounted lenses, distinct from their low-power emissive layers.
 for(const side of [-1,1])addSideLight({face,quad},[houseB-.26,side*(houseY+.17),roof+.03],side);
 addWhiteLight({face,quad,tube},[houseA+.40,0,roof+.47],roof+.15);
 addOutboards({scene,face,quad,tube},{transomX:stern,beam,draft,count:outboards});
 scene.gunwales.port=rings.map(r=>{scene.vertices.push([...r[0]]);return scene.vertices.length-1;});
 scene.gunwales.starboard=rings.map(r=>{scene.vertices.push([...r[8]]);return scene.vertices.length-1;});
 return scene;
}

export function isHouseboatInteriorVisible(position,{length=10,inside=false}={}){
 if(inside)return true;
 if(!position||![position.x,position.y,position.z].every(Number.isFinite))return false;
 return position.x>-length/2+1.65&&position.x<length/2-1.90&&position.y>1.02&&position.y<2.85&&Math.abs(position.z)<1.42;
}
