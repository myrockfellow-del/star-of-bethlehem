import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Stars } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PALETTE, TREE_CENTER, TREE_ORNAMENT_SLOTS } from '../../constants/palette';
import type { FlightEvent, WishItem } from '../../types/wish';
import { PopUpCardBase } from './PopUpCardBase';
import { RockefellerPlushTree } from './RockefellerPlushTree';
import { JellycatCharacters } from './JellycatCharacters';
import { SceneProps } from './SceneProps';
import { TreeWishOrnaments } from './TreeWishOrnaments';
import { WishFlightStream } from './WishFlightStream';
import { PomPomSnowSystem } from './PomPomSnowSystem';

export interface ChristmasSceneProps {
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
  onSelectWish: (wish: WishItem) => void;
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
            vec3 col = mix(uBottomColor, uTopColor, mixAmt);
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

/** Lightweight telemetry hook exposing live FPS, draw calls & memory to window.__STAR_PERF__ (and DOM badge when ?perf=1) */
function ScenePerfMonitor() {
  const { gl } = useThree();
  const framesRef = useRef(0);
  const lastSampleRef = useRef(performance.now());
  const fpsRef = useRef(60);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const frameCallsAccRef = useRef(0);
  const frameTrisAccRef = useRef(0);
  const lastCallsRef = useRef(0);
  const lastTrisRef = useRef(0);

  useEffect(() => {
    const showBadge = new URLSearchParams(window.location.search).get('perf') === '1';
    const origRender = gl.render.bind(gl);
    gl.render = ((scene: THREE.Object3D, camera: THREE.Camera) => {
      origRender(scene, camera);
      frameCallsAccRef.current += gl.info.render.calls;
      frameTrisAccRef.current += gl.info.render.triangles;
    }) as typeof gl.render;

    let el: HTMLDivElement | null = null;
    if (showBadge) {
      el = document.createElement('div');
      el.id = 'star-perf-badge';
      el.style.cssText =
        'position:fixed;bottom:8px;left:8px;z-index:9999;background:rgba(10,17,40,0.88);color:#FAF7F2;font:11px/1.4 monospace;padding:6px 10px;border-radius:8px;border:1px solid rgba(229,193,88,0.5);pointer-events:none;max-width:92vw;';
      document.body.appendChild(el);
      badgeRef.current = el;
    }
    return () => {
      gl.render = origRender;
      el?.remove();
      badgeRef.current = null;
    };
  }, [gl]);

  useFrame(() => {
    if (frameCallsAccRef.current > 0) {
      lastCallsRef.current = frameCallsAccRef.current;
      lastTrisRef.current = frameTrisAccRef.current;
      frameCallsAccRef.current = 0;
      frameTrisAccRef.current = 0;
    }
    framesRef.current += 1;
    const now = performance.now();
    const elapsed = now - lastSampleRef.current;
    if (elapsed >= 500) {
      fpsRef.current = Math.round((framesRef.current * 1000) / elapsed);
      framesRef.current = 0;
      lastSampleRef.current = now;
      const perfMem = (performance as Performance & { memory?: { usedJSHeapSize: number } })
        .memory;
      const stats = {
        fps: fpsRef.current,
        drawCalls: lastCallsRef.current || gl.info.render.calls,
        triangles: lastTrisRef.current || gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        memoryMB: perfMem ? +(perfMem.usedJSHeapSize / (1024 * 1024)).toFixed(1) : null,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        dpr: window.devicePixelRatio,
        ua: navigator.userAgent,
      };
      (window as unknown as Record<string, unknown>).__STAR_PERF__ = stats;
      if (badgeRef.current) {
        badgeRef.current.textContent = `PERF fps=${stats.fps} calls=${stats.drawCalls} tris=${stats.triangles} geo=${stats.geometries} tex=${stats.textures} memMB=${stats.memoryMB ?? 'n/a'} vp=${stats.viewport} dpr=${stats.dpr} | ${stats.ua}`;
      }
    }
  });

  return null;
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
  const { camera, size } = useThree();
  const hasUnlockedRef = useRef(false);
  const targetLook = useRef(new THREE.Vector3(0, 0.12, 0));
  const targetCamPos = useRef(new THREE.Vector3(0, 0.15, 11.4));
  const isPortrait = size.width < size.height;
  const portraitExtraZ = isPortrait
    ? THREE.MathUtils.clamp((1 - size.width / Math.max(1, size.height)) * 16.5, 0, 10.5)
    : 0;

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
        THREE.MathUtils.lerp(0, 0.08, ease),
        THREE.MathUtils.lerp(0.15, 4.45, ease) + midArcY + portraitExtraZ * 0.12 * ease,
        THREE.MathUtils.lerp(11.3, 11.75, ease) + midArcZ + portraitExtraZ
      );
      targetLook.current.set(
        0,
        THREE.MathUtils.lerp(0.12, 1.76, ease),
        THREE.MathUtils.lerp(0.35, -0.06, ease)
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
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 1.92, -0.15);
        controlsRef.current.update();
      }
    }

    if (selectedWish && selectedWish.slotIndex !== null && controlsRef.current) {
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
      maxDistance={isPortrait ? 26 : 14.5}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.47}
      minAzimuthAngle={-Math.PI * 0.44}
      maxAzimuthAngle={Math.PI * 0.44}
    />
  );
}

export function ChristmasScene(props: ChristmasSceneProps) {
  return (
    <div className="fixed inset-0 h-full w-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.15, 11.3], fov: 40, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        {/* Starry Midnight Sky Gradient & Distant Stars */}
        <StarrySkyDome />
        <Stars
          radius={26}
          depth={16}
          count={900}
          factor={2.6}
          saturation={0.2}
          fade
          speed={0.6}
        />

        {/* Subtle Starlit-Warmth IBL so glossy safety eyes, satin bow tie, gold foil & ice rink gleam */}
        <Environment resolution={128} environmentIntensity={0.45}>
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
        <hemisphereLight args={['#8CA8D8', '#2A1D1B', 0.62]} />
        <directionalLight
          position={[5.5, 9.2, 6.8]}
          intensity={1.25}
          color="#FFF3DF"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0004}
        />
        {/* Soft cool fill from left/back */}
        <directionalLight
          position={[-6, 4.5, -4]}
          intensity={0.45}
          color="#8EB4E6"
        />

        {/* Luxury Pop-Up Card & Complete 3D Village */}
        <PopUpCardBase openProgressRef={props.openProgressRef}>
          <RockefellerPlushTree
            openProgressRef={props.openProgressRef}
            celebrateUntilRef={props.celebrateUntilRef}
            shakeSignal={props.shakeSignal}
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

          <Suspense fallback={null}>
            <JellycatCharacters
              santaWaveSignal={props.santaWaveSignal}
              onShowToast={props.onShowToast}
            />
          </Suspense>

          <SceneProps
            isCardOpen={props.isCardOpen}
            mailboxChompSignal={props.mailboxChompSignal}
            onOpenWishModal={props.onOpenWishModal}
            onShowToast={props.onShowToast}
          />

          <WishFlightStream
            activeFlight={props.activeFlight}
            onFlightComplete={props.onFlightComplete}
          />
        </PopUpCardBase>

        <ScenePerfMonitor />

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

        {/* Selective Soft Bloom strictly for emissive Rockefeller bulbs, Bethlehem Star & light stream */}
        <EffectComposer multisampling={4}>
          <Bloom
            luminanceThreshold={1.08}
            mipmapBlur
            intensity={0.72}
            radius={0.62}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
