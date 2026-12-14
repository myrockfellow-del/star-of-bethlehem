import { useRef } from 'react';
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
 * along a circular frozen-ice orbit while keeping its roly-poly waddle & click-spin!
 */
function SkatingRinkSnowman({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const orbitGroupRef = useRef<THREE.Group>(null);
  const angleRef = useRef(0.5);

  useFrame((_, delta) => {
    angleRef.current += Math.min(0.05, delta) * 0.42;
    const r = 2.08;
    const x = Math.cos(angleRef.current) * r;
    const z = 0.25 + Math.sin(angleRef.current) * r;

    if (orbitGroupRef.current) {
      orbitGroupRef.current.position.set(x, 0.08, z);
      // Face tangent direction of circular skating orbit
      orbitGroupRef.current.rotation.y = -angleRef.current;
    }
  });

  return (
    <group ref={orbitGroupRef}>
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
      <SphericalMochiSanta
        position={[-1.92, 0.02, 2.25]}
        rotation={[0, 0.32, 0]}
        scale={0.94}
        waveSignal={santaWaveSignal}
        onShowToast={onShowToast}
      />

      {/* 2. 蓬亂長毛黑蹄麋鹿 — sits casually beside the Rockefeller tree with gift box */}
      <ShaggyDangleReindeer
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
