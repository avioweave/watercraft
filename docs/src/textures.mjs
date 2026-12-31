import * as THREE from 'three';

// Original deterministic marine surface samples; no downloaded images or DOM canvas.
const SIZE=128;
const fract=n=>n-Math.floor(n);
const noise=(x,y,seed)=>fract(Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453);
const clamp=n=>Math.max(0,Math.min(255,Math.round(n)));
function sample(kind,x,y) {
  const grain=noise(x,y,kind==='deck'?2:kind==='upholstery'?3:1)-.5;
  if(kind==='deck') {
    const seam=x%128<2||y%32<1;
    const vein=3*Math.sin(x*.23+Math.sin(y*.14)*2)+2*Math.sin(x*.72+y*.035);
    const tone=grain*14+vein;
    return {color:seam?[38,44,42]:[155+tone,125+tone*.85,86+tone*.65],height:seam?-.16:vein*.012+grain*.025,rough:seam?225:178+grain*22};
  }
  if(kind==='upholstery') {
    const stitch=y%48===0 && x%4<2;
    const weave=(x%4===0||y%4===0)?-7:0;
    const tone=grain*10+weave;
    return {color:stitch?[224,203,157]:[194+tone,163+tone,127+tone*.8],height:weave*.004+grain*.014,rough:184+grain*20};
  }
  if(kind==='workPaint') {
    const scuff=3*Math.sin(x*.17+y*.07)+2*Math.sin(x*.55-y*.09),fleck=noise(x*2,y*2,17)>.983?-30:0;
    const tone=grain*17+scuff+fleck;
    return {color:[163+tone,67+tone*.63,48+tone*.47],height:grain*.025+scuff*.004,rough:112+grain*37+(fleck?25:0)};
  }
  if(kind==='rubber') {
    const rib=x%22<3,texture=grain*8;
    return {color:[34+texture-(rib?7:0),39+texture-(rib?7:0),40+texture-(rib?7:0)],height:rib?-.075:grain*.02,rough:212+grain*17};
  }
  if(kind==='rope') {
    const twist=(x+2*y)%18<5,thread=y%7===0,tone=grain*12-(twist?16:0)-(thread?5:0);
    return {color:[176+tone,132+tone*.82,77+tone*.65],height:twist?-.055:grain*.024,rough:206+grain*16};
  }
  const fleck=noise(x*3,y*3,8)>.985?-14:0;
  const tone=grain*8+fleck+3*Math.sin(y*.15);
  return {color:[225+tone,226+tone,215+tone],height:grain*.018,rough:68+grain*18};
}
function texture(bytes,{color=false}={}) {
  const t=new THREE.DataTexture(bytes,SIZE,SIZE,THREE.RGBAFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;
  t.minFilter=THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.anisotropy=4;
  if(color)t.colorSpace=THREE.SRGBColorSpace;
  t.needsUpdate=true;
  return t;
}
export function createMarineMaps(kind) {
  if(!['gelcoat','deck','upholstery','workPaint','rubber','rope'].includes(kind))return null;
  const color=new Uint8Array(SIZE*SIZE*4),normal=new Uint8Array(color.length),roughness=new Uint8Array(color.length);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++) {
    const s=sample(kind,x,y),left=sample(kind,(x-1+SIZE)%SIZE,y).height,right=sample(kind,(x+1)%SIZE,y).height;
    const down=sample(kind,x,(y-1+SIZE)%SIZE).height,up=sample(kind,x,(y+1)%SIZE).height;
    const i=(y*SIZE+x)*4;
    for(let k=0;k<3;k++)color[i+k]=clamp(s.color[k]);
    color[i+3]=255;
    normal[i]=clamp(128+(left-right)*130);
    normal[i+1]=clamp(128+(down-up)*130);
    normal[i+2]=255;normal[i+3]=255;
    roughness[i]=roughness[i+1]=roughness[i+2]=clamp(s.rough);
    roughness[i+3]=255;
  }
  return {map:texture(color,{color:true}),normalMap:texture(normal),roughnessMap:texture(roughness)};
}
