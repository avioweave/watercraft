import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';
import {addSideLight,addWhiteLight} from './fittings.mjs';

/** Camera in yacht-local Three coordinates: +X bow, +Y up, +Z starboard.
 * Radial distance alone includes deck and dock viewers, so test the lower room. */
export function isYachtInteriorVisible(cameraPosition,{length=14.4,inside=false}={}){
  if(inside===true)return true;
  if(!Number.isFinite(length)||length<12||length>20)return false;
  const p=Array.isArray(cameraPosition)?cameraPosition:[cameraPosition?.x,cameraPosition?.y,cameraPosition?.z];
  if(p.length!==3||!p.every(Number.isFinite))return false;
  const shift=Math.max(0,(14.4-length)*.42),[x,y,z]=p;
  if(x<=1.8-shift||x>=6.65-shift||y<-.48||y>1.28)return false;
  const stairEnd=3.65-shift;
  const width=x<stairEnd?.47:x<4.55-shift?.82:x<5.7-shift?.82-(x-(4.55-shift))*.16/1.15:.66-(x-(5.7-shift))*.24/.95;
  return Math.abs(z)<width;
}

// Original 14.4 m motor yacht. +X is bow, +Y starboard, +Z up; dimensions in metres.
// Furnishings are optional, but the cut companionway, steps and exterior shell are structural.
export function createYacht({length=14.4,beam=4.2,draft=1.2,stations=28,interior='hidden',identifier='AV-120'}={}){
  if(![length,beam,draft].every(Number.isFinite)||length<12||length>20||beam<3.5||beam>5.5||draft<.75||draft>1.8||!Number.isInteger(stations)||stations<8||stations>128)throw new RangeError('Yacht needs a full-size, finite hull and 8–128 sections');
  if(!['hidden','near'].includes(interior))throw new RangeError('Unknown interior detail state');
  if(!/^[A-Z0-9-]{2,12}$/.test(identifier))throw new RangeError('Identifier must be 2–12 uppercase letters, digits or dashes');
  const materials={...marineMaterials,rubber:{color:'#343d40',roughness:.8,finish:'matte fender rubber'},rope:{color:'#b59b72',roughness:.86,finish:'braided fender line'},navy:{color:'#294651',roughness:.39,finish:'painted sheer'},wood:{color:'#a48560',roughness:.72,finish:'varnished marine wood'},linen:{color:'#ddd4bd',roughness:.88,finish:'berth fabric'},bedding:{color:'#628b91',roughness:.94,finish:'woven berth cover'},lampWarm:{color:'#efc991',roughness:.42,emissive:'#e9a660',emissiveIntensity:.8,finish:'illustrative warm cabin sconce'},portLens:{color:'#c94440',roughness:.2,emissive:'#722025',emissiveIntensity:.35,finish:'illustrative port lens'},starboardLens:{color:'#40a685',roughness:.2,emissive:'#164d39',emissiveIntensity:.35,finish:'illustrative starboard lens'},whiteLens:{color:'#f6f4e7',roughness:.2,emissive:'#eeeecc',emissiveIntensity:.35,finish:'illustrative white lens'},safetyRed:{color:'#c84d3d',roughness:.5,finish:'illustrative safety fixture'}};
  const {scene,face,quad,box,tube}=createScene(materials),half=beam/2,stern=-length/2,bow=length/2;
  // Shorter hulls keep the same safe 1.85 m stair run by moving the entire house/room aft.
  const shift=Math.max(0,(14.4-length)*.42),c=x=>x-shift;
  const width=x=>{const t=(x+length/2)/length;return half*(.84+.16*Math.sin(Math.PI*t))*Math.max(.12,Math.pow(Math.min(1,(1-t)/.26),.62));};
  const sheer=x=>{const t=(x+length/2)/length;return 1.31+.06*t+.24*Math.pow(t,4)+.075*Math.pow(1-t,5);};
  const ring=x=>{const w=width(x),z=sheer(x);return [[x,-w,z],[x,-w*.97,.38],[x,-w*.88,-draft*.23],[x,-w*.55,-draft*.78],[x,0,-draft],[x,w*.55,-draft*.78],[x,w*.88,-draft*.23],[x,w*.97,.38],[x,w,z]];};
  const rings=Array.from({length:stations+1},(_,i)=>ring(stern+length*i/stations));
  for(let i=0;i<stations;i++){
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<8;j++)quad(a[j+1],b[j+1],b[j],a[j],j>=3&&j<=4?'bottom':'gelcoat','hull');
    for(const side of [-1,1]){
      const j=side<0?0:8,p=a[j],q=b[j];
      // Keep the decorative band just outside the lofted skin, including its top edge.
      // Its old 0.997-width lower edge nearly coincided with the hull interpolation.
      const raised=p=>[p[0],p[1]+side*.014,p[2]];
      const lowered=p=>[p[0],side*(Math.abs(p[1])*(1-.03*.095/(p[2]-.38))+.014),p[2]-.095];
      quad(raised(p),raised(q),lowered(q),lowered(p),'navy','sheer-band');
    }
  }
  sealHullEnd(face,rings[0],'gelcoat','transom',-1);
  sealHullEnd(face,rings[stations],'gelcoat','stem',1);
  const cabA=c(-1.4),cabB=c(1.8),h=1.26,deckTop=.68,deckBottom=.59,roofZ=2.93,low=1.18,door=.52,hatchEnd=c(3.8),lower=-.52;
  const canopy=x=>2.79+.29*(x-cabA)/(cabB-cabA),canopyBeam=x=>1.36-.22*(x-cabA)/(cabB-cabA);
  // Cockpit and house are two abutting slabs, not overlapping coplanar floors.
  box([stern+.12,-half*.73,deckBottom],[cabA,half*.73,deckTop],'deck','cockpit-deck');
  box([cabA,-h,deckBottom],[cabB,h,deckTop],'deck','house-floor');
  box([stern-.30,-half*.40,.43],[stern+.20,half*.40,.53],'deck','boarding-platform');
  for(const side of [-1,1]){
    const y=side*h;
    const wall=[[cabA,y,deckTop],[cabB,y,deckTop],[cabB,y,low],[cabA,y,low]];
    quad(...(side<0?wall:wall.reverse()),'gelcoat','house-wall');
    const pane=[[cabA,y,low],[cabB,y,low],[cabB-.12,side*h*.87,canopy(cabB)-.14],[cabA+.10,side*h*.91,canopy(cabA)-.14]];
    quad(...(side<0?pane:pane.reverse()),'glass','house-glass');
    for(const x of [cabA,cabB])tube([x,y,low],[x+(x===cabA?.10:-.12),side*h*(x===cabA?.91:.87),canopy(x)-.14],.028,'metal','window-frame');
    tube([cabA,y,low],[cabB,y,low],.027,'metal','window-frame');
    for(const f of [.34,.68]){
      const x=cabA+(cabB-cabA)*f;
      tube([x,y,low],[x,side*h*(.91-.04*f),canopy(x)-.14],.032,'navy','window-mullion');
    }
    tube([cabA+.10,side*h*.91,canopy(cabA)-.14],[cabB-.12,side*h*.87,canopy(cabB)-.14],.026,'navy','window-frame');
  }
  // Full-height center openings in both fixed bulkheads, through lower AND glazed skin.
  for(const x of [cabA,cabB]){
    for(const [a,b] of [[-h,-door],[door,h]]){
      quad([x,a,deckTop],[x,b,deckTop],[x,b,low],[x,a,low],'gelcoat','house-wall');
      quad([x,a,low],[x,b,low],[x+(x===cabA?.10:-.12),b,canopy(x)-.14],[x+(x===cabA?.10:-.12),a,canopy(x)-.14],'glass','house-glass');
    }
    for(const y of [-door,door])tube([x,y,deckTop],[x+(x===cabA?.10:-.12),y,canopy(x)-.14],.027,'metal','door-jamb');
  }
  // Raked, narrowing canopy with a crowned top and downward fascia; not a house-sized box.
  for(const side of [-1,1]){
    const a=cabA-.13,b=cabB+.10,ya=side*canopyBeam(a),yb=side*canopyBeam(b);
    quad([a,0,canopy(a)+.10],[b,0,canopy(b)+.10],[b,yb,canopy(b)],[a,ya,canopy(a)],'gelcoat','roof');
    quad([a,ya,canopy(a)],[b,yb,canopy(b)],[b,yb,canopy(b)-.16],[a,ya,canopy(a)-.16],'navy','roof-fascia');
    tube([a,ya,canopy(a)-.16],[b,yb,canopy(b)-.16],.018,'metal','roof-seam');
  }
  for(const x of [cabA-.13,cabB+.10]){
    const y=canopyBeam(x),z=canopy(x);
    quad([x,-y,z-.16],[x,y,z-.16],[x,y,z],[x,-y,z],'navy','roof-end');
    face([[x,-y,z],[x,0,z+.10],[x,y,z]],'gelcoat','roof-end');
  }
  // The aft door is slid clear of the center aisle; its leaf, window and hardware remain legible.
  box([cabA+.045,-1.09,deckTop+.03],[cabA+.09,-door-.035,low+.02],'gelcoat','sliding-door');
  quad([cabA+.095,-1.09,low+.06],[cabA+.095,-door-.035,low+.06],[cabA+.095,-door-.035,2.14],[cabA+.095,-1.09,2.14],'glass','door-window');
  tube([cabA+.12,-door-.10,1.21],[cabA+.12,-door-.10,1.42],.025,'metal','door-handle');
  // A tapered foredeck has an actual two-metre companionway aperture, not a painted hatch.
  const xs=[cabB,...rings.map(r=>r[0][0]).filter(x=>x>cabB&&x<bow),hatchEnd,bow].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-6);
  for(let i=0;i<xs.length-1;i++){
    const xa=xs[i],xb=xs[i+1],wa=width(xa),wb=width(xb),open=xa<hatchEnd-1e-6;
    if(open){
      quad([xa,-wa,sheer(xa)],[xb,-wb,sheer(xb)],[xb,-door,1.35],[xa,-door,1.35],'deck','foredeck');
      quad([xa,door,1.35],[xb,door,1.35],[xb,wb,sheer(xb)],[xa,wa,sheer(xa)],'deck','foredeck');
    }else{
      quad([xa,-wa,sheer(xa)],[xb,-wb,sheer(xb)],[xb,0,1.39],[xa,0,1.39],'deck','foredeck');
      quad([xa,0,1.39],[xb,0,1.39],[xb,wb,sheer(xb)],[xa,wa,sheer(xa)],'deck','foredeck');
    }
  }
  for(const y of [-door,door])tube([cabB,y,1.35],[hatchEnd,y,1.35],.025,'metal','hatch-coaming');
  // Pulpit and sheer-following rails make the foredeck readable as a yacht, not an open launch.
  const railXs=[c(2.15),c(3.55),c(5.05),bow-.55];
  for(const side of [-1,1]){
    const points=railXs.map(x=>[x,side*width(x)*.88,sheer(x)+.53]);
    for(const [i,p] of points.entries()){
      tube([p[0],p[1],sheer(p[0])+.055],p,.022,'metal','bow-stanchion');
      if(i)tube(points[i-1],p,.024,'metal','bow-rail');
    }
    tube(points.at(-1),[bow-.20,0,sheer(bow-.20)+.57],.024,'metal','bow-rail');
    for(const x of [stern+1.2,c(4.65)]){
      const y=side*(x<0?half*.77:width(x)*.77),z=x<0?deckTop:sheer(x);
      box([x-.16,y-.055,z+.06],[x+.16,y+.055,z+.105],'metal','deck-cleat');
      tube([x,y,z+.09],[x,y,z+.22],.035,'metal','deck-cleat');
    }
    for(const x of [stern+1.35,c(-.5)]){
      const y=side*(x<0?half*.94:width(x)*.98);
      tube([x,y,sheer(x)-.04],[x,y,sheer(x)-.52],.13,'rubber','hanging-fender');
      tube([x,y,sheer(x)+.18],[x,y,sheer(x)-.04],.012,'rope','fender-lanyard');
    }
  }
  // Seven 0.171 m risers over 1.85 m; the upper and lower landings connect to real floors.
  const stairEnd=c(3.65),n=7,run=(stairEnd-cabB)/n,rise=(deckTop-lower)/n;
  for(let i=0;i<n;i++){
    const x0=cabB+i*run,x1=x0+run,z=deckTop-(i+1)*rise;
    box([x0,-.48,z-.07],[x1,.48,z],'deck','companion-stair');
    box([x1-.035,-.48,z-.07],[x1,.48,z+rise-.025],'wood','companion-riser');
  }
  quad([cabB,-.47,deckTop-.18],[stairEnd,-.47,lower-.18],[stairEnd,.47,lower-.18],[cabB,.47,deckTop-.18],'wood','stairwell-liner');
  for(const side of [-1,1])quad([cabB,side*.50,deckTop-.18],[stairEnd,side*.50,lower-.18],[stairEnd,side*.50,1.34],[cabB,side*.50,1.34],'wood','stairwell-wall');
  for(const side of [-1,1])quad([cabB,side*.47,deckTop],[stairEnd,side*.47,lower],[stairEnd,side*.47,lower-.10],[cabB,side*.47,deckTop-.10],'wood','stair-stringer');
  for(const [xa,xb,wa,wb] of [[stairEnd,c(4.55),.83,.82],[c(4.55),c(5.7),.82,.66],[c(5.7),c(6.65),.66,.42]])
    quad([xa,-wa,lower],[xb,-wb,lower],[xb,wb,lower],[xa,wa,lower],'deck','lower-sole');
  // Interior bulkhead liners close the aft and outboard view; no double-sided hull paint as wall.
  for(const side of [-1,1])quad([stairEnd,side*.84,lower],[c(5.7),side*.65,lower],[c(5.7),side*.60,1.32],[stairEnd,side*.82,1.32],'wood','lower-liner');
  quad([c(6.65),-.42,lower],[c(6.65),.42,lower],[c(6.65),.42,1.30],[c(6.65),-.42,1.30],'wood','lower-bulkhead');
  // Helm is offset starboard so a person can walk through the center to the hatch.
  box([c(.72),.58,deckTop],[c(1.45),1.15,1.32],'gelcoat','helm');
  box([c(1.08),.63,1.32],[c(1.48),1.11,1.40],'shadow','helm');
  box([c(1.487),.70,1.35],[c(1.515),.98,1.58],'navy','helm-display');
  box([c(1.517),.73,1.39],[c(1.521),.95,1.54],'glass','helm-display');
  tube([c(1.24),1.06,1.36],[c(1.13),1.06,1.56],.024,'metal','helm-throttle');
  box([c(1.08),1.02,1.55],[c(1.18),1.10,1.61],'navy','helm-throttle');
  const wheel=[c(.55),.90,1.48],wheelR=.21;
  tube([c(.95),.90,1.36],wheel,.025,'metal','helm-wheel');
  for(let i=0;i<16;i++){
    const at=a=>[wheel[0],wheel[1]+wheelR*Math.cos(a),wheel[2]+wheelR*Math.sin(a)];
    tube(at(i*Math.PI/8),at((i+1)*Math.PI/8),.014,'metal','helm-wheel');
    if(i%4===0)tube(wheel,at(i*Math.PI/8),.012,'metal','helm-wheel');
  }
  box([c(-.75),.59,deckTop],[c(-.35),1.06,1.1],'metal','helm-seat');
  box([c(-.90),.50,1.08],[c(-.22),1.15,1.23],'upholstery','helm-seat');
  quad([c(-.90),.50,1.15],[c(-.90),1.15,1.15],[c(-1.10),1.08,1.77],[c(-1.10),.57,1.77],'upholstery','helm-seat');
  // Continuous side rails are outside the house and leave the aft boarding route clear.
  for(const side of [-1,1]){
    const y=side*half*.87;
    for(const x of [stern+.65,stern+2,cabA,cabB])tube([x,y,1.20],[x,y,1.72],.021,'metal','guard-rail');
    tube([stern+.65,y,1.72],[cabB,y,1.72],.022,'metal','guard-rail');
  }
  addWhiteLight({face,quad,tube},[c(.65),0,roofZ+.50],roofZ+.06);
  for(const side of [-1,1])addSideLight({face,quad},[c(1.2),side*h*.91,roofZ+.16],side);
  // Illustrative safety gear and fixed inboard drives; no operational/compliance claim.
  tube([stern+.83,-half*.46,.78],[stern+.83,-half*.46,1.14],.085,'safetyRed','fire-gear');
  box([stern+.72,-half*.54,.7],[stern+.94,-half*.38,.78],'metal','fire-gear');
  for(const side of [-1,1]){
    tube([stern+.15,side*.53,-draft*.56],[stern-.3,side*.53,-draft*.88],.035,'metal','inboard-shaft');
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3,y=side*.53;
      face([[stern-.31,y,-draft*.86],[stern-.40,y+.18*Math.cos(a),-draft*.86+.18*Math.sin(a)],[stern-.39,y+.18*Math.cos(a+.65),-draft*.86+.18*Math.sin(a+.65)]],'metal','inboard-prop');
    }
  }
  // Raised transom plaque with actual variable seven-stroke glyph geometry.
  box([stern-.031,-.69,.88],[stern-.017,.69,1.16],'navy','identifier-plate');
  const glyph={A:'abcefg',V:'bcdef',N:'abcefg',X:'bcdef',R:'abefg',E:'adefg',S:'acdfg',T:'defg',Y:'bcdfg',L:'def',H:'bcefg',I:'bc',O:'abcdef',M:'abcefg',P:'abeg',D:'bcdeg',C:'adef',U:'bcdef',G:'acdef',B:'cdefg','-':'g',0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
  const strokes={a:[.16,.84,.84,.84],b:[.84,.84,.84,.5],c:[.84,.5,.84,.16],d:[.16,.16,.84,.16],e:[.16,.5,.16,.16],f:[.16,.84,.16,.5],g:[.16,.5,.84,.5]};
  for(let i=0;i<identifier.length;i++)for(const c of glyph[identifier[i]]??'g'){
    const [u,z,U,Z]=strokes[c],center=(i-(identifier.length-1)/2)*.19;
    const y0=center+(u-.5)*.16,y1=center+(U-.5)*.16,z0=1.02+(z-.5)*.24,z1=1.02+(Z-.5)*.24,r=.008,x=stern-.033;
    if(Math.abs(y1-y0)>Math.abs(z1-z0))quad([x,Math.min(y0,y1),z0-r],[x,Math.min(y0,y1),z0+r],[x,Math.max(y0,y1),z0+r],[x,Math.max(y0,y1),z0-r],'gelcoat','identifier-mark');
    else quad([x,y0-r,Math.min(z0,z1)],[x,y0-r,Math.max(z0,z1)],[x,y0+r,Math.max(z0,z1)],[x,y0+r,Math.min(z0,z1)],'gelcoat','identifier-mark');
  }
  if(interior==='near'){
    // Tapered V-berth is full adult length; cabinetry sits to port, not in the stair corridor.
    const a=c(4.46),b=c(6.48),z=-.15;
    quad([a,-.69,z],[b,-.38,z],[b,.38,z],[a,.69,z],'linen','berth');
    for(const side of [-1,1])quad([a,side*.69,lower],[b,side*.38,lower],[b,side*.38,z],[a,side*.69,z],'wood','berth');
    quad([c(4.55),-.65,z+.008],[c(5.37),-.52,z+.008],[c(5.37),.52,z+.008],[c(4.55),.65,z+.008],'bedding','berth-cover');
    for(const side of [-1,1])box([c(5.83),side<0?-.34:.04,z+.012],[c(6.20),side<0?-.04:.34,z+.075],'linen','berth-pillow');
    box([c(3.83),-.78,lower],[c(4.38),-.40,.31],'wood','galley');
    box([c(3.81),-.80,.31],[c(4.40),-.39,.39],'metal','galley');
    box([c(4.0),-.70,.391],[c(4.22),-.46,.405],'shadow','galley-sink');
    tube([c(4.05),-.49,.405],[c(4.05),-.49,.56],.012,'metal','galley-tap');
    box([c(3.87),-.78,.61],[c(4.35),-.61,.91],'wood','galley-cabinet');
    for(const x of [c(3.87),c(4.12)])tube([x,-.601,.77],[x+.18,-.601,.77],.008,'metal','galley-cabinet');
    for(const z of [-.36,-.09,.17]){
      box([c(4.405),-.75,z],[c(4.421),-.43,z+.17],'wood','galley-drawer');
      tube([c(4.426),-.65,z+.08],[c(4.426),-.53,z+.08],.009,'metal','galley-drawer');
    }
    box([c(4.445),-.56,lower+.035],[c(4.461),.56,-.19],'wood','berth-storage');
    for(const side of [-1,1]){
      tube([c(4.9),side*.74,1.12],[c(5.12),side*.72,1.12],.036,'lampWarm','cabin-light');
      box([c(4.89),side<0?-.765:.715,1.08],[c(5.13),side<0?-.715:.765,1.10],'metal','cabin-light');
    }
    box([c(4.47),-.57,lower],[c(4.55),-.44,.40],'wood','room-partition');
  }
  scene.identifier=identifier;
  scene.interiorComponents=['berth','berth-cover','berth-pillow','berth-storage','galley','galley-sink','galley-tap','galley-cabinet','galley-drawer','cabin-light','room-partition'];
  scene.gunwales.port=rings.map(r=>{scene.vertices.push([...r[0]]);return scene.vertices.length-1;});
  scene.gunwales.starboard=rings.map(r=>{scene.vertices.push([...r[8]]);return scene.vertices.length-1;});
  return scene;
}
