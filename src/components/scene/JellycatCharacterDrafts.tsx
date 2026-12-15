import {useContext} from 'react';
import {QuestTap} from '../ui/LittleQuests';
import { useEffect, useMemo, useRef } from 'react';
import {Contact} from './WinterLight';
import {ease,phrase,useAct} from './Performance';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../constants/palette';
import {
  getCorduroyColorMap,
  getDeepCorduroyBumpMap,
  getVelourPlushBumpMap,
} from '../../utils/proceduralTextures';
import { soundFX } from '../../utils/soundEffects';
import { FUR_PRESETS, PlushFurMesh } from './PlushFurMesh';

/**
 * Smooth spline-interpolated LatheGeometry so plush bodies have silky organic curves
 * with zero faceted horizontal bands.
 */
function createSmoothLatheGeometry(
  controlPts: [number, number][],
  curveSamples = 64,
  radialSegments = 56,
  scaleVec?: [number, number, number]
): THREE.BufferGeometry {
  const vecs = controlPts.map(([x, y]) => new THREE.Vector2(x, y));
  const spline = new THREE.SplineCurve(vecs);
  const sampled = spline.getPoints(curveSamples);
  sampled[0].x = Math.max(0.0008, sampled[0].x);
  sampled[sampled.length - 1].x = Math.max(0.0008, sampled[sampled.length - 1].x);

  const geo = new THREE.LatheGeometry(sampled, radialSegments);
  if (scaleVec) {
    geo.scale(scaleVec[0], scaleVec[1], scaleVec[2]);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Creates a sphere with baked non-uniform scaling so 3D fur shells stay uniform in all directions */
function createBakedEllipsoid(
  radius: number,
  sx = 1,
  sy = 1,
  sz = 1,
  wSeg = 26,
  hSeg = 20
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, wSeg, hSeg);
  if (sx !== 1 || sy !== 1 || sz !== 1) {
    geo.scale(sx, sy, sz);
    geo.computeVertexNormals();
  }
  return geo;
}

/**
 * Builds a guaranteed outward-facing smooth tapered tube along a 3D spline with
 * pillowy multi-ring hemispherical end caps.
 */
function createTaperedTubeGeometry(
  points: THREE.Vector3[],
  radiusFn: (t: number) => number,
  tubularSegments = 28,
  radialSegments = 18,
  capStart = true,
  capEnd = true
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const rings: {
    center: THREE.Vector3;
    N: THREE.Vector3;
    B: THREE.Vector3;
    r: number;
    vCoord: number;
  }[] = [];

  const capSteps = 4;

  if (capStart) {
    const c0 = curve.getPointAt(0);
    const T0 = curve.getTangentAt(0).normalize();
    const N0 = frames.normals[0];
    const B0 = frames.binormals[0];
    const r0 = Math.max(0.002, radiusFn(0));
    for (let k = capSteps; k >= 1; k--) {
      const ang = (k / capSteps) * (Math.PI / 2);
      const offset = -Math.sin(ang) * r0 * 0.88;
      const ringR = Math.max(0.0008, Math.cos(ang) * r0);
      rings.push({
        center: c0.clone().addScaledVector(T0, offset),
        N: N0,
        B: B0,
        r: ringR,
        vCoord: -0.15 * (k / capSteps),
      });
    }
  }

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    rings.push({
      center: curve.getPointAt(t),
      N: frames.normals[i],
      B: frames.binormals[i],
      r: Math.max(0.002, radiusFn(t)),
      vCoord: t * 3,
    });
  }

  if (capEnd) {
    const c1 = curve.getPointAt(1);
    const T1 = curve.getTangentAt(1).normalize();
    const N1 = frames.normals[tubularSegments];
    const B1 = frames.binormals[tubularSegments];
    const r1 = Math.max(0.002, radiusFn(1));
    for (let k = 1; k <= capSteps; k++) {
      const ang = (k / capSteps) * (Math.PI / 2);
      const offset = Math.sin(ang) * r1 * 0.88;
      const ringR = Math.max(0.0008, Math.cos(ang) * r1);
      rings.push({
        center: c1.clone().addScaledVector(T1, offset),
        N: N1,
        B: B1,
        r: ringR,
        vCoord: 3 + 0.15 * (k / capSteps),
      });
    }
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const stride = radialSegments + 1;

  for (let i = 0; i < rings.length; i++) {
    const { center, N, B, r, vCoord } = rings[i];
    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      positions.push(
        center.x + r * (cos * N.x + sin * B.x),
        center.y + r * (cos * N.y + sin * B.y),
        center.z + r * (cos * N.z + sin * B.z)
      );
      uvs.push(u * 2, vCoord);
    }
  }

  const midI = Math.floor(rings.length / 2);
  const getV = (idx: number) =>
    new THREE.Vector3(positions[idx * 3], positions[idx * 3 + 1], positions[idx * 3 + 2]);
  const testA = getV(midI * stride);
  const testB = getV((midI + 1) * stride);
  const testD = getV(midI * stride + 1);
  const triNormal = new THREE.Vector3()
    .subVectors(testB, testA)
    .cross(new THREE.Vector3().subVectors(testD, testA));
  const outwardDir = new THREE.Vector3().subVectors(testA, rings[midI].center);
  const flipWinding = triNormal.dot(outwardDir) < 0;

  const indices: number[] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      if (flipWinding) {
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

/** Authentic Jellycat glossy black safety-bead eye with subtle pinpoint catchlight */
export function SafetyBeadEye({
  position,
  radius = 0.02,
}: {
  position: [number, number, number];
  radius?: number;
}) {
  return (
    <group position={position}>
      <mesh castShadow renderOrder={3}>
        <sphereGeometry args={[radius, 18, 18]} />
        <meshPhysicalMaterial
          color="#0A0A0D"
          roughness={0.04}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.6}
        />
      </mesh>
      <mesh position={[-radius * 0.28, radius * 0.32, radius * 0.88]} renderOrder={4}>
        <sphereGeometry args={[radius * 0.17, 8, 8]} />
        <meshBasicMaterial color="#F7F7F5" />
      </mesh>
    </group>
  );
}

/** Delicate stitched black thread smile */
function StitchedThreadSmile({
  position,
  width = 0.08,
  drop = 0.032,
  thickness = 0.0055,
  forwardBow = 0.012,
}: {
  position: [number, number, number];
  width?: number;
  drop?: number;
  thickness?: number;
  forwardBow?: number;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-width, 0, 0),
      new THREE.Vector3(0, -drop, forwardBow),
      new THREE.Vector3(width, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 20, thickness, 10, false);
  }, [width, drop, thickness, forwardBow]);

  return (
    <mesh position={position} geometry={geo} renderOrder={3}>
      <meshStandardMaterial color="#181617" roughness={0.85} />
    </mesh>
  );
}

/** Soft rounded stitched rectangular belt buckle with hollow cutout */
function createRoundedBuckleGeometry(): THREE.ExtrudeGeometry {
  const outerW = 0.145;
  const outerH = 0.116;
  const outerR = 0.027;

  const innerW = 0.072;
  const innerH = 0.056;
  const innerR = 0.013;

  const roundedRect = (w: number, h: number, r: number) => {
    const hw = w / 2;
    const hh = h / 2;
    const s = new THREE.Shape();
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r);
    s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r);
    s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
  };

  const shape = roundedRect(outerW, outerH, outerR);
  const hole = roundedRect(innerW, innerH, innerR);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

export interface DraftCharacterProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  stroll?: boolean;
  waveSignal?: number;
  onShowToast?: (msg: string) => void;
  showSideGift?: boolean;
}

/* ============================================================================
 * 1. 圓球麻糬 Santa (SphericalMochiSanta)
 * Real-time multi-shell plush fur & curly cream sherpa fleece!
 * ============================================================================ */
export function SphericalMochiSanta({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  stroll=false,
  waveSignal = 0,
  onShowToast,
}: DraftCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const hatTipGroupRef = useRef<THREE.Group>(null);
  const path=useRef<THREE.Group>(null),boots=useRef<THREE.Group[]>([]);
  const walkTime=useRef(0),lastFrame=useRef(0);
  const act=useAct('Santa');
  const lastSignalRef = useRef(waveSignal);

  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);
  const corduroyBump = useMemo(() => getDeepCorduroyBumpMap(), []);
  const blackCorduroyColor = useMemo(
    () => getCorduroyColorMap('#0E0E12', '#201F27', '#3B3946', 2.6, 2),
    []
  );

  useEffect(() => {
    if (waveSignal !== lastSignalRef.current) {
      lastSignalRef.current = waveSignal;
      act.trigger();
    }
  }, [waveSignal]);

  // Pure plump spherical ball body (14-shell wine-red plush fur!)
  const ballBodyGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const R = 0.425;
    const centerY = 0.43;
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const phi = (i / segs) * Math.PI;
      let r = Math.sin(phi) * R * 1.04;
      let y = centerY - Math.cos(phi) * R * 0.99;
      if (y < 0.044) {
        y = 0.044 - (0.044 - y) * 0.16;
      }
      if (i === 0 || i === segs) r = 0.001;
      pts.push(new THREE.Vector2(r, y));
    }
    const geo = new THREE.LatheGeometry(pts, 56);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Baked face, cheeks, nose, mitten, cuff & pom-pom geometries (uniform 3D fur!)
  const faceGeo = useMemo(() => createBakedEllipsoid(0.195, 1.48, 0.88, 0.84, 32, 26), []);
  const cheekGeo = useMemo(() => createBakedEllipsoid(0.075, 1.25, 0.9, 0.72, 20, 16), []);
  const noseGeo = useMemo(() => createBakedEllipsoid(0.04, 1.24, 0.94, 0.92, 18, 16), []);
  const mittenGeo = useMemo(() => createBakedEllipsoid(0.064, 0.96, 1.05, 0.88, 18, 16), []);
  const wristCuffGeo = useMemo(() => new THREE.TorusGeometry(0.064, 0.03, 14, 24), []);
  const hatBrimGeo = useMemo(() => {
    const g = new THREE.TorusGeometry(0.325, 0.066, 20, 44);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const pomPomGeo = useMemo(() => createBakedEllipsoid(0.098, 1, 1, 1, 22, 18), []);

  // Smooth sculpted single crescent beard cushion (instead of bumpy separated balls!)
  const beardMainGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.245, 0.545, 0.305),
      new THREE.Vector3(-0.195, 0.455, 0.375),
      new THREE.Vector3(-0.095, 0.398, 0.415),
      new THREE.Vector3(0, 0.382, 0.425),
      new THREE.Vector3(0.095, 0.398, 0.415),
      new THREE.Vector3(0.195, 0.455, 0.375),
      new THREE.Vector3(0.245, 0.545, 0.305),
    ];
    return createTaperedTubeGeometry(
      pts,
      (t) => {
        const mid = Math.sin(t * Math.PI);
        return THREE.MathUtils.lerp(0.056, 0.096, Math.pow(mid, 0.75));
      },
      30,
      18
    );
  }, []);

  const beardInnerFillGeo = useMemo(
    () => createBakedEllipsoid(0.12, 1.45, 0.76, 0.55, 22, 18),
    []
  );

  // Matte black suede belt hugging snugly against the wine-red plush (zero floating outer ring!)
  const beltBandGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const R = 0.425;
    const centerY = 0.43;
    const startPhi = Math.PI * 0.295;
    const endPhi = Math.PI * 0.405;
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const phi = THREE.MathUtils.lerp(startPhi, endPhi, i / steps);
      const r = Math.sin(phi) * R * 1.04 + 0.02;
      const y = centerY - Math.cos(phi) * R * 0.99;
      pts.push(new THREE.Vector2(r, y));
    }
    pts.unshift(new THREE.Vector2(pts[0].x - 0.022, pts[0].y + 0.004));
    pts.push(new THREE.Vector2(pts[pts.length - 1].x - 0.022, pts[pts.length - 1].y - 0.004));
    const geo = new THREE.LatheGeometry(pts, 56);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const buckleGeo = useMemo(() => createRoundedBuckleGeometry(), []);

  // Solid, smooth curved slouchy wine-red plush Santa hat kissing the top of his forehead cleanly
  const hatCrownGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.02, 0.735, -0.038),
      new THREE.Vector3(0.02, 0.915, -0.035),
      new THREE.Vector3(0.15, 1.05, -0.022),
      new THREE.Vector3(0.32, 1.01, -0.005),
      new THREE.Vector3(0.44, 0.87, 0.015),
      new THREE.Vector3(0.49, 0.74, 0.025),
    ];
    return createTaperedTubeGeometry(
      pts,
      (t) => {
        if (t < 0.25) return THREE.MathUtils.lerp(0.305, 0.23, t / 0.25);
        if (t < 0.65) return THREE.MathUtils.lerp(0.23, 0.105, (t - 0.25) / 0.4);
        return THREE.MathUtils.lerp(0.105, 0.045, (t - 0.65) / 0.35);
      },
      36,
      26,
      false,
      true
    );
  }, []);

  // Plump stubby curved side arms
  const armGeos = useMemo(() => {
    const buildArm = (side: 1 | -1) =>
      createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.095, -0.045, 0.015),
          new THREE.Vector3(side * 0.17, -0.14, 0.035),
        ],
        (t) => THREE.MathUtils.lerp(0.072, 0.06, t),
        18,
        16,
        true,
        true
      );
    return { left: buildArm(-1), right: buildArm(1) };
  }, []);

  // Curly cream sherpa moustache halves
  const moustacheRightGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(0.014, 0.0, 0.014),
      new THREE.Vector3(0.072, -0.015, 0.008),
      new THREE.Vector3(0.138, -0.008, -0.018),
      new THREE.Vector3(0.172, 0.012, -0.044),
    ];
    return createTaperedTubeGeometry(
      pts,
      (t) => 0.044 * Math.sin(t * Math.PI * 0.8 + 0.36),
      18,
      14
    );
  }, []);

  const moustacheLeftGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.014, 0.0, 0.014),
      new THREE.Vector3(-0.072, -0.015, 0.008),
      new THREE.Vector3(-0.138, -0.008, -0.018),
      new THREE.Vector3(-0.172, 0.012, -0.044),
    ];
    return createTaperedTubeGeometry(
      pts,
      (t) => 0.044 * Math.sin(t * Math.PI * 0.8 + 0.36),
      18,
      14
    );
  }, []);

  useFrame(({clock})=>{
    const t=act.reduced.matches?0:clock.elapsedTime;
    const age=act.reduced.matches?8:Math.min(8,act.time());
    if(path.current && stroll){
      if(!act.reduced.matches && age>2.22) walkTime.current+=Math.min(clock.elapsedTime-lastFrame.current,.1);
      lastFrame.current=clock.elapsedTime;
      const cycle=act.reduced.matches?0:walkTime.current%13;
      const route=phrase(cycle,2,5,7,10);
      const walking=phrase(cycle,2,2.6,4.4,5)+phrase(cycle,7,7.6,9.4,10);
      const stride=cycle*Math.PI*2;
      path.current.position.set(-.18*route,.036*walking*Math.abs(Math.sin(stride)), -.86*route);
      path.current.rotation.y=-2.45*phrase(cycle,1.4,2.4,4.5,5.8);
      boots.current.forEach((boot,i)=>{
        const side=i?1:-1;
        boot.position.z=.24+side*.078*walking*Math.sin(stride);
        boot.position.y=.105+.071*walking*Math.max(0,side*Math.cos(stride));
      });
    }
    const lift=phrase(age,0,.37,1.66,2.22);
    const wave=phrase(age,.25,.55,1.51,1.92)*Math.sin((age-.37)*12);
    const bounce=phrase(age,.08,.33,.38,.7);
    if(rootRef.current){
      rootRef.current.position.y=.058*bounce;
      rootRef.current.rotation.z=rotation[2]+.018*Math.sin(1.84*t)-.06*lift+.021*wave;
      rootRef.current.scale.y=scale*(1+.012*Math.sin(t*2)-.052*phrase(age,0,.09,.1,.27));
    }
    if(rightArmRef.current)rightArmRef.current.rotation.z=1.28*lift+.29*wave;
    if(hatTipGroupRef.current)hatTipGroupRef.current.rotation.z=.018*Math.sin(t*2.1)+.058*lift*Math.sin((age-.13)*12);
  });

  return (
    <group position={position}>
      <group ref={path}>
      {stroll&&<Contact at={[0,.031,0]} w={1.62} h={1.12} strength={.78}/>}
    <group
      ref={rootRef}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        if(e.delta>5)return;
        act.trigger();
        soundFX.playHappyJingle();
        onShowToast?.('Santa waves hello!');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 1. Fluffy Multi-Shell Spherical Wine-Red Plush Ball Body */}
      <PlushFurMesh geometry={ballBodyGeo} preset={FUR_PRESETS.santaWinePlush} />

      {/* 2. Silky-Soft Matte Velour Wide Warm-Peach Face & Chubby Rosy Cheeks (rich warm peach!) */}
      <mesh geometry={faceGeo} position={[0, 0.578, 0.282]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#F7C9AC"
          roughness={0.92}
          sheen={0.85}
          sheenRoughness={0.78}
          sheenColor="#FFEBE0"
          bumpMap={velourBump}
          bumpScale={0.004}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          geometry={cheekGeo}
          position={[side * 0.145, 0.552, 0.39]}
        >
          <meshPhysicalMaterial
            color="#F0A590"
            roughness={0.93}
            sheen={0.8}
            sheenRoughness={0.8}
            sheenColor="#FFD8CC"
            bumpMap={velourBump}
            bumpScale={0.003}
          />
        </mesh>
      ))}

      {/* 3. Ultra-Tiny Glossy Safety-Bead Eyes + Soft Plush Rosy Button Nose */}
      <SafetyBeadEye position={[-0.09, 0.598, 0.442]} radius={0.0185} />
      <SafetyBeadEye position={[0.09, 0.598, 0.442]} radius={0.0185} />

      <mesh geometry={noseGeo} position={[0, 0.568, 0.46]} castShadow>
        <meshPhysicalMaterial
          color="#E57A7A"
          roughness={0.9}
          sheen={0.85}
          sheenRoughness={0.75}
          sheenColor="#FFC2C2"
          bumpMap={velourBump}
          bumpScale={0.005}
        />
      </mesh>

      {/* 4. Fluffy Curly Cream Sherpa Moustache & Seamless Crescent Beard (seated cleanly forward of red fur!) */}
      <group position={[0, 0.525, 0.442]}>
        <PlushFurMesh geometry={moustacheLeftGeo} preset={FUR_PRESETS.creamSherpa} />
        <PlushFurMesh geometry={moustacheRightGeo} preset={FUR_PRESETS.creamSherpa} />
      </group>
      <PlushFurMesh
        geometry={beardMainGeo}
        preset={FUR_PRESETS.creamSherpa}
        position={[0, 0, 0.016]}
      />
      <PlushFurMesh
        geometry={beardInnerFillGeo}
        preset={FUR_PRESETS.creamSherpa}
        position={[0, 0.455, 0.408]}
      />

      {/* 5. Matte Black Suede Belt + Stitched Rounded Champagne-Gold Felt Buckle */}
      <mesh geometry={beltBandGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#1A171A"
          roughness={0.94}
          sheen={0.5}
          sheenColor="#4A4248"
          bumpMap={velourBump}
          bumpScale={0.016}
        />
      </mesh>
      <group position={[0, 0.248, 0.444]} rotation={[0.44, 0, 0]}>
        <mesh geometry={buckleGeo} castShadow>
          <meshPhysicalMaterial
            color={PALETTE.champagneFoil}
            roughness={0.54}
            metalness={0.22}
            sheen={0.55}
            sheenColor="#FFF0B8"
          />
        </mesh>
        <mesh position={[-0.025, 0, 0.009]}>
          <capsuleGeometry args={[0.008, 0.038, 6, 10]} />
          <meshPhysicalMaterial
            color={PALETTE.champagneFoil}
            roughness={0.5}
            metalness={0.24}
          />
        </mesh>
      </group>

      {/* 6. Chubby Fluffy Side Arms with Curly Sherpa Cuffs & Mittens */}
      <group position={[-0.395, 0.43, 0.04]}>
        <PlushFurMesh geometry={armGeos.left} preset={FUR_PRESETS.santaWinePlush} />
        <PlushFurMesh
          geometry={wristCuffGeo}
          preset={FUR_PRESETS.creamSherpa}
          position={[-0.17, -0.14, 0.035]}
          rotation={[1.25, 0.25, 0.65]}
        />
        <PlushFurMesh
          geometry={mittenGeo}
          preset={FUR_PRESETS.santaMittenPlush}
          position={[-0.2, -0.188, 0.045]}
        />
      </group>

      <group ref={rightArmRef} position={[0.395, 0.43, 0.04]}>
        <PlushFurMesh geometry={armGeos.right} preset={FUR_PRESETS.santaWinePlush} />
        <PlushFurMesh
          geometry={wristCuffGeo}
          preset={FUR_PRESETS.creamSherpa}
          position={[0.17, -0.14, 0.035]}
          rotation={[1.25, -0.25, -0.65]}
        />
        <PlushFurMesh
          geometry={mittenGeo}
          preset={FUR_PRESETS.santaMittenPlush}
          position={[0.2, -0.188, 0.045]}
        />
      </group>

      {/* 7. Visibly Ribbed Black Corduroy Short Legs & Plump Boots */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          ref={el=>{if(el) boots.current[side<0?0:1]=el}}
          position={[side * 0.165, 0.105, 0.24]}
          rotation={[0.14, side * 0.26, 0]}
        >
          <mesh position={[0, 0.015, 0.01]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.052, 0.058, 0.19, 20]} />
            <meshPhysicalMaterial
              map={blackCorduroyColor}
              bumpMap={corduroyBump}
              bumpScale={0.055}
              roughness={0.9}
              sheen={0.7}
              sheenColor="#686475"
            />
          </mesh>
          <mesh position={[0, -0.012, 0.115]} scale={[0.94, 0.96, 1.24]} castShadow>
            <sphereGeometry args={[0.084, 24, 20]} />
            <meshPhysicalMaterial
              map={blackCorduroyColor}
              bumpMap={corduroyBump}
              bumpScale={0.058}
              roughness={0.88}
              sheen={0.72}
              sheenColor="#686475"
            />
          </mesh>
        </group>
      ))}

      {/* 8. Fluffy Slouchy Santa Hat Kissing Top of Forehead Cleanly + Curly Sherpa Brim + Pom-Pom */}
      <group ref={hatTipGroupRef}>
        <PlushFurMesh
          geometry={hatBrimGeo}
          preset={FUR_PRESETS.creamSherpa}
          position={[0, 0.734, -0.042]}
          rotation={[-0.19, 0, -0.05]}
        />
        <PlushFurMesh geometry={hatCrownGeo} preset={FUR_PRESETS.santaWinePlush} />
        <PlushFurMesh
          geometry={pomPomGeo}
          preset={FUR_PRESETS.creamSherpa}
          position={[0.49, 0.715, 0.025]}
        />
      </group>
    </group></group>
    </group>
  );
}

/* ============================================================================
 * 2. 蓬亂長毛黑蹄麋鹿 (ShaggyDangleReindeer)
 * 18-shell real 3D frosted caramel-oatmeal tousled shaggy fur matching Ref 1!
 * ============================================================================ */
export function ShaggyDangleReindeer({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onShowToast,
  stroll=false,
  showSideGift = true,
}: DraftCharacterProps) {
  const antlersRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const noseMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const quest=useContext(QuestTap);
  const path=useRef<THREE.Group>(null),puppet=useRef<THREE.Group>(null);
  const walk=useRef(0),last=useRef(0);
  const act=useAct('Reindeer');

  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);

  // Smooth shaggy torso & elongated oval shaggy head (fur shells create the real tousled edges!)
  const torsoGeo = useMemo(
    () =>
      createSmoothLatheGeometry(
        [
          [0.001, 0.035],
          [0.145, 0.044],
          [0.21, 0.125],
          [0.215, 0.25],
          [0.188, 0.385],
          [0.142, 0.49],
          [0.108, 0.565],
          [0.001, 0.59],
        ],
        54,
        48
      ),
    []
  );

  const headGeo = useMemo(
    () =>
      createSmoothLatheGeometry(
        [
          [0.001, -0.175],
          [0.09, -0.162],
          [0.132, -0.092],
          [0.14, -0.015],
          [0.13, 0.085],
          [0.1, 0.155],
          [0.001, 0.18],
        ],
        48,
        46,
        [1, 1, 1.1]
      ),
    []
  );

  const bobtailGeo = useMemo(() => createBakedEllipsoid(0.056, 0.9, 1.0, 1.1, 16, 14), []);
  const earOuterGeo = useMemo(() => createBakedEllipsoid(0.064, 0.72, 1.38, 0.44, 18, 16), []);
  const armHoofGeo = useMemo(() => createBakedEllipsoid(0.064, 1.0, 1.04, 1.16, 20, 16), []);
  const legHoofGeo = useMemo(() => createBakedEllipsoid(0.078, 1.1, 1.04, 1.2, 22, 18), []);

  // Chunky cotton-stuffed 3-fork beige suede antlers
  const antlerMeshes = useMemo(() => {
    const buildAntler = (side: 1 | -1) => {
      const mainBeam = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.038, 0.088, 0.004),
          new THREE.Vector3(side * 0.092, 0.185, 0.0),
          new THREE.Vector3(side * 0.112, 0.275, -0.008),
        ],
        (t) => THREE.MathUtils.lerp(0.036, 0.029, t),
        22,
        16
      );
      const innerTine = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.055, 0.115, 0.004),
          new THREE.Vector3(side * 0.012, 0.175, 0.014),
          new THREE.Vector3(-side * 0.012, 0.232, 0.016),
        ],
        (t) => THREE.MathUtils.lerp(0.03, 0.025, t),
        18,
        14
      );
      const outerTine = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.088, 0.158, 0),
          new THREE.Vector3(side * 0.155, 0.186, 0.004),
          new THREE.Vector3(side * 0.195, 0.226, 0.006),
        ],
        (t) => THREE.MathUtils.lerp(0.03, 0.025, t),
        18,
        14
      );
      return { mainBeam, innerTine, outerTine };
    };
    return { left: buildAntler(-1), right: buildAntler(1) };
  }, []);

  // Floppy long shaggy arms & seated legs
  const armGeos = useMemo(() => {
    const buildArm = (side: 1 | -1) =>
      createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.075, -0.095, 0.02),
          new THREE.Vector3(side * 0.125, -0.225, 0.045),
          new THREE.Vector3(side * 0.145, -0.315, 0.065),
        ],
        (t) => THREE.MathUtils.lerp(0.062, 0.05, t),
        24,
        18
      );
    return { left: buildArm(-1), right: buildArm(1) };
  }, []);

  const legGeos = useMemo(() => {
    const buildLeg = (side: 1 | -1) =>
      createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.018, -0.018, 0.12),
          new THREE.Vector3(side * 0.032, -0.025, 0.25),
          new THREE.Vector3(side * 0.042, -0.018, 0.34),
        ],
        (t) => THREE.MathUtils.lerp(0.066, 0.052, t),
        24,
        18
      );
    return { left: buildLeg(-1), right: buildLeg(1) };
  }, []);

  useFrame(({clock})=>{
    const age=Math.min(6,act.time()), still=act.reduced.matches;
    const t=still?0:clock.elapsedTime;
    const alert=still?0:phrase(age,0,.28,1.18,1.92);
    const nod=still?0:phrase(age,.16,.36,.94,1.33)*Math.sin((age-.16)*11);
    if(antlersRef.current)antlersRef.current.rotation.z=.088*alert*Math.sin((age-.06)*14);
    if(headRef.current){
      headRef.current.rotation.set(.1*nod-.09*alert,.44*alert+.065*Math.sin(1.34*t),
        .044*Math.sin(1.77*t)+.17*alert);
    }
    const kick=Math.sin(t*2.2)*.034+.19*nod;
    if(!still&&stroll&&age>1.95)walk.current+=Math.min(.10,clock.elapsedTime-last.current);
    last.current=clock.elapsedTime;
    const c=still?0:walk.current%14;
    const stand=phrase(c,1.2,2.1,10.6,11.5);
    const progress=phrase(c,2.3,5.6,7.2,10.5);
    const moving=phrase(c,2.3,2.95,4.95,5.6)+phrase(c,7.2,7.85,9.85,10.5);
    const step=Math.sin(c*6.5)*moving;
    const bend=1.42*stand;
    if(path.current&&puppet.current){
      // Travel in the seated character's local axes. Leave the present on the snow.
      path.current.position.set(.13*progress,0,-1.28*progress);
      puppet.current.position.y=.382*Math.sin(bend)+.036*Math.abs(step);
      puppet.current.rotation.y=-2.62*phrase(c,1.9,2.75,5.35,6.65)+.39*stand;
      puppet.current.rotation.z=.065*step;
    }
    if(leftLegRef.current)leftLegRef.current.rotation.x=bend+.41*step+kick*(1-.7*stand);
    if(rightLegRef.current)rightLegRef.current.rotation.x=bend-.41*step-kick*(1-.7*stand);
    if(noseMatRef.current){
      noseMatRef.current.emissiveIntensity=.42+.13*Math.sin(2.8*t)+
        1.85*phrase(age,0,.2,1.45,2.16)+.52*phrase(age,.73,.86,.94,1.23);
    }
  });

  const handleClick = () => {
    act.trigger();
    soundFX.playDing();
    onShowToast?.('A little more glow for the sleigh ride!');
  };

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        if(e.delta>5)return;
        handleClick();
        quest('reindeer');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={path}>
      {stroll&&<Contact at={[0,.03,0]} w={1.52} h={1.2} strength={.8}/>}
      <group ref={puppet}>
      {/* 1. Tousled 18-Shell Shaggy Torso & Bobtail */}
      <PlushFurMesh geometry={torsoGeo} preset={FUR_PRESETS.reindeerShaggy} />
      <PlushFurMesh
        geometry={bobtailGeo}
        preset={FUR_PRESETS.reindeerShaggy}
        position={[0, 0.16, -0.205]}
      />

      {/* 2. Elongated Shaggy Head + Perky Ears + Fuzzy Beige Suede Antlers */}
      <group ref={headRef} position={[0, 0.675, 0.02]}>
        <PlushFurMesh geometry={headGeo} preset={FUR_PRESETS.reindeerShaggy} />

        {/* Tiny closely-set glossy black bead eyes peeking right at the outer fur surface */}
        <SafetyBeadEye position={[-0.048, 0.064, 0.168]} radius={0.0175} />
        <SafetyBeadEye position={[0.048, 0.064, 0.168]} radius={0.0175} />

        {/* Small glowing berry-red plush pom-pom nose */}
        <mesh position={[0, 0.014, 0.194]} scale={[1.12, 0.96, 0.96]} castShadow>
          <sphereGeometry args={[0.036, 20, 16]} />
          <meshStandardMaterial
            ref={noseMatRef}
            color="#E82A43"
            emissive="#FF334E"
            emissiveIntensity={0.45}
            roughness={0.75}
            toneMapped={false}
          />
        </mesh>

        {/* Quirky gentle curved stitched smile peeking through the shaggy chin */}
        <StitchedThreadSmile
          position={[0, -0.056, 0.175]}
          width={0.066}
          drop={0.024}
          thickness={0.0052}
          forwardBow={0.012}
        />

        {/* Perky outward-tilted shaggy ears with soft taupe suede inner ear */}
        {([-1, 1] as const).map((side) => (
          <group
            key={side}
            position={[side * 0.125, 0.105, 0.005]}
            rotation={[0.06, side * 0.22, -side * 1.05]}
          >
            <PlushFurMesh
              geometry={earOuterGeo}
              preset={FUR_PRESETS.reindeerShaggy}
              position={[0, 0.068, 0]}
            />
            <mesh position={[0, 0.065, 0.036]} scale={[0.52, 1.0, 0.2]}>
              <sphereGeometry args={[0.056, 16, 14]} />
              <meshPhysicalMaterial
                color="#C9AF95"
                roughness={0.92}
                sheen={0.5}
                sheenColor="#EDE0D0"
                bumpMap={velourBump}
                bumpScale={0.01}
              />
            </mesh>
          </group>
        ))}

        {/* Iconic Chunky 3-Fork Soft Suede Antlers */}
        <group ref={antlersRef} position={[0, 0.162, -0.005]}>
          {(['left', 'right'] as const).map((sideKey) => {
            const side = sideKey === 'left' ? -1 : 1;
            const geos = antlerMeshes[sideKey];
            return (
              <group key={sideKey} position={[side * 0.045, 0, 0]}>
                <PlushFurMesh geometry={geos.mainBeam} preset={FUR_PRESETS.antlerSuede} />
                <PlushFurMesh geometry={geos.innerTine} preset={FUR_PRESETS.antlerSuede} />
                <PlushFurMesh geometry={geos.outerTine} preset={FUR_PRESETS.antlerSuede} />
              </group>
            );
          })}
        </group>
      </group>

      {/* 3. Long Floppy Shaggy Arms Ending in Velvety Black Hooves */}
      {(['left', 'right'] as const).map((sideKey) => {
        const side = sideKey === 'left' ? -1 : 1;
        return (
          <group key={sideKey} position={[side * 0.145, 0.44, 0.02]}>
            <PlushFurMesh geometry={armGeos[sideKey]} preset={FUR_PRESETS.reindeerShaggy} />
            <PlushFurMesh
              geometry={armHoofGeo}
              preset={FUR_PRESETS.blackVelvetHoof}
              position={[side * 0.15, -0.345, 0.072]}
            />
          </group>
        );
      })}

      {/* 4. Long Floppy Shaggy Seated Legs + Velvety Black Hooves */}
      {(['left', 'right'] as const).map((sideKey) => {
        const side = sideKey === 'left' ? -1 : 1;
        return (
          <group
            key={sideKey}
            ref={sideKey === 'left' ? leftLegRef : rightLegRef}
            position={[side * 0.102, 0.105, 0.11]}
            rotation={[0, side * 0.14, 0]}
          >
            <PlushFurMesh geometry={legGeos[sideKey]} preset={FUR_PRESETS.reindeerShaggy} />
            <PlushFurMesh
              geometry={legHoofGeo}
              preset={FUR_PRESETS.blackVelvetHoof}
              position={[side * 0.045, -0.008, 0.382]}
            />
          </group>
        );
      })}

      </group></group>
      {/* Optional mini felt gift box placed cleanly beside right hoof */}
      {showSideGift && (
        <group position={[0.47, 0.095, 0.14]} rotation={[0, -0.35, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.2, 0.18, 0.2]} />
            <meshPhysicalMaterial
              color={PALETTE.lights.mintGreen}
              roughness={0.9}
              sheen={0.7}
              sheenColor="#A8EDE5"
              bumpMap={velourBump}
              bumpScale={0.014}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.21, 0.034, 0.21]} />
            <meshPhysicalMaterial
              color={PALETTE.champagneFoil}
              roughness={0.45}
              metalness={0.25}
              sheen={0.6}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.034, 0.19, 0.21]} />
            <meshPhysicalMaterial
              color={PALETTE.champagneFoil}
              roughness={0.45}
              metalness={0.25}
              sheen={0.6}
            />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.038, 0.11, 0]}
              rotation={[0, 0, -side * 0.45]}
              scale={[1.2, 0.75, 0.7]}
            >
              <torusGeometry args={[0.034, 0.011, 10, 18]} />
              <meshPhysicalMaterial
                color={PALETTE.champagneFoil}
                roughness={0.4}
                metalness={0.3}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

/* ============================================================================
 * 3. 極簡黑領結樹枝手胖雪人 (MinimalistBowtieSnowman)
 * 12-shell baby-soft creamy-white velour fuzz + crisp ribbed brown corduroy
 * 3-prong twig arms + glossy black satin bow tie matching Ref 2!
 * ============================================================================ */
export function MinimalistBowtieSnowman({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onShowToast,
}: DraftCharacterProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const quest=useContext(QuestTap);
  const act=useAct('Snowman');

  const corduroyBump = useMemo(() => getDeepCorduroyBumpMap(), []);
  const brownCorduroyColor = useMemo(
    () => getCorduroyColorMap('#3A1E0F', '#724122', '#A86D46', 3.2, 2.2),
    []
  );

  // Ultra-smooth roly-poly gourd snowman body coated in 12 baby-soft velour fuzz shells
  const bodyGeo = useMemo(
    () =>
      createSmoothLatheGeometry(
        [
          [0.001, 0.004],
          [0.115, 0.014],
          [0.21, 0.06],
          [0.268, 0.155],
          [0.28, 0.275],
          [0.254, 0.395],
          [0.194, 0.485],
          [0.228, 0.575],
          [0.244, 0.685],
          [0.224, 0.785],
          [0.165, 0.868],
          [0.085, 0.912],
          [0.001, 0.926],
        ],
        68,
        60
      ),
    []
  );

  const carrotNubGeo = useMemo(
    () => createBakedEllipsoid(0.036, 1.05, 0.96, 1.18, 20, 18),
    []
  );

  // Plump stuffed brown ribbed corduroy 3-prong twig arms
  const twigArms = useMemo(() => {
    const buildTwigArm = (side: 1 | -1) => {
      const mainBranch = createTaperedTubeGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.12, -0.005, 0.01),
          new THREE.Vector3(side * 0.24, 0.01, 0.015),
          new THREE.Vector3(side * 0.34, 0.025, 0.015),
        ],
        (t) => THREE.MathUtils.lerp(0.048, 0.036, t),
        24,
        18
      );
      const upperProng = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.18, 0.01, 0.012),
          new THREE.Vector3(side * 0.215, 0.09, 0.015),
          new THREE.Vector3(side * 0.23, 0.165, 0.015),
        ],
        (t) => THREE.MathUtils.lerp(0.04, 0.03, t),
        18,
        16
      );
      const lowerProng = createTaperedTubeGeometry(
        [
          new THREE.Vector3(side * 0.19, -0.002, 0.012),
          new THREE.Vector3(side * 0.245, -0.068, 0.014),
          new THREE.Vector3(side * 0.275, -0.128, 0.014),
        ],
        (t) => THREE.MathUtils.lerp(0.039, 0.029, t),
        18,
        16
      );
      return { mainBranch, upperProng, lowerProng };
    };
    return { left: buildTwigArm(-1), right: buildTwigArm(1) };
  }, []);

  // Chic glossy black satin bow tie wings
  const bowWingGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.018);
    s.quadraticCurveTo(0.055, -0.046, 0.108, -0.052);
    s.quadraticCurveTo(0.122, 0, 0.108, 0.052);
    s.quadraticCurveTo(0.055, 0.046, 0, 0.018);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 5,
      curveSegments: 16,
    });
    geo.translate(0, 0, -0.011);
    return geo;
  }, []);

  useFrame(({clock})=>{
    if(!bodyRef.current)return;
    const t=act.reduced.matches?0:clock.elapsedTime;
    const age=act.reduced.matches?5:act.time();
    const rise=phrase(age,.07,.54,.68,1.31);
    bodyRef.current.rotation.z=.06*Math.sin(t*3.2)+.15*rise;
    bodyRef.current.rotation.y=rotation[1]+4*Math.PI*ease(age,0,1.38);
    bodyRef.current.position.y=position[1]+.012*Math.abs(Math.sin(t*3.2))+.12*rise;
  });

  return (
    <group
      ref={bodyRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        if(e.delta>5)return;
        act.trigger();
        quest('snowman');
        soundFX.playHappyJingle();
        onShowToast?.('Ten out of ten for that spin!');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 1. Baby-Soft Creamy-White Velour 12-Shell Roly-Poly Body */}
      <PlushFurMesh geometry={bodyGeo} preset={FUR_PRESETS.snowmanVelour} />

      {/* 2. Ultra-Minimalist Face sitting cleanly at outer velour surface */}
      <SafetyBeadEye position={[-0.088, 0.722, 0.228]} radius={0.02} />
      <SafetyBeadEye position={[0.088, 0.722, 0.228]} radius={0.02} />

      <PlushFurMesh
        geometry={carrotNubGeo}
        preset={FUR_PRESETS.carrotPlush}
        position={[0, 0.684, 0.252]}
      />

      <StitchedThreadSmile
        position={[0, 0.614, 0.24]}
        width={0.072}
        drop={0.028}
        thickness={0.0058}
        forwardBow={0.014}
      />

      {/* 3. Chic Glossy Black Satin Bow Tie */}
      <group position={[0, 0.488, 0.218]} rotation={[0.06, 0, 0]}>
        <mesh geometry={bowWingGeo} position={[0.008, 0, 0]} rotation={[0, -0.18, 0]} castShadow>
          <meshPhysicalMaterial
            color="#18181C"
            roughness={0.32}
            metalness={0.08}
            sheen={0.8}
            sheenRoughness={0.32}
            sheenColor="#646473"
          />
        </mesh>
        <mesh
          geometry={bowWingGeo}
          position={[-0.008, 0, 0]}
          scale={[-1, 1, 1]}
          rotation={[0, 0.18, 0]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#18181C"
            roughness={0.32}
            metalness={0.08}
            sheen={0.8}
            sheenRoughness={0.32}
            sheenColor="#646473"
          />
        </mesh>
        <mesh position={[0, 0, 0.008]} scale={[0.85, 1.1, 0.9]} castShadow>
          <sphereGeometry args={[0.028, 18, 16]} />
          <meshPhysicalMaterial
            color="#141418"
            roughness={0.3}
            sheen={0.78}
            sheenColor="#646473"
          />
        </mesh>
      </group>

      {/* 4. Three Tiny Vertical Stitched Black Coal Belly Dots */}
      {[
        [0, 0.395, 0.268],
        [0, 0.295, 0.294],
        [0, 0.195, 0.286],
      ].map(([dx, dy, dz], idx) => (
        <mesh key={idx} position={[dx, dy, dz]} scale={[0.85, 1.12, 0.55]}>
          <sphereGeometry args={[0.015, 16, 14]} />
          <meshStandardMaterial color="#161618" roughness={0.78} />
        </mesh>
      ))}

      {/* 5. Crisp Visibly-Ribbed Brown Corduroy 3-Prong Twig Arms */}
      {(['left', 'right'] as const).map((sideKey) => {
        const side = sideKey === 'left' ? -1 : 1;
        const arm = twigArms[sideKey];
        return (
          <group
            key={sideKey}
            position={[side * 0.185, 0.468, 0.015]}
            scale={[1, 1, 0.68]}
          >
            <mesh geometry={arm.mainBranch} castShadow>
              <meshPhysicalMaterial
                map={brownCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.058}
                roughness={0.9}
                sheen={0.72}
                sheenColor="#CFA182"
              />
            </mesh>
            <mesh geometry={arm.upperProng} castShadow>
              <meshPhysicalMaterial
                map={brownCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.058}
                roughness={0.9}
                sheen={0.72}
                sheenColor="#CFA182"
              />
            </mesh>
            <mesh geometry={arm.lowerProng} castShadow>
              <meshPhysicalMaterial
                map={brownCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.058}
                roughness={0.9}
                sheen={0.72}
                sheenColor="#CFA182"
              />
            </mesh>
            <mesh position={[side * 0.188, 0.005, 0.013]}>
              <sphereGeometry args={[0.048, 16, 14]} />
              <meshPhysicalMaterial
                map={brownCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.055}
                roughness={0.9}
                sheen={0.72}
                sheenColor="#CFA182"
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
