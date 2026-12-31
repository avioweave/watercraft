import {createScene,marineMaterials} from './scene.mjs';
import {addOutboards} from './fittings.mjs';

// Open deck supported by two discrete buoyancy tubes, not a single pontoon-shaped hull.
export function createPontoon({length=5.5,beam=2.4,draft=.33,stations=16,outboards=1}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128) throw new RangeError('Positive finite dimensions and 8–128 stations required');
  const materials={...marineMaterials,canvas:{color:'#e7dfc9',roughness:.87,opacity:.96,finish:'weatherproof woven canopy'},outboardPaint:{color:'#333f46',roughness:.31,finish:'painted removable outboard cowl'}};
  const {scene,face,quad,box,tube}=createScene(materials);
  const half=beam/2,deckTop=.31,deckBottom=.23,tubes=[];
  for(const side of [-1,1]) {
    const centerY=side*half*.64,ry=half*.21,rz=draft*.72,cz=-draft*.30,rings=[];
    for(let i=0;i<=stations;i++) {
      const t=i/stations,x=length*(t-.5);
      const taper=Math.max(.09,Math.pow(Math.min(1,(1-t)/.18),.7))*(.93+.07*Math.sin(Math.PI*t));
      const ring=[];
      for(let j=0;j<12;j++) {
        const a=j*Math.PI/6;
        ring.push([x,centerY+ry*taper*Math.cos(a),cz+rz*taper*Math.sin(a)]);
      }
      rings.push(ring);
    }
    const name=side<0?'port-float':'starboard-float';
    for(let i=0;i<stations;i++)for(let j=0;j<12;j++)quad(rings[i][j],rings[i+1][j],rings[i+1][(j+1)%12],rings[i][(j+1)%12],j<6?'gelcoat':'bottom',name);
    const cap=(ring,x)=>{for(let j=0;j<12;j++)face([ring[j],ring[(j+1)%12],[x,centerY,cz]],'gelcoat',name);};
    cap(rings[0],-length*.5-.012);cap(rings[stations],length*.5+.012);
    tubes.push({centerY,top:cz+rz});
  }
  // Structural crossmembers bridge the gap; the walking deck floats above the tube crowns.
  for(const x of [-length*.34,0,length*.34]) {
    box([x-.045,-half*.78,.13],[x+.045,half*.78,deckBottom],'metal','crossbeams');
    for(const {centerY,top} of tubes)box([x-.055,centerY-half*.10,top-.01],[x+.055,centerY+half*.10,.14],'metal','crossbeams');
  }
  box([-length*.46,-half*.95,deckBottom],[length*.46,half*.95,deckTop],'deck','deck');
  const loungePad=(cx,cy,rx,ry,z0,z1,name)=>{
    const edge=[];
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
      edge.push([cx+rx*Math.sign(c)*Math.abs(c)**.7,cy+ry*Math.sign(s)*Math.abs(s)**.7,z1]);
    }
    for(let i=0;i<16;i++){
      const a=edge[i],b=edge[(i+1)%16];
      quad([a[0],a[1],z0],[b[0],b[1],z0],b,a,'upholstery',name);
      face([a,b,[cx,cy,z1+.035]],'upholstery',name);
      tube(a,b,.005,'shadow','lounge-seam');
    }
  };
  // Upholstered aft lounge and side settee sit on integrated deck bases.
  box([-length*.39,-half*.60,deckTop],[-length*.18,half*.60,.53],'gelcoat','aft-bench');
  for(const cy of [-half*.40,0,half*.40])loungePad(-length*.285,cy,length*.115,half*.195,.51,.62,'aft-bench');
  quad([-length*.40,-half*.61,.60],[-length*.40,half*.61,.60],[-length*.44,half*.60,.87],[-length*.44,-half*.60,.87],'upholstery','aft-bench');
  tube([-length*.44,-half*.60,.87],[-length*.44,half*.60,.87],.009,'shadow','aft-bench');
  box([-length*.05,-half*.87,deckTop],[length*.20,-half*.55,.53],'gelcoat','side-seat');
  for(const cx of [length*.0075,length*.1425])loungePad(cx,-half*.71,length*.0675,half*.17,.52,.62,'side-seat');
  box([-length*.06,-half*.91,.60],[length*.21,-half*.80,.81],'upholstery','side-seat');
  // Starboard helm pedestal and wheel face the forward deck.
  box([length*.09,half*.19,deckTop],[length*.24,half*.65,.72],'gelcoat','helm');
  box([length*.095,half*.24,.70],[length*.25,half*.61,.76],'shadow','helm');
  const center=[length*.075,half*.43,.85],r=.13;
  tube([length*.15,half*.43,.73],center,.022,'metal','helm-wheel');
  for(let i=0;i<16;i++){
    const at=a=>[center[0],center[1]+r*Math.cos(a),center[2]+r*Math.sin(a)];
    tube(at(i*Math.PI/8),at((i+1)*Math.PI/8),.011,'metal','helm-wheel');
    if(i%4===0)tube(center,at(i*Math.PI/8),.01,'metal','helm-wheel');
  }
  // Starboard boarding gap is a missing rail section, not paint over a continuous tube.
  for(const side of [-1,1]) {
    const y=side*half*.92;
    const runs=side<0?[[-length*.43,-length*.22,0,length*.22,length*.43]]:[[-length*.43,-length*.22,-length*.115],[length*.115,length*.22,length*.43]];
    for(const xs of runs){let last;
      for(const x of xs){
        const root=[x,y,deckTop],top=[x,y,deckTop+.38];
        tube(root,top,.017,'metal','side-rail');
        if(last)tube(last,top,.017,'metal','side-rail');
        last=top;
      }
    }
  }
  const edge=half*.92,outer=half*1.55;
  quad([-length*.105,edge,deckTop],[length*.105,edge,deckTop],[length*.105,outer,.055],[-length*.105,outer,.055],'deck','boarding-step');
  quad([-length*.105,edge,deckBottom],[length*.105,edge,deckBottom],[length*.105,outer,.035],[-length*.105,outer,.035],'metal','boarding-step');
  const bowLeft=[length*.43,-half*.92,deckTop+.38],bowRight=[length*.43,half*.92,deckTop+.38];
  tube(bowLeft,bowRight,.017,'metal','bow-rail');
  for(const side of [-1,1])tube([length*.43,side*half*.92,deckTop], [length*.43,side*half*.92,deckTop+.38],.017,'metal','bow-rail');
  // Four deck-mounted bimini posts terminate at the cloth canopy corners.
  const xA=-length*.18,xB=length*.22,canopyY=half*.78;
  for(const x of [xA,xB])for(const side of [-1,1])tube([x,side*canopyY,deckTop],[x,side*canopyY,1.68],.024,'metal','canopy-post');
  for(let i=0;i<6;i++) {
    const ya=canopyY*(i-3)/3,yb=canopyY*(i-2)/3;
    const height=y=>1.68+.15*(1-(y/canopyY)**2);
    quad([xA,ya,height(ya)],[xB,ya,height(ya)],[xB,yb,height(yb)],[xA,yb,height(yb)],'canvas','canopy');
  }
  for(const x of [xA,xB])tube([x,-canopyY,1.68],[x,canopyY,1.68],.018,'metal','canopy-frame');
  // A board rooted in the deck/crossmember supports removable transom clamps.
  box([-length*.5-.06,-half*.35,.07],[-length*.45,half*.35,.40],'gelcoat','motor-board');
  addOutboards({scene,face,quad,tube},{transomX:-length*.5,beam,draft,count:outboards});
  for(const x of [-length*.46,length*.46])for(const [key,side] of [['port',-1],['starboard',1]]){
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([x,side*half*.95,deckTop]);
  }
  return scene;
}
