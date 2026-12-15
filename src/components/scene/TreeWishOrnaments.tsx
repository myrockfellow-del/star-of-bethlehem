import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PALETTE, TREE_ORNAMENT_SLOTS } from '../../constants/palette';
import type { FlightEvent, OrnamentType, WishItem } from '../../types/wish';
import { soundFX } from '../../utils/soundEffects';
import { BeadyEyesAndSmile } from './JellycatParts';

interface TreeWishOrnamentsProps {
  treeWishes: WishItem[];
  highlightedWishId: string | null;
  activeFlight: FlightEvent | null;
  isCardOpen: boolean;
  isModalOpen: boolean;
  onSelectWish: (wish: WishItem) => void;
}

/** Five Jellycat felt beady-eye ornament 3D miniatures */
export function OrnamentBody({ type }: { type: OrnamentType }) {
  switch (type) {
    case 'gingerbread':
      return (
        <group>
          {/* Caramel felt head & body */}
          <mesh position={[0, 0.09, 0]}>
            <sphereGeometry args={[0.095, 16, 16]} />
            <meshStandardMaterial color="#B57445" roughness={0.88} />
          </mesh>
          <mesh position={[0, -0.05, 0]} scale={[1.05, 1.1, 0.72]}>
            <sphereGeometry args={[0.105, 16, 16]} />
            <meshStandardMaterial color="#B57445" roughness={0.88} />
          </mesh>
          {/* White frosting trim */}
          <mesh position={[0, -0.04, 0.075]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.1, 0.072]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.8} />
          </mesh>
          {/* Mini arms & corduroy short legs */}
          <mesh position={[-0.12, -0.02, 0]} rotation={[0, 0, 0.5]}>
            <capsuleGeometry args={[0.028, 0.06, 6, 8]} />
            <meshStandardMaterial color="#B57445" roughness={0.88} />
          </mesh>
          <mesh position={[0.12, -0.02, 0]} rotation={[0, 0, -0.5]}>
            <capsuleGeometry args={[0.028, 0.06, 6, 8]} />
            <meshStandardMaterial color="#B57445" roughness={0.88} />
          </mesh>
          <mesh position={[-0.045, -0.18, 0]}>
            <capsuleGeometry args={[0.024, 0.06, 6, 8]} />
            <meshStandardMaterial color={PALETTE.corduroyCocoa} roughness={0.88} />
          </mesh>
          <mesh position={[0.045, -0.18, 0]}>
            <capsuleGeometry args={[0.024, 0.06, 6, 8]} />
            <meshStandardMaterial color={PALETTE.corduroyCocoa} roughness={0.88} />
          </mesh>
          <BeadyEyesAndSmile
            position={[0, 0.085, 0.088]}
            scale={0.34}
            eyeSpacing={0.14}
            eyeRadius={0.045}
          />
        </group>
      );

    case 'stocking':
      return (
        <group>
          {/* White fluffy cuff */}
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.088, 0.085, 0.075, 16]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.92} />
          </mesh>
          {/* Red-white striped knit sock leg */}
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.072, 0.074, 0.18, 16]} />
            <meshStandardMaterial color="#D93848" roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.01, 0]}>
            <cylinderGeometry args={[0.076, 0.076, 0.045, 16]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.88} />
          </mesh>
          {/* Plump sock foot */}
          <mesh position={[0.055, -0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.064, 0.09, 8, 12]} />
            <meshStandardMaterial color="#D93848" roughness={0.86} />
          </mesh>
          <BeadyEyesAndSmile
            position={[0, -0.01, 0.082]}
            scale={0.32}
            eyeSpacing={0.13}
            eyeRadius={0.045}
          />
        </group>
      );

    case 'candy_cane':
      return (
        <group>
          {/* Plump vertical candy stem */}
          <mesh position={[-0.03, -0.04, 0]}>
            <capsuleGeometry args={[0.052, 0.19, 8, 12]} />
            <meshStandardMaterial color="#FAF7F2" roughness={0.82} />
          </mesh>
          {/* Red stripes */}
          {[-0.09, -0.01, 0.07].map((sy, idx) => (
            <mesh key={idx} position={[-0.03, sy, 0]} rotation={[0.2, 0, 0.25]}>
              <torusGeometry args={[0.048, 0.015, 8, 16]} />
              <meshStandardMaterial color="#E63946" roughness={0.8} />
            </mesh>
          ))}
          {/* Curved top hook */}
          <mesh position={[0.035, 0.09, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.066, 0.046, 10, 18, Math.PI]} />
            <meshStandardMaterial color="#E63946" roughness={0.82} />
          </mesh>
          {/* Deep green ribbon bow */}
          <mesh position={[-0.03, 0.03, 0.055]}>
            <boxGeometry args={[0.11, 0.042, 0.03]} />
            <meshStandardMaterial color="#1F4538" roughness={0.78} />
          </mesh>
          <BeadyEyesAndSmile
            position={[-0.03, -0.05, 0.054]}
            scale={0.28}
            eyeSpacing={0.12}
            eyeRadius={0.045}
          />
        </group>
      );

    case 'star':
      return (
        <group>
          {/* Chubby honey-gold plush star with warm soft self-glow */}
          <mesh scale={[1, 1, 0.55]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial
              color="#FFBE0B"
              emissive="#FFBE0B"
              emissiveIntensity={0.75}
              roughness={0.72}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]} scale={[0.92, 0.92, 0.5]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial
              color="#FFD166"
              emissive="#FFD166"
              emissiveIntensity={0.65}
              roughness={0.7}
              toneMapped={false}
            />
          </mesh>
          <BeadyEyesAndSmile
            position={[0, -0.01, 0.078]}
            scale={0.32}
            eyeSpacing={0.13}
            eyeRadius={0.045}
          />
        </group>
      );

    case 'gift_box':
    default:
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.19, 0.18, 0.19]} />
            <meshStandardMaterial color="#2EC4B6" roughness={0.84} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.2, 0.19, 0.04]} />
            <meshStandardMaterial color="#E5C158" roughness={0.38} metalness={0.35} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.04, 0.19, 0.2]} />
            <meshStandardMaterial color="#E5C158" roughness={0.38} metalness={0.35} />
          </mesh>
          {/* Mini corduroy short legs */}
          <mesh position={[-0.045, -0.12, 0]}>
            <capsuleGeometry args={[0.02, 0.05, 6, 8]} />
            <meshStandardMaterial color={PALETTE.corduroyCocoa} roughness={0.88} />
          </mesh>
          <mesh position={[0.045, -0.12, 0]}>
            <capsuleGeometry args={[0.02, 0.05, 6, 8]} />
            <meshStandardMaterial color={PALETTE.corduroyCocoa} roughness={0.88} />
          </mesh>
          <BeadyEyesAndSmile
            position={[0, -0.01, 0.1]}
            scale={0.34}
            eyeSpacing={0.13}
            eyeRadius={0.045}
          />
        </group>
      );
  }
}

interface SingleOrnamentProps {
  wish: WishItem;
  position: [number, number, number];
  isHighlighted: boolean;
  isExitingFifo: boolean;
  isEnteringHidden: boolean;
  isCardOpen: boolean;
  isModalOpen: boolean;
  onSelect: () => void;
}

function SingleTreeOrnament({
  wish,
  position,
  isHighlighted,
  isExitingFifo,
  isEnteringHidden,
  isCardOpen,
  isModalOpen,
  onSelect,
}: SingleOrnamentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  // Face outward radially from tree trunk center
  const baseYaw = useMemo(
    () => Math.atan2(position[0], position[2]),
    [position]
  );

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();

    if (isEnteringHidden) {
      groupRef.current.scale.setScalar(0.001);
      return;
    }

    if (isExitingFifo) {
      // Spin and shrink gracefully into golden stardust!
      groupRef.current.rotation.y += delta * 12;
      const nextScale = Math.max(0.001, groupRef.current.scale.x - delta * 1.6);
      groupRef.current.scale.setScalar(nextScale);
      return;
    }

    const active = isHighlighted || hovered;
    const targetScale = active ? 1.28 : 1.0;
    const s = THREE.MathUtils.lerp(
      groupRef.current.scale.x,
      targetScale,
      Math.min(1, delta * 7)
    );
    groupRef.current.scale.setScalar(THREE.MathUtils.clamp(s, 0.001, 1.5));

    // Gentle pendulum sway
    const sway = Math.sin(t * 2.1 + (wish.slotIndex ?? 0) * 1.3) * 0.08;
    groupRef.current.rotation.z = sway;
    groupRef.current.rotation.y =
      baseYaw + (active ? Math.sin(t * 4.5) * 0.16 : 0);
  });

  const showBubble =
    isCardOpen && !isModalOpen && !isEnteringHidden && !isExitingFifo && (isHighlighted || hovered);

  return (
    <group position={position}>
      <group
        ref={groupRef}
        rotation={[0, baseYaw, 0]}
        onClick={(e) => {
          e.stopPropagation();
          soundFX.playChime(wish.slotIndex ?? 0);
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Golden hanging loop cord */}
        <mesh position={[0, 0.19, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.14, 6]} />
          <meshStandardMaterial
            color={PALETTE.champagneFoil}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* Ornament Plush Figure */}
        <OrnamentBody type={wish.ornamentType} />

        {/* Mini kraft paper name tag dangling at bottom-right */}
        <mesh position={[0.1, -0.17, 0.03]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[0.07, 0.045, 0.01]} />
          <meshStandardMaterial color="#DFC39D" roughness={0.9} />
        </mesh>

        {/* Subtle golden halo ring when highlighted in carousel */}
        {(isHighlighted || hovered) && (
          <mesh position={[0, 0, -0.02]}>
            <ringGeometry args={[0.2, 0.24, 24]} />
            <meshBasicMaterial
              color={PALETTE.bethlehemGold}
              side={THREE.DoubleSide}
              transparent
              opacity={0.82}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Stardust burst particles during FIFO exit */}
        {isExitingFifo && (
          <group>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.08]}
                >
                  <octahedronGeometry args={[0.04, 0]} />
                  <meshBasicMaterial color={PALETTE.bethlehemGold} toneMapped={false} />
                </mesh>
              );
            })}
          </group>
        )}
      </group>

      {/* Floating HTML Carousel Name Bubble (every 3.5s) */}
      {showBubble && (
        <Html
          position={[0, 0.42, 0]}
          center
          distanceFactor={8.5}
          zIndexRange={[15, 0]}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundFX.playChime(wish.slotIndex ?? 0);
              onSelect();
            }}
            className="animate-pop-bubble group flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FFD166]/80 bg-[#FAF7F2]/95 px-3 py-1.5 text-xs font-bold text-[#2B2118] shadow-[0_8px_24px_rgba(10,17,40,0.45)] transition-transform hover:scale-105"
          >
            <span className="text-[#E63946]">✨</span>
            <span>A wish from {wish.author}</span>
          </button>
        </Html>
      )}
    </group>
  );
}

export function TreeWishOrnaments({
  treeWishes,
  highlightedWishId,
  activeFlight,
  isCardOpen,
  isModalOpen,
  onSelectWish,
}: TreeWishOrnamentsProps) {
  return (
    <group>
      {TREE_ORNAMENT_SLOTS.map((slot) => {
        // If a flight is in progress targeting this slot and replacing an old wish,
        // display the old wish spinning out as golden stardust until flight completes!
        const isTargetFlightSlot =
          activeFlight !== null && activeFlight.slotIndex === slot.slotIndex;

        const currentWish = treeWishes.find(
          (w) => w.isOnTree && w.slotIndex === slot.slotIndex
        );

        if (isTargetFlightSlot && activeFlight.replacedWish) {
          return (
            <SingleTreeOrnament
              key={`exit-${activeFlight.replacedWish.id}`}
              wish={activeFlight.replacedWish}
              position={slot.position}
              isHighlighted={false}
              isExitingFifo
              isEnteringHidden={false}
              isCardOpen={isCardOpen}
              isModalOpen={isModalOpen}
              onSelect={() => {}}
            />
          );
        }

        if (!currentWish) return null;

        return (
          <SingleTreeOrnament
            key={currentWish.id}
            wish={currentWish}
            position={slot.position}
            isHighlighted={highlightedWishId === currentWish.id}
            isExitingFifo={false}
            isEnteringHidden={isTargetFlightSlot}
            isCardOpen={isCardOpen}
            isModalOpen={isModalOpen}
            onSelect={() => onSelectWish(currentWish)}
          />
        );
      })}
    </group>
  );
}
