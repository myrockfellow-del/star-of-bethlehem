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
  santaWaveSignal: number;
  onShowToast: (msg: string) => void;
}

/**
 * Skates our finalized Minimalist Bowtie Snowman smoothly around The Rink
 * along the visible front arc while keeping its roly-poly waddle & click-spin!
 */
function SkatingRinkSnowman({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const orbitGroupRef = useRef<THREE.Group>(null);
  const reduced=useMemo(()=>window.matchMedia("(prefers-reduced-motion: reduce)"),[]);
  const angleRef = useRef(.51);

  useFrame((_, delta) => {
    if(!reduced.matches) angleRef.current+=Math.min(.1,delta)*.81;
    const swing=Math.sin(angleRef.current);
    if(orbitGroupRef.current){
      orbitGroupRef.current.position.set(.85*swing,.08,2.09-.31*swing*swing);
      orbitGroupRef.current.rotation.y=.49*Math.cos(angleRef.current);
    }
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
  santaWaveSignal,
  onShowToast,
}: CharactersProps) {
  return (
    <group>
      {/* 1. 圓球麻糬 Santa — guards the North Pole red mailbox */}
      <SphericalMochiSanta stroll
        position={[-1.92, 0.02, 2.25]}
        rotation={[0, 0.32, 0]}
        scale={0.94}
        waveSignal={santaWaveSignal}
        onShowToast={onShowToast}
      />

      {/* 2. 蓬亂長毛黑蹄麋鹿 — sits casually beside the Rockefeller tree with gift box */}
      <ShaggyDangleReindeer stroll
        position={[2.28, 0.02, 1.48]}
        rotation={[0, -0.52, 0]}
        scale={0.94}
        showSideGift
        onShowToast={onShowToast}
      />

      {/* 3. 極簡黑領結樹枝手胖雪人 — glides smoothly around The Rink */}
      <SkatingRinkSnowman onShowToast={onShowToast} />
    </group>
  );
}
