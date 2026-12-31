import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';
import {addSideLight,addWhiteLight} from './fittings.mjs';

// Compact sightseeing launch: a single displacement hull, open passenger deck,
// forward wheelhouse and covered rows. +X bow, +Y starboard, +Z upward, metres.
export function createTourBoat({length=11.4,beam=3.2,draft=.55,stations=24}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128)throw new RangeError('Positive finite dimensions and 8–128 stations required');
  const materials={...marineMaterials,accent:{color:'#1f5766',roughness:.4,finish:'painted sheer stripe'},canvas:{color:'#e8dcc0',roughness:.86,opacity:.97,finish:'woven tour canopy'},seatBacking:{color:'#8e9389',roughness:.86,finish:'marine vinyl back'},portLens:{color:'#d6443e',roughness:.2,emissive:'#722025',emissiveIntensity:.35,finish:'illustrative port lens'},starboardLens:{color:'#4eb687',roughness:.2,emissive:'#164d39',emissiveIntensity:.35,finish:'illustrative starboard lens'},whiteLens:{color:'#f6f4e7',roughness:.2,emissive:'#eeeecc',emissiveIntensity:.35,finish:'illustrative white lens'}};
  const {scene,face,quad,box,tube}=createScene(materials);
  const half=beam/2,deckTop=.24,deckBottom=.17,rings=[];
  for(let i=0;i<=stations;i++){
    const t=i/stations,x=length*(t-.5),w=half*(.88+.12*Math.sin(Math.PI*t))*Math.max(.07,Math.pow(Math.min(1,(1-t)/.25),.7));
    const rim=.29+.12*t*t,depth=draft*(.86+.14*t);
    rings.push([[x,-w,rim],[x,-w*.94,-depth*.38],[x,-w*.7,-depth*.83],[x,0,-depth],
      [x,w*.7,-depth*.83],[x,w*.94,-depth*.38],[x,w,rim]]);
  }
  for(let i=0;i<stations;i++){
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<6;j++)quad(a[j+1],b[j+1],b[j],a[j],j===2||j===3?'bottom':'gelcoat','hull');
    for(const j of [0,6]){
      const p=a[j],q=b[j];
      quad(p,q,[q[0],q[1]*.985,q[2]-.075],[p[0],p[1]*.985,p[2]-.075],'accent','sheer-stripe');
    }
  }
  sealHullEnd(face,rings[0],'gelcoat','transom',-1);
  sealHullEnd(face,rings[stations],'gelcoat','stem',1);
  const cabA=length*.20,cabB=length*.39,h=half*.72,roofZ=2.12,windowLow=.76,windowHigh=roofZ-.055,doorHalf=Math.min(.46,h*.6);
  // The passenger slab ends at the house threshold; a separate grounded floor continues forward.
  box([-length*.47,-half*.90,deckBottom],[cabA,half*.90,deckTop],'deck','passenger-deck');
  let port=[length*.39,-half*.9,deckTop],starboard=[length*.39,half*.9,deckTop];
  for(const ring of rings){
    if(ring[0][0]<=length*.39)continue;
    quad(port,starboard,ring[6],ring[0],'deck','bow-deck');
    port=ring[0];starboard=ring[6];
  }
  // The fixed shell stops at the aft doorway; its floor continues across the threshold.
  for(const side of [-1,1]){
    const y=side*h;
    const wall=[[cabA,y,deckTop],[cabB,y,deckTop],[cabB,y,windowLow],[cabA,y,windowLow]];
    quad(...(side<0?wall:wall.reverse()),'gelcoat','wheelhouse');
  }
  quad([cabB,-h,deckTop],[cabB,h,deckTop],[cabB,h,windowLow],[cabB,-h,windowLow],'gelcoat','wheelhouse');
  for(const [lo,hi] of [[-h,-doorHalf],[doorHalf,h]])
    quad([cabA,lo,deckTop],[cabA,hi,deckTop],[cabA,hi,windowLow],[cabA,lo,windowLow],'gelcoat','wheelhouse');
  box([cabA,-h,deckBottom],[cabB,h,deckTop],'deck','cabin-floor');
  for(const side of [-1,1]){
    const y=side*h;
    for(let i=0;i<3;i++){
      const xa=cabA+(cabB-cabA)*i/3,xb=cabA+(cabB-cabA)*(i+1)/3;
      const pane=[[xa,y,windowLow],[xb,y,windowLow],[xb-.045,y,windowHigh],[xa-.045,y,windowHigh]];
      quad(...(side<0?pane:pane.reverse()),'glass','windows');
      tube([xa,y,windowLow],[xa-.045,y,windowHigh],.022,'metal','window-frame');
      tube([xa,y,windowLow],[xb,y,windowLow],.022,'metal','window-frame');
    }
    tube([cabB,y,windowLow],[cabB-.045,y,windowHigh],.022,'metal','window-frame');
    tube([cabA-.045,y,windowHigh],[cabB-.045,y,windowHigh],.022,'metal','window-frame');
  }
  for(const [x,topX] of [[cabB,cabB-.045]]){
    for(const side of [-1,1]){
      const y0=side<0?-h:0,y1=side<0?0:h;
      quad([x,y0,windowLow],[x,y1,windowLow],[topX,y1,windowHigh],[topX,y0,windowHigh],'glass','windows');
    }
    tube([x,0,windowLow],[topX,0,windowHigh],.022,'metal','window-frame');
    tube([x,-h,windowLow],[x,h,windowLow],.022,'metal','window-frame');
    tube([topX,-h,windowHigh],[topX,h,windowHigh],.022,'metal','window-frame');
  }
  for(const [lo,hi] of [[-h,-doorHalf],[doorHalf,h]]){
    quad([cabA,lo,windowLow],[cabA,hi,windowLow],[cabA-.045,hi,windowHigh],[cabA-.045,lo,windowHigh],'glass','windows');
    tube([cabA,lo,deckTop],[cabA-.045,lo,windowHigh],.022,'metal','door-jamb');
    tube([cabA,hi,deckTop],[cabA-.045,hi,windowHigh],.022,'metal','door-jamb');
    tube([cabA,lo,windowLow],[cabA,hi,windowLow],.022,'metal','window-frame');
  }
  tube([cabA-.045,-h,windowHigh],[cabA-.045,h,windowHigh],.022,'metal','window-frame');
  box([cabA-.09,-h-.08,roofZ-.06],[cabB+.04,h+.08,roofZ+.06],'gelcoat','roof');
  for(const side of [-1,1])tube([cabA-.09,side*(h+.08),roofZ-.047],[cabB+.04,side*(h+.08),roofZ-.047],.012,'metal','roof-seam');
  // Pilothouse instruments face forward; the captain's chair is planted behind them.
  box([cabB-.58,half*.16,deckTop],[cabB-.12,half*.57,.91],'gelcoat','helm');
  box([cabB-.56,half*.2,.90],[cabB-.12,half*.54,.97],'shadow','helm');
  const wheelCenter=[cabB-.71,half*.37,1.07],wheelR=.18;
  tube([cabB-.42,half*.37,.92],wheelCenter,.025,'metal','helm');
  const captainX=cabB-1.33,captainY=half*.39;
  box([captainX-.12,captainY-.13,.75],[captainX+.12,captainY+.13,.98],'metal','captain-seat');
  box([captainX-.25,captainY-.26,.96],[captainX+.25,captainY+.26,1.08],'upholstery','captain-seat');
  quad([captainX-.23,captainY-.26,1.04],[captainX-.23,captainY+.26,1.04],[captainX-.35,captainY+.24,1.44],[captainX-.35,captainY-.24,1.44],'upholstery','captain-seat');
  quad([captainX-.34,captainY-.26,1.04],[captainX-.34,captainY+.26,1.04],[captainX-.46,captainY+.24,1.44],[captainX-.46,captainY-.24,1.44],'seatBacking','captain-seat');
  for(let i=0;i<16;i++){
    const at=a=>[wheelCenter[0],wheelCenter[1]+wheelR*Math.cos(a),wheelCenter[2]+wheelR*Math.sin(a)];
    tube(at(i*Math.PI/8),at((i+1)*Math.PI/8),.012,'metal','helm');
    if(i%4===0)tube(wheelCenter,at(i*Math.PI/8),.01,'metal','helm');
  }
  // Eight individual passenger seats in two rows beside an unobstructed central aisle.
  for(let row=0;row<4;row++)for(const side of [-1,1]){
    const x=length*(-.34+row*.14),y=side*half*.55,sw=half*.20,name=`passenger-seat-${side<0?'port':'starboard'}-${row+1}`;
    box([x-.14,y-sw*.34,deckTop],[x+.14,y+sw*.34,.54],'metal',name);
    const edge=[];
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
      edge.push([x+.35*Math.sign(c)*Math.abs(c)**.7,y+sw*Math.sign(s)*Math.abs(s)**.7,.65]);
    }
    for(let i=0;i<16;i++){
      const a=edge[i],b=edge[(i+1)%16];
      quad([a[0],a[1],.53],[b[0],b[1],.53],b,a,'upholstery',name);
      face([a,b,[x,y,.69]],'upholstery',name);
      tube(a,b,.006,'shadow','seat-seam');
    }
    const back=[[x-.28,y-sw,.61],[x-.28,y+sw,.61],[x-.41,y+sw*.88,1.09],[x-.41,y-sw*.88,1.09]];
    quad(...back,'upholstery',name);
    quad([x-.39,y-sw,.61],[x-.39,y+sw,.61],[x-.52,y+sw*.88,1.09],[x-.52,y-sw*.88,1.09],'seatBacking',name);
    quad(back[3],back[2],[x-.52,y+sw*.88,1.09],[x-.52,y-sw*.88,1.09],'upholstery',name);
    quad(back[0],[x-.39,y-sw,.61],[x-.52,y-sw*.88,1.09],back[3],'upholstery',name);
    quad(back[1],[x-.39,y+sw,.61],[x-.52,y+sw*.88,1.09],back[2],'upholstery',name);
    tube(back[3],back[2],.008,'shadow','seat-seam');
  }
  // Port-side boarding gap; a ramp pivots at the deck edge rather than floating offshore.
  const gateX=-length*.10,gateHalf=.55,portEdge=-half*.90,landing=-half*1.65;
  const ramp=(x,y,z)=>[x,y,z];
  quad(ramp(gateX-gateHalf,portEdge,deckTop),ramp(gateX+gateHalf,portEdge,deckTop),ramp(gateX+gateHalf,landing,.055),ramp(gateX-gateHalf,landing,.055),'deck','gangway');
  quad(ramp(gateX-gateHalf,portEdge,deckTop-.055),ramp(gateX-gateHalf,landing,0),ramp(gateX+gateHalf,landing,0),ramp(gateX+gateHalf,portEdge,deckTop-.055),'metal','gangway');
  for(const x of [gateX-gateHalf,gateX+gateHalf]){
    // Side pivots, not a crossbar across the walking threshold.
    tube([x,portEdge,deckTop-.04],[x,portEdge,deckTop+.01],.028,'metal','gangway-hinge');
    tube([x,portEdge,deckTop],[x,portEdge,.64],.017,'metal','gangway-rail');
    tube([x,landing,.055],[x,landing,.39],.017,'metal','gangway-rail');
    tube([x,portEdge,.64],[x,landing,.39],.017,'metal','gangway-rail');
  }
  // Continuous starboard rail; port rail stops at the gangway gate.
  for(const side of [-1,1]){
    const y=side*half*.90,z=deckTop+.47;
    const runs=side<0?[[[-length*.46,gateX-gateHalf-.02]],[[gateX+gateHalf+.02,length*.19]]]:[[[-length*.46,length*.19]]];
    for(const [start,end] of runs.flat()){
      const steps=Math.max(2,Math.ceil((end-start)/1.3));let prior;
      for(let i=0;i<=steps;i++){
        const x=start+(end-start)*i/steps,root=[x,y,deckTop],top=[x,y,z];
        tube(root,top,.019,'metal',side<0?'port-rail':'starboard-rail');
        if(prior)tube(prior,top,.018,'metal',side<0?'port-rail':'starboard-rail');
        prior=top;
      }
    }
  }
  // Separate shaded passenger zone, posts rooted on the deck and arched fabric overhead.
  const xA=-length*.41,xB=length*.17,shadeY=half*.82;
  for(const x of [xA,xB])for(const side of [-1,1])tube([x,side*shadeY,deckTop],[x,side*shadeY,1.59],.026,'metal','canopy-post');
  for(let i=0;i<8;i++){
    const ya=shadeY*(i-4)/4,yb=shadeY*(i-3)/4;
    const ht=y=>1.59+.16*(1-(y/shadeY)**2);
    quad([xA,ya,ht(ya)],[xB,ya,ht(ya)],[xB,yb,ht(yb)],[xA,yb,ht(yb)],'canvas','canopy');
  }
  for(const x of [xA,xB])tube([x,-shadeY,1.59],[x,shadeY,1.59],.019,'metal','canopy-frame');
  // Navigation mast and actual red/green lenses on the wheelhouse roof.
  const mastX=cabA+(cabB-cabA)*.55;
  tube([mastX,0,roofZ+.06],[mastX,0,roofZ+.52],.026,'metal','navigation-light');
  addWhiteLight({face,quad,tube},[mastX,0,roofZ+.53]);
  for(const side of [-1,1])addSideLight({face,quad},[mastX,side*h*.81,roofZ+.13],side);
  // Enclosed aft drive casing below the open boarding deck.
  box([-length*.5-.3,-half*.13,-draft*.5],[-length*.5+.06,half*.13,.48],'metal','drive');
  tube([-length*.5-.33,0,-draft*.45],[-length*.5-.33,0,-draft*.94],.041,'metal','drive');
  for(const side of [-1,1])box([-length*.5-.39,side<0?-.2:0,-draft*.94],[-length*.5-.30,side<0?0:.2,-draft*.76],'metal','drive');
  for(const ring of rings)for(const [key,j] of [['port',0],['starboard',6]]){
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([...ring[j]]);
  }
  return scene;
}
