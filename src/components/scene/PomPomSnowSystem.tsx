import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { soundFX } from '../../utils/soundEffects';
import { FUR_PRESETS, PlushFurMesh } from './PlushFurMesh';

interface PomPomSnowSystemProps {
  isCardOpen: boolean;
  onShowToast: (msg: string) => void;
}

const FINE_DESKTOP = 1900;
const LARGE_DESKTOP = 480;
const FINE_MOBILE = 1150;
const LARGE_MOBILE = 280;
const BURST_COUNT = 80;

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uBurstCenter;
  uniform float uBurstStrength;
  attribute float aKind;
  varying float vAlpha;
  varying float vKind;
  varying float vSpin;

  void main() {
    vec3 pos = position;
    float large = step(.5, aKind);
    float outside = 1.0 - step(-3.1, position.z);
    float height = mix(10., 29., outside);
    float h = mod(pos.y - uTime*aSpeed, height);
    pos.y = h - outside*15.;
    float wind = sin(uTime*.75+aPhase+h*.28);
    pos.x += (.18+.33*large)*wind + .28*sin(uTime*.38+h*.24);
    pos.z += .14*cos(uTime*.66+aPhase*1.3);
    float fade = smoothstep(.1,.76,h)*(1.-smoothstep(height-1.4,height,h));
    vAlpha = fade*mix(.76,.60,large)*(.86+.14*sin(uTime*1.7+aPhase));
    // Additional flakes start at the tapped cloud. The continuous snowfall never resets.
    if (aKind > 1.5) {
      float age = (1.6-uBurstStrength)/.45;
      pos = uBurstCenter + vec3(position.x*(.42+age*.38)+.15*wind,
        -.13-age*aSpeed,position.z*.27);
      vAlpha = smoothstep(0.,.16,age)*smoothstep(.2,1.2,pos.y)*smoothstep(0.,.44,uBurstStrength)*.9;
    }
    vKind = large;
    vSpin = aPhase + uTime*(.33+.17*sin(aPhase));
    vec4 eye = modelViewMatrix*vec4(pos,1.);
    gl_Position = projectionMatrix*eye;
    gl_PointSize = aSize*uPixelRatio*clamp(16./max(1.,-eye.z),.62,1.34);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying float vKind;
  varying float vSpin;
  void main(){
    vec2 p = gl_PointCoord*2.-1.;
    float r = length(p);
    if(r>1. || vAlpha<.005) discard;
    float ink;
    if(vKind>.5){
      // Large soft clusters of snow with a luminous core.
      ink = .74*(1.-smoothstep(.12,.96,r))+.26*(1.-smoothstep(.02,.42,r));
    }else{
      // Fold the angle into one of six branches of a tiny ice crystal.
      float a = abs(mod(atan(p.y,p.x)+vSpin+.523599,1.047198)-.523599);
      vec2 q = r*vec2(cos(a),sin(a));
      float branch = 1.-smoothstep(.045,.20,q.y);
      float twig = (1.-smoothstep(.02,.14,abs(q.y-(q.x-.41))))*(1.-smoothstep(.55,.74,q.x));
      ink = max(max(branch,twig)*(1.-smoothstep(.73,1.,r)),1.-smoothstep(.16,.49,r));
    }
    gl_FragColor = vec4(mix(vec3(.84,.93,1.),vec3(1.,.985,.96),vKind),ink*vAlpha);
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
 * Two snow textures in a single THREE.Points draw,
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
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { gl } = useThree();
  const isCompact = useMemo(
    () => typeof window !== 'undefined' && window.innerWidth < 761,
    []
  );
  const fineCount = isCompact ? FINE_MOBILE : FINE_DESKTOP;
  const largeCount = isCompact ? LARGE_MOBILE : LARGE_DESKTOP;
  const snowCount = fineCount + largeCount + BURST_COUNT;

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
    const positions = new Float32Array(snowCount * 3);
    const sizes = new Float32Array(snowCount);
    const phases = new Float32Array(snowCount);
    const speeds = new Float32Array(snowCount);

    const kinds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      const burst = i >= fineCount + largeCount;
      const large = i >= fineCount;
      const far = !burst && i % 4 !== 0;
      kinds[i] = burst ? 2 : large ? 1 : 0;
      positions[i * 3] = (Math.random() - 0.5) * (burst ? 1.65 : far ? 38 : 18);
      positions[i * 3 + 1] = Math.random() * (far ? 29 : 10);
      positions[i * 3 + 2] = burst ? Math.random() - 0.5 : far ? -4 - Math.random() * 7 : -2.82 + Math.random() * 1.42;
      sizes[i] = large ? 8 + Math.random() * 10 : 3.0 + Math.random() * 3.8;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = burst ? 1.55 + Math.random() * 1.4 : large ? 1.15 + Math.random() * 0.75 : 0.85 + Math.random() * 0.65;
    }
    geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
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
  }, [snowCount, fineCount, largeCount]);

  useFrame((_, delta) => {
    // Update the live ShaderMaterial uniforms directly via ref so snow ALWAYS falls smoothly!
    const dt = Math.min(0.08, delta);
    const liveU = matRef.current?.uniforms ?? uniforms;
    const t = (liveU.uTime.value += dt);
    liveU.uPixelRatio.value = Math.min(2, gl.getPixelRatio());

    if (burstStrengthRef.current > 0) {
      burstStrengthRef.current = Math.max(0, burstStrengthRef.current - dt * 0.45);
    }
    liveU.uBurstStrength.value = burstStrengthRef.current;
    liveU.uBurstCenter.value.copy(burstCenterRef.current);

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
      <points raycast={()=>null} geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={matRef}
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
              if(e.delta>5)return;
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
