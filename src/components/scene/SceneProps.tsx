import { Charm } from './Keepsakes';
import { Fabric } from './Textiles';
import { RoundedBox } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Contact, Halo } from "./WinterLight";
import { MAILBOX_POSITION, PALETTE } from '../../constants/palette';
import {
  getCandyCaneStripeTexture,
  getCorduroyColorMap,
  getDeepCorduroyBumpMap,
  getPeppermintSwirlTexture,
  getVelourPlushBumpMap,
} from '../../utils/proceduralTextures';
import { soundFX } from '../../utils/soundEffects';
import { FUR_PRESETS, PlushFurMesh, type PlushFurPreset } from './PlushFurMesh';

interface ScenePropsConfig {
  isCardOpen: boolean;
  paused?: boolean;
  mailboxChompSignal: number;
  onOpenWishModal: () => void;
  onShowToast: (msg: string) => void;
}

/** Authentic Jellycat glossy black safety-bead eye */
function PropSafetyEye({
  position,
  radius = 0.026,
}: {
  position: [number, number, number];
  radius?: number;
}) {
  return (
    <group position={position}>
      <mesh castShadow renderOrder={3}>
        <sphereGeometry args={[radius, 16, 16]} />
        <meshPhysicalMaterial
          color="#0A0A0D"
          roughness={0.04}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.7}
        />
      </mesh>
      <mesh position={[-radius * 0.28, radius * 0.32, radius * 0.88]} renderOrder={4}>
        <sphereGeometry args={[radius * 0.17, 8, 8]} />
        <meshBasicMaterial color="#F8F8F5" />
      </mesh>
    </group>
  );
}

/** Delicate stitched black thread smile */
function PropStitchedSmile({
  position,
  width = 0.07,
  drop = 0.028,
  thickness = 0.006,
}: {
  position: [number, number, number];
  width?: number;
  drop?: number;
  thickness?: number;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-width, 0, 0),
      new THREE.Vector3(0, -drop, 0.014),
      new THREE.Vector3(width, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 18, thickness, 8, false);
  }, [width, drop, thickness]);

  return (
    <mesh position={position} geometry={geo} renderOrder={3}>
      <meshStandardMaterial color="#181517" roughness={0.85} />
    </mesh>
  );
}

/** Smooth rounded arched mailbox plush geometry (zero sharp box corners!) */
function createArchedMailboxGeometry(): THREE.ExtrudeGeometry {
  const w = 0.5;
  const hw = w / 2;
  const r = 0.08;
  const straightH = 0.44;

  const s = new THREE.Shape();
  s.moveTo(-hw + r, 0);
  s.lineTo(hw - r, 0);
  s.quadraticCurveTo(hw, 0, hw, r);
  s.lineTo(hw, straightH);
  s.absarc(0, straightH, hw, 0, Math.PI, false);
  s.lineTo(-hw, r);
  s.quadraticCurveTo(-hw, 0, -hw + r, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.048,
    bevelSegments: 5,
    curveSegments: 20,
  });
  geo.translate(0, 0, -0.16);
  geo.computeVertexNormals();
  return geo;
}

/** Pillowy rounded pentagon storybook cottage body (walls + gable unified!) */
function createStorybookCottageBodyGeometry(): THREE.ExtrudeGeometry {
  const hw = 0.62;
  const wallH = 0.88;
  const peakH = 1.44;
  const r = 0.07;

  const s = new THREE.Shape();
  s.moveTo(-hw + r, 0);
  s.lineTo(hw - r, 0);
  s.quadraticCurveTo(hw, 0, hw, r);
  s.lineTo(hw, wallH);
  s.lineTo(0, peakH);
  s.lineTo(-hw, wallH);
  s.lineTo(-hw, r);
  s.quadraticCurveTo(-hw, 0, -hw + r, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 4,
    curveSegments: 12,
  });
  geo.translate(0, 0.045, -0.44);
  geo.computeVertexNormals();
  return geo;
}

/** Thick overhanging pitched felt gable roof shell */
function createFeltGableRoofGeometry(): THREE.ExtrudeGeometry {
  const overhangX = 0.84;
  const eaveY = 0.80;
  const peakY = 1.56;
  const thick = 0.14;

  const s = new THREE.Shape();
  s.moveTo(-overhangX, eaveY);
  s.lineTo(0, peakY);
  s.lineTo(overhangX, eaveY);
  s.lineTo(overhangX - 0.08, eaveY - thick * 0.72);
  s.lineTo(0, peakY - thick * 1.18);
  s.lineTo(-overhangX + 0.08, eaveY - thick * 0.72);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.12,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.036,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.56);
  geo.computeVertexNormals();
  return geo;
}

/** Fluffy snow blanket draping over the pitched gable roof */
function createSnowRoofBlanketGeometry(): THREE.ExtrudeGeometry {
  const overhangX = 0.86;
  const eaveY = 0.83;
  const peakY = 1.62;
  const thick = 0.095;

  const s = new THREE.Shape();
  s.moveTo(-overhangX, eaveY);
  s.quadraticCurveTo(-overhangX * 0.48, (eaveY + peakY) * 0.52, 0, peakY);
  s.quadraticCurveTo(overhangX * 0.48, (eaveY + peakY) * 0.52, overhangX, eaveY);
  s.lineTo(overhangX - 0.05, eaveY - thick * 0.7);
  s.lineTo(0, peakY - thick * 1.15);
  s.lineTo(-overhangX + 0.05, eaveY - thick * 0.7);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.16,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.58);
  geo.computeVertexNormals();
  return geo;
}

/** Rounded arched storybook wooden felt door */
function createArchedDoorGeometry(): THREE.ExtrudeGeometry {
  const hw = 0.145;
  const straightH = 0.34;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, straightH);
  s.absarc(0, straightH, hw, 0, Math.PI, false);
  s.lineTo(-hw, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.computeVertexNormals();
  return geo;
}

/** Softly beveled pillowy stuffed gift cube */
function createPillowyBoxGeometry(w = 0.38, h = 0.34, d = 0.38): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const r = 0.055;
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
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: d - 0.08,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.036,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Cute 4-point mini star shape for mailbox flag & chimney star bursts */
function createMiniFourPointStarGeometry(outerR = 0.075, innerR = 0.028): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * 1. North Pole Red Plush Mailbox (#D93848) — Jellycat Amuseables edition!
 * Pillowy arched hazy-plush body, curly cream snow cap, champagne-gold chomping flap,
 * minimalist glossy safety eyes + stitched smile, swinging cocoa ribbed corduroy short legs!
 */
export function NorthPoleMailbox({
  isCardOpen,
  chompSignal,
  onOpenWishModal,
  position = MAILBOX_POSITION,
  rotationY = -0.58,
  scale = 1.0,
}: {
  isCardOpen: boolean;
  chompSignal: number;
  onOpenWishModal: () => void;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
  const flagRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const chompEnergyRef = useRef(0);
  const lastSignalRef = useRef(chompSignal);
  const [hovered, setHovered] = useState(false);

  const mailboxGeo = useMemo(() => createArchedMailboxGeometry(), []);
  const snowCapGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.24, 22, 16);
    g.scale(1.22, 0.44, 0.92);
    g.computeVertexNormals();
    return g;
  }, []);
  const starFlagGeo = useMemo(() => createMiniFourPointStarGeometry(0.072, 0.028), []);
  const corduroyBump = useMemo(() => getDeepCorduroyBumpMap(), []);
  const cocoaCorduroyColor = useMemo(
    () => getCorduroyColorMap('#3A1E10', '#70442B', '#A36F50', 2.8, 2),
    []
  );

  useEffect(() => {
    if (chompSignal !== lastSignalRef.current) {
      lastSignalRef.current = chompSignal;
      chompEnergyRef.current = 1.6;
    }
  }, [chompSignal]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    if (chompEnergyRef.current > 0) {
      chompEnergyRef.current = Math.max(0, chompEnergyRef.current - dt * 1.0);
    }
    const chomp = Math.min(1, chompEnergyRef.current);

    if (groupRef.current) {
      const hoverLift = hovered ? 0.075 : 0;
      const idleHop = Math.abs(Math.sin(t * 2.2)) * 0.048;
      const bounce = Math.abs(Math.sin(t * 10)) * 0.13 * chomp;
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        position[1] + hoverLift + idleHop + bounce,
        Math.min(1, dt * 8)
      );
      // Cheerful in-place sway & slight turn inviting visitors to send a card
      groupRef.current.rotation.z = Math.sin(t * 2.2) * 0.058 + Math.sin(t * 11) * 0.04 * chomp;
      groupRef.current.rotation.y = rotationY + Math.sin(t * 1.15) * 0.08;
      const baseS = scale * (hovered ? 1.05 : 1 + chomp * 0.06);
      const breath = Math.sin(t * 4.4) * 0.022;
      groupRef.current.scale.set(
        THREE.MathUtils.lerp(groupRef.current.scale.x, baseS * (1 - breath), Math.min(1, dt * 8)),
        THREE.MathUtils.lerp(groupRef.current.scale.y, baseS * (1 + breath), Math.min(1, dt * 8)),
        THREE.MathUtils.lerp(groupRef.current.scale.z, baseS * (1 - breath), Math.min(1, dt * 8))
      );
    }

    if (flapRef.current) {
      const idlePeek = -Math.pow(Math.max(0, Math.sin(t * 1.35)), 8) * 0.28;
      flapRef.current.rotation.x = chomp > 0.05 ? 0.95 * Math.sin(t * 14) : hovered ? -0.26 : idlePeek;
    }
    if (flagRef.current) {
      const targetFlag = (hovered ? -0.06 : -0.24) + Math.sin(t * 3.1) * 0.16 + Math.sin(t * 12) * 0.22 * chomp;
      flagRef.current.rotation.z = THREE.MathUtils.lerp(flagRef.current.rotation.z, targetFlag, Math.min(1, dt * 10));
    }
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = 0.18 + Math.sin(t * 4.4) * 0.18;
      rightLegRef.current.rotation.x = 0.18 + Math.sin(t * 4.4 + Math.PI) * 0.18;
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        soundFX.playChime(3);
        onOpenWishModal();
      }}
      onPointerOver={() => {
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Swinging Ribbed Corduroy Short Legs + Plump Boots */}
      <group position={[0, 0.26, 0.04]}>
        {([-1, 1] as const).map((side) => (
          <group
            key={side}
            ref={side === -1 ? leftLegRef : rightLegRef}
            position={[side * 0.145, 0, 0]}
          >
            <mesh position={[0, -0.11, 0]} castShadow>
              <capsuleGeometry args={[0.042, 0.14, 8, 14]} />
              <meshPhysicalMaterial
                map={cocoaCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.052}
                roughness={0.9}
                sheen={0.68}
                sheenColor="#C49A80"
              />
            </mesh>
            <mesh position={[0, -0.21, 0.042]} scale={[1.05, 0.78, 1.46]} castShadow>
              <sphereGeometry args={[0.058, 18, 16]} />
              <meshPhysicalMaterial
                map={cocoaCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.055}
                roughness={0.88}
                sheen={0.7}
                sheenColor="#C49A80"
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Seamless Pillowy Arched Hazy-Plush Red Mailbox Body */}
      <PlushFurMesh
        geometry={mailboxGeo}
        preset={FUR_PRESETS.mailboxPlushRed}
        position={[0, 0.27, 0]}
      />

      {/* Fluffy Curly Sherpa Snow-Cap Frosting perched over the domed roof */}
      <PlushFurMesh
        geometry={snowCapGeo}
        preset={FUR_PRESETS.creamSherpa}
        position={[0, 1.0, 0]}
      />

      <group position={[-.13,.956,.217]} rotation={[0,0,.19]} scale={.86}>
        <Charm kind="holly"/>
      </group>
      <group position={[.144,.385,.242]} rotation={[0,0,-.22]} scale={.66}>
        <Charm kind="letter"/>
      </group>
      {/* Champagne-Gold Letter Slot & Hinged Chomping Mouth Flap */}
      <group position={[0, 0.78, 0.232]}>
        {/* Dark letter slot recess */}
        <mesh>
          <boxGeometry args={[0.32, 0.078, 0.025]} />
          <meshStandardMaterial color="#1F0F12" roughness={0.75} />
        </mesh>
        {/* Rounded champagne-gold bezel */}
        <mesh position={[0, 0, -0.005]}>
          <boxGeometry args={[0.36, 0.115, 0.02]} />
          <meshPhysicalMaterial
            color={PALETTE.champagneFoil}
            metalness={0.55}
            roughness={0.32}
            sheen={0.5}
          />
        </mesh>
        {/* Hinged top gold flap */}
        <group ref={flapRef} position={[0, 0.045, 0.012]}>
          <mesh position={[0, -0.015, 0.008]} castShadow>
            <boxGeometry args={[0.35, 0.042, 0.026]} />
            <meshPhysicalMaterial
              color="#F2D06B"
              metalness={0.62}
              roughness={0.28}
            />
          </mesh>
        </group>
      </group>

      {/* Authentic Minimalist Jellycat Face on Lower Front */}
      <group position={[0, 0.53, 0.236]}>
        <PropSafetyEye position={[-0.115, 0.025, 0]} radius={0.026} />
        <PropSafetyEye position={[0.115, 0.025, 0]} radius={0.026} />
        <PropStitchedSmile position={[0, -0.028, 0.006]} width={0.068} drop={0.028} />
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.165, -0.01, -0.01]}
            scale={[1.2, 0.72, 0.4]}
            renderOrder={3}
          >
            <sphereGeometry args={[0.032, 14, 12]} />
            <meshPhysicalMaterial
              color="#FF9EAA"
              roughness={0.9}
              transparent
              opacity={0.72}
            />
          </mesh>
        ))}
      </group>

      {/* Side Brass Flag with Glowing Mini Bethlehem Star Tip */}
      <group ref={flagRef} position={[0.315, 0.72, 0]} rotation={[0, 0, -0.24]}>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.3, 10]} />
          <meshStandardMaterial color={PALETTE.champagneFoil} metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh geometry={starFlagGeo} position={[0.01, 0.32, 0]}>
          <meshStandardMaterial
            color={PALETTE.bethlehemGold}
            emissive={PALETTE.bethlehemGold}
            emissiveIntensity={hovered ? 1.9 : 1.15}
            toneMapped={false}
          />
        </mesh>
      </group>

      {isCardOpen && (
        <Html position={[-0.24, 1.48, 0.08]} center distanceFactor={11}>
          <button
            type="button"
            className="mailbox-cta"
            onClick={(e) => {
              e.stopPropagation();
              soundFX.playChime(3);
              onOpenWishModal();
            }}
          >
            ✉ Send a wish card to a friend
          </button>
        </Html>
      )}
    </group>
  );
}

export interface CottageConfig {
  id: string;
  name: string;
  position: [number, number, number];
  rotationY: number;
  wallPreset: PlushFurPreset;
  roofPreset: PlushFurPreset;
  trimColor: string;
  scale?: number;
}

export const COTTAGES: CottageConfig[] = [
  {
    id: 'gingerbread',
    name: 'Gingerbread House',
    position: [-2.95, 0.02, -1.75],
    rotationY: 0.42,
    wallPreset: FUR_PRESETS.feltGingerbread,
    roofPreset: FUR_PRESETS.feltGingerbreadRoof,
    trimColor: '#FFFDF8',
    scale: 0.95,
  },
  {
    id: 'workshop',
    name: 'North Pole Workshop',
    position: [0, 0.02, -2.35],
    rotationY: 0,
    wallPreset: FUR_PRESETS.feltWorkshopRed,
    roofPreset: FUR_PRESETS.feltRoofPine,
    trimColor: '#E5C158',
    scale: 1.08,
  },
  {
    id: 'sage_cabin',
    name: 'Sage Cottage',
    position: [2.95, 0.02, -1.75],
    rotationY: -0.42,
    wallPreset: FUR_PRESETS.feltSageCabin,
    roofPreset: FUR_PRESETS.feltRoofCocoa,
    trimColor: '#FAF3E6',
    scale: 0.95,
  },
];

/** Authentic piped royal icing, colorful gumdrops, peppermint swirls & candy canes for Gingerbread House */
function GingerbreadCandyDecor() {
  const peppermintTex = useMemo(() => getPeppermintSwirlTexture(), []);
  const candyStripeTex = useMemo(() => getCandyCaneStripeTexture(), []);

  // Piped royal icing gable V-line with gentle wavy scallops across the front roof edge
  const gableIcingGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = THREE.MathUtils.lerp(-0.82, 0.82, t);
      const baseY = 1.56 - (Math.abs(x) / 0.84) * 0.76;
      const wave = Math.sin(t * Math.PI * 10) * 0.026;
      pts.push(new THREE.Vector3(x, baseY + wave, 0.595));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.036, 10, false);
  }, []);

  // Piped white icing arch outlining the gingerbread doorway
  const doorIcingArchGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    pts.push(new THREE.Vector3(-0.175, 0.03, 0.535));
    pts.push(new THREE.Vector3(-0.175, 0.36, 0.535));
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI - (i / 14) * Math.PI;
      pts.push(
        new THREE.Vector3(Math.cos(a) * 0.175, 0.36 + Math.sin(a) * 0.175, 0.535)
      );
    }
    pts.push(new THREE.Vector3(0.175, 0.03, 0.535));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.026, 10, false);
  }, []);

  // Curved candy cane hook geometry
  const candyCaneGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.28, 0),
      new THREE.Vector3(0, 0.36, 0),
      new THREE.Vector3(0.045, 0.41, 0),
      new THREE.Vector3(0.09, 0.38, 0),
      new THREE.Vector3(0.105, 0.33, 0),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.024, 10, false);
  }, []);

  const gumdropColors = ['#FF2448', '#1EDB8A', '#FFBE0B', '#FF3EC8', '#29A8FF'];

  // Roof ridge gumdrop row + scalloped icing stripes along both cookie roof slopes
  const roofScallopRows = useMemo(() => {
    const geos: THREE.TubeGeometry[] = [];
    for (const side of [-1, 1]) {
      for (const frac of [0.3, 0.62, 0.9]) {
        const pts: THREE.Vector3[] = [];
        const x = side * frac * 0.84;
        const y = 1.56 - frac * 0.74 + 0.045;
        for (let iz = 0; iz <= 16; iz++) {
          const z = THREE.MathUtils.lerp(-0.54, 0.54, iz / 16);
          const wave = Math.sin((iz / 16) * Math.PI * 6) * 0.024;
          pts.push(new THREE.Vector3(x + side * wave * 0.5, y + wave * 0.4, z));
        }
        geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.024, 8, false));
      }
    }
    return geos;
  }, []);

  return (
    <group>
      {/* Thick piped white royal icing along front gable V-edge */}
      <mesh geometry={gableIcingGeo} castShadow>
        <meshPhysicalMaterial color="#FFFDF9" roughness={0.62} clearcoat={0.25} sheen={0.4} />
      </mesh>

      {/* Piped white royal icing scallops across both baked-cookie roof slopes */}
      {roofScallopRows.map((geo, idx) => (
        <mesh key={`rs-${idx}`} geometry={geo}>
          <meshPhysicalMaterial color="#FFFDF9" roughness={0.62} clearcoat={0.22} />
        </mesh>
      ))}

      {/* Piped royal icing beads down left & right front cookie corners */}
      {[-0.635, 0.635].map((cx, sIdx) =>
        [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((cy, bIdx) => (
          <mesh key={`corner-${sIdx}-${bIdx}`} position={[cx, cy, 0.48]}>
            <sphereGeometry args={[0.042, 12, 10]} />
            <meshPhysicalMaterial color="#FFFDF9" roughness={0.58} clearcoat={0.25} />
          </mesh>
        ))
      )}

      {/* Piped white icing arch outlining the arched gingerbread door */}
      <mesh geometry={doorIcingArchGeo}>
        <meshPhysicalMaterial color="#FFFDF9" roughness={0.58} clearcoat={0.25} />
      </mesh>

      {/* Glossy Colorful Gumdrops studded along front gable & roof ridge! */}
      {[-0.68, -0.46, -0.24, 0, 0.24, 0.46, 0.68].map((gx, i) => {
        const gy = 1.58 - (Math.abs(gx) / 0.84) * 0.74;
        const col = gumdropColors[i % gumdropColors.length];
        return (
          <mesh key={`gd-${i}`} position={[gx, gy + 0.035, 0.59]} scale={[1, 1.15, 0.95]} castShadow>
            <sphereGeometry args={[0.056, 14, 12]} />
            <meshPhysicalMaterial
              color={col}
              roughness={0.25}
              clearcoat={0.8}
              clearcoatRoughness={0.18}
            />
          </mesh>
        );
      })}
      {/* Ridge gumdrops running along the top spine of the roof */}
      {[-0.4, -0.2, 0.0, 0.2, 0.4].map((gz, i) => {
        const col = gumdropColors[(i + 2) % gumdropColors.length];
        return (
          <mesh key={`rg-${i}`} position={[0, 1.64, gz]} scale={[1, 1.12, 1]} castShadow>
            <sphereGeometry args={[0.058, 14, 12]} />
            <meshPhysicalMaterial
              color={col}
              roughness={0.25}
              clearcoat={0.8}
              clearcoatRoughness={0.18}
            />
          </mesh>
        );
      })}

      {/* Classic Red-and-White Peppermint Swirl Medallion perched above the doorway! */}
      <mesh position={[0, 0.72, 0.54]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.105, 0.105, 0.042, 24]} />
        <meshPhysicalMaterial
          map={peppermintTex}
          roughness={0.22}
          clearcoat={0.85}
          clearcoatRoughness={0.15}
        />
      </mesh>

      {/* Two mini red-and-white striped Candy Canes flanking the gingerbread door! */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`cane-${side}`}
          geometry={candyCaneGeo}
          position={[side * 0.225, 0.04, 0.555]}
          scale={[side, 1, 1]}
          rotation={[0, 0, -side * 0.08]}
          castShadow
        >
          <meshPhysicalMaterial
            map={candyStripeTex}
            roughness={0.28}
            clearcoat={0.75}
            clearcoatRoughness={0.18}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 2. Handmade Storybook Wool-Felt Fairy-Tale Cottage!
 * Rounded felt walls + pitched overhanging felt roof + fluffy snow blanket (or piped royal icing & candies for Gingerbread!) +
 * arched corduroy door + 4-pane warm glowing windows + chimney star burst!
 */
export function FeltCottage({
  config,
  onShowToast,
  positionOverride,
  rotationYOverride,
}: {
  config: CottageConfig;
  onShowToast: (msg: string) => void;
  positionOverride?: [number, number, number];
  rotationYOverride?: number;
}) {
  const isGingerbread = config.id === 'gingerbread';
  const [lit, setLit] = useState(true);
  const [starBurstAt, setStarBurstAt] = useState(0);
  const starsRef = useRef<THREE.Group>(null);

  const bodyGeo = useMemo(() => createStorybookCottageBodyGeometry(), []);
  const roofGeo = useMemo(() => createFeltGableRoofGeometry(), []);
  const snowRoofGeo = useMemo(() => createSnowRoofBlanketGeometry(), []);
  const doorGeo = useMemo(() => createArchedDoorGeometry(), []);
  const chimneyStarGeo = useMemo(() => createMiniFourPointStarGeometry(0.08, 0.032), []);
  const corduroyBump = useMemo(() => getDeepCorduroyBumpMap(), []);
  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);
  const cocoaCorduroyColor = useMemo(
    () => getCorduroyColorMap('#3A1E10', '#6E4229', '#9E694A', 2.4, 2),
    []
  );

  useFrame(() => {
    if (!starsRef.current) return;
    const elapsed = (performance.now() - starBurstAt) / 1000;
    const active = elapsed >= 0 && elapsed < 2.2;
    starsRef.current.visible = active;
    if (active) {
      starsRef.current.children.forEach((child, idx) => {
        const localT = Math.max(0, elapsed - idx * 0.16);
        child.position.y = localT * 0.95;
        child.position.x = Math.sin(localT * 5 + idx * 1.8) * 0.18;
        child.rotation.z = localT * 3.2;
        const fade = Math.max(0, 1 - localT / 1.7);
        child.scale.setScalar(fade * 0.95);
      });
    }
  });

  return (
    <group
      position={positionOverride ?? config.position}
      rotation={[0, rotationYOverride ?? config.rotationY, 0]}
      scale={config.scale ?? 1}
      onClick={(e) => {
        e.stopPropagation();
        const next = !lit;
        setLit(next);
        setStarBurstAt(performance.now());
        soundFX.playChime(next ? 4 : 1);
        onShowToast(
          next
            ? config.name + " lights up!"
            : "Good night, " + config.name + "!"
        );
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Unified Rounded Wool-Felt Cottage Walls + Gable */}
      <PlushFurMesh geometry={bodyGeo} preset={config.wallPreset} />

      {/* Thick Overhanging Felt Pitched Roof */}
      <PlushFurMesh geometry={roofGeo} preset={config.roofPreset} />

      {isGingerbread ? (
        /* Unmistakable Gingerbread House: piped royal icing, colorful gumdrops, peppermint swirl & candy canes! */
        <GingerbreadCandyDecor />
      ) : (
        <>
          {/* Fluffy Sherpa Snow Blanket draped over the roof ridge & eaves */}
          <PlushFurMesh
            geometry={snowRoofGeo}
            preset={FUR_PRESETS.creamSherpa}
            position={[0, 0.055, 0]}
          />

          {/* Cute Snow Scallop Puffs along the front roof eaves */}
          {[-0.78, -0.58, -0.38, -0.18, 0, 0.18, 0.38, 0.58, 0.78].map((ex, i) => {
            const slopeY = 1.56 - (Math.abs(ex) / 0.84) * 0.74;
            return (
              <mesh key={i} position={[ex, slopeY - 0.04, 0.59]} castShadow>
                <sphereGeometry args={[0.072, 12, 10]} />
                <meshPhysicalMaterial
                  color="#EFE7DA"
                  roughness={0.96}
                  sheen={0.62}
                  sheenColor="#FFFDF8"
                  bumpMap={velourBump}
                  bumpScale={0.01}
                />
              </mesh>
            );
          })}
        </>
      )}

      {/* Arched Storybook Ribbed-Corduroy Door + Brass Doorknob + Mini Christmas Wreath */}
      <group position={[0, 0.02, 0.5]}>
        <mesh geometry={doorGeo} castShadow>
          <meshPhysicalMaterial
            map={cocoaCorduroyColor}
            bumpMap={corduroyBump}
            bumpScale={0.048}
            roughness={0.9}
            sheen={0.62}
            sheenColor="#C49A80"
          />
        </mesh>
        {/* Brass doorknob */}
        <mesh position={[0.095, 0.24, 0.055]}>
          <sphereGeometry args={[0.022, 12, 12]} />
          <meshStandardMaterial color={PALETTE.champagneFoil} metalness={0.78} roughness={0.25} />
        </mesh>
        {/* Mini lush Christmas wreath on the door! */}
        <group position={[0, 0.34, 0.052]}>
          <mesh>
            <torusGeometry args={[0.068, 0.022, 10, 20]} />
            <meshPhysicalMaterial color="#255A47" roughness={0.9} sheen={0.75} sheenColor="#7EB09B" />
          </mesh>
          {/* Tiny red wreath bow */}
          <mesh position={[0, -0.068, 0.012]} scale={[1.3, 0.8, 0.7]}>
            <sphereGeometry args={[0.024, 10, 10]} />
            <meshStandardMaterial color="#E63946" roughness={0.7} />
          </mesh>
        </group>
      </group>

      {/* Cozy 4-Pane Warm Glowing Windows with Snow-Dusted Sills */}
      {[-0.36, 0.36].map((wx, idx) => (
        <group key={idx} position={[wx, 0.56, 0.505]}>
          {/* Outer felt window frame */}
          <mesh castShadow>
            <boxGeometry args={[0.29, 0.29, 0.036]} />
            <meshPhysicalMaterial color={config.trimColor} roughness={0.86} sheen={0.5} />
          </mesh>
          {/* Glowing amber-honey hearth window pane */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.225, 0.225]} />
            <meshStandardMaterial
              color={lit ? '#FFE18C' : '#354058'}
              emissive={lit ? '#FFBA24' : '#000000'}
              emissiveIntensity={lit ? 1.65 : 0}
              toneMapped={false}
            />
          </mesh>
          {/* 4-pane wooden cross mullions */}
          <mesh position={[0, 0, 0.024]}>
            <boxGeometry args={[0.23, 0.022, 0.016]} />
            <meshStandardMaterial color={config.trimColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.024]}>
            <boxGeometry args={[0.022, 0.23, 0.016]} />
            <meshStandardMaterial color={config.trimColor} roughness={0.85} />
          </mesh>
          {/* Cute horizontal snow-dusted window sill */}
          <mesh
            position={[0, -0.155, 0.025]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[0.55, 1.05, 0.72]}
          >
            <capsuleGeometry args={[0.042, 0.22, 6, 10]} />
            <meshPhysicalMaterial color="#EFE7DA" roughness={0.96} sheen={0.6} />
          </mesh>
        </group>
      ))}

      {/* Cute Round Gable Attic Window glowing warmly under the peak */}
      <group position={[0, 1.08, 0.505]}>
        <mesh>
          <torusGeometry args={[0.095, 0.022, 10, 20]} />
          <meshStandardMaterial color={config.trimColor} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <circleGeometry args={[0.088, 18]} />
          <meshStandardMaterial
            color={lit ? '#FFE18C' : '#354058'}
            emissive={lit ? '#FFBA24' : '#000000'}
            emissiveIntensity={lit ? 1.55 : 0}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Rounded Felt Chimney with Snow Collar + Floating Golden 4-Point Stars */}
      <group position={[0.38, 1.38, -0.14]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.105, 0.12, 0.44, 16]} />
          <meshPhysicalMaterial
            color={PALETTE.paperBuildingBase}
            roughness={0.92}
            sheen={0.5}
            bumpMap={velourBump}
            bumpScale={0.015}
          />
        </mesh>
        {/* Fluffy snowy chimney rim */}
        <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.105, 0.042, 10, 20]} />
          <meshPhysicalMaterial color="#EFE7DA" roughness={0.96} sheen={0.62} />
        </mesh>
        <group ref={starsRef} position={[0, 0.3, 0]} visible={false}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} geometry={chimneyStarGeo}>
              <meshStandardMaterial
                color={PALETTE.bethlehemGold}
                emissive={PALETTE.bethlehemGold}
                emissiveIntensity={2.0}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/**
 * 3. Sculpted Victorian Vintage Warm Street Lamp!
 * Fluted wrought-iron lathe post, festive red bow, 6-ribbed lantern cage,
 * glowing amber glass bulb, pagoda cap & snowy pom-pom dollop!
 */
export function VintageStreetLamp({
  position,
  index,
  onShowToast,
}: {
  position: [number, number, number];
  index: number;
  onShowToast: (msg: string) => void;
}) {
  const [on, setOn] = useState(true);

  const postGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.145, 0.01),
      new THREE.Vector2(0.135, 0.08),
      new THREE.Vector2(0.095, 0.16),
      new THREE.Vector2(0.068, 0.24),
      new THREE.Vector2(0.048, 0.34),
      new THREE.Vector2(0.038, 0.88),
      new THREE.Vector2(0.056, 0.94),
      new THREE.Vector2(0.034, 1.0),
      new THREE.Vector2(0.032, 1.24),
      new THREE.Vector2(0.095, 1.28),
      new THREE.Vector2(0.001, 1.3),
    ];
    const g = new THREE.LatheGeometry(pts, 24);
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        const next = !on;
        setOn(next);
        soundFX.playChime(next ? 5 : 0);
        onShowToast(
          "Lamp " + (index+1) + (next ? " is on!" : " is off.")
        );
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Sculpted Victorian Wrought-Iron Post */}
      <mesh geometry={postGeo} castShadow>
        <meshStandardMaterial color="#27262F" roughness={0.44} metalness={0.58} />
      </mesh>

      <group position={[0,1.16,.075]} scale={1.52}>
        <Charm kind="bow" tint="#ec143d"/>
      </group>
      {[.19,1.27,1.53].map((y,i)=><mesh key={y} position={[0,y,0]}>
        <cylinderGeometry args={[i===2?.131:.096,i===2?.131:.096,.034,16]}/>
        <meshStandardMaterial color="#edb655" metalness={.48} roughness={.32}/>
      </mesh>)}
      <group position={[0,1.22,.058]}><Charm kind="holly"/></group>

      {/* Glowing Amber Lantern Core + 6 Delicate Wrought-Iron Ribs */}
      <group position={[0, 1.42, 0]}>
        <mesh>
          <cylinderGeometry args={[0.105, 0.078, 0.24, 6]} />
          <meshStandardMaterial
            color={on ? '#FFE8A3' : '#585D6B'}
            emissive={on ? '#FFBE2E' : '#000000'}
            emissiveIntensity={on ? 1.85 : 0}
            roughness={0.25}
            toneMapped={false}
          />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((rIdx) => {
          const a = (rIdx * Math.PI) / 3;
          return (
            <mesh
              key={rIdx}
              position={[Math.cos(a) * 0.098, 0, Math.sin(a) * 0.098]}
              rotation={[0, -a, 0.1]}
            >
              <cylinderGeometry args={[0.008, 0.008, 0.26, 6]} />
              <meshStandardMaterial color="#222129" roughness={0.4} metalness={0.6} />
            </mesh>
          );
        })}
      </group>

      {/* Pagoda Lantern Cap + Cute Little Snow Cap Puff */}
      <mesh position={[0, 1.58, 0]} castShadow>
        <coneGeometry args={[0.16, 0.14, 6]} />
        <meshStandardMaterial color="#25242D" roughness={0.42} metalness={0.58} />
      </mesh>
      <mesh position={[0, 1.66, 0]} scale={[1.15, 0.62, 1.15]}>
        <sphereGeometry args={[0.072, 14, 12]} />
        <meshPhysicalMaterial color="#EFE7DA" roughness={0.96} sheen={0.62} />
      </mesh>

      {on && <Halo at={[0,1.42,.09]} size={1.42} tint="#ffab36" power={.43}/>}
      {on && (
        <pointLight
          position={[0, 1.42, 0]}
          color="#ffb543"
          intensity={2.5}
          distance={2.74}
        />
      )}
    </group>
  );
}

export interface GiftBoxConfig {
  position: [number, number, number];
  rotationY: number;
  boxColor: string;
  sheenColor: string;
  ribbonColor: string;
  scale: number;
  easterEgg: string;
}

export const GIFT_BOXES: GiftBoxConfig[] = [
  {
    position: [-1.47, 0.02, 2.39],
    rotationY: 0.25,
    boxColor: '#D92B3D',
    sheenColor: '#FF9BA5',
    ribbonColor: '#F2CA5C',
    scale: 0.96,
    easterEgg: 'Warm wishes, fresh from the oven!',
  },
  {
    position: [1.47, 0.02, 2.39],
    rotationY: -0.35,
    boxColor: '#25B3A6',
    sheenColor: '#9FF2E9',
    ribbonColor: '#FAF5EB',
    scale: 0.88,
    easterEgg: 'Tap a cloud for extra snow.',
  },
  {
    position: [-2.97, 0.02, 0.55],
    rotationY: 0.65,
    boxColor: '#F2AE1C',
    sheenColor: '#FFE8A3',
    ribbonColor: '#7B1E26',
    scale: 0.84,
    easterEgg: 'A star is shining for you.',
  },
  {
    position: [-2.86, 0.02, 2.02],
    rotationY: 0.52,
    boxColor: '#A6228F',
    sheenColor: '#F59CE4',
    ribbonColor: '#FFD166',
    scale: 0.92,
    easterEgg: 'Tap an ornament to read a wish.',
  },
];

/**
 * 4. Pillowy Jellycat Amuseables Beady-Eye Plush Gift Box (Sender Easter Egg)
 * Front iconic gift boxes (index 0 & 1) happily hop & waddle around the tree!
 */
export function BouncyGiftBox({
  cfg,
  index,
  onShowToast,
  positionOverride,
  walkLapRef,
}: {
  cfg: GiftBoxConfig;
  index: number;
  onShowToast: (msg: string) => void;
  positionOverride?: [number, number, number];
  walkLapRef?: React.MutableRefObject<number>;
}) {
  const ref = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Group>(null);
  const bounceRef = useRef(0);
  const boxGeo = useMemo(() => createPillowyBoxGeometry(0.38, 0.34, 0.38), []);
  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);
  const basePos = positionOverride ?? cfg.position;
  const isWalker = !positionOverride && !!walkLapRef;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    if (bounceRef.current > 0) {
      bounceRef.current = Math.max(0, bounceRef.current - dt * 1.45);
    }
    const b = bounceRef.current;
    if (ref.current) {
      let x = basePos[0];
      let z = basePos[2];
      let rotY = cfg.rotationY;
      let walkHop = 0;
      let waddleZ = 0;

      if (isWalker && walkLapRef) {
        // All 4 gift boxes (red, teal, yellow, purple) happily hop & waddle around the tree!
        const phaseOffset = index * (Math.PI * 0.5) - 0.55;
        const angle = phaseOffset - walkLapRef.current * 0.3;
        const r = 2.52;
        x = Math.sin(angle) * r;
        z = 0.08 + Math.cos(angle) * r;
        rotY = angle - Math.PI / 2;
        const stepPhase = walkLapRef.current * 5.6 + index * 1.55;
        walkHop = Math.abs(Math.sin(stepPhase)) * 0.115;
        waddleZ = Math.sin(stepPhase) * 0.095;
      }

      const jump = Math.abs(Math.sin(t * 14)) * 0.24 * b + walkHop;
      const squash = 1 + Math.sin(t * 28) * 0.1 * b + (walkHop > 0.02 ? 0.04 : -0.025);
      ref.current.position.set(x, basePos[1] + jump, z);
      ref.current.rotation.set(0, rotY, waddleZ);
      ref.current.scale.set(
        cfg.scale * (2 - squash),
        cfg.scale * squash,
        cfg.scale * (2 - squash)
      );
      if (shadowRef.current) {
        shadowRef.current.position.set(x, 0.048, z);
        const s = Math.max(0.68, 1 - walkHop * 1.8);
        shadowRef.current.scale.setScalar(s);
      }
    }
  });

  return (
    <>
    {isWalker && (
      <group ref={shadowRef} position={[basePos[0], 0.048, basePos[2]]}>
        <Contact at={[0, 0, 0]} w={0.84} h={0.72} strength={0.62} />
      </group>
    )}
    <group
      ref={ref}
      position={basePos}
      rotation={[0, cfg.rotationY, 0]}
      scale={cfg.scale}
      onClick={(e) => {
        e.stopPropagation();
        bounceRef.current = 1.25;
        soundFX.playChime(index + 1);
        onShowToast(cfg.easterEgg);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Pillowy Beveled Plush Gift Cube */}
      <mesh geometry={boxGeo} position={[0, 0.21, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={cfg.boxColor}
          roughness={0.92}
          sheen={0.85}
          sheenRoughness={0.75}
          sheenColor={cfg.sheenColor}
          bumpMap={velourBump}
          bumpScale={0.015}
        />
      </mesh>
      {/* Satin Cross Ribbons */}
      <mesh position={[0, 0.21, 0]}>
        <boxGeometry args={[0.455, 0.425, 0.072]} />
        <meshPhysicalMaterial
          color={cfg.ribbonColor}
          roughness={0.42}
          metalness={0.18}
          sheen={0.7}
        />
      </mesh>
      <mesh position={[0, 0.21, 0]}>
        <boxGeometry args={[0.072, 0.425, 0.455]} />
        <meshPhysicalMaterial
          color={cfg.ribbonColor}
          roughness={0.42}
          metalness={0.18}
          sheen={0.7}
        />
      </mesh>
      <RoundedBox args={[.48,.084,.48]} radius={.021} smoothness={2} position={[0,.384,0]}>
        <Fabric color={cfg.boxColor} finish="rib" size={.5}/>
      </RoundedBox>
      {[0,Math.PI/2].map(a=><group key={a} rotation={[0,a,0]}>
        <RoundedBox args={[.073,.092,.486]} radius={.009} smoothness={1} position={[0,.385,0]}>
          <Fabric color={cfg.ribbonColor} finish="weave"/>
        </RoundedBox>
      </group>)}
      <group position={[0,.474,.062]} scale={1.84} rotation={[-.28,.12,.05]}>
        <Charm kind="bow" tint={cfg.ribbonColor}/>
      </group>
      <group position={[.15,.343,.249]} rotation={[0,0,-.28]} scale={.55}>
        <Charm kind="letter"/>
      </group>
      {/* Authentic Minimalist Jellycat Safety Eyes & Delicate Smile */}
      <group position={[0, 0.2, 0.232]}>
        <PropSafetyEye position={[-0.088, 0.018, 0]} radius={0.02} />
        <PropSafetyEye position={[0.088, 0.018, 0]} radius={0.02} />
        <PropStitchedSmile position={[0, -0.02, 0.004]} width={0.048} drop={0.02} thickness={0.0045} />
      </group>
    </group>
    </>
  );
}

/**
 * 5. Rounded Ribbed-Corduroy Wooden Felt Fence with Cozy Snow Post Caps
 */
function FeltWoodenFence() {
  const corduroyBump = useMemo(() => getDeepCorduroyBumpMap(), []);
  const cocoaCorduroyColor = useMemo(
    () => getCorduroyColorMap('#3A1E10', '#6E4229', '#9E694A', 2.4, 2),
    []
  );
  const segments: Array<{ pos: [number, number, number]; rotY: number }> = [
    { pos: [-3.85, 0.02, 0.2], rotY: Math.PI / 2 - 0.12 },
    { pos: [-3.65, 0.02, 1.35], rotY: Math.PI / 2 - 0.35 },
    { pos: [3.85, 0.02, -0.15], rotY: -Math.PI / 2 + 0.12 },
  ];

  return (
    <group>
      {segments.map((seg, sIdx) => (
        <group key={sIdx} position={seg.pos} rotation={[0, seg.rotY, 0]}>
          {[-0.42, -0.14, 0.14, 0.42].map((px, pIdx) => (
            <group key={pIdx} position={[px, 0, 0]}>
              <mesh position={[0, 0.23, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.36, 8, 12]} />
                <meshPhysicalMaterial
                  map={cocoaCorduroyColor}
                  bumpMap={corduroyBump}
                  bumpScale={0.048}
                  roughness={0.9}
                  sheen={0.55}
                  sheenColor="#C49A80"
                />
              </mesh>
              {/* Soft snow cap on every picket post */}
              <mesh position={[0, 0.46, 0]} scale={[1.15, 0.65, 1.15]}>
                <sphereGeometry args={[0.052, 10, 10]} />
                <meshPhysicalMaterial color="#FCF8F0" roughness={0.94} sheen={0.85} />
              </mesh>
            </group>
          ))}
          {[0.33, 0.15].map((ry, rIdx) => (
            <mesh key={rIdx} position={[0, ry, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <capsuleGeometry args={[0.032, 0.96, 6, 10]} />
              <meshPhysicalMaterial
                map={cocoaCorduroyColor}
                bumpMap={corduroyBump}
                bumpScale={0.042}
                roughness={0.9}
                sheen={0.5}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function SceneProps({
  isCardOpen,
  paused = false,
  mailboxChompSignal,
  onOpenWishModal,
  onShowToast,
}: ScenePropsConfig) {
  const giftLapRef = useRef(0);
  useFrame((_, dt) => {
    if (!isCardOpen) {
      giftLapRef.current = 0;
    } else if (!paused) {
      giftLapRef.current += Math.min(0.08, dt);
    }
  });

  const lampPositions: [number, number, number][] = [
    [-3.35, 0.02, 2.35],
    [-2.76, 0.02, -1.25],
    [2.76, 0.02, -1.25],
  ];

  return (
    <group>
      <NorthPoleMailbox
        isCardOpen={isCardOpen}
        chompSignal={mailboxChompSignal}
        onOpenWishModal={onOpenWishModal}
      />

      {lampPositions.map((pos, idx) => (
        <VintageStreetLamp
          key={idx}
          position={pos}
          index={idx}
          onShowToast={onShowToast}
        />
      ))}

      {GIFT_BOXES.map((cfg, idx) => (
        <BouncyGiftBox
          key={idx}
          cfg={cfg}
          index={idx}
          walkLapRef={giftLapRef}
          onShowToast={onShowToast}
        />
      ))}

      <FeltWoodenFence />
    </group>
  );
}
