import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../constants/palette';
import { getCorduroyBumpMap } from '../../utils/proceduralTextures';

interface BeadyEyesAndSmileProps {
  position?: [number, number, number];
  scale?: number;
  eyeSpacing?: number;
  eyeRadius?: number;
  smileWidth?: number;
  smileDrop?: number;
  blinkSignal?: number;
}

/**
 * Iconic Jellycat Amuseables facial expression:
 * Low-set glossy obsidian beady eyes (#111111, roughness 0.05) with crisp white
 * catchlights + delicate stitched black tube smile.
 */
export function BeadyEyesAndSmile({
  position = [0, 0, 0],
  scale = 1,
  eyeSpacing = 0.16,
  eyeRadius = 0.042,
  smileWidth = 0.095,
  smileDrop = 0.045,
}: BeadyEyesAndSmileProps) {
  const smileGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-smileWidth, -0.02, 0),
      new THREE.Vector3(0, -0.02 - smileDrop, 0.015),
      new THREE.Vector3(smileWidth, -0.02, 0)
    );
    return new THREE.TubeGeometry(curve, 14, 0.011, 8, false);
  }, [smileWidth, smileDrop]);

  return (
    <group position={position} scale={scale}>
      {/* Left Beady Eye */}
      <group position={[-eyeSpacing, 0.03, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[eyeRadius, 16, 16]} />
          <meshStandardMaterial
            color={PALETTE.beadyEyeBlack}
            roughness={0.05}
            metalness={0.15}
          />
        </mesh>
        {/* Crisp white specular eye-shine dot */}
        <mesh position={[-eyeRadius * 0.28, eyeRadius * 0.3, eyeRadius * 0.85]}>
          <sphereGeometry args={[eyeRadius * 0.26, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>

      {/* Right Beady Eye */}
      <group position={[eyeSpacing, 0.03, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[eyeRadius, 16, 16]} />
          <meshStandardMaterial
            color={PALETTE.beadyEyeBlack}
            roughness={0.05}
            metalness={0.15}
          />
        </mesh>
        <mesh position={[-eyeRadius * 0.28, eyeRadius * 0.3, eyeRadius * 0.85]}>
          <sphereGeometry args={[eyeRadius * 0.26, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>

      {/* Black embroidered thread smile */}
      <mesh geometry={smileGeo}>
        <meshStandardMaterial color={PALETTE.beadyEyeBlack} roughness={0.65} />
      </mesh>
    </group>
  );
}

interface CorduroyShortLegsProps {
  position?: [number, number, number];
  spacing?: number;
  legLength?: number;
  legRadius?: number;
  color?: string;
  bootColor?: string;
  forwardTilt?: number;
  wiggleSpeed?: number;
  wiggleAmount?: number;
}

/**
 * Jellycat Amuseables dangling ribbed-corduroy short legs with plump little feet
 * and subtle springy swing motion.
 */
export function CorduroyShortLegs({
  position = [0, 0, 0],
  spacing = 0.18,
  legLength = 0.28,
  legRadius = 0.042,
  color = PALETTE.corduroyCocoa,
  bootColor,
  forwardTilt = 0.25,
  wiggleSpeed = 2.4,
  wiggleAmount = 0.08,
}: CorduroyShortLegsProps) {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const corduroyBump = useMemo(() => getCorduroyBumpMap(), []);
  const footCol = bootColor ?? color;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (leftRef.current) {
      leftRef.current.rotation.x = forwardTilt + Math.sin(t * wiggleSpeed) * wiggleAmount;
    }
    if (rightRef.current) {
      rightRef.current.rotation.x =
        forwardTilt + Math.sin(t * wiggleSpeed + Math.PI) * wiggleAmount;
    }
  });

  return (
    <group position={position}>
      {/* Left Leg */}
      <group ref={leftRef} position={[-spacing, 0, 0]}>
        <mesh position={[0, -legLength * 0.5, 0]} castShadow>
          <cylinderGeometry args={[legRadius * 0.9, legRadius, legLength, 12]} />
          <meshStandardMaterial
            color={color}
            roughness={0.85}
            bumpMap={corduroyBump}
            bumpScale={0.025}
          />
        </mesh>
        <mesh position={[0, -legLength, legRadius * 0.85]} scale={[1, 0.72, 1.45]} castShadow>
          <sphereGeometry args={[legRadius * 1.35, 14, 14]} />
          <meshStandardMaterial
            color={footCol}
            roughness={0.82}
            bumpMap={corduroyBump}
            bumpScale={0.02}
          />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightRef} position={[spacing, 0, 0]}>
        <mesh position={[0, -legLength * 0.5, 0]} castShadow>
          <cylinderGeometry args={[legRadius * 0.9, legRadius, legLength, 12]} />
          <meshStandardMaterial
            color={color}
            roughness={0.85}
            bumpMap={corduroyBump}
            bumpScale={0.025}
          />
        </mesh>
        <mesh position={[0, -legLength, legRadius * 0.85]} scale={[1, 0.72, 1.45]} castShadow>
          <sphereGeometry args={[legRadius * 1.35, 14, 14]} />
          <meshStandardMaterial
            color={footCol}
            roughness={0.82}
            bumpMap={corduroyBump}
            bumpScale={0.02}
          />
        </mesh>
      </group>
    </group>
  );
}
