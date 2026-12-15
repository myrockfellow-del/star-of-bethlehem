import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  MinimalistBowtieSnowman,
  ShaggyDangleReindeer,
  SphericalMochiSanta,
} from './JellycatCharacterDrafts';
import { RockefellerPlushTree } from './RockefellerPlushTree';
import {
  BouncyGiftBox,
  GIFT_BOXES,
  NorthPoleMailbox,
  VintageStreetLamp,
} from './SceneProps';

type FocusId = 'all' | 'santa' | 'reindeer' | 'snowman' | 'tree' | 'village';
type AnglePreset = 'front' | 'threeQuarter' | 'side' | 'back';

const FOCUS_META: Record<
  FocusId,
  {
    label: string;
    subtitle: string;
    target: [number, number, number];
    distance: number;
  }
> = {
  all: {
    label: 'All together',
    subtitle: 'Drag to rotate, scroll to zoom and tap a character.',
    target: [0, 0.56, 0.05],
    distance: 5.15,
  },
  santa: {
    label: 'Santa',
    subtitle: 'A round red coat, a soft white beard and tiny boots.',
    target: [-1.45, 0.56, 0.08],
    distance: 2.85,
  },
  reindeer: {
    label: 'Reindeer',
    subtitle: 'Caramel fur, felt antlers and velvet hooves.',
    target: [0, 0.58, 0.08],
    distance: 2.85,
  },
  snowman: {
    label: 'Snowman',
    subtitle: 'A satin bow, button eyes and a carrot nose.',
    target: [1.45, 0.5, 0.05],
    distance: 2.65,
  },
  tree: {
    label: 'Wishing Tree',
    subtitle: 'Six tiers of pine, jewel lights and a golden star.',
    target: [0, 2.02, 0.05],
    distance: 10.6,
  },
  village: {
    label: 'Village',
    subtitle: 'Test the mailbox and street lamps.',
    target: [0, 0.72, 0.1],
    distance: 4.8,
  },
};

const ANGLE_AZIMUTH: Record<AnglePreset, { label: string; az: number; elev: number }> = {
  front: { label: 'Front', az: 0, elev: 0.16 },
  threeQuarter: { label: 'Three-quarter', az: 0.52, elev: 0.2 },
  side: { label: 'Side', az: Math.PI / 2, elev: 0.14 },
  back: { label: 'Back', az: Math.PI, elev: 0.2 },
};

function StudioCameraRig({
  focus,
  anglePreset,
  presetTrigger,
  autoRotate,
}: {
  focus: FocusId;
  anglePreset: AnglePreset;
  presetTrigger: number;
  autoRotate: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const isTransitioningRef = useRef(true);
  const goalTargetRef = useRef(new THREE.Vector3(0, 0.56, 0.05));
  const goalPosRef = useRef(new THREE.Vector3(0, 1.25, 4.25));

  useEffect(() => {
    const meta = FOCUS_META[focus];
    const ang = ANGLE_AZIMUTH[anglePreset];
    goalTargetRef.current.set(...meta.target);
    const horiz = Math.cos(ang.elev) * meta.distance;
    goalPosRef.current.set(
      meta.target[0] + Math.sin(ang.az) * horiz,
      meta.target[1] + Math.sin(ang.elev) * meta.distance,
      meta.target[2] + Math.cos(ang.az) * horiz
    );
    isTransitioningRef.current = true;
  }, [focus, anglePreset, presetTrigger]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (isTransitioningRef.current) {
      const alpha = Math.min(1, delta * 5.2);
      camera.position.lerp(goalPosRef.current, alpha);
      controlsRef.current.target.lerp(goalTargetRef.current, alpha);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(goalPosRef.current) < 0.015 &&
        controlsRef.current.target.distanceTo(goalTargetRef.current) < 0.015
      ) {
        isTransitioningRef.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      autoRotate={autoRotate}
      autoRotateSpeed={1.2}
      minDistance={1.05}
      maxDistance={12.5}
      maxPolarAngle={Math.PI * 0.495}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}

/** Warm matte linen-wood coaster under each plush toy in the studio */
function StudioCoaster({ x }: { x: number }) {
  return (
    <group position={[x, 0.008, 0.06]}>
      <mesh receiveShadow>
        <cylinderGeometry args={[0.56, 0.58, 0.016, 48]} />
        <meshStandardMaterial color="#E6DDD0" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.51, 0.535, 48]} />
        <meshStandardMaterial color="#D5C6B2" roughness={0.95} />
      </mesh>
    </group>
  );
}

export function CharacterReviewStudio() {
  const urlFocus = new URLSearchParams(window.location.search).get('focus');
  const initialFocus: FocusId =
    urlFocus === 'tree' ? 'tree' : urlFocus === 'village' ? 'village' : 'all';
  const [focus, setFocus] = useState<FocusId>(initialFocus);
  const [anglePreset, setAnglePreset] = useState<AnglePreset>('front');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGift, setShowGift] = useState(true);
  const [shakeSignal, setShakeSignal] = useState(0);
  const [chompSignal, setChompSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const treeOpenRef = useRef(1.0);
  const treeCelebrateUntilRef = useRef(0);
  const isTreeMode = focus === 'tree';
  const isVillageMode = focus === 'village';
  const isDarkBackdrop = isTreeMode || isVillageMode;

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const selectFocus = (next: FocusId) => {
    setFocus(next);
    setPresetTrigger((n) => n + 1);
  };

  const selectAngle = (next: AnglePreset) => {
    setAnglePreset(next);
    setPresetTrigger((n) => n + 1);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#F3EDE2] text-[#2B2118] select-none">
      {/* 3D Studio Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.38, 5.1], fov: 36, near: 0.1, far: 60 }}
        gl={{
          antialias: true,
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <color attach="background" args={[isDarkBackdrop ? '#182138' : '#F3EDE2']} />
        <fog attach="fog" args={[isDarkBackdrop ? '#182138' : '#F3EDE2', 11, 26]} />

        {/* Studio Softbox IBL Environment (100% procedural Lightformers, zero network latency) */}
        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFF9F0"
            scale={[7, 5, 1]}
            position={[3.5, 4.5, 4.5]}
            target={[0, 0.5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#EEF4FF"
            scale={[6, 5, 1]}
            position={[-4.5, 3.2, 2.5]}
            target={[0, 0.5, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.6}
            color="#FFF2DC"
            scale={[5, 5, 1]}
            position={[0, 5.5, -3.5]}
            target={[0, 0.5, 0]}
          />
        </Environment>

        {/* High-Key Diffused Jellycat Studio Softbox Lighting */}
        <hemisphereLight args={['#FFFDF8', '#DFCBB4', 0.92]} />
        <directionalLight
          position={[3.6, 5.8, 5.2]}
          intensity={1.38}
          color="#FFF9F0"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={0.5}
          shadow-camera-far={16}
          shadow-camera-left={-3.5}
          shadow-camera-right={3.5}
          shadow-camera-top={3.5}
          shadow-camera-bottom={-2.5}
          shadow-bias={-0.0004}
        />
        {/* Soft frontal softbox fill so faces & plush colors are bright and dreamy */}
        <directionalLight position={[-1.2, 2.4, 5.5]} intensity={0.62} color="#FFFBF5" />
        <directionalLight position={[-4.2, 3.2, 2.2]} intensity={0.52} color="#E6EFFF" />
        {/* Warm plush rim light from behind to bring out fur & sherpa halo */}
        <directionalLight position={[0.4, 3.2, -4.5]} intensity={0.85} color="#FFF0DA" />

        {/* Seamless Matte Studio Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color={isDarkBackdrop ? '#1E2942' : '#F1EAE0'} roughness={0.96} />
        </mesh>

        <ContactShadows
          position={[0, 0.018, 0.06]}
          opacity={isDarkBackdrop ? 0.45 : 0.34}
          scale={isDarkBackdrop ? 8.5 : 7.5}
          blur={2.1}
          far={2.2}
          color={isDarkBackdrop ? '#090D18' : '#4A392B'}
        />

        {isTreeMode ? (
          <RockefellerPlushTree
            openProgressRef={treeOpenRef}
            celebrateUntilRef={treeCelebrateUntilRef}
            shakeSignal={shakeSignal}
            position={[0, 0.02, 0]}
          />
        ) : isVillageMode ? (
          <group>
            {/* North Pole Plush Mailbox left */}
            <NorthPoleMailbox
              isCardOpen
              chompSignal={chompSignal}
              position={[-1.05, 0.02, 0.1]}
              rotationY={0.22}
              onOpenWishModal={() => {
                setChompSignal((n) => n + 1);
                showToast('Special delivery!');
              }}
            />

            {/* Bouncy Plush Beady-Eye Gift Box center */}
            <BouncyGiftBox
              cfg={GIFT_BOXES[0]}
              index={0}
              positionOverride={[0.05, 0.02, 0.35]}
              onShowToast={showToast}
            />

            {/* Vintage Victorian Street Lamp right */}
            <VintageStreetLamp
              position={[1.05, 0.02, 0.05]}
              index={0}
              onShowToast={showToast}
            />
          </group>
        ) : (
          <>
            {/* Subtle Round Display Coasters */}
            <StudioCoaster x={-1.45} />
            <StudioCoaster x={0} />
            <StudioCoaster x={1.45} />

            {/* THE 3 SCULPTED JELLYCAT CHARACTER DRAFTS */}
            <SphericalMochiSanta
              position={[-1.45, 0.016, 0.05]}
              scale={1.0}
              onShowToast={showToast}
            />

            <ShaggyDangleReindeer
              position={[0, 0.016, 0.0]}
              scale={1.0}
              showSideGift={showGift}
              onShowToast={showToast}
            />

            <MinimalistBowtieSnowman
              position={[1.45, 0.016, 0.05]}
              scale={1.0}
              onShowToast={showToast}
            />
          </>
        )}

        <StudioCameraRig
          focus={focus}
          anglePreset={anglePreset}
          presetTrigger={presetTrigger}
          autoRotate={autoRotate}
        />

        {isDarkBackdrop && (
          <EffectComposer multisampling={4}>
            <Bloom
              luminanceThreshold={1.16}
              mipmapBlur
              intensity={0.88}
              radius={0.68}
            />
          </EffectComposer>
        )}
      </Canvas>

      {/* Top Studio Header Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        <div className="pointer-events-auto rounded-2xl border-2 border-dashed border-[#D5C3AA] bg-[#FAF7F2]/90 px-4 py-3 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#7B1E26] px-2.5 py-0.5 text-xs font-bold text-[#FAF7F2]">
              3D Studio
            </span>
            <h1 className="font-['Zen_Maru_Gothic'] text-base font-black text-[#2B2118] sm:text-lg">
              Character review
            </h1>
          </div>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#6E5C4F]">
            {FOCUS_META[focus].subtitle}
          </p>
        </div>

        <a
          href="/"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#D5C3AA] bg-[#FAF7F2]/95 px-4 py-2 text-xs font-bold text-[#5C4636] shadow-sm transition hover:bg-[#EFE6D8]"
        >
          ← Back to the card
        </a>
      </div>

      {/* Interactive Feedback Toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-30 -translate-x-1/2 rounded-full border border-[#E5C158]/70 bg-[#2B2118]/92 px-5 py-2 text-xs font-bold text-[#FAF7F2] shadow-lg backdrop-blur-md">
          {toast}
        </div>
      )}

      {/* Bottom Control Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2.5 px-4">
        {/* Character Focus Switcher */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#DDD0BE] bg-[#FAF7F2]/92 p-1.5 shadow-md backdrop-blur-md">
          {(Object.keys(FOCUS_META) as FocusId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => selectFocus(id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                focus === id
                  ? 'bg-[#7B1E26] text-[#FAF7F2] shadow-sm'
                  : 'text-[#5A4738] hover:bg-[#ECE2D4]'
              }`}
            >
              {FOCUS_META[id].label}
            </button>
          ))}
        </div>

        {/* Angle Presets + Toggles */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#DDD0BE] bg-[#FAF7F2]/88 px-3 py-1.5 text-xs shadow-sm backdrop-blur-md">
          {(Object.keys(ANGLE_AZIMUTH) as AnglePreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => selectAngle(preset)}
              className={`cursor-pointer rounded-full px-3 py-1 font-bold transition ${
                anglePreset === preset
                  ? 'bg-[#437664] text-white'
                  : 'text-[#695647] hover:bg-[#ECE2D4]'
              }`}
            >
              {ANGLE_AZIMUTH[preset].label}
            </button>
          ))}
          <span className="mx-1 h-3.5 w-px bg-[#D8CBB8]" />
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`cursor-pointer rounded-full px-3 py-1 font-bold transition ${
              autoRotate
                ? 'bg-[#E5C158] text-[#2B2118]'
                : 'text-[#695647] hover:bg-[#ECE2D4]'
            }`}
          >
            {autoRotate ? 'Auto spin on' : 'Auto spin off'}
          </button>
          {isTreeMode ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setShakeSignal((n) => n + 1);
                  showToast('Shake the tree!');
                }}
                className="cursor-pointer rounded-full bg-[#437664]/15 px-3 py-1 font-bold text-[#1F4538] transition hover:bg-[#437664]/25"
              >
                Test tree
              </button>
              <button
                type="button"
                onClick={() => {
                  treeCelebrateUntilRef.current = performance.now() + 3600;
                  showToast('Starlight!');
                }}
                className="cursor-pointer rounded-full bg-[#FFD166]/30 px-3 py-1 font-bold text-[#7A5400] transition hover:bg-[#FFD166]/45"
              >
                Test starlight
              </button>
            </>
          ) : isVillageMode ? (
            <button
              type="button"
              onClick={() => {
                setChompSignal((n) => n + 1);
                showToast('Special delivery!');
              }}
              className="cursor-pointer rounded-full bg-[#D93848]/15 px-3 py-1 font-bold text-[#9E1C2A] transition hover:bg-[#D93848]/25"
            >
              Test mailbox
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowGift((v) => !v)}
              className={`cursor-pointer rounded-full px-3 py-1 font-bold transition ${
                showGift
                  ? 'bg-[#2EC4B6]/20 text-[#1D6B63]'
                  : 'text-[#695647] hover:bg-[#ECE2D4]'
              }`}
            >
              {showGift ? 'Gift on' : 'Gift off'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
