import { createScene, marineMaterials, sealHullEnd } from './scene.mjs';
import { addSideLight, addWhiteLight, addOutboards, addJerryCan } from './fittings.mjs';

// Compact pilothouse launch. Sections, deck opening and superstructure share one coordinate frame.
export function createMotorboat({length=6,beam=2.2,draft=0.35,stations=16,outboards=1}={}) {
  if (![length,beam,draft].every(n=>Number.isFinite(n)&&n>0) || !Number.isInteger(stations)||stations<6||stations>128) throw new RangeError('Positive finite dimensions and 6–128 stations required');
  const {scene,quad,box,tube,face} = createScene({
    ...marineMaterials,
    portLens:{color:'#ba343b',roughness:.25,emissive:'#722025',emissiveIntensity:.35,finish:'illustrative port lens'},
    starboardLens:{color:'#319c79',roughness:.25,emissive:'#164d39',emissiveIntensity:.35,finish:'illustrative starboard lens'},
    whiteLens:{color:'#f6f4e7',roughness:.2,emissive:'#eeeecc',emissiveIntensity:.35,finish:'illustrative white lens'},
    safetyRed:{color:'#cf4938',roughness:.5,finish:'illustrative safety accessory'},
    outboardPaint:{color:'#333f46',roughness:.31,finish:'painted removable outboard cowl'},
  });
  const half=beam/2, rim=0.53, floor=0.09;
  const rings=[];
  for(let i=0;i<=stations;i++) {
    const t=i/stations, x=length*(t-.5);
    // Stern is full, bow sweeps to a rounded stem. Chine and bottom have separate curvature.
    const taper=0.14+0.86*Math.min(1,Math.pow((1-t)/0.23,0.64));
    const sheer=rim+0.13*Math.pow(Math.abs(2*t-1),2);
    const w=half*taper;
    rings.push([
      [x,-w,sheer],[x,-w*.94,-draft*.4],[x,-w*.72,-draft*.85],
      [x,0,-draft],[x,w*.72,-draft*.85],[x,w*.94,-draft*.4],[x,w,sheer],
    ]);
  }
  scene.gunwales.port=[]; scene.gunwales.starboard=[];
  for(let i=0;i<stations;i++) for(let j=0;j<6;j++) {
    quad(rings[i][j+1],rings[i+1][j+1],rings[i+1][j],rings[i][j],j===2||j===3?'bottom':'gelcoat','hull');
  }
  for(let j=0;j<6;j++) {
    quad(rings[0][j],rings[0][j+1],[rings[0][j+1][0]-.015,rings[0][j+1][1],floor],[rings[0][j][0]-.015,rings[0][j][1],floor],'gelcoat','transom');
  }
  sealHullEnd(face,rings[stations],'gelcoat','bow-cap',1);
  // Sides of the raised transom remain closed, with a port boarding notch.
  const gate=outboards===1?[-half*.68,-half*.34]:[-Math.min(.28,half*.25),Math.min(.28,half*.25)];
  for(const [a,b] of [[-half,gate[0]],[gate[1],half]])
    quad([-length*.5-.012,a,floor],[-length*.5-.012,a,rim+.13],[-length*.5-.012,b,rim+.13],[-length*.5-.012,b,floor],'gelcoat','transom');
  // One grounded aft sole; the separate cabin sole begins at the door threshold.
  const cabA=length*.04,cabB=length*.31,h=half*.70;
  quad([-length*.48,-half*.72,floor],[cabA,-half*.72,floor],[cabA,half*.72,floor],[-length*.48,half*.72,floor],'deck','deck');
  for(const side of [-1,1])
    quad([cabA,side*h,floor],[cabB,side*h,floor],[cabB,side*half*.72,floor],[cabA,side*half*.72,floor],'deck','deck');
  for(let i=0;i<stations;i++) {
    const a=rings[i], b=rings[i+1];
    const yiA=Math.min(Math.abs(a[0][1])*.77,half*.72), yiB=Math.min(Math.abs(b[0][1])*.77,half*.72);
    for(const side of [-1,1]) {
      const outer=side===-1?0:6;
      if(a[outer][0]>=length*.29)continue;
      const t=Math.min(1,(length*.29-a[outer][0])/(b[outer][0]-a[outer][0]));
      const end=a[outer].map((v,k)=>v+(b[outer][k]-v)*t),yi=yiA+(yiB-yiA)*t;
      quad(a[outer],end,[end[0],side*yi,end[2]],[a[outer][0],side*yiA,a[outer][2]],'gelcoat','bulwark-cap');
      quad([a[outer][0],side*yiA,a[outer][2]],[end[0],side*yi,end[2]],[end[0],side*yi,floor],[a[outer][0],side*yiA,floor],'gelcoat','bulwark-inner');
    }
  }
  // Flush foredeck closes the open bow and meets the cabin's forward base.
  let previousPort=[length*.29,-half*.75,floor], previousStarboard=[length*.29,half*.75,floor];
  for(let i=0;i<=stations;i++) {
    if(rings[i][0][0] <= length*.29) continue;
    const p=rings[i][0], s=rings[i][6];
    quad(previousPort,previousStarboard,s,p,'deck','bow-deck');
    previousPort=p; previousStarboard=s;
  }
  const roofZ=1.93+beam*.03;
  const doorHalf=Math.min(.41,h*.62);
  // Segmented fixed skin leaves the complete aft doorway open, floor to roof.
  quad([cabA,-h,floor],[cabB,-h,floor],[cabB,-h,.48],[cabA,-h,.48],'gelcoat','cabin');
  quad([cabA,h,.48],[cabB,h,.48],[cabB,h,floor],[cabA,h,floor],'gelcoat','cabin');
  quad([cabB,-h,floor],[cabB,h,floor],[cabB,h,.48],[cabB,-h,.48],'gelcoat','cabin');
  for(const [lo,hi] of [[-h,-doorHalf],[doorHalf,h]])
    quad([cabA,lo,floor],[cabA,hi,floor],[cabA,hi,.48],[cabA,lo,.48],'gelcoat','cabin');
  quad([cabA,-h,floor],[cabB,-h,floor],[cabB,h,floor],[cabA,h,floor],'deck','cabin-floor');
  const frontLow=[cabB,-h,.48],frontTop=[cabB-.12,-h,roofZ-.055];
  // Individual panes are bounded by mullions and sills that follow the sloped cabin faces.
  for(const s of [-1,1]) {
    const y=s*h, split=(cabA+cabB)/2;
    const a0=[cabA,y,.48],a1=[cabA+.09,y,roofZ-.055];
    const mid0=[split,y,.48],mid1=[split-.015,y,roofZ-.055];
    const b0=[cabB,y,.48],b1=[cabB-.12,y,roofZ-.055];
    const aftPane=[a0,mid0,mid1,a1],forwardPane=[mid0,b0,b1,mid1];
    quad(...(s<0?aftPane:aftPane.reverse()),'glass','windshield');
    quad(...(s<0?forwardPane:forwardPane.reverse()),'glass','windshield');
    for(const [p,q] of [[a0,a1],[mid0,mid1],[b0,b1],[a0,b0],[a1,b1]]) tube(p,q,.021,'metal','window-frame');
    // A dark waistline makes the glazing read as an aperture in a real cabin shell.
    tube([cabA,y,.48],[cabB,y,.48],.025,'shadow','window-frame');
  }
  const frontMidLow=[cabB,0,.48],frontMidTop=[cabB-.12,0,roofZ-.055];
  quad(frontLow,frontMidLow,frontMidTop,frontTop,'glass','windshield');
  quad(frontMidLow,[cabB,h,.48],[cabB-.12,h,roofZ-.055],frontMidTop,'glass','windshield');
  for(const [lo,hi] of [[-h,-doorHalf],[doorHalf,h]]) {
    quad([cabA,lo,.48],[cabA,hi,.48],[cabA+.09,hi,roofZ-.055],[cabA+.09,lo,roofZ-.055],'glass','windshield');
    if(Math.abs(lo)<h)tube([cabA,lo,.48],[cabA+.09,lo,roofZ-.055],.021,'metal','door-jamb');
    if(Math.abs(hi)<h)tube([cabA,hi,.48],[cabA+.09,hi,roofZ-.055],.021,'metal','door-jamb');
  }
  for(const [p,q] of [[frontMidLow,frontMidTop],[frontLow,[cabB,h,.48]],[frontTop,[cabB-.12,h,roofZ-.055]],[[cabA+.09,-h,roofZ-.055],[cabA+.09,h,roofZ-.055]]]) tube(p,q,.021,'metal','window-frame');
  box([cabA+.035,-h-.045,roofZ-.06],[cabB-.055,h+.045,roofZ+.045],'gelcoat','roof');
  addWhiteLight({face,quad,tube},[(cabA+cabB)*.5,0,roofZ+.36],roofZ+.04);
  const x0=cabA+.035,x1=cabB-.055,y0=-h-.045,y1=h+.045;
  for(const [p,q] of [[ [x0,y0,roofZ-.052],[x1,y0,roofZ-.052] ],[ [x1,y0,roofZ-.052],[x1,y1,roofZ-.052] ],[ [x1,y1,roofZ-.052],[x0,y1,roofZ-.052] ],[ [x0,y1,roofZ-.052],[x0,y0,roofZ-.052] ]]) tube(p,q,.012,'metal','roof-seam');
  // Helm and seat are actually inside, set to starboard of the clear center route.
  const helmY0=half*.20,helmY1=half*.61,helmA=cabB-.43,helmB=cabB-.15;
  quad([helmA,helmY0,floor],[helmB,helmY0,floor],[helmB-.04,helmY0,.69],[helmA+.06,helmY0,.69],'gelcoat','helm');
  quad([helmA,helmY1,floor],[helmB,helmY1,floor],[helmB-.04,helmY1,.69],[helmA+.06,helmY1,.69],'gelcoat','helm');
  quad([helmA,helmY0,floor],[helmA,helmY1,floor],[helmA+.06,helmY1,.69],[helmA+.06,helmY0,.69],'gelcoat','helm');
  quad([helmB,helmY0,floor],[helmB,helmY1,floor],[helmB-.04,helmY1,.69],[helmB-.04,helmY0,.69],'gelcoat','helm');
  box([cabB-.42,half*.23,.69],[cabB-.14,half*.59,.745],'shadow','dashboard');
  const seatX=cabA+.40,seatY=half*.43,seatW=half*.20;
  box([seatX-.09,seatY-.08,floor],[seatX+.09,seatY+.08,.51],'metal','cabin-seat');
  for(let i=0;i<20;i++){
    const at=t=>[seatX+.22*Math.cos(t),seatY+seatW*Math.sin(t),.56];
    const a=at(i*Math.PI/10),b=at((i+1)*Math.PI/10);
    quad([a[0],a[1],.48],[b[0],b[1],.48],b,a,'upholstery','cabin-seat');
    face([a,b,[seatX,seatY,.60]],'upholstery','cabin-seat');
  }
  quad([seatX-.18,seatY-seatW,.54],[seatX-.18,seatY+seatW,.54],[seatX-.32,seatY+seatW*.86,1.04],[seatX-.32,seatY-seatW*.86,1.04],'upholstery','cabin-seat');
  quad([seatX-.33,seatY-seatW,.54],[seatX-.18,seatY-seatW,.54],[seatX-.32,seatY-seatW*.86,1.04],[seatX-.39,seatY-seatW*.86,1.04],'upholstery','cabin-seat');
  quad([seatX-.18,seatY+seatW,.54],[seatX-.33,seatY+seatW,.54],[seatX-.39,seatY+seatW*.86,1.04],[seatX-.32,seatY+seatW*.86,1.04],'upholstery','cabin-seat');
  for(const y of [half*.29,half*.41,half*.53]){
    const cx=cabB-.428,cz=.765,r=.038;
    for(let i=0;i<12;i++){
      const at=t=>[cx,y+r*Math.cos(t),cz+r*Math.sin(t)];
      face([at(i*Math.PI/6),at((i+1)*Math.PI/6),[cx-.003,y,cz]],'metal','dashboard-controls');
    }
  }
  tube([cabB-.45,half*.63,.73],[cabB-.50,half*.63,.84],.014,'metal','dashboard-controls');
  tube([cabB-.50,half*.63,.84],[cabB-.52,half*.63,.87],.027,'shadow','dashboard-controls');
  const wheelCenter=[cabB-.52,half*.40,.87],wheelRadius=.145;
  tube([cabB-.36,half*.40,.7],wheelCenter,.024,'metal','helm-wheel');
  for(let i=0;i<16;i++) {
    const angle=i*Math.PI/8,next=(i+1)*Math.PI/8;
    const at=t=>[wheelCenter[0],wheelCenter[1]+wheelRadius*Math.cos(t),wheelCenter[2]+wheelRadius*Math.sin(t)];
    tube(at(angle),at(next),.012,'metal','helm-wheel');
    if(i%4===0)tube(wheelCenter,at(angle),.011,'metal','helm-wheel');
  }
  for(const side of [-1,1]) {
    const y=side*half*.40, x=-length*.14, sw=half*.26, name=side<0?'port-seat':'starboard-seat';
    box([x-.15,y-sw*.35,floor],[x+.15,y+sw*.35,.40],'metal',name);
    // Rounded, domed 24-section cushion over a compact pedestal; seam follows its edge.
    const edge=[];
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
      edge.push([x+.29*Math.sign(c)*Math.pow(Math.abs(c),.7),y+(sw+.025)*Math.sign(s)*Math.pow(Math.abs(s),.7),.49]);
    }
    for(let i=0;i<24;i++) {
      const a=edge[i],b=edge[(i+1)%24],lowA=[a[0]*.98+x*.02,a[1],.39],lowB=[b[0]*.98+x*.02,b[1],.39];
      quad(lowA,lowB,b,a,'upholstery',name);
      face([a,b,[x,y,.545]],'upholstery',name);
      tube(a,b,.006,'shadow','seat-seam');
    }
    // Reclined backrest meets the cushion rather than hovering behind it.
    const back=[ [x-.23,y-sw,.47],[x-.23,y+sw,.47],[x-.34,y+sw*.86,.89],[x-.34,y-sw*.86,.89] ];
    quad(back[0],back[1],back[2],back[3],'upholstery',name);
    quad([x-.33,y-sw,.47],back[0],back[3],[x-.43,y-sw*.86,.89],'upholstery',name);
    quad(back[1],[x-.33,y+sw,.47],[x-.43,y+sw*.86,.89],back[2],'upholstery',name);
    quad(back[3],back[2],[x-.43,y+sw*.86,.89],[x-.43,y-sw*.86,.89],'upholstery',name);
    tube(back[3],back[2],.007,'shadow','seat-seam');
    for(const sign of [-1,1]) {
      const railY=y+sign*sw*.9;
      tube([x-.12,railY,.44],[x-.12,railY,.69],.014,'metal','seat-armrest');
      tube([x-.3,railY,.69],[x+.14,railY,.69],.023,'upholstery','seat-armrest');
    }
  }
  // Bow rail follows the sheer and stanchions terminate on the gunwale rather than in midair.
  const railIndices=[];
  for(let i=Math.ceil(stations*.52);i<=stations;i+=2)railIndices.push(i);
  if(railIndices.at(-1)!==stations)railIndices.push(stations);
  for(const side of [-1,1]) {
    let previous;
    for(const i of railIndices) {
      const p=rings[i][side<0?0:6], top=[p[0],p[1],p[2]+.32];
      tube(p,top,.023,'metal','bow-rail');
      if(previous) tube(previous,top,.022,'metal','bow-rail');
      previous=top;
    }
  }
  const stem=rings[stations];
  tube([stem[0][0],stem[0][1],stem[0][2]+.32],[stem[6][0],stem[6][1],stem[6][2]+.32],.022,'metal','bow-rail');
  // Illustrative fixtures only: position and equipment are not a compliance claim.
  for(const side of [-1,1]) {
    const p=rings[Math.ceil(stations*.78)][side<0?0:6],y=p[1]*.92;
    addSideLight({face,quad},[p[0],y,p[2]+.09],side);
    const mark=rings[Math.ceil(stations*.82)][side<0?0:6],plateY=mark[1]*.99;
    box([mark[0]-.09,plateY-.008,mark[2]-.15],[mark[0]+.09,plateY+.008,mark[2]-.035],'shadow','id-plate');
  }
  box([-length*.16,half*.55,floor],[-length*.09,half*.64,.53],'safetyRed','fire-gear');
  tube([-length*.125,half*.595,.53],[-length*.125,half*.595,.59],.012,'metal','fire-gear');
  addJerryCan({face,quad,tube},[-length*.36,-half*.58,floor+.02]);
  addOutboards({scene,face,quad,tube},{transomX:-length*.5,beam,draft,count:outboards});
  // Existing API: ordered gunwale indices point into the same global vertex buffer.
  for(let i=0;i<=stations;i++) for(const [key,j] of [['port',0],['starboard',6]]) {
    scene.gunwales[key].push(scene.vertices.length);
    scene.vertices.push([...rings[i][j]]);
  }
  return scene;
}
