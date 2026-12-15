import {treeWalk} from './TreeWalk';
import {Contact} from "./WinterLight";
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MinimalistBowtieSnowman,
  ShaggyDangleReindeer,
  SphericalMochiSanta,
} from './JellycatCharacterDrafts';

interface CharactersProps {
  open:boolean;
  paused:boolean;
  santaWaveSignal: number;
  onShowToast: (msg: string) => void;
}

function SkatingRinkSnowman({onShowToast,lap}:{onShowToast:(msg:string)=>void;lap:{current:number}}){
  const orbitGroupRef=useRef<THREE.Group>(null);
  useFrame(()=>{
    if(!orbitGroupRef.current)return;
    const {x,z,yaw}=treeWalk(lap.current,0);
    orbitGroupRef.current.position.set(x,.08,z);
    orbitGroupRef.current.rotation.y=yaw;
  });

  return (
    <group ref={orbitGroupRef}>
      <Contact at={[0,-.028,0]} w={1.35} h={1.05} strength={.64}/>
      <MinimalistBowtieSnowman
        position={[0, 0, 0]}
        scale={0.94}
        onShowToast={onShowToast}
      />
    </group>
  );
}

export function JellycatCharacters({
  open,paused,santaWaveSignal,
  onShowToast,
}: CharactersProps) {
  const lap=useRef(0);
  const reduced=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)'),[]);
  useFrame((_,dt)=>{
    if(!open||reduced.matches)lap.current=0;
    else if(!paused)lap.current+=Math.min(.12,dt);
  },-1);
  return (
    <group>
      {/* 1. 圓球麻糬 Santa — guards the North Pole red mailbox */}
      <SphericalMochiSanta stroll={lap}
        position={[-1.92, 0.02, 2.25]}
        rotation={[0, 0.32, 0]}
        scale={0.94}
        waveSignal={santaWaveSignal}
        onShowToast={onShowToast}
      />

      {/* 2. 蓬亂長毛黑蹄麋鹿 — sits casually beside the Rockefeller tree with gift box */}
      <ShaggyDangleReindeer stroll={lap}
        position={[2.28, 0.02, 1.48]}
        rotation={[0, -0.52, 0]}
        scale={0.94}
        showSideGift
        onShowToast={onShowToast}
      />

      {/* 3. 極簡黑領結樹枝手胖雪人 — glides smoothly around The Rink */}
      <SkatingRinkSnowman lap={lap} onShowToast={onShowToast} />
    </group>
  );
}
