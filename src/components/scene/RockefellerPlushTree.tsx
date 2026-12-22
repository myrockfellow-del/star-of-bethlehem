import { Halo } from "./WinterLight";
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  PALETTE,
  TREE_CENTER, TREE_ORNAMENT_SLOTS,
} from '../../constants/palette';
import { FUR_PRESETS, PlushFurMesh } from './PlushFurMesh';

export interface RockefellerPlushTreeProps {
  openProgressRef: React.MutableRefObject<number>;
  celebrateUntilRef: React.MutableRefObject<number>;
  shakeSignal: number;
  deliverySlot?: number;
  flightElapsedRef?: React.MutableRefObject<number>;
  position?: [number, number, number];
  scale?: number;
  children?: ReactNode;
}

/**
 * Generates a plump, cotton-stuffed Jellycat Amuseables scalloped canopy tier.
 * Bottom skirt curls softly inward and under like a pillowy fabric ruffle,
 * with generous scalloped lobes and guaranteed outward normals.
 */
function createPlushScallopedTier(
  topRadius: number,
  bottomRadius: number,
  height: number,
  lobes: number,
  isTopCone = false
): THREE.BufferGeometry {
  const radialSegs = 68;
  const vSegs = 26;
  const stride = radialSegs + 1;

  const positions: number[] = [];
  const uvs: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;

    let baseR: number;
    let baseY: number;
    let skirtWeight = 0;

    if (v < 0.22) {
      const t = v / 0.22;
      const ang = t * (Math.PI / 2);
      baseR = THREE.MathUtils.lerp(bottomRadius * 0.48, bottomRadius, Math.sin(ang));
      baseY = -height * 0.44 - Math.sin(ang) * (height * 0.08);
      skirtWeight = Math.sin(ang);
    } else {
      const t = (v - 0.22) / 0.78;
      if (isTopCone) {
        const coneCurve = Math.cos(t * (Math.PI / 2));
        baseR = Math.max(0.001, bottomRadius * Math.pow(coneCurve, 0.82));
        baseY = THREE.MathUtils.lerp(-height * 0.52, height * 0.54, Math.pow(t, 0.92));
      } else {
        const puff = Math.sin(t * Math.PI) * 0.075;
        baseR = THREE.MathUtils.lerp(bottomRadius, topRadius, Math.pow(t, 0.94)) * (1 + puff);
        baseY = THREE.MathUtils.lerp(-height * 0.52, height * 0.5, t);
      }
      skirtWeight = Math.pow(1 - t, 1.55);
    }

    for (let iu = 0; iu <= radialSegs; iu++) {
      const u = iu / radialSegs;
      const theta = u * Math.PI * 2;
      const lobeWave = Math.cos(theta * lobes);

      const scallopedR = baseR * (1 + lobeWave * 0.115 * skirtWeight);
      const scallopedY = baseY - (lobeWave * 0.5 + 0.5) * 0.085 * skirtWeight;

      positions.push(
        Math.cos(theta) * scallopedR,
        scallopedY,
        Math.sin(theta) * scallopedR
      );
      uvs.push(u * 4, v * 2);
    }
  }

  const testIv = Math.floor(vSegs * 0.55);
  const getV = (idx: number) =>
    new THREE.Vector3(positions[idx * 3], positions[idx * 3 + 1], positions[idx * 3 + 2]);
  const testA = getV(testIv * stride);
  const testB = getV((testIv + 1) * stride);
  const testD = getV(testIv * stride + 1);
  const triN = new THREE.Vector3()
    .subVectors(testB, testA)
    .cross(new THREE.Vector3().subVectors(testD, testA));
  const outward = new THREE.Vector3(testA.x, 0, testA.z);
  const flip = triN.dot(outward) < 0;

  const indices: number[] = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < radialSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      if (flip) {
        indices.push(a, d, b);
        indices.push(b, d, c);
      } else {
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Graceful 3D faceted Swarovski crystal spike for the Rockefeller Star of Bethlehem */
function createCrystalSpikeGeometry(length: number, baseRadius: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(baseRadius, length, 4, 1);
  geo.translate(0, length * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Authentic Jellycat glossy black safety-bead eye */
function TreeSafetyEye({
  position,
  radius = 0.046,
}: {
  position: [number, number, number];
  radius?: number;
}) {
  return (
    <group position={position}>
      <mesh castShadow renderOrder={4}>
        <sphereGeometry args={[radius, 18, 18]} />
        <meshPhysicalMaterial
          color="#0A0A0D"
          roughness={0.04}
          metalness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.8}
        />
      </mesh>
      <mesh position={[-radius * 0.28, radius * 0.32, radius * 0.88]} renderOrder={5}>
        <sphereGeometry args={[radius * 0.17, 8, 8]} />
        <meshBasicMaterial color="#F8F8F5" />
      </mesh>
    </group>
  );
}

/**
 * Custom Rockefeller Center 3,800-Light Ultra-Dense 7-Color Bokeh Starlight Shader!
 * Renders an overwhelmingly lush, sparkling NYC Rockefeller Center canopy of tiny
 * white-hot pinpoint LEDs with vivid 7-color + diamond-white bokeh halos.
 */
const ROCKEFELLER_LIGHTS_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aHeightNorm;
  attribute float aPhase;
  attribute float aSize;

  uniform float uTime;
  uniform float uWaveFront;
  uniform float uCelebrate;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vBrightness;

  void main() {
    float lit = clamp((uWaveFront - aHeightNorm) * 6.5, 0.0, 1.0);

    // Rich multi-frequency twinkling so the 3,800 LEDs shimmer organically like NYC!
    float twinkle = 0.72 + 0.32 * sin(uTime * 2.9 + aPhase) * cos(uTime * 1.4 + aPhase * 1.7);
    float sparklePop = pow(max(0.0, sin(uTime * 4.4 + aPhase * 3.1)), 6.0) * 0.55;

    float celebWave = uCelebrate * (0.55 + 0.55 * sin(uTime * 8.5 - aHeightNorm * 10.0 + aPhase * 0.4));

    vBrightness = lit * (0.76 + 0.24 * sin(uTime * 2.6 + aPhase) * cos(uTime * 1.2 + aPhase * 1.7) + sparklePop * 0.35 + celebWave * 0.45);
    vColor = aColor;

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float sizePx = aSize * (0.64 + 0.32 * lit + 0.09 * celebWave + 0.1 * sparklePop);
    gl_PointSize = clamp(sizePx * uPixelRatio * (364.0 / max(1.0, -mvPos.z)), 2.2, 48.0);
  }
`;

const ROCKEFELLER_LIGHTS_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vBrightness;

  void main() {
    if (vBrightness < 0.02) discard;

    vec2 uv = gl_PointCoord - 0.5;
    float r = length(uv) * 2.0;
    if (r > 1.0) discard;

    // Plump, juicy, deeply saturated colored glass bulb core + soft cozy glow halo
    float core = 1.0 - smoothstep(.115,.27,r);
    float halo = exp(-r*r*4.8)*.44;
    float softEdge = 1.0-smoothstep(.62,1.0,r);

    // Rich jewel saturation with only a gentle warm specular center (ZERO white-out!)
    vec3 jewelCol = vColor * (1.05 + core*.9) + vec3(.38,.29,.19)*exp(-r*r*88.0);

    float alpha = clamp(core * 0.98 + halo * 0.52, 0.0, 1.0) * softEdge * min(1.0, vBrightness * 1.12);
    if (alpha < 0.015) discard;

    gl_FragColor = vec4(jewelCol * (0.8 + 0.36 * vBrightness), alpha);
  }
`;

/**
 * Centerpiece Hero:
 * - 6 floor-sweeping plump scalloped deep-pine hazy-plush canopy tiers (no trunk, no legs!)
 * - 3,800 wireless ultra-dense 7-color + diamond-white Rockefeller Center fairy lights
 * - Authentic Jellycat Amuseables minimalist tree face + rosy soft blush
 * - 3D Multi-Axis Swarovski Crystal × Jellycat Plush Star of Bethlehem topper & blessing beam
 */
export function RockefellerPlushTree({
  openProgressRef,
  celebrateUntilRef,
  shakeSignal, deliverySlot, flightElapsedRef,
  position = TREE_CENTER,
  scale = 1,
  children,
}: RockefellerPlushTreeProps) {
  const treeGroupRef = useRef<THREE.Group>(null);
  const hop = useRef({ wait: 2.2, elapsed: -1 });
  const reducedMotion = useMemo(() => typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : null, []);
  const starGroupRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const shakeEnergyRef = useRef(0);
  const lastShakeSignalRef = useRef(shakeSignal);
  const { gl } = useThree();

  useEffect(() => {
    if (shakeSignal !== lastShakeSignalRef.current) {
      lastShakeSignalRef.current = shakeSignal;
      shakeEnergyRef.current = 1.0;
    }
  }, [shakeSignal]);

  // 6 floor-sweeping scalloped hazy-plush canopy tiers (kisses the ground seamlessly — no trunk or legs!)
  const tierGeometries = useMemo(
    () => [
      createPlushScallopedTier(1.24, 1.82, 0.94, 14, false), // Tier 0 (floor-sweeping grand skirt!)
      createPlushScallopedTier(1.02, 1.60, 0.92, 12, false), // Tier 1
      createPlushScallopedTier(0.82, 1.38, 0.88, 11, false), // Tier 2 (cute Jellycat face sits cleanly here)
      createPlushScallopedTier(0.60, 1.12, 0.82, 10, false), // Tier 3
      createPlushScallopedTier(0.38, 0.86, 0.76, 9, false),  // Tier 4
      createPlushScallopedTier(0.05, 0.58, 0.72, 8, true),   // Tier 5 (plump dome top)
    ],
    []
  );

  // Tree's delicate embroidered thread smile
  const treeSmileGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.14, 0, 0),
      new THREE.Vector3(0, -0.062, 0.026),
      new THREE.Vector3(0.14, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 22, 0.012, 10, false);
  }, []);

  // Star's mini delicate embroidered smile
  const starSmileGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.044, 0, 0),
      new THREE.Vector3(0, -0.02, 0.01),
      new THREE.Vector3(0.044, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 16, 0.0055, 8, false);
  }, []);

  // Swarovski 3D multi-axis crystal starburst rays + plush warm champagne center sphere
  const starCoreGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.165, 24, 20);
    g.scale(1.02, 1.02, 0.76);
    return g;
  }, []);
  const primarySpikeGeo = useMemo(() => createCrystalSpikeGeometry(0.56, 0.072), []);
  const secondarySpikeGeo = useMemo(() => createCrystalSpikeGeometry(0.42, 0.054), []);
  const depthSpikeGeo = useMemo(() => createCrystalSpikeGeometry(0.34, 0.046), []);

  const swarovskiSpikes = useMemo(() => {
    const list: { rot: [number, number, number]; type: 'primary' | 'secondary' | 'depth'; scaleY?: number }[] = [];
    list.push({ rot: [0, 0, 0], type: 'primary', scaleY: 1.18 });
    list.push({ rot: [0, 0, Math.PI], type: 'primary', scaleY: 0.92 });
    list.push({ rot: [0, 0, Math.PI / 2], type: 'primary', scaleY: 1.02 });
    list.push({ rot: [0, 0, -Math.PI / 2], type: 'primary', scaleY: 1.02 });

    const fanAngles = [
      Math.PI / 6,
      Math.PI / 3,
      (2 * Math.PI) / 3,
      (5 * Math.PI) / 6,
      -(Math.PI / 6),
      -(Math.PI / 3),
      -((2 * Math.PI) / 3),
      -((5 * Math.PI) / 6),
    ];
    for (let i = 0; i < fanAngles.length; i++) {
      list.push({
        rot: [(i % 2 === 0 ? 0.14 : -0.14), 0, fanAngles[i]],
        type: 'secondary',
        scaleY: i % 2 === 0 ? 1.08 : 0.94,
      });
    }

    list.push({ rot: [0.68, 0, 0.45], type: 'depth' });
    list.push({ rot: [0.68, 0, -0.45], type: 'depth' });
    list.push({ rot: [-0.68, 0, 0.45], type: 'depth' });
    list.push({ rot: [-0.68, 0, -0.45], type: 'depth' });
    return list;
  }, []);

  // Soft vertical-gradient golden blessing beam shader
  const blessingBeamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(PALETTE.bethlehemGold) },
          uOpacity: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            float topFade = smoothstep(1.0, 0.72, vUv.y);
            float bottomFade = smoothstep(0.0, 0.35, vUv.y);
            float rays = 0.65 + 0.35 * sin(vUv.x * 37.699 + uTime * 2.2);
            float alpha = topFade * bottomFade * rays * uOpacity;
            gl_FragColor = vec4(uColor * 1.4, alpha);
          }
        `,
      }),
    []
  );

  useEffect(() => {
    return () => {
      blessingBeamMat.dispose();
    };
  }, [blessingBeamMat]);

  // 2,150 Balanced Ultra-Saturated 7-Color Rockefeller Jewel Fairy Lights!
  // Rich, crisp, evenly breathable across all 6 tiers with zero white-out crowding!
  const lightsGeometry = useMemo(() => {
    const tiers = [
      { yCenter: 0.62, topR: 1.24, bottomR: 1.82, h: 0.94, lobes: 14, count: 580, isTop: false },
      { yCenter: 1.26, topR: 1.02, bottomR: 1.60, h: 0.92, lobes: 12, count: 480, isTop: false },
      { yCenter: 1.88, topR: 0.82, bottomR: 1.38, h: 0.88, lobes: 11, count: 390, isTop: false },
      { yCenter: 2.48, topR: 0.60, bottomR: 1.12, h: 0.82, lobes: 10, count: 300, isTop: false },
      { yCenter: 3.04, topR: 0.38, bottomR: 0.86, h: 0.76, lobes: 9, count: 230, isTop: false },
      { yCenter: 3.58, topR: 0.05, bottomR: 0.58, h: 0.72, lobes: 8, count: 170, isTop: true },
    ];

    // Pure ultra-saturated 7 rainbow jewel hues (zero pale white wash!)
    const rockefellerPalette = [
      '#FF1438', // 1. Deep Ruby Red
      '#FF6A00', // 2. Vivid Tangerine Orange
      '#FFC800', // 3. Rich Honey Gold
      '#00E65A', // 4. Vibrant Emerald Green
      '#0F8CFF', // 5. Deep Sapphire Blue
      '#8F38FF', // 6. Rich Royal Violet
      '#FF1EB8', // 7. Vivid Magenta Pink
    ];

    const positions: number[] = [];
    const colors: number[] = [];
    const heightNorms: number[] = [];
    const phases: number[] = [];
    const sizes: number[] = [];

    const goldenAngle = 2.399963229728653;
    const minY = 0.12;
    const maxY = 3.96;
    const faceCenter = new THREE.Vector3(0, 1.74, 1.28);
    const tmpCol = new THREE.Color();

    let seed = 12252026;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    let globalIdx = 0;
    for (const tier of tiers) {
      let placed = 0;
      let attempts = 0;
      while (placed < tier.count && attempts < tier.count * 3) {
        const k = attempts++;
        const rawT = (k + 0.5) / (tier.count * 1.05);
        const t = THREE.MathUtils.clamp((rawT + (nextRand() - 0.5) * 0.08) % 1, 0.01, 0.97);

        const theta = k * goldenAngle + tier.lobes * 0.53 + (nextRand() - 0.5) * 0.25;
        const lobeWave = Math.cos(theta * tier.lobes);
        const skirtWeight = Math.pow(1 - t, 1.55);

        let baseR: number;
        let localY: number;
        if (tier.isTop) {
          const coneCurve = Math.cos(t * (Math.PI / 2));
          baseR = Math.max(0.025, tier.bottomR * Math.pow(coneCurve, 0.82));
          localY = THREE.MathUtils.lerp(-tier.h * 0.5, tier.h * 0.5, Math.pow(t, 0.92));
        } else {
          const puff = Math.sin(t * Math.PI) * 0.075;
          baseR =
            THREE.MathUtils.lerp(tier.bottomR, tier.topR, Math.pow(t, 0.94)) * (1 + puff);
          localY = THREE.MathUtils.lerp(-tier.h * 0.5, tier.h * 0.38, t);
        }

        const depthJitter = 0.032 + nextRand() * 0.056;
        const scallopedR = baseR * (1 + lobeWave * 0.115 * skirtWeight) + depthJitter;
        const scallopedY =
          tier.yCenter +
          localY -
          (lobeWave * 0.5 + 0.5) * 0.085 * skirtWeight +
          (nextRand() - 0.5) * 0.04;

        // Keep bottom-most lights gently above floor level
        if (scallopedY < 0.11) continue;

        const x = Math.cos(theta) * scallopedR;
        const z = Math.sin(theta) * scallopedR;

        // Keep the adorable Jellycat face (eyes, blush, smile) 100% clear & framed!
        if (z > 0.72) {
          const dx = x / 0.52;
          const dy = (scallopedY - faceCenter.y) / 0.29;
          if (dx * dx + dy * dy < 1.0) continue;
        }

        const heightNorm = THREE.MathUtils.clamp((scallopedY - minY) / (maxY - minY), 0, 1);
        const hex =
          rockefellerPalette[
            (globalIdx + Math.floor(nextRand() * 7)) % rockefellerPalette.length
          ];
        tmpCol.set(hex);

        positions.push(x, scallopedY, z);
        colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
        heightNorms.push(heightNorm);
        phases.push(nextRand() * Math.PI * 2);
        sizes.push(0.35 + Math.pow(nextRand(), 1.35) * 0.28);

        placed++;
        globalIdx++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aHeightNorm', new THREE.Float32BufferAttribute(heightNorms, 1));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    return geo;
  }, []);

  const lightsMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ROCKEFELLER_LIGHTS_VERTEX,
        fragmentShader: ROCKEFELLER_LIGHTS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.NormalBlending,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uWaveFront: { value: 1.15 },
          uCelebrate: { value: 0 },
          uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) },
        },
      }),
    []
  );

  useEffect(() => {
    return () => {
      lightsGeometry.dispose();
      lightsMaterial.dispose();
    };
  }, [lightsGeometry, lightsMaterial]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    const openP = openProgressRef.current;
    const isCelebrating = performance.now() < celebrateUntilRef.current;

    if (treeGroupRef.current) {
      if (shakeEnergyRef.current > 0.001) {
        shakeEnergyRef.current = Math.max(0, shakeEnergyRef.current - dt * 1.4);
      }
      const shakeZ = Math.sin(t * 32) * 0.14 * shakeEnergyRef.current;
      const shakeX = Math.cos(t * 27) * 0.07 * shakeEnergyRef.current;
      const musicBoxRot = openP > 0.85 ? Math.sin(t * 0.28) * 0.16 : 0;

      const slot = deliverySlot === undefined ? null : TREE_ORNAMENT_SLOTS[deliverySlot];
      // Hold the face forward for the entrance, then align the hanging loop before release.
      const turn = deliverySlot === undefined || !flightElapsedRef
        ? 1
        : THREE.MathUtils.smootherstep(flightElapsedRef.current * 1000, 1200, 2450);
      const yaw = slot ? THREE.MathUtils.lerp(musicBoxRot,-Math.atan2(slot.position[0],slot.position[2]),turn) : musicBoxRot;
      treeGroupRef.current.rotation.y = THREE.MathUtils.damp(
        treeGroupRef.current.rotation.y,yaw,slot?16:1.65,delta);

      treeGroupRef.current.rotation.z = shakeZ;
      treeGroupRef.current.rotation.x = shakeX;
    }

    lightsMaterial.uniforms.uTime.value = t;
    lightsMaterial.uniforms.uWaveFront.value = THREE.MathUtils.clamp(
      (openP - 0.4) / 0.54,
      0,
      1.15
    );
    lightsMaterial.uniforms.uCelebrate.value = THREE.MathUtils.lerp(
      lightsMaterial.uniforms.uCelebrate.value,
      isCelebrating ? 1.0 : 0.0,
      Math.min(1, dt * 4.0)
    );
    lightsMaterial.uniforms.uPixelRatio.value = Math.min(2, gl.getPixelRatio()) * Math.max(.8,gl.domElement.clientHeight/720);

    if (starGroupRef.current) {
      const state = hop.current;
      const star = starGroupRef.current;
      if (openP < 0.98 || reducedMotion?.matches) {
        state.wait = 2.2;
        state.elapsed = -1;
      } else if (state.elapsed < 0) {
        if (!isCelebrating && (state.wait -= dt) <= 0) state.elapsed = 0;
      } else {
        state.elapsed += dt;
        if (state.elapsed >= 1.08) {
          state.elapsed = -1;
          state.wait = 4.5 + Math.random() * 4;
        }
      }
      const u = Math.max(0, state.elapsed / 1.08);
      const spring = Math.sin(Math.PI * u) ** 2;
      star.position.y = 4.32 + 0.31 * spring;
      star.rotation.z = 2 * Math.PI * THREE.MathUtils.smootherstep(u, 0, 1);
      star.rotation.y = reducedMotion?.matches ? 0 : Math.sin(t * 0.85) * 0.22;
      star.scale.setScalar(1 + 0.065 * spring +
        (reducedMotion?.matches ? 0 : Math.sin(t * 2.4) * 0.035) +
        (isCelebrating ? 0.18 + Math.sin(t * 10) * 0.06 : 0));
    }

    if (beamRef.current) {
      const targetOpacity = isCelebrating ? 0.36 : 0.0;
      blessingBeamMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        blessingBeamMat.uniforms.uOpacity.value,
        targetOpacity,
        Math.min(1, dt * 3.5)
      );
      blessingBeamMat.uniforms.uTime.value = t;
      beamRef.current.visible = blessingBeamMat.uniforms.uOpacity.value > 0.008;
      beamRef.current.rotation.y = t * 0.45;
    }
  });

  return (
    <group ref={treeGroupRef} position={position} scale={scale}>
      {/* 1. Six Floor-Sweeping Plump Scalloped Deep-Pine Hazy-Plush Canopy Tiers (no trunk, no legs!) */}
      <PlushFurMesh
        geometry={tierGeometries[0]}
        preset={FUR_PRESETS.treeDeepPine}
        position={[0, 0.62, 0]}
      />
      <PlushFurMesh
        geometry={tierGeometries[1]}
        preset={FUR_PRESETS.treeDeepPine}
        position={[0, 1.26, 0]}
      />
      <PlushFurMesh
        geometry={tierGeometries[2]}
        preset={FUR_PRESETS.treeDeepPine}
        position={[0, 1.88, 0]}
      />
      <PlushFurMesh
        geometry={tierGeometries[3]}
        preset={FUR_PRESETS.treeMidSpruce}
        position={[0, 2.48, 0]}
      />
      <PlushFurMesh
        geometry={tierGeometries[4]}
        preset={FUR_PRESETS.treeSoftSage}
        position={[0, 3.04, 0]}
      />
      <PlushFurMesh
        geometry={tierGeometries[5]}
        preset={FUR_PRESETS.treeSoftSage}
        position={[0, 3.58, 0]}
      />

      {/* Subtle mint-sage back rim glow */}
      <pointLight
        position={[0, 2.6, -1.6]}
        color={PALETTE.treeRimLight}
        intensity={1.0}
        distance={5.5}
      />

      {/* 2. Minimalist Authentic Jellycat Amuseables Tree Face */}
      <group position={[0, 1.74, 1.24]}>
        <TreeSafetyEye position={[-0.24, 0.05, 0.05]} radius={0.048} />
        <TreeSafetyEye position={[0.24, 0.05, 0.05]} radius={0.048} />
        <mesh geometry={treeSmileGeo} position={[0, -0.04, 0.07]} renderOrder={4}>
          <meshStandardMaterial color="#151416" roughness={0.82} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.35, -0.025, -0.02]}
            scale={[1.25, 0.72, 0.4]}
            renderOrder={4}
          >
            <sphereGeometry args={[0.064, 16, 14]} />
            <meshPhysicalMaterial
              color="#E58D99"
              roughness={0.92}
              sheen={0.7}
              sheenColor="#FFD0D7"
              transparent
              opacity={0.78}
            />
          </mesh>
        ))}
      </group>

      {/* 3. 3,800 Ultra-Dense Wireless 7-Color Rockefeller Sparkling Starlight Sea (1 draw call!) */}
      <points
        geometry={lightsGeometry}
        material={lightsMaterial}
        frustumCulled={false}
        renderOrder={3}
      />

      {/* 4. STAR OF BETHLEHEM (3D Multi-Axis Swarovski Crystal-Gold Starburst × Jellycat Plush Core) */}
      <group ref={starGroupRef} position={[0, 4.32, 0]}>
        <PlushFurMesh
          geometry={starCoreGeo}
          preset={FUR_PRESETS.starChampagnePlush}
        />

        {swarovskiSpikes.map((sp, i) => {
          const geo =
            sp.type === 'primary'
              ? primarySpikeGeo
              : sp.type === 'secondary'
                ? secondarySpikeGeo
                : depthSpikeGeo;
          const isPrimary = sp.type === 'primary';
          return (
            <mesh
              key={i}
              geometry={geo}
              rotation={sp.rot}
              scale={[1, sp.scaleY ?? 1, 1]}
            >
              <meshStandardMaterial
                color={isPrimary ? '#FFFDF2' : '#FFF1BE'}
                emissive={isPrimary ? '#FFF4CC' : PALETTE.bethlehemGold}
                emissiveIntensity={isPrimary ? 1.92 : 1.28}
                roughness={0.14}
                metalness={0.35}
                toneMapped={false}
              />
            </mesh>
          );
        })}

        <TreeSafetyEye position={[-0.056, 0.018, 0.132]} radius={0.019} />
        <TreeSafetyEye position={[0.056, 0.018, 0.132]} radius={0.019} />
        <mesh geometry={starSmileGeo} position={[0, -0.02, 0.136]} renderOrder={4}>
          <meshStandardMaterial color="#181512" roughness={0.85} />
        </mesh>

        <Halo at={[0,0,-.08]} size={3.1} tint="#ffb444" power={.35}/>
        <pointLight color="#ffe0a0" intensity={2.05} distance={5.1} />
      </group>

      {/* 5. Soft Vertical-Gradient Golden Blessing Light Cone Beam */}
      <mesh
        ref={beamRef}
        position={[0, 2.25, 0]}
        material={blessingBeamMat}
        visible={false}
        renderOrder={5}
      >
        <coneGeometry args={[2.55, 4.2, 40, 1, true]} />
      </mesh>

      {/* 6. 10 Wish Ornaments mounted directly in the tree's coordinate space */}
      {children}
    </group>
  );
}
