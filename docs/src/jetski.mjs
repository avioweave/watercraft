import {createScene} from './scene.mjs';

export function createJetSki({length=3.2,beam=1.15,draft=.2,stations=16}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128) throw new RangeError('Invalid jet ski dimensions or stations');
  const {scene,quad,box,tube,face}=createScene();
  const half=beam/2, rings=[];
  for(let i=0;i<=stations;i++) {
    const t=i/stations,x=length*(t-.5),w=half*(.38+.62*Math.pow(Math.sin(Math.PI*(.12+.84*t)),.7))*(1-.86*t*t*t);
    const z=.12+.2*t*t;
    rings.push([[x,-w,z],[x,-w*.9,-draft*.55],[x,0,-draft],[x,w*.9,-draft*.55],[x,w,z]]);
  }
  for(let i=0;i<stations;i++) {
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<4;j++) quad(a[j],b[j],b[j+1],a[j+1],j===1||j===2?'bottom':'gelcoat','hull');
    // Closed, convex foredeck rises toward the tapered nose; aft walkways are separate footwells.
    if(i>=Math.floor(stations*.44)) {
      quad(a[0],b[0],[b[0][0],0,b[0][2]+.10],[a[0][0],0,a[0][2]+.10],'gelcoat','bow-deck');
      quad([a[0][0],0,a[0][2]+.10],[b[0][0],0,b[0][2]+.10],b[4],a[4],'gelcoat','bow-deck');
    } else for(const side of [-1,1]) {
      const j=side<0?0:4, inner=side*half*.32;
      quad(a[j],b[j],[b[j][0],inner,.08],[a[j][0],inner,.08],'deck','footwell');
    }
  }
  const tip=rings[stations];
  for(let j=0;j<4;j++) face([tip[j],tip[j+1],[length*.5+.01,0,-draft*.38]],j===1||j===2?'bottom':'gelcoat','stem-cap');
  face([tip[0],[length*.5+.01,0,tip[0][2]+.1],tip[4]],'gelcoat','stem-cap');
  quad(rings[0][0],rings[0][4],rings[0][3],rings[0][1],'gelcoat','transom');
  // Saddle bridges the pair of recessed standing wells with a raised padded profile.
  const y=half*.30;
  box([-length*.31,-y,.08],[length*.10,y,.31],'gelcoat','saddle');
  box([-length*.29,-y*.92,.31],[length*.04,y*.92,.43],'upholstery','saddle');
  box([length*.04,-y*.75,.29],[length*.14,y*.75,.6],'gelcoat','console');
  tube([length*.11,-half*.36,.62],[length*.11,half*.36,.62],.025,'metal','handlebar');
  tube([length*.11,0,.52],[length*.11,0,.62],.025,'metal','handlebar');
  // A jet drive has an aft nozzle rather than a decorative outboard propeller.
  box([-length*.5-.1,-half*.12,-draft*.6],[-length*.5+.08,half*.12,-draft*.3],'metal','jet-nozzle');
  for(let i=0;i<=stations;i++) for(const [key,j] of [['port',0],['starboard',4]]) {
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([...rings[i][j]]);
  }
  return scene;
}
