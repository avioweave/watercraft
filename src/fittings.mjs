// Reusable illustrative marine fittings. +X bow, +Y starboard, +Z up; metres.
// These shapes are not certified equipment and make no regulatory claim.
export function addSideLight({face,quad},center,side){
  if(![-1,1].includes(side)||center.length!==3||!center.every(Number.isFinite))throw new RangeError('Invalid side-light mount');
  const [x,y,z]=center,steps=12,r=.043,base=.052;
  const ring=(radius,dy,i)=>[x+radius*Math.cos(i*Math.PI*2/steps),y+side*dy,z+radius*Math.sin(i*Math.PI*2/steps)];
  for(let i=0;i<steps;i++){
    const j=(i+1)%steps;
    quad(ring(base,0,i),ring(base,0,j),ring(base,.024,j),ring(base,.024,i),'metal','navigation-light-housing');
    face([ring(base,.024,i),ring(base,.024,j),ring(r,.025,j)],'shadow','navigation-light-housing');
    face([ring(base,.024,i),ring(r,.025,j),ring(r,.025,i)],'shadow','navigation-light-housing');
    face([ring(r,.026,i),ring(r,.026,j),[x,y+side*.043,z]],side<0?'portLens':'starboardLens','navigation-light');
  }
}

export function addWhiteLight({face,quad,tube},[x,y,z],mastBase){
  if(![x,y,z].every(Number.isFinite))throw new RangeError('Invalid white-light mount');
  if(Number.isFinite(mastBase)&&mastBase<z)tube([x,y,mastBase],[x,y,z-.047],.019,'metal','navigation-white-housing');
  const p=(r,h,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),z+h];
  for(let i=0;i<12;i++){
    const j=(i+1)%12;
    quad(p(.05,-.046,i),p(.05,-.046,j),p(.05,-.023,j),p(.05,-.023,i),'metal','navigation-white-housing');
    quad(p(.039,-.022,i),p(.039,-.022,j),p(.039,.038,j),p(.039,.038,i),'whiteLens','navigation-white-lens');
    face([p(.039,.038,i),p(.039,.038,j),[x,y,z+.055]],'whiteLens','navigation-white-lens');
  }
}

export function addOutboards({scene,face,quad,tube},{transomX,beam,draft,count=1}){
  if(![0,1,2].includes(count)||![transomX,beam,draft].every(Number.isFinite)||beam<=0||draft<=0)throw new RangeError('Invalid outboard arrangement');
  const mounts=count===1?[0]:count===2?[-beam*.22,beam*.22]:[];
  scene.outboards=[];
  for(const [index,y] of mounts.entries()){
    const x=transomX-.19,name=count===1?'center':index?'starboard':'port';
    scene.outboards.push({id:name,x:transomX-.075,y,removable:true});
    // Clamp and swivel sit immediately abaft the actual transom skin.
    for(const side of [-1,1]){
      tube([transomX+.025,y+side*.095,.12],[transomX+.025,y+side*.095,.43],.023,'metal','outboard-clamp');
      tube([transomX+.025,y+side*.095,.43],[x+.05,y+side*.095,.43],.023,'metal','outboard-clamp');
    }
    // Rounded, slightly tapered removable cowling; deliberately not a box.
    const profile=[[-.08,.115,.34,.58],[-.17,.155,.30,.73],[-.32,.15,.29,.71],[-.43,.09,.35,.59]];
    const ring=([dx,w,lo,hi],i)=>[transomX+dx,y+w*Math.cos(i*Math.PI/6),(lo+hi)/2+(hi-lo)/2*Math.sin(i*Math.PI/6)];
    for(let k=0;k<profile.length-1;k++)for(let i=0;i<12;i++){
      const j=(i+1)%12;
      quad(ring(profile[k],i),ring(profile[k+1],i),ring(profile[k+1],j),ring(profile[k],j),'outboardPaint','outboard-cowling');
    }
    for(const k of [0,profile.length-1])for(let i=0;i<12;i++)
      face([ring(profile[k],i),ring(profile[k],(i+1)%12),[transomX+profile[k][0],y,(profile[k][2]+profile[k][3])/2]],'outboardPaint','outboard-cowling');
    tube([x-.06,y,.31],[x-.10,y,-draft*.72],.052,'metal','outboard-shaft');
    // Gearcase and skeg; the anti-ventilation plate spans either side of the leg.
    const z=-draft*.93;
    const g=[[-.17,.045],[-.28,.08],[-.40,.075],[-.49,.025]];
    for(let k=0;k<g.length-1;k++)for(let i=0;i<10;i++){
      const at=(a,t)=>[transomX+a[0],y+a[1]*Math.cos(t),z+a[1]*Math.sin(t)];
      const t=i*Math.PI/5,u=(i+1)*Math.PI/5;
      quad(at(g[k],t),at(g[k+1],t),at(g[k+1],u),at(g[k],u),'metal','outboard-gearcase');
    }
    quad([transomX-.18,y-.23,-draft*.65],[transomX-.53,y-.16,-draft*.65],[transomX-.53,y+.16,-draft*.65],[transomX-.18,y+.23,-draft*.65],'metal','outboard-plate');
    quad([transomX-.18,y-.23,-draft*.68],[transomX-.53,y-.16,-draft*.68],[transomX-.53,y+.16,-draft*.68],[transomX-.18,y+.23,-draft*.68],'metal','outboard-plate');
    const hub=[transomX-.53,y,z];
    tube([hub[0]+.03,y,z],[hub[0]-.08,y,z],.038,'metal','outboard-prop');
    for(let blade=0;blade<3;blade++){
      const a=blade*2*Math.PI/3,rad=(r,angle,xx)=>[xx,y+r*Math.cos(angle),z+r*Math.sin(angle)];
      const root=rad(.04,a,hub[0]-.04),outer=rad(.19,a+.24,hub[0]-.11),sweep=rad(.145,a+.63,hub[0]-.045);
      face([root,outer,sweep],'metal','outboard-prop');
      face([root,sweep,outer],'metal','outboard-prop');
    }
  }
  return scene.outboards;
}

export function addJerryCan({face,quad,tube},[x,y,z]){
  if(![x,y,z].every(Number.isFinite))throw new RangeError('Invalid jerry can mount');
  const outline=[[-.12,0],[.12,0],[.12,.28],[.09,.34],[.055,.37],[-.055,.37],[-.09,.34],[-.12,.28]];
  const point=(a,depth)=>[x+a[0],y+depth,z+a[1]];
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    quad(point(outline[i],-.045),point(outline[j],-.045),point(outline[j],.045),point(outline[i],.045),'safetyRed','fuel-can-shell');
    for(const depth of [-.045,.045])face([point(outline[i],depth),point(outline[j],depth),[x,y+depth,z+.18]],'safetyRed','fuel-can-shell');
  }
  // Raised loop with daylight beneath the grip, and a distinct filler neck.
  const grip=[[-.065,.335],[-.065,.46],[.05,.46],[.05,.34]];
  for(let i=0;i<grip.length-1;i++)tube(point(grip[i],0),point(grip[i+1],0),.013,'shadow','fuel-can-handle');
  tube([x+.08,y,z+.34],[x+.095,y,z+.42],.026,'metal','fuel-can-cap');
  tube([x+.095,y,z+.42],[x+.105,y,z+.45],.032,'shadow','fuel-can-cap');
}
