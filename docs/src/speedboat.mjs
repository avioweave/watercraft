import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';

// Open performance runabout: hard-chine planing V, low freeboard and an aft cockpit.
// +X bow, +Y starboard, +Z height from waterline. All dimensions are metres.
export function createSpeedboat({length=6.2,beam=2.1,draft=.28,stations=20}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128) throw new RangeError('Positive finite dimensions and 8–128 stations required');
  const materials={...marineMaterials,accent:{color:'#d8583e',roughness:.35,finish:'painted hull stripe'}};
  const {scene,quad,box,tube,face}=createScene(materials);
  const half=beam/2,sole=.07,rings=[];
  for(let i=0;i<=stations;i++) {
    const t=i/stations,x=length*(t-.5),w=half*(.90+.10*Math.sin(Math.PI*t))*Math.max(.055,Math.pow(Math.min(1,(1-t)/.37),.8));
    const sheer=.17+.19*Math.pow(t,3),v=draft*(.72+.28*t);
    rings.push([[x,-w,sheer],[x,-w*.97,-draft*.35],[x,-w*.79,-v*.86],[x,0,-v],
      [x,w*.79,-v*.86],[x,w*.97,-draft*.35],[x,w,sheer]]);
  }
  for(let i=0;i<stations;i++) {
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<6;j++)quad(a[j],b[j],b[j+1],a[j+1],j===2||j===3?'bottom':'gelcoat','hull');
    for(const j of [0,6]){
      const at=a[j],bt=b[j],side=j===0?-1:1;
      quad(at,bt,[bt[0],bt[1]*.985,bt[2]-.07],[at[0],at[1]*.985,at[2]-.07],'accent','hull-stripe');
      if(i<Math.ceil(stations*.64))quad(at,bt,[bt[0],side*half*.79,sole],[at[0],side*half*.79,sole],'deck','cockpit-coaming');
    }
  }
  sealHullEnd(face,rings[stations],'gelcoat','bow-cap',1);
  // The bow deck closes from the curved screen base to the small pointed stem.
  let port=[length*.13,-half*.79,.19],starboard=[length*.13,half*.79,.19];
  for(const ring of rings) {
    if(ring[0][0]<=length*.13)continue;
    quad(port,starboard,ring[6],ring[0],'gelcoat','bow-deck');
    port=ring[0];starboard=ring[6];
  }
  quad([-length*.46,-half*.77,sole],[length*.13,-half*.77,sole],[length*.13,half*.77,sole],[-length*.46,half*.77,sole],'deck','cockpit-sole');
  // Cockpit transom is a vertical skin rising to the narrow aft swim platform.
  for(let j=0;j<6;j++)quad(rings[0][j],rings[0][j+1],[rings[0][j+1][0]-.01,rings[0][j+1][1],sole],[rings[0][j][0]-.01,rings[0][j][1],sole],'gelcoat','transom');
  box([-length*.49,-half*.61,sole],[-length*.42,half*.61,.18],'deck','swim-step');
  // Four gently curved, individually framed windscreen panes, swept toward the cockpit.
  const screen=[];
  for(let i=0;i<=4;i++) {
    const y=half*.74*(i-2)/2,bulge=1-(y/(half*.74))**2;
    screen.push({low:[length*.13,y,.19],high:[length*.08-.055*bulge,y*.92,.76+.07*bulge]});
  }
  for(let i=0;i<4;i++){
    quad(screen[i].low,screen[i+1].low,screen[i+1].high,screen[i].high,'glass','windscreen');
    tube(screen[i].low,screen[i].high,.017,'metal','windscreen-frame');
    tube(screen[i].high,screen[i+1].high,.015,'metal','windscreen-frame');
    tube(screen[i].low,screen[i+1].low,.023,'metal','windscreen-frame');
  }
  tube(screen[4].low,screen[4].high,.017,'metal','windscreen-frame');
  // Dashboard is attached to the cockpit sole; the wheel column terminates in its instrument face.
  box([length*.015,half*.12,sole],[length*.105,half*.61,.44],'gelcoat','helm');
  box([length*.015,half*.18,.43],[length*.075,half*.57,.52],'shadow','helm');
  const center=[length*.005,half*.37,.58],r=.14;
  tube([length*.045,half*.37,.47],center,.022,'metal','helm-wheel');
  for(let i=0;i<16;i++) {
    const at=a=>[center[0],center[1]+r*Math.cos(a),center[2]+r*Math.sin(a)];
    tube(at(i*Math.PI/8),at((i+1)*Math.PI/8),.011,'metal','helm-wheel');
    if(i%4===0)tube(center,at(i*Math.PI/8),.009,'metal','helm-wheel');
  }
  // Two pedestal buckets use shaped upholstered pads and reclined backrests, not box cushions.
  for(const side of [-1,1]) {
    const y=side*half*.37,x=-length*.15,sw=half*.24,name=side<0?'port-seat':'starboard-seat';
    box([x-.14,y-sw*.36,sole],[x+.14,y+sw*.36,.34],'metal',name);
    const edge=[];
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10,c=Math.cos(a),s=Math.sin(a);
      edge.push([x+.27*Math.sign(c)*Math.abs(c)**.7,y+sw*Math.sign(s)*Math.abs(s)**.7,.43]);
    }
    for(let i=0;i<20;i++){
      const a=edge[i],b=edge[(i+1)%20];
      quad([a[0],a[1],.33],[b[0],b[1],.33],b,a,'upholstery',name);
      face([a,b,[x,y,.47]],'upholstery',name);
      tube(a,b,.005,'shadow','seat-seam');
    }
    const back=[[x-.22,y-sw,.41],[x-.22,y+sw,.41],[x-.34,y+sw*.88,.82],[x-.34,y-sw*.88,.82]];
    quad(...back,'upholstery',name);
    quad([x-.31,y-sw,.41],back[0],back[3],[x-.43,y-sw*.88,.82],'upholstery',name);
    quad(back[1],[x-.31,y+sw,.41],[x-.43,y+sw*.88,.82],back[2],'upholstery',name);
    tube(back[3],back[2],.007,'shadow','seat-seam');
  }
  // A split stern bench leaves a genuine center walkthrough from the swim step.
  const aftY=half*.67,lower=-length*.42,upper=-length*.47,gap=half*.31;
  for(const side of [-1,1]){
    const a=side<0?-aftY:gap,b=side<0?-gap:aftY;
    box([-length*.43,a,sole],[-length*.34,b,.32],'gelcoat','aft-bench');
    box([-length*.44,a,.31],[-length*.30,b,.42],'upholstery','aft-bench');
    quad([lower,a,.39],[lower,b,.39],[upper,b,.59],[upper,a,.59],'upholstery','aft-bench');
    quad([upper,a,.59],[upper,b,.59],[-length*.49,b,.56],[-length*.49,a,.56],'upholstery','aft-bench');
    tube([upper,a,.59],[upper,b,.59],.007,'shadow','aft-bench');
  }
  // Low grab rails follow the cockpit coaming and end in its actual gunwale.
  for(const side of [-1,1]) {
    let previous;
    for(const i of [.15,.35,.55].map(t=>Math.max(1,Math.round(stations*t)))) {
      const root=rings[i][side<0?0:6],top=[root[0],root[1],root[2]+.18];
      tube(root,top,.018,'metal','grab-rail');
      if(previous)tube(previous,top,.018,'metal','grab-rail');
      previous=top;
    }
  }
  // Inboard/sterndrive casing and prop are attached behind the transom.
  box([-length*.5-.23,-half*.11,-draft*.4],[-length*.5+.025,half*.11,.24],'metal','drive');
  tube([-length*.5-.27,0,-draft*.35],[-length*.5-.27,0,-draft*.95],.035,'metal','drive');
  for(const side of [-1,1])box([-length*.5-.32,side<0?-.17:0,-draft*.95],[-length*.5-.24,side<0?0:.17,-draft*.77],'metal','drive');
  for(const ring of rings)for(const [key,j] of [['port',0],['starboard',6]]){
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([...ring[j]]);
  }
  return scene;
}
