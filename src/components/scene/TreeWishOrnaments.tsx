import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PALETTE, TREE_ORNAMENT_SLOTS } from '../../constants/palette';
import type { FlightEvent, WishItem } from '../../types/wish';
import { soundFX } from '../../utils/soundEffects';
import { OrnamentBody } from './Keepsakes';
export { OrnamentBody } from './Keepsakes';

interface TreeWishOrnamentsProps {
  treeWishes: WishItem[];
  highlightedWishId: string | null;
  activeFlight: FlightEvent | null;
  isCardOpen: boolean;
  isModalOpen: boolean;
  onSelectWish: (wish: WishItem, openImmediately?: boolean) => void;
}

interface SingleOrnamentProps {
  wish: WishItem;
  position: [number, number, number];
  isHighlighted: boolean;
  isExitingFifo: boolean;
  isEnteringHidden: boolean;
  isCardOpen: boolean;
  isModalOpen: boolean;
  onSelect: (openImmediately?: boolean) => void;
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

  // Keep the side ornaments readable from the opening camera
  const baseYaw = useMemo(
    () => Math.atan2(position[0], position[2]) * .45,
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
          if (!isCardOpen || isModalOpen || isExitingFifo || isEnteringHidden || e.delta > 5) return;
          e.stopPropagation();
          soundFX.playChime(wish.slotIndex ?? 0);
          onSelect(false);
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
        <mesh visible={false}>
          <sphereGeometry args={[.265, 10, 8]} />
        </mesh>
        <OrnamentBody type={wish.ornamentType} />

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
              onSelect(true);
            }}
            className="tree-author animate-pop-bubble group flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FFD166]/80 bg-[#FAF7F2]/95 px-3 py-1.5 text-xs font-bold text-[#2B2118] shadow-[0_8px_24px_rgba(10,17,40,0.45)] transition-transform hover:scale-105"
          >
            <span className="text-[#E63946]">✨</span>
            <span>{wish.author} · Tap to read</span>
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
            onSelect={(openImmediately) => onSelectWish(currentWish, openImmediately)}
          />
        );
      })}
    </group>
  );
}
