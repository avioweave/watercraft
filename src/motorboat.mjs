import { createScene } from './scene.mjs';

// Compact pilothouse launch. Sections, deck opening and superstructure share one coordinate frame.
export function createMotorboat({length=6,beam=2.2,draft=0.35,stations=16}={}) {
  if (![length,beam,draft].every(n=>Number.isFinite(n)&&n>0) || !Number.isInteger(stations)||stations<6||stations>128) throw new RangeError('Positive finite dimensions and 6–128 stations required');
  const {scene,quad,box,tube,face} = createScene();
  const half=beam/2, rim=0.12, floor=0.09;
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
    scene.gunwales.port.push(scene.vertices.length); // replaced with indexed rail points below
  }
  scene.gunwales.port=[]; scene.gunwales.starboard=[];
  for(let i=0;i<stations;i++) for(let j=0;j<6;j++) {
    quad(rings[i][j],rings[i+1][j],rings[i+1][j+1],rings[i][j+1],j===2||j===3?'bottom':'gelcoat','hull');
  }
  for(let j=0;j<6;j++) {
    quad(rings[0][j],rings[0][j+1],[rings[0][j+1][0]-.015,rings[0][j+1][1],floor],[rings[0][j][0]-.015,rings[0][j][1],floor],'gelcoat','transom');
  }
  // Interior floor, recessed below the sheer; gunwale is an actual raised walkway.
  quad([-length*.48,-half*.83,floor],[length*.29,-half*.75,floor],[length*.29,half*.75,floor],[-length*.48,half*.83,floor],'deck','deck');
  for(let i=0;i<stations;i++) {
    const a=rings[i], b=rings[i+1];
    const yiA=Math.min(Math.abs(a[0][1])*.77,half*.78), yiB=Math.min(Math.abs(b[0][1])*.77,half*.78);
    for(const side of [-1,1]) {
      const outer=side===-1?0:6;
      quad(a[outer],b[outer],[b[outer][0],side*yiB,floor],[a[outer][0],side*yiA,floor],'deck','deck');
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
  const h=half*.70, cabA=length*.04, cabB=length*.31, roofZ=0.99+beam*.09;
  // Cabin plinth touches the recessed deck; walls are below the glazing, not floating above it.
  box([cabA,-h,floor],[cabB,h,.48],'gelcoat','cabin');
  const frontLow=[cabB,-h,.48],frontTop=[cabB-.12,-h,roofZ-.055];
  const rearLow=[cabA,-h,.48],rearTop=[cabA+.09,-h,roofZ-.055];
  // Individual panes are bounded by mullions and sills that follow the sloped cabin faces.
  for(const s of [-1,1]) {
    const y=s*h, split=(cabA+cabB)/2;
    const a0=[cabA,y,.48],a1=[cabA+.09,y,roofZ-.055];
    const mid0=[split,y,.48],mid1=[split-.015,y,roofZ-.055];
    const b0=[cabB,y,.48],b1=[cabB-.12,y,roofZ-.055];
    quad(a0,mid0,mid1,a1,'glass','windshield');
    quad(mid0,b0,b1,mid1,'glass','windshield');
    for(const [p,q] of [[a0,a1],[mid0,mid1],[b0,b1],[a0,b0],[a1,b1]]) tube(p,q,.021,'metal','window-frame');
    // A dark waistline makes the glazing read as an aperture in a real cabin shell.
    tube([cabA,y,.48],[cabB,y,.48],.025,'shadow','window-frame');
  }
  const frontMidLow=[cabB,0,.48],frontMidTop=[cabB-.12,0,roofZ-.055];
  quad(frontLow,frontMidLow,frontMidTop,frontTop,'glass','windshield');
  quad(frontMidLow,[cabB,h,.48],[cabB-.12,h,roofZ-.055],frontMidTop,'glass','windshield');
  quad(rearLow,[cabA+.09,-h,roofZ-.055],[cabA+.09,0,roofZ-.055],[cabA,0,.48],'glass','windshield');
  quad([cabA,0,.48],[cabA+.09,0,roofZ-.055],[cabA+.09,h,roofZ-.055],[cabA,h,.48],'glass','windshield');
  for(const [p,q] of [[frontMidLow,frontMidTop],[frontLow,[cabB,h,.48]],[frontTop,[cabB-.12,h,roofZ-.055]],[[cabA,-h,.48],[cabA,h,.48]],[[cabA+.09,-h,roofZ-.055],[cabA+.09,h,roofZ-.055]]]) tube(p,q,.021,'metal','window-frame');
  box([cabA+.035,-h-.045,roofZ-.06],[cabB-.055,h+.045,roofZ+.045],'gelcoat','roof');
  const x0=cabA+.035,x1=cabB-.055,y0=-h-.045,y1=h+.045;
  for(const [p,q] of [[ [x0,y0,roofZ-.052],[x1,y0,roofZ-.052] ],[ [x1,y0,roofZ-.052],[x1,y1,roofZ-.052] ],[ [x1,y1,roofZ-.052],[x0,y1,roofZ-.052] ],[ [x0,y1,roofZ-.052],[x0,y0,roofZ-.052] ]]) tube(p,q,.012,'metal','roof-seam');
  // Helm console and wheel are rooted in the deck, with an instrument face and steering column.
  box([cabA-.22,half*.15,floor],[cabA+.02,half*.58,.45],'gelcoat','helm');
  box([cabA-.13,half*.2,.44],[cabA+.025,half*.56,.52],'shadow','dashboard');
  const wheelCenter=[cabA-.27,half*.39,.66],wheelRadius=.145;
  tube([cabA-.1,half*.39,.49],wheelCenter,.024,'metal','helm-wheel');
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
  // Outboard casing and propeller behind the stern transom.
  box([-length*.5-.22,-half*.16,-draft*.3],[-length*.5+.03,half*.16,.38],'metal','propulsion');
  tube([-length*.5-.24,0,-draft*.3],[-length*.5-.24,0,-draft*.88],.035,'metal','propulsion');
  for(const sign of [-1,1]) box([-length*.5-.29,sign<0?-.18:0,-draft*.88],[-length*.5-.22,sign<0?0:.18,-draft*.72],'metal','propulsion');
  // Existing API: ordered gunwale indices point into the same global vertex buffer.
  for(let i=0;i<=stations;i++) for(const [key,j] of [['port',0],['starboard',6]]) {
    scene.gunwales[key].push(scene.vertices.length);
    scene.vertices.push([...rings[i][j]]);
  }
  return scene;
}
