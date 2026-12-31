import {createScene,marineMaterials} from './scene.mjs';

export function createSailboat({length=5.2,beam=1.7,draft=.3,stations=16}={}) {
  if(![length,beam,draft].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(stations)||stations<8||stations>128) throw new RangeError('Invalid sailboat dimensions or stations');
  const materials={...marineMaterials,sailcloth:{color:'#f3eee0',roughness:.91,opacity:.91,finish:'woven sailcloth'},rope:{color:'#9e896d',roughness:.95,finish:'braided line'}};
  const {scene,quad,box,tube,face}=createScene(materials),half=beam/2,rings=[];
  for(let i=0;i<=stations;i++) {
    const t=i/stations,x=length*(t-.5),w=half*(.18+.82*Math.pow(Math.sin(Math.PI*t),.7));
    const rim=.16+.16*Math.pow(Math.abs(2*t-1),2);
    rings.push([[x,-w,rim],[x,-w*.85,-draft*.45],[x,-w*.45,-draft],[x,0,-draft*1.1],[x,w*.45,-draft],[x,w*.85,-draft*.45],[x,w,rim]]);
  }
  for(let i=0;i<stations;i++) {
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<6;j++) quad(a[j],b[j],b[j+1],a[j+1],j===2||j===3?'bottom':'gelcoat','hull');
    // Side decks leave a lower cockpit open aft; forward deck closes into bow sheer.
    if(i>=Math.floor(stations*.36)) {
      quad(a[0],b[0],[b[0][0],0,.22],[a[0][0],0,.22],'deck','deck');
      quad([a[0][0],0,.22],[b[0][0],0,.22],b[6],a[6],'deck','deck');
    } else for(const side of [-1,1]) {
      const j=side<0?0:6;
      quad(a[j],b[j],[b[j][0],side*half*.52,.08],[a[j][0],side*half*.52,.08],'deck','deck');
    }
  }
  // Recessed cockpit sole, coamings and transverse aft bench tied to deck.
  quad([-length*.45,-half*.5,.07],[length*.015,-half*.5,.07],[length*.015,half*.5,.07],[-length*.45,half*.5,.07],'shadow','cockpit');
  for(const side of [-1,1]) box([-length*.35,side<0?-half*.63:half*.5,.08],[-length*.03,side<0?-half*.5:half*.63,.26],'deck','cockpit');
  box([-length*.46,-half*.5,.08],[-length*.39,half*.5,.27],'upholstery','cockpit');
  // Fin keel and skeg are hull-attached, below the waterline.
  quad([-length*.08,-beam*.08,-draft*.8],[length*.15,-beam*.04,-draft*.8],[length*.04,0,-draft- .65],[-length*.01,0,-draft-.65],'bottom','keel');
  quad([-length*.08,beam*.08,-draft*.8],[-length*.01,0,-draft-.65],[length*.04,0,-draft-.65],[length*.15,beam*.04,-draft*.8],'bottom','keel');
  const mastX=length*.08, mastBase=.22, mastTop=3.3;
  tube([mastX,0,mastBase],[mastX,0,mastTop],.042,'metal','mast');
  tube([mastX,0,.68],[-length*.36,-beam*.16,.68],.028,'metal','boom');
  // Sails are curved panels along a controlled leech, not single flat triangles.
  const leech=[[-length*.36,-beam*.16,.68],[-length*.28,-beam*.14,1.36],[-length*.17,-beam*.09,2.12],[mastX-.05,-beam*.02,3.12]];
  const luff=[[mastX,0,.68],[mastX,0,1.36],[mastX,0,2.12],[mastX,0,3.12]];
  for(let i=0;i<3;i++) quad(luff[i],leech[i],leech[i+1],luff[i+1],'sailcloth','mainsail');
  const bow=[length*.48,0,.25], forestay=[mastX,0,2.72];
  tube(bow,forestay,.009,'rope','rigging');
  tube([-length*.45,0,.2],[mastX,0,mastTop],.009,'rope','rigging');
  const jibFoot=[length*.43,beam*.08,.54],jibMid=[length*.29,beam*.12,1.4];
  face([bow,jibFoot,jibMid],'sailcloth','jib');
  face([bow,jibMid,forestay],'sailcloth','jib');
  for(let i=0;i<=stations;i++) for(const [key,j] of [['port',0],['starboard',6]]) {
    scene.gunwales[key].push(scene.vertices.length);scene.vertices.push([...rings[i][j]]);
  }
  return scene;
}
