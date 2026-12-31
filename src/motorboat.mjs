import { createScene } from './scene.mjs';

// Compact pilothouse launch. Sections, deck opening and superstructure share one coordinate frame.
export function createMotorboat({length=6,beam=2.2,draft=0.35,stations=16}={}) {
  if (![length,beam,draft].every(n=>Number.isFinite(n)&&n>0) || !Number.isInteger(stations)||stations<6||stations>128) throw new RangeError('Positive finite dimensions and 6–128 stations required');
  const {scene,quad,box,tube} = createScene();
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
  for(const s of [-1,1]) {
    const y=s*h;
    quad([cabA,y,.48],[cabB,y,.48],[cabB-.12,y,roofZ-.055],[cabA+.09,y,roofZ-.055],'glass','windshield');
    tube([cabA,y,.48],[cabA+.09,y,roofZ-.055],.018,'metal','window-frame');
    tube([cabB,y,.48],[cabB-.12,y,roofZ-.055],.018,'metal','window-frame');
  }
  quad(frontLow,[cabB,h,.48],[cabB-.12,h,roofZ-.055],frontTop,'glass','windshield');
  quad(rearLow,[cabA+.09,-h,roofZ-.055],[cabA+.09,h,roofZ-.055],[cabA,h,.48],'glass','windshield');
  box([cabA+.035,-h-.045,roofZ-.06],[cabB-.055,h+.045,roofZ+.045],'gelcoat','roof');
  // Helm faces the windshield and two upholstered seats stand on short integrated bases.
  box([cabA-.22,half*.15,floor],[cabA+.02,half*.58,.45],'gelcoat','helm');
  tube([cabA-.23,half*.39,.45],[cabA-.23,half*.39,.59],.034,'metal','helm');
  for(const side of [-1,1]) {
    const y=side*half*.40, x=-length*.14, sw=half*.26;
    box([x-.21,y-sw,floor],[x+.21,y+sw,.41],'metal',side<0?'port-seat':'starboard-seat');
    box([x-.27,y-sw-.025,.4],[x+.27,y+sw+.025,.53],'upholstery',side<0?'port-seat':'starboard-seat');
    box([x-.28,y-sw-.025,.52],[x-.17,y+sw+.025,.85],'upholstery',side<0?'port-seat':'starboard-seat');
  }
  // Bow rail follows the sheer and stanchions terminate on the gunwale rather than in midair.
  for(const side of [-1,1]) {
    let previous;
    for(let i=Math.ceil(stations*.52);i<=stations;i+=2) {
      const p=rings[i][side<0?0:6], top=[p[0],p[1],p[2]+.32];
      tube(p,top,.018,'metal','bow-rail');
      if(previous) tube(previous,top,.016,'metal','bow-rail');
      previous=top;
    }
  }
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
