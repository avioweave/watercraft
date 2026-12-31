// Shared dependency-free triangle scene. All positions are metres: +X bow, +Y starboard, +Z up.
export const marineMaterials = Object.freeze({
  gelcoat: { color: '#e9e5d7', roughness: 0.34, finish: 'painted gelcoat' },
  bottom: { color: '#1c7084', roughness: 0.48, finish: 'antifouling paint' },
  glass: { color: '#6eb6bd', roughness: 0.12, opacity: 0.68, finish: 'tinted glazing' },
  upholstery: { color: '#c5a982', roughness: 0.78, finish: 'marine vinyl' },
  metal: { color: '#b5c5c8', roughness: 0.23, finish: 'brushed stainless steel' },
  deck: { color: '#b6a58a', roughness: 0.8, finish: 'non-slip teak-tone deck' },
  shadow: { color: '#1d3941', roughness: 0.88, finish: 'recess' },
});

// End skins close the immersed section while leaving the deck/open cockpit separate.
export function sealHullEnd(face,ring,material,name,facing) {
  if(![-1,1].includes(facing)||ring.length<3)throw new RangeError('Invalid hull end');
  const apex=[ring[0][0],0,ring[0][2]];
  for(let j=0;j<ring.length-1;j++) {
    const a=ring[j],b=ring[j+1];
    face(facing<0?[b,a,apex]:[a,b,apex],material,name);
  }
}

export function createScene(materials = marineMaterials) {
  const scene = { vertices: [], triangles: [], faceMaterials: [], components: {}, materials, gunwales: {port:[],starboard:[]} };
  function face(points, material, name) {
    if (!materials[material] || points.length !== 3 || !points.every(v => v.length === 3 && v.every(Number.isFinite))) throw new RangeError('Invalid scene face');
    const base = scene.vertices.length;
    scene.vertices.push(...points.map(v => [...v]));
    scene.triangles.push([base,base+1,base+2]);
    scene.faceMaterials.push(material);
    (scene.components[name] ??= []).push(scene.triangles.length - 1);
  }
  function quad(a,b,c,d,material,name) { face([a,b,c],material,name); face([a,c,d],material,name); }
  function box([x0,y0,z0],[x1,y1,z1],material,name) {
    const p = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
      [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    for (const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]) quad(p[a],p[b],p[c],p[d],material,name);
  }
  // Eight-sided tube between attachment points; square ends keep rails visibly rooted.
  function tube(a,b,r,material,name) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
    if (!(len>0 && Number.isFinite(r) && r>0)) throw new RangeError('Invalid tube');
    const d=[dx/len,dy/len,dz/len],helper=Math.abs(d[2])>.9?[1,0,0]:[0,0,1];
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const raw=cross(d,helper),mag=Math.hypot(...raw);
    const u=raw.map(n=>n/mag),v=cross(d,u);
    const ring=(p,i)=>p.map((n,k)=>n+r*(u[k]*Math.cos(i*Math.PI/4)+v[k]*Math.sin(i*Math.PI/4)));
    for(let i=0;i<8;i++) quad(ring(a,i),ring(b,i),ring(b,(i+1)%8),ring(a,(i+1)%8),material,name);
  }
  return {scene,face,quad,box,tube};
}
