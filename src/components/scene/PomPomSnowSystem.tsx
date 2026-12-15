import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { soundFX } from '../../utils/soundEffects';
import { FUR_PRESETS, PlushFurMesh } from './PlushFurMesh';

interface PomPomSnowSystemProps {
  isCardOpen: boolean;
  onShowToast: (msg: string) => void;
}

const SNOW_COUNT = 540;

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uBurstCenter;
  uniform float uBurstStrength;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    float distToBurst = length(pos.xz - uBurstCenter.xz);
    float localBoost = 1.0 + uBurstStrength * (1.0 - smoothstep(0.0, 3.6, distToBurst)) * 1.5;

    float fallHeight = 9.5;
    pos.y = mod(pos.y - uTime * aSpeed * localBoost, fallHeight);

    // Gentle sinusoidal winter breeze sway
    pos.x += sin(uTime * 0.72 + aPhase + pos.y * 0.42) * 0.34;
    pos.z += cos(uTime * 0.6 + aPhase * 1.3 + pos.y * 0.36) * 0.26;

    // Fade smoothly near top spawn and right as flakes touch card floor
    float fadeBottom = smoothstep(0.1, 0.85, pos.y);
    float fadeTop = 1.0 - smoothstep(8.2, 9.5, pos.y);
    vAlpha = fadeBottom * fadeTop * (position.z > 1.0 ? .31 : .73);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    // Refined delicate pom-pom snow scale (no giant foreground white blobs blocking the tree!)
    gl_PointSize = clamp(aSize * uPixelRatio * (10.2 / max(2.2, -mvPosition.z)), 1.45, 18.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Soft-edged cream-white felt pom-pom snowflakes
    float softEdge = 1.0 - smoothstep(0.12, 0.5, d);
    vec3 creamColor = vec3(0.99, 0.975, 0.945);
    gl_FragColor = vec4(creamColor, softEdge * vAlpha);
  }
`;

const CLOUDS: Array<{ id: number; pos: [number, number, number]; scale: number }> = [
  { id: 0, pos: [-3.15, 5.25, -1.35], scale: 0.92 },
  { id: 1, pos: [1.35, 5.66, -2.05], scale: 1.05 },
  { id: 2, pos: [3.15, 5.18, -1.25], scale: 0.9 },
];

/** Mini glossy safety eye + delicate stitched smile for the Jellycat wool-felt clouds */
function CloudFace() {
  const smileGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.068, 0, 0),
      new THREE.Vector3(0, -0.028, 0.012),
      new THREE.Vector3(0.068, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 16, 0.006, 8, false);
  }, []);

  return (
    <group position={[0, -0.02, 0.42]}>
      {[-0.12, 0.12].map((ex, i) => (
        <group key={i} position={[ex, 0.03, 0]}>
          <mesh renderOrder={3}>
            <sphereGeometry args={[0.025, 14, 14]} />
            <meshPhysicalMaterial
              color="#0B0B0E"
              roughness={0.04}
              clearcoat={1}
              clearcoatRoughness={0.03}
            />
          </mesh>
          <mesh position={[-0.007, 0.008, 0.022]} renderOrder={4}>
            <sphereGeometry args={[0.005, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        </group>
      ))}
      <mesh geometry={smileGeo} position={[0, -0.015, 0.005]} renderOrder={3}>
        <meshStandardMaterial color="#1A1718" roughness={0.85} />
      </mesh>
      {[-0.18, 0.18].map((bx, i) => (
        <mesh key={i} position={[bx, -0.01, -0.015]} scale={[1.25, 0.72, 0.4]} renderOrder={3}>
          <sphereGeometry args={[0.034, 12, 10]} />
          <meshPhysicalMaterial
            color="#F5B2BE"
            roughness={0.92}
            transparent
            opacity={0.72}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Single THREE.Points + custom ShaderMaterial Pom-Pom Snow System with 3 depth sizes,
 * breeze sway, base-height fadeout, and 3 clickable dreamy hazy wool-felt clouds!
 */
export function PomPomSnowSystem({
  isCardOpen,
  onShowToast,
}: PomPomSnowSystemProps) {
  const burstStrengthRef = useRef(0);
  const burstCenterRef = useRef(new THREE.Vector3(0, 5, 0));
  const cloudBounceRefs = useRef<number[]>([0, 0, 0]);
  const cloudGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const { gl } = useThree();

  // Shared puff geometries for the dreamy hazy wool-felt clouds
  const cloudPuffs = useMemo(
    () => [
      { geo: new THREE.SphereGeometry(0.41, 22, 18), pos: [0, 0, 0] as [number, number, number] },
      { geo: new THREE.SphereGeometry(0.31, 18, 16), pos: [-0.35, -0.06, 0.03] as [number, number, number] },
      { geo: new THREE.SphereGeometry(0.32, 18, 16), pos: [0.36, -0.05, -0.02] as [number, number, number] },
      { geo: new THREE.SphereGeometry(0.28, 18, 16), pos: [0.08, 0.19, 0.03] as [number, number, number] },
      { geo: new THREE.SphereGeometry(0.25, 18, 16), pos: [-0.17, 0.16, -0.01] as [number, number, number] },
    ],
    []
  );

  const { geometry, uniforms } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(SNOW_COUNT * 3);
    const sizes = new Float32Array(SNOW_COUNT);
    const phases = new Float32Array(SNOW_COUNT);
    const speeds = new Float32Array(SNOW_COUNT);

    for (let i = 0; i < SNOW_COUNT; i++) {
      const layer = i % 12;
      positions[i * 3] = (Math.random() - 0.5) * 14.5;
      positions[i * 3 + 1] = Math.random() * 9.5;
      positions[i * 3 + 2] =
        layer === 0
          ? 2.2 + Math.random() * 3.0 // front delicate flakes
          : layer < 9
            ? -2.37 + Math.random() * 1.52 // behind tree, inside arch
            : -6.5 + Math.random() * 4.2; // background

      sizes[i] =
        layer === 0
          ? 6.5 + Math.random() * 4.0
          : layer < 9
            ? 2.9 + Math.random() * 4.3
            : 4.0 + Math.random() * 2.5;

      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.21 + Math.random() * (layer === 0 ? .71 : .39);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    const u = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uBurstCenter: { value: new THREE.Vector3(0, 5, 0) },
      uBurstStrength: { value: 0 },
    };

    return { geometry: geo, uniforms: u };
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    uniforms.uTime.value = t;
    uniforms.uPixelRatio.value = Math.min(2, gl.getPixelRatio());

    if (burstStrengthRef.current > 0) {
      burstStrengthRef.current = Math.max(0, burstStrengthRef.current - dt * 0.45);
    }
    uniforms.uBurstStrength.value = burstStrengthRef.current;
    uniforms.uBurstCenter.value.copy(burstCenterRef.current);

    CLOUDS.forEach((c, idx) => {
      const grp = cloudGroupRefs.current[idx];
      if (!grp) return;
      if (cloudBounceRefs.current[idx] > 0) {
        cloudBounceRefs.current[idx] = Math.max(
          0,
          cloudBounceRefs.current[idx] - dt * 1.4
        );
      }
      const b = cloudBounceRefs.current[idx];
      grp.position.y =
        c.pos[1] + Math.sin(t * 1.1 + idx * 2.1) * 0.13 - Math.sin(t * 20) * 0.08 * b;
      const squash = 1 + Math.sin(t * 24) * 0.12 * b;
      grp.scale.set(c.scale * squash, c.scale * (2 - squash), c.scale * squash);
    });
  });

  return (
    <group>
      {/* Delicate Cream Pom-Pom Snow Particles */}
      <points geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>

      {/* 3 Clickable Dreamy Hazy Wool-Felt Jellycat Clouds overhead */}
      {isCardOpen &&
        CLOUDS.map((cloud, idx) => (
          <group
            key={cloud.id}
            ref={(el) => {
              cloudGroupRefs.current[idx] = el;
            }}
            position={cloud.pos}
            scale={cloud.scale}
            onClick={(e) => {
              e.stopPropagation();
              burstCenterRef.current.set(...cloud.pos);
              burstStrengthRef.current = 1.6;
              cloudBounceRefs.current[idx] = 1.3;
              soundFX.playSnowFlurry();
              onShowToast('Let it snow!');
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            {cloudPuffs.map((p, pIdx) => (
              <PlushFurMesh
                key={pIdx}
                geometry={p.geo}
                preset={FUR_PRESETS.cloudWoolFelt}
                position={p.pos}
                castShadow={false}
                receiveShadow={false}
              />
            ))}
            <CloudFace />
          </group>
        ))}
    </group>
  );
}
