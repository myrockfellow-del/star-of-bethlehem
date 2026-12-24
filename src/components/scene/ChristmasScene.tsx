import {Starlight} from './Starlight';
import { Sisters } from './Sisters';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Stars } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PALETTE, TREE_CENTER, TREE_ORNAMENT_SLOTS } from '../../constants/palette';
import { isInAppBrowser } from '../../utils/deviceTier';
import type { FlightEvent, WishItem } from '../../types/wish';
import { PopUpCardBase } from './PopUpCardBase';
import { RockefellerPlushTree } from './RockefellerPlushTree';
import { JellycatCharacters } from './JellycatCharacters';
import { SceneProps } from './SceneProps';
import { TreeWishOrnaments } from './TreeWishOrnaments';
import { WishFlightStream } from './WishFlightStream';
import { PomPomSnowSystem } from './PomPomSnowSystem';

export interface ChristmasSceneProps {
  encore?: number;
  onReady?:()=>void;
  onOpenCard?: () => void;
  elisa: boolean;
  openProgressRef: React.MutableRefObject<number>;
  isCardOpen: boolean;
  treeWishes: WishItem[];
  highlightedWishId: string | null;
  selectedWish: WishItem | null;
  activeFlight: FlightEvent | null;
  isModalOpen: boolean;
  shakeSignal: number;
  santaWaveSignal: number;
  mailboxChompSignal: number;
  celebrateUntilRef: React.MutableRefObject<number>;
  onSelectWish: (wish: WishItem, openImmediately?: boolean) => void;
  onOpenWishModal: () => void;
  onFlightComplete: (flight: FlightEvent) => void;
  onShowToast: (msg: string) => void;
}

/** Midnight-to-Twilight Indigo Sky Gradient Backdrop Sphere (#0A1128 -> #1C2541) */
function StarrySkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color(PALETTE.skyTop) },
          uBottomColor: { value: new THREE.Color(PALETTE.skyBottom) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTopColor;
          uniform vec3 uBottomColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float mixAmt = smoothstep(-0.35, 0.55, h);
            vec3 dir=normalize(vWorldPos);
            vec3 col=mix(uBottomColor*.38,uTopColor,mixAmt);
            col+=vec3(.018,.052,.115)*exp(-8.0*pow(abs(h+.21),2.0)-1.55*abs(dir.x));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  return (
    <mesh material={material}>
      <sphereGeometry args={[48, 32, 24]} />
    </mesh>
  );
}

/** Smoothly guides camera during scroll opening ritual, then hands over bounded OrbitControls */
function CameraRig({
  openProgressRef,
  isCardOpen,
  selectedWish,
}: {
  openProgressRef: React.MutableRefObject<number>;
  isCardOpen: boolean;
  selectedWish: WishItem | null;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size, setSize } = useThree();
  const aspect = Math.max(0.25, size.width / Math.max(1, size.height));
  const fit = Math.max(1, Math.min(1.45, 1 + 0.26 * aspect) / aspect);
  const hasUnlockedRef = useRef(false);
  const targetLook = useRef(new THREE.Vector3(0, 0.12, 0));
  const targetCamPos = useRef(new THREE.Vector3(0, 0.15, 11.4));

  useEffect(() => {
    hasUnlockedRef.current = false;
  }, [fit]);

  // iOS Safari / Chrome orientationchange recovery:
  // Re-syncs R3F canvas dimensions, camera aspect, scroll offset, and OrbitControls
  // across the ~300ms iOS rotation animation so Portrait <-> Landscape ALWAYS recovers cleanly!
  useEffect(() => {
    const timers: number[] = [];
    const syncViewport = () => {
      window.scrollTo(0, 0);
      const w = Math.round(document.documentElement.clientWidth || window.innerWidth);
      const h = Math.round(document.documentElement.clientHeight || window.innerHeight);
      if (w > 0 && h > 0) {
        setSize(w, h);
        if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
          const persp = camera as THREE.PerspectiveCamera;
          persp.aspect = w / h;
          persp.updateProjectionMatrix();
        }
        hasUnlockedRef.current = false;
        controlsRef.current?.update();
      }
    };
    const handleRotate = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.length = 0;
      syncViewport();
      timers.push(window.setTimeout(syncViewport, 120));
      timers.push(window.setTimeout(syncViewport, 350));
      timers.push(window.setTimeout(syncViewport, 620));
    };
    window.addEventListener('orientationchange', handleRotate);
    window.addEventListener('resize', handleRotate);
    window.visualViewport?.addEventListener('resize', handleRotate);
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('orientationchange', handleRotate);
      window.removeEventListener('resize', handleRotate);
      window.visualViewport?.removeEventListener('resize', handleRotate);
    };
  }, [camera, setSize]);

  useEffect(()=>{if(!selectedWish)targetLook.current.set(0,1.86,-.15)},[selectedWish]);

  // Focus gently toward selected wish ornament when opening parchment reader
  useEffect(() => {
    if (!selectedWish || selectedWish.slotIndex === null || !controlsRef.current) return;
    const slot = TREE_ORNAMENT_SLOTS[selectedWish.slotIndex];
    if (!slot) return;
    targetLook.current.set(
      TREE_CENTER[0] + slot.position[0] * 0.65,
      TREE_CENTER[1] + slot.position[1],
      TREE_CENTER[2] + slot.position[2] * 0.65
    );
  }, [selectedWish]);

  useFrame((_, delta) => {
    const p = THREE.MathUtils.clamp(openProgressRef.current, 0, 1);

    if (!isCardOpen) {
      hasUnlockedRef.current = false;
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

      // Cinematic pop-up card opening choreography:
      // Scroll 0%: straight-on eye-level front framing of the upright closed velvet greeting card
      // Mid-scroll: subtle graceful arc upward as the card lays down and pops open
      // Scroll 100%: majestic elevated 3/4 establishing view of the open starlit arch & Rockefeller tree
      const midArcZ = Math.sin(ease * Math.PI) * 1.35;
      const midArcY = Math.sin(ease * Math.PI) * 0.65;

      targetCamPos.current.set(
        THREE.MathUtils.lerp(0, 0.12, ease),
        THREE.MathUtils.lerp(0.15, 4.73, ease) + midArcY,
        THREE.MathUtils.lerp(13.2, 12.55, ease) * fit + midArcZ
      );
      targetLook.current.set(
        0,
        THREE.MathUtils.lerp(0.12, 1.86, ease),
        THREE.MathUtils.lerp(0.35, -0.15, ease)
      );

      const alpha = Math.min(1, delta * 6.0);
      camera.position.lerp(targetCamPos.current, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLook.current, alpha);
        controlsRef.current.update();
      } else {
        camera.lookAt(targetLook.current);
      }
      return;
    }

    // One-time gentle settle upon unlocking OrbitControls
    if (!hasUnlockedRef.current) {
      hasUnlockedRef.current = true;
      camera.position.set(.12, 1.86 + 2.81*fit, 12.55*fit);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 1.86, -0.15);
        controlsRef.current.update();
      }
    }

    if (controlsRef.current && controlsRef.current.target.distanceToSquared(targetLook.current)>.0001) {
      controlsRef.current.target.lerp(targetLook.current, Math.min(1, delta * 3.5));
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={isCardOpen}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={5.2}
      zoomSpeed={.8}
      maxDistance={15*fit}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.47}
      minAzimuthAngle={-Math.PI * 0.44}
      maxAzimuthAngle={Math.PI * 0.44}
    />
  );
}

function FirstFrame({ready}:{ready?:()=>void}){
  const frames=useRef(0);
  const sent=useRef(false);
  useFrame(({gl,scene,camera})=>{
    if(sent.current)return;
    frames.current+=1;
    // Pre-compile all scene & village shaders while the loading veil is still shown so
    // tapping "Open the card" never stalls or jump-cuts on mobile GPUs!
    if(frames.current===1){
      try{gl.compile(scene,camera)}catch{}
    }
    if(frames.current>=2){
      sent.current=true;
      ready?.();
    }
  });
  return null;
}

export function ChristmasScene(props: ChristmasSceneProps) {
  const lite = useMemo(() => isInAppBrowser(), []);
  const flightElapsedRef = useRef(0);
  const [compact,setCompact]=useState(()=>matchMedia('(max-width: 760px), (pointer: coarse)').matches);
  useEffect(()=>{
    const q=matchMedia('(max-width: 760px), (pointer: coarse)');
    const update=()=>setCompact(q.matches);
    q.addEventListener('change',update);
    return ()=>q.removeEventListener('change',update);
  },[]);
  return (
    <div className="fixed inset-0 h-full w-full">
      <Canvas
        shadows={lite ? false : 'soft'}
        dpr={[1, lite ? 1.25 : compact ? 1.35 : 2]}
        resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
        frameloop={props.isModalOpen?"demand":"always"}
        camera={{ position: [0, 0.15, 11.3], fov: 40, near: 0.1, far: 120 }}
        gl={{
          antialias: !lite,
          powerPreference: 'high-performance',
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: lite ? 1.05 : 1.0,
        }}
      >
        {/* Starry Midnight Sky Gradient & Distant Stars */}
        <StarrySkyDome />
        <Stars
          radius={26}
          depth={16}
          count={lite ? 240 : compact ? 480 : 900}
          factor={2.6}
          saturation={0.2}
          fade
          speed={0.6}
        />

        {/* Subtle Starlit-Warmth IBL so glossy safety eyes, satin bow tie, gold foil & ice rink gleam */}
        <Environment resolution={128} environmentIntensity={0.64}>
          <Lightformer
            form="ring"
            intensity={2.2}
            color="#FFE7B8"
            scale={[6, 6, 1]}
            position={[0, 7, 2]}
            target={[0, 1.2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#FFF4DF"
            scale={[5, 4, 1]}
            position={[4.5, 4, 5]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#8EB4E6"
            scale={[6, 4, 1]}
            position={[-5, 3.5, -3]}
            target={[0, 1, 0]}
          />
        </Environment>

        {/* Balanced Warm + Moonlit Lighting (prevents oatmeal paper overexposure) */}
        <hemisphereLight args={['#c5dcff', '#9d8394', 1.26]} />
        <directionalLight
          position={[5.25, 7.6, 5.35]}
          intensity={1.58}
          color="#ffebc8"
          castShadow={!lite}
          shadow-mapSize-width={compact?1024:2048}
          shadow-mapSize-height={compact?1024:2048}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.00025} shadow-normalBias={.025} shadow-radius={4}
        />
        {/* Soft cool fill from left/back */}
        <directionalLight
          position={[-6, 4.5, -4]}
          intensity={1.48}
          color="#82baff"
        />

        {/* Luxury Pop-Up Card & Complete 3D Village */}
        <PopUpCardBase onOpenCard={props.onOpenCard} openProgressRef={props.openProgressRef}>
          <FirstFrame ready={props.onReady}/>
          <RockefellerPlushTree
            openProgressRef={props.openProgressRef}
            celebrateUntilRef={props.celebrateUntilRef}
            shakeSignal={props.shakeSignal}
            deliverySlot={props.activeFlight?.slotIndex}
            flightElapsedRef={flightElapsedRef}
          >
            <TreeWishOrnaments
              treeWishes={props.treeWishes}
              highlightedWishId={props.highlightedWishId}
              activeFlight={props.activeFlight}
              isCardOpen={props.isCardOpen}
              isModalOpen={props.isModalOpen}
              onSelectWish={props.onSelectWish}
            />
          </RockefellerPlushTree>

          <Sisters elisa={props.elisa} toast={props.onShowToast} />
          <JellycatCharacters open={props.isCardOpen} paused={props.isModalOpen || !!props.activeFlight}
            santaWaveSignal={props.santaWaveSignal}
            onShowToast={props.onShowToast}
          />

          <SceneProps
            isCardOpen={props.isCardOpen}
            paused={props.isModalOpen || !!props.activeFlight}
            mailboxChompSignal={props.mailboxChompSignal}
            onOpenWishModal={props.onOpenWishModal}
            onShowToast={props.onShowToast}
          />

          <Starlight flight={props.activeFlight} flightElapsedRef={flightElapsedRef} encore={props.encore??0}/>
          <WishFlightStream
            activeFlight={props.activeFlight}
            flightElapsedRef={flightElapsedRef}
            onFlightComplete={props.onFlightComplete}
          />
        </PopUpCardBase>

        {/* Pom-Pom Snow Particles & Clickable Felt Clouds */}
        <PomPomSnowSystem
          isCardOpen={props.isCardOpen}
          onShowToast={props.onShowToast}
        />

        {/* Smooth Scroll-Driven Camera + Bounded OrbitControls */}
        <CameraRig
          openProgressRef={props.openProgressRef}
          isCardOpen={props.isCardOpen}
          selectedWish={props.selectedWish}
        />

        {/* Selective Soft Bloom (skipped inside throttled LINE/in-app WebViews; Halo & emissive lights remain bright!) */}
        {!lite && (
          <EffectComposer multisampling={compact?0:2}>
            <Bloom
              luminanceThreshold={1.34}
              mipmapBlur
              intensity={0.5}
              radius={0.58}
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
