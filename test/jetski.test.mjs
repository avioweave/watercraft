import test from 'node:test';
import assert from 'node:assert/strict';
import { createJetSki } from '../src/jetski.mjs';

test('PWC has raised continuous colored deck shoulders and a closed stern, not an open skiff',()=>{
  const s=createJetSki(),v=name=>s.components[name]?.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]))??[];
  const shoulder=v('deck-shoulder');
  assert.ok(shoulder.length>150,'lofted shoulders continue alongside the rider');
  for(const side of [-1,1]){
    const at=shoulder.filter(p=>Math.abs(p[0]+.8)<.22&&Math.sign(p[1])===side);
    assert.ok(at.some(p=>Math.abs(p[1])>.28&&p[2]>.27),`raised ${side} shoulder`);
  }
  assert.ok(s.components['deck-shoulder'].some(i=>s.faceMaterials[i]==='pwcAccent'),'distinct molded top shell');
  assert.ok(s.components['bow-deck'].every(i=>s.faceMaterials[i]==='pwcAccent'),'colored closed bow hood joins the side shell');
  assert.ok(Math.max(...v('saddle').map(p=>p[2]))>.59,'seat has a human-scale padded crown');
  assert.ok(v('transom').some(p=>p[2]<-.15),'stern closes below the waterline');
  assert.ok(v('aft-deck').length>0,'closed rear deck surrounds reboarding platform');
});

test('jet ski is a fitted personal watercraft with a closed bow, saddle, bars and jet outlet', () => {
  const s=createJetSki();
  for(const name of ['hull','bow-deck','saddle','footwell','handlebar','jet-nozzle']) assert.ok(s.components[name]?.length>0,name);
  assert.equal(s.faceMaterials.length,s.triangles.length);
  assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  assert.ok(s.triangles.every(t=>t.every(i=>i>=0&&i<s.vertices.length)));
  const b=name=>s.components[name].flatMap(i=>s.triangles[i].map(j=>s.vertices[j]));
  assert.ok(Math.min(...b('saddle').map(v=>v[2]))>=0);
  assert.ok(Math.max(...b('bow-deck').map(v=>v[0]))>1);
  assert.ok(Math.min(...b('jet-nozzle').map(v=>v[0]))< -1.5);
  assert.ok(s.components['stem-cap']?.length>0);
  const nose=b('stem-cap');
  assert.ok(Math.max(...nose.map(v=>Math.abs(v[1])))<.15, 'bow tapers to a narrow stem');
  assert.ok(Math.max(...b('handlebar').map(v=>v[2]))>Math.max(...b('saddle').map(v=>v[2])));
});
test('footboards have solid floors, sculpted saddle and accessible aft boarding platform',()=>{
  const s=createJetSki();
  const points=name=>s.components[name]?.flatMap(i=>s.triangles[i].map(j=>s.vertices[j]))??[];
  for(const name of ['footwell-floor','boarding-platform','saddle','console','handlebar']) assert.ok(points(name).length,name);
  // A footboard is a horizontal load-bearing surface, not a hole showing bottom paint.
  for(const side of [-1,1]) {
    const x=-.7,y=side*.39;
    const covered=s.components['footwell-floor'].some(i=>{
      const v=s.triangles[i].map(j=>s.vertices[j]);
      const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const p=[x,y,0],a=area(v[0],v[1],p),b=area(v[1],v[2],p),c=area(v[2],v[0],p);
      return (a>=-1e-8&&b>=-1e-8&&c>=-1e-8||a<=1e-8&&b<=1e-8&&c<=1e-8)&&v.every(q=>Math.abs(q[2]-v[0][2])<1e-8);
    });
    assert.ok(covered,`solid ${side} footboard at ${x},${y}`);
  }
  assert.ok(new Set(points('saddle').map(p=>p[2].toFixed(3))).size>=4,'contoured saddle');
  assert.ok(Math.min(...points('boarding-platform').map(p=>p[0]))< -1.3);
  assert.ok(s.components['footwell-floor'].every(i=>s.faceMaterials[i]==='pwcGrip'),'non-slip footboards, not teak');
  assert.ok(s.components.saddle.every(i=>s.faceMaterials[i]==='pwcSeat'),'contrasting marine saddle');
});

test('jet ski scales and rejects non-finite dimensions',()=>{
  for(const beam of [.6,1.8]) for(const length of [3,6.5]) {
    const s=createJetSki({beam,length});
    assert.ok(s.vertices.every(v=>v.every(Number.isFinite)));
  }
  assert.throws(()=>createJetSki({draft:NaN}),RangeError);
});
