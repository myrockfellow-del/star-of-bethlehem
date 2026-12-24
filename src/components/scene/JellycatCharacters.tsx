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
 * Skates the Jolly Minimalist Bowtie Snowman smoothly around The Rink
 * along a circular frozen-ice orbit (r = 2.02 around [0, 0.08, 0.14]) so it stays
 * completely clear of both the 6-tier Rockefeller tree skirt and the book-edge
 * seated Santa & Reindeer!
 */
function SkatingRinkSnowman({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const orbitGroupRef = useRef<THREE.Group>(null);
  const angleRef = useRef(1.26); // Starts gracefully gliding across the front-center of the rink

  useFrame((_, delta) => {
    angleRef.current += Math.min(0.05, delta) * 0.24;
    const r = 2.02;
    const x = Math.cos(angleRef.current) * r;
    const z = 0.14 + Math.sin(angleRef.current) * r;

    if (orbitGroupRef.current) {
      orbitGroupRef.current.position.set(x, 0.08, z);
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
      {/* 1. Jolly 圓胖 Santa — seated on the front-left book edge with dangling boots */}
      <SphericalMochiSanta
        position={[-2.06, 0.02, 2.9]}
        rotation={[0, 0.12, 0]}
        scale={0.86}
        waveSignal={santaWaveSignal}
        onShowToast={onShowToast}
      />

      {/* 2. Jolly 圓胖麋鹿 — seated on the front-right book edge with dangling black hooves */}
      <ShaggyDangleReindeer
        position={[2.06, 0.02, 2.9]}
        rotation={[0, -0.1, 0]}
        scale={0.86}
        showSideGift={false}
        onShowToast={onShowToast}
      />

      {/* 3. Jolly 極簡黑領結胖雪人 — glides smoothly around The Rink */}
      <SkatingRinkSnowman onShowToast={onShowToast} />
    </group>
  );
}
