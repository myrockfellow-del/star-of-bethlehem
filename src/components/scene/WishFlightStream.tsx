import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MAILBOX_POSITION,
  PALETTE,
  TREE_CENTER,
  TREE_ORNAMENT_SLOTS,
} from '../../constants/palette';
import type { FlightEvent } from '../../types/wish';

interface WishFlightStreamProps {
  activeFlight: FlightEvent | null;
  onFlightComplete: (flight: FlightEvent) => void;
}

const FLIGHT_DURATION = 1.65; // seconds
const TRAIL_COUNT = 14;

/**
 * Glowing Champagne-Gold (#FFD166) shooting star stream that launches out of the
 * North Pole Mailbox, arcs gracefully through the winter night, and lands precisely
 * on the target ornament's golden spiral slotIndex on the Christmas tree.
 */
export function WishFlightStream({
  activeFlight,
  onFlightComplete,
}: WishFlightStreamProps) {
  const headRef = useRef<THREE.Mesh>(null);
  const trailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const completedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeFlight) {
      completedIdRef.current = null;
    }
  }, [activeFlight]);

  const curve = useMemo(() => {
    if (!activeFlight) return null;
    const slot = TREE_ORNAMENT_SLOTS[activeFlight.slotIndex] ?? TREE_ORNAMENT_SLOTS[0];
    const start = new THREE.Vector3(
      MAILBOX_POSITION[0],
      MAILBOX_POSITION[1] + 1.05,
      MAILBOX_POSITION[2]
    );
    const end = new THREE.Vector3(
      TREE_CENTER[0] + slot.position[0],
      TREE_CENTER[1] + slot.position[1],
      TREE_CENTER[2] + slot.position[2]
    );
    const mid = new THREE.Vector3(
      (start.x + end.x) * 0.5 - 0.55,
      Math.max(start.y, end.y) + 1.95,
      (start.z + end.z) * 0.5 + 1.15
    );
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [activeFlight]);

  useFrame(() => {
    if (!activeFlight || !curve) return;
    const elapsed = (performance.now() - activeFlight.startedAt) / 1000;
    const rawT = THREE.MathUtils.clamp(elapsed / FLIGHT_DURATION, 0, 1);
    // Smooth ease-in-out
    const easedT =
      rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

    if (headRef.current) {
      const pos = curve.getPoint(easedT);
      headRef.current.position.copy(pos);
      const pulse = 1 + Math.sin(elapsed * 24) * 0.2;
      headRef.current.scale.setScalar(pulse);
    }

    for (let i = 0; i < TRAIL_COUNT; i++) {
      const mesh = trailRefs.current[i];
      if (!mesh) continue;
      const lag = (i + 1) * 0.032;
      const trailT = Math.max(0, easedT - lag);
      const pt = curve.getPoint(trailT);
      mesh.position.copy(pt);
      const fade = Math.max(0.01, (1 - i / TRAIL_COUNT) * (rawT > 0.02 ? 1 : 0));
      mesh.scale.setScalar(fade * 0.85);
    }

    if (rawT >= 1 && completedIdRef.current !== activeFlight.id) {
      completedIdRef.current = activeFlight.id;
      onFlightComplete(activeFlight);
    }
  });

  if (!activeFlight || !curve) return null;

  return (
    <group>
      {/* Glowing golden core orb */}
      <mesh ref={headRef}>
        <octahedronGeometry args={[0.16, 1]} />
        <meshStandardMaterial
          color="#FFF3C4"
          emissive={PALETTE.bethlehemGold}
          emissiveIntensity={2.6}
          toneMapped={false}
        />
        <pointLight color={PALETTE.bethlehemGold} intensity={3.2} distance={5} />
      </mesh>

      {/* Sparkle stardust tail */}
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            trailRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshBasicMaterial
            color={i % 2 === 0 ? PALETTE.bethlehemGold : '#FFF6DA'}
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
