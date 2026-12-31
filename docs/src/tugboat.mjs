import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';
import {addSideLight,addWhiteLight} from './fittings.mjs';

// Working harbor tug: +X bow, +Y starboard, +Z up. Dimensions in metres.
// The deep single hull, raised wheelhouse and open aft towing deck define its silhouette.
export function createTugboat({length=8.8,beam=3.5,draft=.75,stations=20}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128)throw new RangeError('Positive finite dimensions and 8–128 stations required');
  const materials={...marineMaterials,workPaint:{color:'#ad503a',roughness:.43,finish:'weathered workboat paint'},rubber:{color:'#252e31',roughness:.93,finish:'reinforced rubber fender'},rope:{color:'#ae8553',roughness:.91,finish:'braided tow hawser'},soot:{color:'#333938',roughness:.96,finish:'soot-dark exhaust'},portLens:{color:'#d75041',roughness:.18,emissive:'#722025',emissiveIntensity:.35,finish:'illustrative port lens'},starboardLens:{color:'#50b897',roughness:.18,emissive:'#164d39',emissiveIntensity:.35,finish:'illustrative starboard lens'},whiteLens:{color:'#f6f4e7',roughness:.2,emissive:'#eeeecc',emissiveIntensity:.35,finish:'illustrative white lens'}};
  const {scene,face,quad,box,tube}=createScene(materials),half=beam/2,deckTop=.39,deckBottom=.31;
  const section=t=>half*(.88+.12*Math.sin(Math.PI*t))*Math.max(.26,Math.pow(Math.min(1,(1-t)/.22),.55));
  const rings=[];
  for(let i=0;i<=stations;i++){
    const t=i/stations,x=length*(t-.5),w=section(t),sheer=.52+.12*t*t,depth=draft*(.86+.14*t);
    rings.push([[x,-w,sheer],[x,-w*.98,.12],[x,-w*.88,-depth*.45],[x,-w*.57,-depth*.86],[x,0,-depth],
      [x,w*.57,-depth*.86],[x,w*.88,-depth*.45],[x,w*.98,.12],[x,w,sheer]]);
  }
  for(let i=0;i<stations;i++){
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<8;j++)quad(a[j+1],b[j+1],b[j],a[j],j>=2&&j<=5?'bottom':'workPaint','hull');
    for(const j of [0,8]){
      const p=a[j],q=b[j];
      quad(p,q,[q[0],q[1]*.993,q[2]-.065],[p[0],p[1]*.993,p[2]-.065],'gelcoat','sheer-stripe');
    }
  }
  sealHullEnd(face,rings[0],'workPaint','transom',-1);
  sealHullEnd(face,rings[stations],'workPaint','stem',1);
  const cabA=length*.04,cabB=length*.32,h=half*.59,glassLow=1.09,roofZ=2.26,doorHalf=Math.min(.46,h*.56);
  box([-length*.48,-half*.88,deckBottom],[cabA,half*.88,deckTop],'deck','aft-deck');
  let port=[cabB,-half*.88,deckTop],starboard=[cabB,half*.88,deckTop];
  for(const ring of rings){
    if(ring[0][0]<=cabB)continue;
    quad(port,starboard,ring[8],ring[0],'deck','foredeck');
    port=ring[0];starboard=ring[8];
  }
  // Fixed side/front wall, with an unskinned aft center opening to the real deck.
  for(const side of [-1,1]){
    const y=side*h;
    const wall=[[cabA,y,deckTop],[cabB,y,deckTop],[cabB,y,glassLow],[cabA,y,glassLow]];
    quad(...(side<0?wall:wall.reverse()),'gelcoat','wheelhouse');
  }
  quad([cabB,-h,deckTop],[cabB,h,deckTop],[cabB,h,glassLow],[cabB,-h,glassLow],'gelcoat','wheelhouse');
  for(const [lo,hi] of [[-h,-doorHalf],[doorHalf,h]])
    quad([cabA,lo,deckTop],[cabA,hi,deckTop],[cabA,hi,glassLow],[cabA,lo,glassLow],'gelcoat','wheelhouse');
  box([cabA,-h,deckBottom],[cabB,h,deckTop],'deck','cabin-floor');
  for(const side of [-1,1]){
    const y=side*h;
    for(let i=0;i<3;i++){
      const xa=cabA+(cabB-cabA)*i/3,xb=cabA+(cabB-cabA)*(i+1)/3;
      const pane=[[xa,y,glassLow],[xb,y,glassLow],[xb-.075,y,roofZ-.025],[xa-.075,y,roofZ-.025]];
      quad(...(side<0?pane:pane.reverse()),'glass','cabin-glass');
      tube([xa,y,glassLow],[xa-.075,y,roofZ-.025],.027,'metal','window-frame');
      tube([xa,y,glassLow],[xb,y,glassLow],.022,'metal','window-frame');
    }
    tube([cabB,y,glassLow],[cabB-.075,y,roofZ-.025],.027,'metal','window-frame');
    tube([cabA-.075,y,roofZ-.025],[cabB-.075,y,roofZ-.025],.022,'metal','window-frame');
  }
  for(const [x,topX] of [[cabB,cabB-.075]]){
    for(const side of [-1,1]){
      const y0=side<0?-h:0,y1=side<0?0:h;
      quad([x,y0,glassLow],[x,y1,glassLow],[topX,y1,roofZ-.025],[topX,y0,roofZ-.025],'glass','cabin-glass');
    }
    tube([x,0,glassLow],[topX,0,roofZ-.025],.026,'metal','window-frame');
    tube([x,-h,glassLow],[x,h,glassLow],.022,'metal','window-frame');
    tube([topX,-h,roofZ-.025],[topX,h,roofZ-.025],.022,'metal','window-frame');
  }
  for(const [lo,hi] of [[-h,-doorHalf],[doorHalf,h]]){
    quad([cabA,lo,glassLow],[cabA,hi,glassLow],[cabA-.075,hi,roofZ-.025],[cabA-.075,lo,roofZ-.025],'glass','cabin-glass');
    tube([cabA,lo,deckTop],[cabA-.075,lo,roofZ-.025],.025,'metal','door-jamb');
    tube([cabA,hi,deckTop],[cabA-.075,hi,roofZ-.025],.025,'metal','door-jamb');
    tube([cabA,lo,glassLow],[cabA,hi,glassLow],.022,'metal','window-frame');
  }
  tube([cabA-.075,-h,roofZ-.025],[cabA-.075,h,roofZ-.025],.022,'metal','window-frame');
  box([cabA-.13,-h-.13,roofZ-.04],[cabB+.06,h+.13,roofZ+.11],'gelcoat','roof');
  for(const side of [-1,1])tube([cabA-.13,side*(h+.13),roofZ-.025],[cabB+.06,side*(h+.13),roofZ-.025],.015,'metal','roof-seam');
  // Helm and chair remain to starboard of the clear aft access route.
  box([cabB-.52,half*.15,deckTop],[cabB-.12,half*.51,1.21],'gelcoat','helm');
  box([cabB-.48,half*.19,1.20],[cabB-.12,half*.48,1.28],'shadow','helm');
  const wheel=[cabB-.63,half*.35,1.39],r=.16;
  tube([cabB-.35,half*.35,1.24],wheel,.022,'metal','helm');
  for(let i=0;i<16;i++){
    const at=a=>[wheel[0],wheel[1]+r*Math.cos(a),wheel[2]+r*Math.sin(a)];
    tube(at(i*Math.PI/8),at((i+1)*Math.PI/8),.012,'metal','helm');
    if(i%4===0)tube(wheel,at(i*Math.PI/8),.009,'metal','helm');
  }
  const chairX=cabB-1.35,chairY=half*.32;
  box([chairX-.11,chairY-.10,glassLow-.02],[chairX+.11,chairY+.10,1.34],'metal','captain-seat');
  box([chairX-.25,chairY-.24,1.31],[chairX+.25,chairY+.24,1.43],'upholstery','captain-seat');
  quad([chairX-.25,chairY-.24,1.38],[chairX-.25,chairY+.24,1.38],[chairX-.39,chairY+.22,1.79],[chairX-.39,chairY-.22,1.79],'upholstery','captain-seat');
  // Side walkways and low working rails. The stern remains open for the tow gear.
  for(const side of [-1,1]){
    const y=side*half*.82,z=deckTop+.43;let previous;
    for(const i of [.1,.25,.4,.55,.7,.85].map(t=>Math.max(1,Math.round(t*stations))).filter((n,k,a)=>k===0||n!==a[k-1])){
      const x=rings[i][0][0],root=[x,y,deckTop],top=[x,y,z];
      tube(root,top,.023,'metal','deck-rail');
      if(previous)tube(previous,top,.021,'metal','deck-rail');
      previous=top;
    }
  }
  // Powered towing winch. The drum is an actual radial shell with end flanges.
  const winchX=-length*.27,winchZ=.83,drumR=.22,drumHalf=half*.29;
  for(const side of [-1,1])box([winchX-.33,side*drumHalf-.07,deckTop],[winchX+.33,side*drumHalf+.07,winchZ+.12],'metal','winch');
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
    const p=(angle,y,rad)=>[winchX+rad*Math.cos(angle),y,winchZ+rad*Math.sin(angle)];
    quad(p(a,-drumHalf,drumR),p(b,-drumHalf,drumR),p(b,drumHalf,drumR),p(a,drumHalf,drumR),'metal','winch-drum');
    for(const side of [-1,1]){
      const y=side*drumHalf;
      quad(p(a,y,drumR),p(b,y,drumR),p(b,y,.33),p(a,y,.33),'workPaint','winch-drum');
    }
  }
  tube([winchX,-drumHalf-.12,winchZ],[winchX,drumHalf+.12,winchZ],.036,'metal','winch-drum');
  // Two steel bitts and a stowed towline drawn taut from the drum, not a floating loose end.
  const bittX=-length*.40,bittY=half*.18,bittTop=.93;
  for(const side of [-1,1]){
    tube([bittX,side*bittY,deckTop],[bittX,side*bittY,bittTop],.077,'metal','bitts');
    tube([bittX-.15,side*bittY,bittTop],[bittX+.15,side*bittY,bittTop],.068,'metal','bitts');
  }
  tube([bittX,-bittY,.76],[bittX,bittY,.76],.048,'metal','bitts');
  const ropeStart=[winchX-drumR,0,winchZ],ropeMid=[bittX,bittY*.9,.83],ropeEnd=[bittX,-bittY*.9,.83];
  tube(ropeStart,ropeMid,.026,'rope','hawser');
  tube(ropeMid,ropeEnd,.026,'rope','hawser');
  tube(ropeEnd,[winchX-drumR,-drumHalf*.5,winchZ],.026,'rope','hawser');
  for(const y of [-half*.20,half*.20])tube([-length*.48,y,deckTop],[-length*.48,y,.78],.046,'metal','fairlead');
  tube([-length*.48,-half*.20,.78],[-length*.48,half*.20,.78],.046,'metal','fairlead');
  // Thick rubber sheer belting and hanging tire fenders stand proud of the painted hull.
  for(const side of [-1,1]){
    for(let i=0;i<stations;i++){
      const a=rings[i][side<0?0:8],b=rings[i+1][side<0?0:8];
      tube([a[0],a[1]*1.018,a[2]-.09],[b[0],b[1]*1.018,b[2]-.09],.065,'rubber','rubber-fender');
    }
    for(const t of [.17,.48,.75]){
      const x=length*(t-.5),y=side*(section(t)*1.025+.05),cz=.14,rad=.25;
      for(let j=0;j<12;j++){
        const at=a=>[x+rad*Math.cos(a),y,cz+rad*Math.sin(a)];
        tube(at(j*Math.PI/6),at((j+1)*Math.PI/6),.066,'rubber','rubber-fender');
      }
      tube([x,y,.40],[x,y-.045*side,.50],.022,'metal','fender-hanger');
    }
  }
  // Slanted exhaust stack is aft of the bridge, to port of the towline.
  const sx=-length*.12,sy=-half*.52,sz=2.30,sw=.25,shift=-.11;
  const low=[[sx-sw,sy-sw,deckTop],[sx+sw,sy-sw,deckTop],[sx+sw,sy+sw,deckTop],[sx-sw,sy+sw,deckTop]];
  const high=low.map(p=>[p[0]+shift,p[1],sz]);
  for(let i=0;i<4;i++)quad(low[i],low[(i+1)%4],high[(i+1)%4],high[i],'workPaint','stack');
  quad(high[0],high[1],high[2],high[3],'soot','stack');
  for(let i=0;i<4;i++)tube(high[i],high[(i+1)%4],.023,'soot','stack-rim');
  // Roof-mounted mast, radar/searchlight body, and visible red/green navigation lenses.
  const mastX=cabA+(cabB-cabA)*.57;
  tube([mastX,0,roofZ+.11],[mastX,0,roofZ+.65],.026,'metal','nav-light');
  addWhiteLight({face,quad,tube},[mastX,0,roofZ+.66]);
  box([mastX-.20,-.13,roofZ+.36],[mastX+.21,.13,roofZ+.48],'gelcoat','searchlight');
  box([mastX+.21,-.095,roofZ+.37],[mastX+.24,.095,roofZ+.47],'glass','searchlight');
  for(const side of [-1,1])addSideLight({face,quad},[mastX,side*h*.88,roofZ+.16],side);
  // Stern shaft and broad rudder beneath the transom.
  box([-length*.5-.28,-half*.09,-draft*.57],[-length*.5+.03,half*.09,-draft*.15],'metal','drive');
  tube([-length*.5-.30,0,-draft*.4],[-length*.5-.30,0,-draft*.92],.036,'metal','drive');
  box([-length*.5-.37,-half*.15,-draft*.95],[-length*.5-.25,half*.15,-draft*.77],'metal','drive');
  for(const ring of rings)for(const [key,j] of [['port',0],['starboard',8]]){
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([...ring[j]]);
  }
  return scene;
}
