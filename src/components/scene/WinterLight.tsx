import {useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';

type Vec3=[number,number,number];
const ignore=()=>{};
let softSpot:THREE.DataTexture|undefined;
function falloff(){
  if(softSpot) return softSpot;
  const n=128, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x);
    const d=((x+.5)/n-.5)**2+((y+.5)/n-.5)**2;
    pixels[i]=pixels[i+1]=pixels[i+2]=255;
    pixels[i+3]=Math.round(255*Math.max(0,(Math.exp(-18*d)-.012)));
  }
  softSpot=new THREE.DataTexture(pixels,n,n);
  softSpot.magFilter=THREE.LinearFilter;
  softSpot.minFilter=THREE.LinearFilter;
  softSpot.needsUpdate=true;
  return softSpot;
}

// Transparent light volumes are never part of the pointer hit test.
export function Halo({at,size,tint,power}:{at:Vec3;size:number;tint:string;power:number}){
  return <sprite position={at} scale={[size,size,1]} raycast={ignore} renderOrder={7}>
    <spriteMaterial transparent depthWrite={false} map={falloff()} color={tint}
      blending={THREE.AdditiveBlending} opacity={power}/>
  </sprite>
}
export function Contact({at,w,h,strength=.55}:{at:Vec3;w:number;h:number;strength?:number}){
  return <mesh position={at} rotation-x={-Math.PI/2} raycast={ignore}>
    <planeGeometry args={[w,h]}/>
    <meshBasicMaterial map={falloff()} transparent color="#121934" opacity={strength} depthWrite={false}/>
  </mesh>
}

// Local y is relative to the unfolded pop-up group. Paper, snow and ice have different heights.
const contacts:[number,number,number,number,number,number][]=[
  [0,.051,.07,5.4,4.8,.77],[-1.92,.05,2.25,1.7,1.12,.72],
  [-1.92,.051,2.24,.92,.74,.62],[-2.86,.014,2.14,1.24,.94,.69],
  [-3.08,.015,.01,1.92,1.42,.55],[2.28,.05,1.48,1.38,1.1,.71],
  [2.28,.015,1.48,1.48,1.24,.67],[2.42,.014,1.95,1.22,.58,.58],
  [-1.05,.051,2.38,.97,.81,.72],[1.35,.051,2.42,.97,.86,.72],
  [-2.42,.051,.55,.85,.74,.65],[2.98,.014,1.92,1,.87,.71],
  [-3.35,-.011,2.35,.93,.72,.65],[3.35,-.011,2.35,.93,.72,.65],
  [-2.45,.04,-1.25,.7,.6,.72],[2.45,.04,-1.25,.7,.6,.72],
];

// One instanced draw for coloured light scattered by the frosted ice.
// The elongated highlights stay on the ice as the camera turns.
export function WinterLight(){
  const group=useRef<THREE.Group>(null);
  const glow=useRef<THREE.MeshBasicMaterial>(null);
  const reduced=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)'),[]);
  const scatter=useMemo(()=>{
    const g=new THREE.PlaneGeometry(1,1);
    g.rotateX(-Math.PI/2);
    const palette=['#ffc15b','#ee3966','#ff9844','#39aaff','#85ffcc','#ffc968','#f542a0'];
    const matrices:THREE.Matrix4[]=[],colors:THREE.Color[]=[];
    for(let i=0;i<34;i++){
      const a=i*2.39996, r=1.52+.5*Math.sin(i*87.1);
      const m=new THREE.Matrix4().makeRotationY(-a);
      m.scale(new THREE.Vector3(1.22+.46*Math.sin(i*32),1,.33+.35*(1+Math.cos(i*9))));
      m.setPosition(Math.cos(a)*r,.054,.16+Math.sin(a)*r);
      matrices.push(m);
      colors.push(new THREE.Color(palette[i%palette.length]));
    }
    return {g,matrices,colors};
  },[]);
  useFrame(({clock})=>{
    if(!group.current || !glow.current)return;
    const t=reduced.matches?0:clock.elapsedTime;
    group.current.rotation.y=.11*Math.sin(.28*t);
    glow.current.opacity=.34+.045*Math.sin(t*2.3);
  });
  return <>
    {contacts.map(([x,y,z,w,h,strength],i)=><Contact key={i} at={[x,y,z]} w={w} h={h} strength={strength}/>)}
    <group ref={group}>
      <instancedMesh args={[scatter.g,undefined,scatter.matrices.length]} raycast={ignore}
        onUpdate={mesh=>{
          scatter.matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,scatter.colors[i])});
          mesh.instanceMatrix.needsUpdate=true;
          if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        }}>
        <meshBasicMaterial ref={glow} map={falloff()} transparent blending={THREE.AdditiveBlending}
          depthWrite={false} opacity={.34}/>
      </instancedMesh>
    </group>
  </>
}
