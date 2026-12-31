import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';

// Sit-down personal watercraft: +X bow, +Y starboard, +Z up.
export function createJetSki({length=3.2,beam=1.15,draft=.2,stations=16}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128) throw new RangeError('Invalid jet ski dimensions or stations');
  const {scene,quad,box,tube,face}=createScene({
    ...marineMaterials,
    pwcGrip:{color:'#34494c',roughness:.93,finish:'nonslip footboard'},
    pwcSeat:{color:'#30434a',roughness:.83,finish:'marine vinyl saddle'},
    pwcAccent:{color:'#258a83',roughness:.43,finish:'molded colored PWC upper deck'},
    safetyRed:{color:'#dd5149',roughness:.66,finish:'illustrative engine-cutoff lanyard'},
  });
  const half=beam/2, rings=[];
  for(let i=0;i<=stations;i++) {
    const t=i/stations,x=length*(t-.5);
    const w=half*(.78+.22*Math.sin(Math.PI*t))*(1-.85*t*t*t);
    const z=.21+.14*t*t;
    rings.push([[x,-w,z],[x,-w*.95,-draft*.42],[x,0,-draft],[x,w*.95,-draft*.42],[x,w,z]]);
  }
  const fore=Math.floor(stations*.61);
  for(let i=0;i<stations;i++) {
    const a=rings[i],b=rings[i+1],forward=i>=fore;
    for(let j=0;j<4;j++) quad(a[j],b[j],b[j+1],a[j+1],j===1||j===2?'bottom':'gelcoat','hull');
    if(forward) {
      const crown=p=>[p[0][0],0,p[0][2]+.065+Math.max(0,p[0][0]/length)*.08];
      for(const side of [-1,1]){
        const j=side<0?0:4,ridgeA=[a[j][0],a[j][1]*.78,a[j][2]+.055],ridgeB=[b[j][0],b[j][1]*.78,b[j][2]+.055];
        quad(a[j],b[j],ridgeB,ridgeA,'pwcAccent','deck-shoulder');
        quad(ridgeA,ridgeB,crown(b),crown(a),'pwcAccent','bow-deck');
      }
    } else {
      // Raised side sponsons bound solid, nonslip footboards. No opening below the rider.
      for(const side of [-1,1]) {
        const j=side<0?0:4, inner=side*half*.29, outerA=side*Math.abs(a[j][1])*.78,outerB=side*Math.abs(b[j][1])*.78;
        const ridgeA=[a[j][0],a[j][1]*.95,.28],ridgeB=[b[j][0],b[j][1]*.95,.28];
        quad(a[j],b[j],ridgeB,ridgeA,'pwcAccent','deck-shoulder');
        quad(ridgeA,ridgeB,[b[j][0],outerB,.105],[a[j][0],outerA,.105],'pwcAccent','footwell');
        quad([a[j][0],outerA,.105],[b[j][0],outerB,.105],[b[j][0],inner,.105],[a[j][0],inner,.105],'pwcGrip','footwell-floor');
        quad([a[j][0],inner,.105],[b[j][0],inner,.105],[b[j][0],inner,.27],[a[j][0],inner,.27],'gelcoat','saddle-base');
      }
      quad([a[0][0],-half*.29,.27],[b[0][0],-half*.29,.27],[b[0][0],half*.29,.27],[a[0][0],half*.29,.27],'gelcoat','saddle-base');
    }
  }
  const tip=rings[stations];
  for(let j=0;j<4;j++) face([tip[j],tip[j+1],[length*.5+.01,0,-draft*.38]],j===1||j===2?'bottom':'gelcoat','stem-cap');
  face([tip[0],[length*.5+.01,0,tip[0][2]+.1],tip[4]],'gelcoat','stem-cap');
  sealHullEnd(face,rings[0],'gelcoat','transom',-1);
  // Boarding pad is aft of the saddle, reachable from water; step is an optional accessory.
  const stern=-length*.5, platformEnd=stern+length*.12;
  quad([stern,-half*.39,.275],[platformEnd,-half*.39,.275],[platformEnd,half*.39,.275],[stern,half*.39,.275],'pwcGrip','boarding-platform');
  for(const side of [-1,1])quad([stern,side*half*.39,.278],[platformEnd,side*half*.39,.278],[platformEnd,side*Math.abs(rings[0][0][1])*.8,.278],[stern,side*Math.abs(rings[0][0][1])*.8,.278],'pwcAccent','aft-deck');
  tube([stern-.04,-half*.26,.24],[stern-.04,half*.26,.24],.023,'metal','reboarding-handle');
  // Six swept elliptical saddle sections, with a raised rear passenger bolster and narrower nose.
  const profiles=[[-.37,.19,.48],[-.27,.245,.55],[-.15,.24,.59],[-.04,.215,.56],[.06,.18,.51],[.15,.12,.47]];
  for(let i=0;i<profiles.length-1;i++) {
    const [u,w,z]=profiles[i],[v,n,q]=profiles[i+1],x=u*length,X=v*length;
    const top=(p,r,h,side)=>[p,side*r*.72,h+.028];
    quad(top(x,w,z,-1),top(X,n,q,-1),[X,0,q+.06],[x,0,z+.06],'pwcSeat','saddle');
    quad([x,0,z+.06],[X,0,q+.06],top(X,n,q,1),top(x,w,z,1),'pwcSeat','saddle');
    for(const side of [-1,1]) {
      quad([x,side*w,.285],[X,side*n,.285],top(X,n,q,side),top(x,w,z,side),'pwcSeat','saddle');
      tube([x,side*w,.29],[X,side*n,.29],.009,'shadow','saddle-seam');
    }
  }
  const consoleX=length*.165;
  quad([consoleX-.18,-half*.21,.27],[consoleX+.13,-half*.16,.56],[consoleX+.13,half*.16,.56],[consoleX-.18,half*.21,.27],'gelcoat','console');
  quad([consoleX+.13,-half*.16,.56],[consoleX+.22,-half*.10,.40],[consoleX+.22,half*.10,.40],[consoleX+.13,half*.16,.56],'gelcoat','console');
  box([consoleX-.055,-half*.115,.565],[consoleX+.055,half*.115,.582],'shadow','instrument');
  tube([consoleX+.04,0,.56],[consoleX+.04,0,.67],.021,'metal','handlebar');
  tube([consoleX+.04,-half*.41,.67],[consoleX+.04,half*.41,.67],.026,'metal','handlebar');
  for(const side of [-1,1]) tube([consoleX+.04,side*half*.32,.67],[consoleX+.04,side*half*.44,.67],.037,'shadow','grip');
  // Type-specific illustrative lanyard; not a certification of its operation.
  tube([consoleX+.04,-half*.15,.61],[consoleX-.09,-half*.22,.49],.009,'safetyRed','safety-lanyard');
  tube([consoleX-.09,-half*.22,.49],[length*.015,-half*.20,.40],.009,'safetyRed','safety-lanyard');
  box([stern-.11,-half*.12,-draft*.6],[stern+.08,half*.12,-draft*.3],'metal','jet-nozzle');
  for(let i=0;i<=stations;i++) for(const [key,j] of [['port',0],['starboard',4]]) {
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([...rings[i][j]]);
  }
  return scene;
}
