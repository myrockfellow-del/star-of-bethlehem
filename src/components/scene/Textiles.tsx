import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import { isInAppBrowser } from '../../utils/deviceTier';

type Finish = 'nap'|'yarn'|'rib'|'weave'|'mesh'|'wood';
const tiles = new Map<Finish,T.DataTexture>();
function randomStream(seed:number){
  return ()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 };
}

// Seamless linear height + diffuse tiles. All grain stays attached to the garment UVs.
export function textile(kind: Finish){
  const cached=tiles.get(kind);
  if(cached) return cached;
  const n=256, data=new Uint8Array(n*n*4), random=randomStream(20261225);
  const tau=Math.PI*2;
  const yarn=Array.from({length:n},()=>random()-.5);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*tau/n,v=y*tau/n, noise=random()-.5;
    const line=x+2*Math.sin(v*3+Math.sin(u*13))+.65*Math.sin(v*11+u*7);
    const k=Math.floor(line), f=line-k;
    const thread=yarn[k&255]*(1-f)+yarn[(k+1)&255]*f;
    let h=.90+.19*noise+.01*Math.cos(23*u+Math.sin(27*v));
    if(kind==='yarn') h=.75+.52*thread+.15*noise+.07*Math.cos(55*u+Math.sin(2*v+9*u));
    if(kind==='rib') h=.72+.135*Math.cos(36*u)+.075*Math.cos(72*u)+.24*noise+.06*Math.sin(60*v+Math.sin(36*u));
    if(kind==='weave') h=.83+.12*Math.sin(64*u)*Math.sin(64*v)+.18*noise;
    if(kind==='wood') h=.78+.1*Math.sin(17*u+Math.sin(v*2))+.15*thread+.05*noise;
    if(kind==='mesh') h=.37+.61*Math.max(Math.pow(Math.cos(33*(u+v)),8),Math.pow(Math.cos(33*(u-v)),8));
    const j=(y*n+x)*4;
    data[j]=data[j+1]=data[j+2]=Math.min(255,Math.round(h*255));
    data[j+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  tiles.set(kind,map);
  return map;
}

export function Fabric({color,finish='nap',size=1,bright=false}:{color:string;finish?:Finish;size?:number;bright?:boolean}){
  const map=textile(finish);
  const wood=finish==='wood', yarn=finish==='yarn', rib=finish==='rib';
  const sheen=new T.Color(color).lerp(new T.Color('#fff5eb'),bright?.35:yarn?.105:rib?.13:.16);
  return <meshPhysicalMaterial map={bright?undefined:map} color={color} bumpMap={map}
    emissive={bright?color:'#000000'} emissiveIntensity={bright?.16:0}
    bumpScale={size*(rib?.003:yarn?.0019:wood?.00048:bright?.0003:.00072)} roughness={wood?.46:yarn?.74:bright?.84:.94}
    sheen={wood?0:yarn?.65:.84} sheenRoughness={yarn?.62:.85} sheenColor={sheen}
    side={yarn?T.DoubleSide:T.FrontSide}/>;
}

// Area-weighted velvet flyaways. One batch per large panel. Disable picking on loose fibres.
export function Pile({surface,color,length,count,comb=false}:{
  surface:T.BufferGeometry;color:string;length:number;count:number;comb?:boolean
}){
  const lite = useMemo(() => isInAppBrowser(), []);
  const effectiveCount = useMemo(() => {
    if (lite) return 0;
    const isMobile =
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    return isMobile ? Math.max(120, Math.ceil(count * 0.18)) : Math.min(count, 4200);
  }, [count, lite]);
  const lines=useMemo(()=>{
    const pos=surface.getAttribute('position'), norm=surface.getAttribute('normal');
    const index=surface.getIndex();
    const indices=index?.array;
    const faces=Math.floor((index?.count??pos.count)/3);
    const cdf=new Float32Array(faces);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    const read=(i:number,attr:typeof pos)=>{
      a.fromBufferAttribute(attr,indices?indices[i]:i);
      b.fromBufferAttribute(attr,indices?indices[i+1]:i+1);
      c.fromBufferAttribute(attr,indices?indices[i+2]:i+2);
    };
    let sum=0;
    for(let i=0;i<faces;i++){
      read(3*i,pos);
      sum+=b.sub(a).cross(c.sub(a)).length();
      cdf[i]=sum;
    }
    const rng=randomStream(effectiveCount+17),p=new T.Vector3(),normal=new T.Vector3(),tip=new T.Vector3();
    const root=new T.Color(color),shade=new T.Color();
    const coords=new Float32Array(effectiveCount*6),colors=new Float32Array(effectiveCount*6);
    for(let i=0;i<effectiveCount;i++){
      let lo=0,hi=faces-1;
      const pick=rng()*sum;
      while(lo<hi){const j=(lo+hi)>>1;if(cdf[j]<pick)lo=j+1;else hi=j}
      const r=Math.sqrt(rng()),s=r*rng();
      read(3*lo,pos);
      p.copy(a).multiplyScalar(1-r).addScaledVector(b,r-s).addScaledVector(c,s);
      read(3*lo,norm);
      normal.copy(a).multiplyScalar(1-r).addScaledVector(b,r-s).addScaledVector(c,s).normalize();
      const len=length*(.35+.85*rng());
      tip.set(rng()-.5,rng()-(comb?2.4:.78),rng()-.5);
      tip.addScaledVector(normal,(comb?.38:.81)-tip.dot(normal)).multiplyScalar(len).add(p);
      p.toArray(coords,i*6);tip.toArray(coords,i*6+3);
      shade.copy(root).multiplyScalar(.35+rng()*.72);
      shade.toArray(colors,i*6);
      shade.multiplyScalar(1.25).addScalar(.015+rng()*.043).toArray(colors,i*6+3);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(coords,3));
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    return g;
  },[surface,color,length,effectiveCount,comb]);
  useEffect(()=>()=>lines.dispose(),[lines]);
  // Keep the full fringe for close-ups. Draw a stable subset for the wide card.
  useFrame(({camera,size})=>{
    const pixels=size.height*camera.projectionMatrix.elements[5]/(2*Math.max(camera.position.length(),1));
    const fraction=T.MathUtils.clamp((pixels-25)/105,.18,1);
    lines.setDrawRange(0,2*Math.ceil(effectiveCount*fraction));
  });
  if (lite || effectiveCount === 0) return null;
  return <lineSegments geometry={lines} raycast={()=>{}} renderOrder={3}>
    <lineBasicMaterial vertexColors transparent depthWrite={false} opacity={comb?.31:.32}/>
  </lineSegments>
}
