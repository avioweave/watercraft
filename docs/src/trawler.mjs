import {createScene,marineMaterials,sealHullEnd} from './scene.mjs';
import {addSideLight,addWhiteLight} from './fittings.mjs';

// Illustrative 19 m stern trawler: +X bow, +Y starboard, +Z up; metres.
// Fixed gear is stowed. Neither fishing operation nor light-rule compliance is simulated.
export function createTrawler({length=19,beam=5.4,draft=1.25,stations=28}={}){
  if(!Number.isFinite(length)||length<15||length>25||!Number.isFinite(beam)||beam<4.2||beam>7||!Number.isFinite(draft)||draft<.8||draft>2||!Number.isInteger(stations)||stations<8||stations>128)throw new RangeError('Trawler needs finite working-vessel dimensions and 8–128 stations');
  const materials={...marineMaterials,workPaint:{color:'#b77c48',roughness:.48,finish:'ochre workboat paint'},bulwark:{color:'#d4d1b5',roughness:.67,finish:'painted bulwark'},rubber:{color:'#303a3a',roughness:.9,finish:'rubber rubbing strake'},rope:{color:'#bba479',roughness:.86,finish:'stowed trawl warp'},net:{color:'#526764',roughness:.89,finish:'folded fishing net'},safetyRed:{color:'#d25437',roughness:.46,finish:'painted deck gear'},portLens:{color:'#cb4b43',roughness:.21,emissive:'#641c1d',emissiveIntensity:.3,finish:'unpowered port lens'},starboardLens:{color:'#4ea786',roughness:.21,emissive:'#1a4736',emissiveIntensity:.3,finish:'unpowered starboard lens'},whiteLens:{color:'#eee9d4',roughness:.24,emissive:'#eee0ba',emissiveIntensity:.3,finish:'unpowered white lens'},trawlGreenLens:{color:'#51ad83',roughness:.24,emissive:'#15583c',emissiveIntensity:.3,finish:'illustrative trawling green lens'}};
  const {scene,face,quad,box,tube}=createScene(materials),half=beam/2,stern=-length/2,bow=length/2;
  const width=x=>{const t=(x-stern)/length;return half*(.9+.10*Math.sin(Math.PI*t))*Math.max(.14,Math.pow(Math.min(1,(1-t)/.24),.58));};
  const sheer=x=>{const t=(x-stern)/length;return 1.18+.35*t*t+.13*Math.pow(1-t,4);};
  const gateA=stern+2.3,gateB=stern+3.7;
  const xs=[...Array.from({length:stations+1},(_,i)=>stern+length*i/stations),gateA,gateB].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-6);
  const rings=xs.map(x=>{const w=width(x),z=sheer(x);return [[x,-w,z],[x,-w*.99,.20],[x,-w*.83,-draft*.42],[x,-w*.52,-draft*.83],[x,0,-draft],[x,w*.52,-draft*.83],[x,w*.83,-draft*.42],[x,w*.99,.20],[x,w,z]];});
  for(let i=0;i<rings.length-1;i++){
    const a=rings[i],b=rings[i+1];
    const gate=a[0][0]>=gateA-1e-6&&b[0][0]<=gateB+1e-6;
    for(let j=0;j<8;j++){
      if(j===0&&gate){
        const lip=r=>{const t=(.62-.20)/(r[0][2]-.20);return r[1].map((v,k)=>v+(r[0][k]-v)*t);};
        quad(a[1],b[1],lip(b),lip(a),'workPaint','hull');
      }else quad(a[j+1],b[j+1],b[j],a[j],j>=3&&j<=4?'bottom':'workPaint','hull');
    }
    for(const j of [0,8]){
      const p=a[j],q=b[j],side=j===0?-1:1;
      if(!(gate&&j===0))tube([p[0],p[1]+side*.048,p[2]-.13],[q[0],q[1]+side*.048,q[2]-.13],.064,'rubber','rubbing-strake');
    }
  }
  sealHullEnd(face,rings[0],'workPaint','transom',-1);
  sealHullEnd(face,rings.at(-1),'workPaint','stem',1);
  // Working sole is above the water, and runs unbroken from a low stern gate to the wheelhouse door.
  const doorX=-1.0,front=3.8,houseHalf=Math.min(1.52,half*.58),deckZ=.62,low=1.42,roofZ=3.54,door=.49;
  box([stern+.22,-half*.78,deckZ-.10],[doorX,half*.78,deckZ],'deck','work-deck');
  quad([gateA,-width(gateA)*1.03,deckZ],[gateB,-width(gateB)*1.03,deckZ],[gateB,-half*.78,deckZ],[gateA,-half*.78,deckZ],'deck','boarding-threshold');
  box([doorX,-houseHalf,deckZ-.10],[front,houseHalf,deckZ],'deck','wheelhouse-floor');
  // Dry side passages join the aft sole around the house; no visible water in the gap.
  const walkXs=[doorX,...rings.map(r=>r[0][0]).filter(x=>x>doorX&&x<front),front];
  for(let i=0;i<walkXs.length-1;i++)for(const side of [-1,1]){
    const a=walkXs[i],b=walkXs[i+1],inner=side*houseHalf,outerA=side*width(a)*.96,outerB=side*width(b)*.96;
    const corners=[[a,inner,deckZ],[b,inner,deckZ],[b,outerB,deckZ],[a,outerA,deckZ]];
    quad(...(side<0?corners.reverse():corners),'deck','side-deck');
  }
  const stemXs=[front,...rings.map(r=>r[0][0]).filter(x=>x>front&&x<bow),bow];
  for(let i=0;i<stemXs.length-1;i++){const a=stemXs[i],b=stemXs[i+1];quad([a,-width(a),sheer(a)],[b,-width(b),sheer(b)],[b,width(b),sheer(b)],[a,width(a),sheer(a)],'deck','foredeck');}
  // Inner bulwark has its own liner and an aft boarding gap, not a single painted sheet.
  for(const side of [-1,1]){
    for(let i=0;i<rings.length-1;i++){
      const a=rings[i][side<0?0:8],b=rings[i+1][side<0?0:8],ya=side*(Math.abs(a[1])-.075),yb=side*(Math.abs(b[1])-.075);
      if(side>0||a[0]>=gateB-1e-6||b[0]<=gateA+1e-6)
        quad([a[0],ya,.64],[b[0],yb,.64],[b[0],yb,b[2]],[a[0],ya,a[2]],'bulwark','inner-bulwark');
    }
    // Rails are outboard of the clear deck corridor; port gate lies between -6.9 and -5.6 m.
    const y=side*(half*.88),segments=side<0?[[stern+.8,gateA],[gateB,doorX-.45]]:[[stern+.8,doorX-.45]];
    for(const [a,b] of segments){for(const x of [a,(a+b)/2,b])tube([x,y,sheer(x)-.12],[x,y,1.9],.027,'metal','deck-rail');tube([a,y,1.9],[b,y,1.9],.027,'metal','deck-rail');}
  }
  box([stern-.24,-.83,.37],[stern+.36,.83,.54],'deck','stern-ramp');
  for(const side of [-1,1])tube([stern-.24,side*.79,.55],[stern+.44,side*.79,.72],.032,'metal','stern-ramp');
  // A real open aft center doorway: both lower wall and upper glass terminate at each jamb.
  for(const side of [-1,1]){
    const y=side*houseHalf;
    quad([doorX,y,deckZ],[front,y,deckZ],[front,y,low],[doorX,y,low],'gelcoat','wheelhouse');
    for(let k=0;k<3;k++){
      const a=doorX+(front-doorX)*k/3,b=doorX+(front-doorX)*(k+1)/3;
      quad([a,y,low],[b,y,low],[b-.18,y*.91,roofZ-.16],[a-.18,y*.91,roofZ-.16],'glass','wheelhouse-glass');
      tube([a,y,low],[a-.18,y*.91,roofZ-.16],.031,'metal','window-frame');
    }
    tube([front,y,low],[front-.18,y*.91,roofZ-.16],.031,'metal','window-frame');
    tube([doorX-.18,y*.91,roofZ-.16],[front-.18,y*.91,roofZ-.16],.025,'metal','window-frame');
  }
  quad([front,-houseHalf,deckZ],[front,houseHalf,deckZ],[front,houseHalf,low],[front,-houseHalf,low],'gelcoat','wheelhouse');
  for(const [a,b] of [[-houseHalf,-door],[door,houseHalf]]){
    quad([doorX,a,deckZ],[doorX,b,deckZ],[doorX,b,low],[doorX,a,low],'gelcoat','wheelhouse');
    quad([doorX,a,low],[doorX,b,low],[doorX-.18,b*.91,roofZ-.16],[doorX-.18,a*.91,roofZ-.16],'glass','wheelhouse-glass');
  }
  for(const side of [-1,1]){
    const a=side<0?-houseHalf:0,b=side<0?0:houseHalf;
    quad([front,a,low],[front,b,low],[front-.18,b*.91,roofZ-.16],[front-.18,a*.91,roofZ-.16],'glass','wheelhouse-glass');
  }
  for(const y of [-door,door])tube([doorX,y,deckZ],[doorX-.18,y*.91,roofZ-.16],.032,'metal','door-jamb');
  // Crowned roof and enclosed fascia retain the wheelhouse profile at far LOD.
  for(const side of [-1,1]){
    const y=side*(houseHalf+.17);
    quad([doorX-.34,0,roofZ+.10],[front+.06,0,roofZ+.16],[front+.06,y,roofZ],[doorX-.34,y,roofZ-.06],'gelcoat','roof');
    quad([doorX-.34,y,roofZ-.06],[front+.06,y,roofZ],[front+.06,y,roofZ-.15],[doorX-.34,y,roofZ-.21],'workPaint','roof');
  }
  for(const x of [doorX-.34,front+.06]){
    const z=roofZ+(x>0?.15:-.21),y=houseHalf+.17;
    quad([x,-y,z-.15],[x,y,z-.15],[x,y,z],[x,-y,z],'workPaint','roof');
  }
  // Starboard helm is offset from a person-width center route; upholstered chair is rooted.
  box([front-.85,.54,deckZ],[front-.20,1.25,1.45],'gelcoat','helm');
  box([front-.79,.59,1.43],[front-.19,1.22,1.50],'shadow','helm');
  const center=[front-1.00,.92,1.7],wr=.22;
  tube([front-.64,.92,1.50],center,.025,'metal','helm-wheel');
  for(let i=0;i<16;i++){const at=a=>[center[0],center[1]+wr*Math.cos(a),center[2]+wr*Math.sin(a)];tube(at(i*Math.PI/8),at((i+1)*Math.PI/8),.013,'metal','helm-wheel');if(i%4===0)tube(center,at(i*Math.PI/8),.010,'metal','helm-wheel');}
  box([front-2.06,.65,deckZ],[front-1.77,.94,1.38],'metal','helm-seat');
  box([front-2.20,.49,1.35],[front-1.57,1.11,1.49],'upholstery','helm-seat');
  box([front-2.30,.49,1.44],[front-2.18,1.11,2.02],'upholstery','helm-seat');
  // Dominant trawling identity: paired aft gallows, suspension rollers, radial net drum, warp, folded mesh.
  const gx=stern+1.6,top=4.05;
  for(const side of [-1,1]){
    const y=side*(half*.69);
    tube([gx+.70,y,deckZ],[gx,y,top],.090,'safetyRed','trawl-gallows');
    tube([gx,y,top],[gx-.44,y,top-.15],.072,'safetyRed','trawl-gallows');
    tube([gx+.72,y,deckZ],[gx+1.4,y,2.52],.056,'metal','gallows-brace');
    tube([gx-.44,y,top-.15],[gx-.44,y,deckZ+.20],.031,'rope','trawl-warp');
  }
  tube([gx,-half*.69,top],[gx,half*.69,top],.070,'metal','trawl-gallows');
  const rx=stern+4.3,rz=1.30,rr=.53,ry=half*.46;
  for(let i=0;i<16;i++){
    const p=(a,y,r)=>[rx+r*Math.cos(a),y,rz+r*Math.sin(a)],a=i*Math.PI/8,b=(i+1)*Math.PI/8;
    quad(p(a,-ry,rr),p(b,-ry,rr),p(b,ry,rr),p(a,ry,rr),'net','net-reel');
    for(const side of [-1,1])quad(p(a,side*ry,rr),p(b,side*ry,rr),p(b,side*ry,rr+.12),p(a,side*ry,rr+.12),'safetyRed','net-reel');
  }
  tube([rx,-ry-.16,rz],[rx,ry+.16,rz],.065,'metal','net-reel');
  for(const side of [-1,1]){
    const y=side*(ry+.09);
    box([rx-.43,y-.06,deckZ],[rx+.43,y+.06,rz+.12],'metal','reel-stand');
    tube([rx,y,rz+rr],[gx-.44,side*half*.69,top-.15],.026,'rope','trawl-warp');
  }
  // Deck crates and paired fairleads sit outside the center route.
  for(const side of [-1,1]){
    const y=side*(half*.58);
    box([stern+5.55,y-.28,deckZ],[stern+6.37,y+.28,1.30],'workPaint','fish-box');
    tube([stern+.40,y,deckZ],[stern+.40,y,1.16],.043,'metal','stern-fairlead');
  }
  // Illustrative lamps: lenses and their housings persist with emissive disabled in daylight.
  const lightX=front-.2;
  for(const side of [-1,1])addSideLight({face,quad},[lightX,side*(houseHalf+.12),roofZ+.12],side);
  addWhiteLight({face,quad,tube},[front-1.7,0,roofZ+.48],roofZ+.15);
  const mastX=doorX+.7;
  tube([mastX,0,roofZ+.12],[mastX,0,roofZ+1.72],.046,'metal','trawl-light-mast');
  for(const [height,key,name] of [[1.63,'trawlGreenLens','trawling-green'],[.92,'whiteLens','trawling-white']]){
    const z=roofZ+height;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6,p=(r,t,h)=>[mastX+r*Math.cos(t),r*Math.sin(t),z+h];
      quad(p(.085,a,-.05),p(.085,b,-.05),p(.085,b,.035),p(.085,a,.035),key,`${name}-lens`);
      quad(p(.095,a,-.07),p(.095,b,-.07),p(.095,b,-.05),p(.095,a,-.05),'metal',`${name}-housing`);
      face([p(.095,a,.035),p(.095,b,.035),[mastX,0,z+.056]],'metal',`${name}-housing`);
    }
  }
  scene.gunwales.port=rings.map(r=>{scene.vertices.push([...r[0]]);return scene.vertices.length-1;});
  scene.gunwales.starboard=rings.map(r=>{scene.vertices.push([...r[8]]);return scene.vertices.length-1;});
  return scene;
}
