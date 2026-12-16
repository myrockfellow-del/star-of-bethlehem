/// <reference types="vite/client" />
import { Halo, WinterLight } from "./WinterLight";
import { useMemo, useRef, type ReactNode } from 'react';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../../constants/palette';
import {

  getCardInteriorBackdropTexture,
  getRinkColorMap,
  getRinkRoughnessMap,
  getVelvetPaperBumpMap,
} from '../../utils/proceduralTextures';

interface PopUpCardBaseProps {
  onOpenCard?: () => void;
  openProgressRef: React.MutableRefObject<number>;
  children: ReactNode;
}

const CARD_WIDTH = 9.2;
const CARD_DEPTH = 6.6;
const CARD_THICKNESS = 0.14;
const HINGE_Z = -CARD_DEPTH / 2;

/** Builds a curved 3D paper-cut rolling winter hill strip for the layered storybook backdrop */
function createPaperHillGeometry(
  width: number,
  baseHeight: number,
  crestPoints: [number, number][],
  depth = 0.045
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, baseHeight);

  // Smooth rolling snow hill spline from right to left
  const splinePts = crestPoints.map(([nx, hy]) => new THREE.Vector2(nx * hw, hy));
  const curve = new THREE.SplineCurve(splinePts);
  const sampled = curve.getPoints(48);
  for (let i = sampled.length - 1; i >= 0; i--) {
    s.lineTo(sampled[i].x, sampled[i].y);
  }
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  return geo;
}

/** Crisp embossed 4-point champagne-gold foil star */
function createFoilStarGeometry(outerR = 0.13, innerR = 0.04): THREE.ExtrudeGeometry {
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
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Luxury Pop-Up Greeting Card:
 * - At openProgress = 0 (Closed): Stands straight-on, upright, facing the camera head-on
 *   like holding a royal velvet embossed Christmas greeting card in your hands!
 * - As openProgress -> 1: Smoothly lays flat onto the stage while the crimson velvet cover
 *   swings open to become the upright Midnight Starlit Storybook Arch backdrop with 3D
 *   layered paper-cut winter hills, revealing the frosted skating rink & popping up all 3D props!
 */
export function PopUpCardBase({ openProgressRef, children, onOpenCard }: PopUpCardBaseProps) {
  const cardRootRef = useRef<THREE.Group>(null);
  const topCoverHingeRef = useRef<THREE.Group>(null);
  const popUpStageRef = useRef<THREE.Group>(null);
  const archSnowRef = useRef<THREE.Group>(null);

  const velvetBump = useMemo(() => getVelvetPaperBumpMap(), []);
  const [coverMap, coverMetalMap, coverGlow] = useTexture([
    import.meta.env.BASE_URL + 'jolly/wishing-tree.png',
    import.meta.env.BASE_URL + 'jolly/foil.png',
    import.meta.env.BASE_URL + 'jolly/shine.png',
  ]);
  coverGlow.colorSpace = THREE.SRGBColorSpace;
  coverMap.colorSpace = THREE.SRGBColorSpace;
  coverMetalMap.colorSpace = THREE.NoColorSpace;
  const twinkle = useMemo(() => ({value:0}), []);
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);
  const interiorBackdropMap = useMemo(() => getCardInteriorBackdropTexture(), []);
  const rinkColorMap = useMemo(() => getRinkColorMap(), []);
  const rinkRoughness = useMemo(() => getRinkRoughnessMap(), []);

  // 3 layered 3D paper-cut winter hills across the lower arch backdrop
  const farHillGeo = useMemo(
    () =>
      createPaperHillGeometry(
        CARD_WIDTH - 2.1,
        1.25,
        [
          [-1.0, 1.35],
          [-0.62, 2.05],
          [-0.18, 1.55],
          [0.26, 2.12],
          [0.7, 1.68],
          [1.0, 1.35],
        ],
        0.04
      ),
    []
  );
  const midHillGeo = useMemo(
    () =>
      createPaperHillGeometry(
        CARD_WIDTH - 1.95,
        0.95,
        [
          [-1.0, 1.15],
          [-0.5, 1.48],
          [0.0, 1.02],
          [0.52, 1.52],
          [1.0, 1.1],
        ],
        0.048
      ),
    []
  );
  const nearHillGeo = useMemo(
    () =>
      createPaperHillGeometry(
        CARD_WIDTH - 1.82,
        0.62,
        [
          [-1.0, 0.78],
          [-0.42, 0.96],
          [0.08, 0.65],
          [0.58, 0.92],
          [1.0, 0.72],
        ],
        0.055
      ),
    []
  );
  const foilStarGeo = useMemo(() => createFoilStarGeometry(0.14, 0.042), []);
  const snowDriftGeo = useMemo(() => new THREE.SphereGeometry(1, 16, 14), []);
  const snowDriftMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        emissive: '#D4E8FF',
        emissiveIntensity: 0.12,
        roughness: 0.76,
        metalness: 0,
        sheen: 0.55,
        sheenColor: '#FFFFFF',
        sheenRoughness: 0.55,
      }),
    []
  );
  const coverStarPrimaryRayGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.055, 0.56, 4);
    g.translate(0, 0.28, 0);
    return g;
  }, []);
  const coverStarSecondaryRayGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.042, 0.37, 4);
    g.translate(0, 0.185, 0);
    return g;
  }, []);
  const coverStarSmileGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.042, 0, 0),
      new THREE.Vector3(0, -0.024, 0.004),
      new THREE.Vector3(0.042, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 14, 0.0065, 8, false);
  }, []);
  const coverStarGroupRef = useRef<THREE.Group>(null);

  const warmedFramesRef = useRef(0);
  useFrame(({ clock }) => {
    const p = THREE.MathUtils.clamp(openProgressRef.current, 0, 1);
    const t = clock.getElapsedTime();
    if (p < 0.85) twinkle.value = t;
    if (coverStarGroupRef.current) {
      const breathe = 1 + Math.sin(t * 2.2) * 0.045;
      coverStarGroupRef.current.scale.set(breathe, breathe, 0.14);
      coverStarGroupRef.current.rotation.z = Math.sin(t * 1.1) * 0.04;
    }

    // Smooth cubic ease for overall card transition
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

    // Two-stage organic pop-up book unfolding:
    // 1) Card lays gracefully from upright front-facing (PI/2) down flat (0) during first 60%
    const layRaw = THREE.MathUtils.clamp(p / 0.68, 0, 1);
    const layEase =
      layRaw < 0.5 ? 4 * layRaw * layRaw * layRaw : 1 - Math.pow(-2 * layRaw + 2, 3) / 2;

    // 2) Hinged cover opens gracefully from closed (+PI/2) to upright storybook backdrop (-0.10)
    const openRaw = THREE.MathUtils.clamp((p - 0.1) / 0.86, 0, 1);
    const openEase = 1 - Math.pow(1 - openRaw, 3);

    if (cardRootRef.current) {
      // Gentle dreamy hover strictly when closed; settles completely still once laid down
      const closedWeight = reduced.matches ? 0 : Math.pow(1 - ease, 2);
      const floatY = closedWeight * Math.sin(t * 1.4) * 0.09;
      const floatRotY = closedWeight * Math.sin(t * 0.7) * 0.045;

      // p = 0: PI/2 -> dead-straight upright front-facing card!
      // p = 1: 0    -> laid cleanly horizontal as the snowy pop-up stage!
      cardRootRef.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, layEase);
      cardRootRef.current.rotation.y = floatRotY;
      cardRootRef.current.position.y = THREE.MathUtils.lerp(0.15, 0, layEase) + floatY;
      cardRootRef.current.position.z = THREE.MathUtils.lerp(0.35, 0, layEase);
    }

    if (topCoverHingeRef.current) {
      topCoverHingeRef.current.rotation.x = THREE.MathUtils.lerp(
        Math.PI / 2,
        -0.1,
        openEase
      );
    }

    if (popUpStageRef.current) {
      const popRaw = THREE.MathUtils.clamp((p - 0.16) / 0.74, 0, 1);
      const popEase =
        popRaw === 0 ? 0.0001 : popRaw >= 1 ? 1 : 1 - Math.pow(1 - popRaw, 3);

      // Keep stage visible on initial 2 frames (at micro scale) so WebGL compiles all shaders
      // during the "Lighting the tree…" veil and opening never freezes!
      if (warmedFramesRef.current < 2) {
        warmedFramesRef.current += 1;
        popUpStageRef.current.visible = true;
      } else {
        popUpStageRef.current.visible = popRaw > 0.005;
      }
      popUpStageRef.current.scale.set(
        THREE.MathUtils.lerp(0.88, 1, popEase),
        Math.max(0.0001, popEase),
        THREE.MathUtils.lerp(0.88, 1, popEase)
      );
      if (archSnowRef.current) {
        archSnowRef.current.visible = popRaw > 0.02;
        archSnowRef.current.scale.set(1, Math.max(0.0001, popEase), Math.max(0.0001, popEase));
      }
    }
  });

  return (
    <group ref={cardRootRef}>
      {/* ===== BOTTOM STAGE PAGE (Horizontal floor when open) ===== */}
      <group position={[0, -CARD_THICKNESS / 2, 0]}>
        {/* Royal Velvet Red outer hardcover base */}
        <mesh receiveShadow castShadow>
          <boxGeometry args={[CARD_WIDTH, CARD_THICKNESS, CARD_DEPTH]} />
          <meshPhysicalMaterial
            color={PALETTE.velvetRed}
            roughness={0.86}
            sheen={0.6}
            sheenColor="#B83C46"
            bumpMap={velvetBump}
            bumpScale={0.015}
          />
        </mesh>

        {/* Gilt-edged champagne gold paper deck inlay */}
        <mesh position={[0, 0.012, 0]}>
          <boxGeometry args={[CARD_WIDTH - 0.14, CARD_THICKNESS * 0.72, CARD_DEPTH - 0.14]} />
          <meshStandardMaterial
            color={PALETTE.champagneFoil}
            metalness={0.78}
            roughness={0.28}
          />
        </mesh>

        {/* Thick Oatmeal Cream interior floor paper (roughness: 0.92 prevents Bloom overexposure) */}
        <mesh position={[0, CARD_THICKNESS / 2 + 0.006, 0]} receiveShadow>
          <boxGeometry args={[CARD_WIDTH - 0.34, 0.02, CARD_DEPTH - 0.34]} />
          <meshStandardMaterial
            color={PALETTE.oatmealPaper}
            roughness={0.92}
            metalness={0.0}
            bumpMap={velvetBump}
            bumpScale={0.008}
          />
        </mesh>

        {/* Champagne Gold Foil inner stitched trim border */}
        <mesh position={[0, CARD_THICKNESS / 2 + 0.018, -CARD_DEPTH / 2 + 0.24]}>
          <boxGeometry args={[CARD_WIDTH - 0.46, 0.006, 0.028]} />
          <meshStandardMaterial
            color={PALETTE.champagneFoil}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, CARD_THICKNESS / 2 + 0.018, CARD_DEPTH / 2 - 0.24]}>
          <boxGeometry args={[CARD_WIDTH - 0.46, 0.006, 0.028]} />
          <meshStandardMaterial
            color={PALETTE.champagneFoil}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[-CARD_WIDTH / 2 + 0.24, CARD_THICKNESS / 2 + 0.018, 0]}>
          <boxGeometry args={[0.028, 0.006, CARD_DEPTH - 0.46]} />
          <meshStandardMaterial
            color={PALETTE.champagneFoil}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[CARD_WIDTH / 2 - 0.24, CARD_THICKNESS / 2 + 0.018, 0]}>
          <boxGeometry args={[0.028, 0.006, CARD_DEPTH - 0.46]} />
          <meshStandardMaterial
            color={PALETTE.champagneFoil}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* Soft oval snow-blanket felt mound neatly contained inside the 9.2 x 6.6 card deck */}
        <mesh position={[0, CARD_THICKNESS / 2 + 0.022, 0.05]} scale={[1.28, 1, 0.94]} receiveShadow>
          <cylinderGeometry args={[3.02, 3.16, 0.04, 56]} />
          <meshStandardMaterial
            color="#e2efff"
            bumpMap={velvetBump} bumpScale={.003}
            roughness={0.89}
            metalness={0}
          />
        </mesh>

        {/* Central Frosted Ice Skating Rink (The Rink - frosty ice sheen + cozy snow-stone curb + gold inlay!) */}
        <group position={[0, CARD_THICKNESS / 2 + 0.042, 0.25]}>
          {/* Rounded cozy oatmeal-stone border */}
          <mesh receiveShadow>
            <cylinderGeometry args={[2.72, 2.84, 0.048, 60]} />
            <meshStandardMaterial
              color="#deebfa"
              roughness={0.9}
              bumpMap={velvetBump}
              bumpScale={0.01}
            />
          </mesh>
          {/* Delicate champagne-gold rink curb inlay ring */}
          <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.57, 2.63, 60]} />
            <meshStandardMaterial
              color={PALETTE.champagneFoil}
              metalness={0.78}
              roughness={0.28}
            />
          </mesh>
          {/* Dreamy frosted ice surface with radial gradient & skate blade swirls */}
          <mesh position={[0, 0.027, 0]} receiveShadow>
            <cylinderGeometry args={[2.56, 2.58, 0.018, 60]} />
            <meshPhysicalMaterial
              map={rinkColorMap} color="#a6ccf6"
              roughness={0.22}
              roughnessMap={rinkRoughness}
              metalness={0.04}
              clearcoat={0.78}
              clearcoatRoughness={0.14}
              reflectivity={0.68}
            />
          </mesh>
        </group>
      </group>

      {/* ===== REAR SPINE / CREASE RIBBON ===== */}
      <mesh position={[0, 0, HINGE_Z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.088, 0.088, CARD_WIDTH + 0.02, 18]} />
        <meshPhysicalMaterial
          color={PALETTE.velvetRed}
          roughness={0.82}
          sheen={0.55}
          sheenColor="#B83C46"
          bumpMap={velvetBump}
          bumpScale={0.012}
        />
      </mesh>

      {/* ===== HINGED FRONT COVER / UPRIGHT STORYBOOK BACKDROP WALL ===== */}
      <group ref={topCoverHingeRef} position={[0, 0.02, HINGE_Z]}>
        <group position={[0, CARD_DEPTH / 2, 0]}>
          {/* Main Velvet Red Cover Board */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[CARD_WIDTH, CARD_DEPTH, CARD_THICKNESS]} />
            <meshPhysicalMaterial
              color={PALETTE.velvetRed}
              roughness={0.84}
              sheen={0.62}
              sheenColor="#B83C46"
              bumpMap={velvetBump}
              bumpScale={0.015}
            />
          </mesh>

          {/* Embossed Champagne Gold Foil Front Cover Art:
              rotation=[Math.PI, 0, 0] ensures that when folded closed (hinge +90deg) and
              held upright (cardRoot +90deg), the cover faces STRAIGHT AT THE CAMERA, right-side up! */}
          <mesh
            onClick={event=>{
              if(openProgressRef.current < .1 && event.delta < 6){
                event.stopPropagation();
                onOpenCard?.();
              }
            }}
            position={[0, 0, -CARD_THICKNESS / 2 - 0.008]}
            rotation={[Math.PI, 0, 0]}
          >
            <planeGeometry args={[CARD_WIDTH - 0.16, CARD_DEPTH - 0.16]} />
            <meshPhysicalMaterial
              onBeforeCompile={shader => {
                shader.uniforms.uSparkTime = twinkle;
                // Sample blank velvet below the legacy subtitle on every artwork layer.
                shader.fragmentShader = 'uniform float uSparkTime;\n' + shader.fragmentShader
                  .replace('#include <map_fragment>', `
                    vec2 originalUV = vMapUv;
                    vec2 artUV = originalUV;
                    // Sample blank velvet below the legacy subtitle and mask old flat printed treetop star
                    if (abs(artUV.x - 0.5) < 0.088 && abs(artUV.y - 0.161) < 0.03) {
                      artUV.y = 0.12;
                    }
                    if (abs(artUV.x - 0.5) < 0.068 && artUV.y > 0.818 && artUV.y < 0.938) {
                      artUV = vec2(0.2, 0.12);
                    }
                    #define vMapUv artUV
                    #define vMetalnessMapUv artUV
                    #define vEmissiveMapUv artUV
                    #include <map_fragment>
                  `)
                  .replace('#include <emissivemap_fragment>', `
                    #include <emissivemap_fragment>
                    // Three lower gold foil stars: gentle staggered slow breathing & warm golden halo glow
                    vec2 relStar = originalUV - vec2(.5, .161);
                    float starIdx = relStar.x < -.022 ? 0.0 : (relStar.x > .022 ? 2.0 : 1.0);
                    vec2 uvStar = abs(relStar);
                    float sideStar = step(.022, uvStar.x);
                    uvStar.x = abs(uvStar.x - sideStar * .044) * 1.42;
                    float dStar = sqrt(uvStar.x) + sqrt(uvStar.y);
                    float stamp = 1.0 - smoothstep(.134, .154, dStar + sideStar * .04);
                    float starHalo = (1.0 - smoothstep(.05, .28, dStar + sideStar * .04)) * 0.45;
                    float starWave = 0.5 + 0.5 * sin(uSparkTime * 1.55 + starIdx * 2.05);
                    float starGlow = 0.85 + 1.45 * (starWave * starWave);
                    totalEmissiveRadiance += (stamp + starHalo) * vec3(1.5, .96, .28) * starGlow;

                    // Cover Christmas tree colorful jewel bulbs: silky organic multi-wave twinkle + warm bloom
                    float down = 0.82 - artUV.y;
                    if (down > 0.0 && down < 0.455 && abs(artUV.x - 0.5) < 0.025 + 0.315 * down) {
                      float b1 = 0.5 + 0.5 * sin(uSparkTime * 2.4 + artUV.x * 58.0 + artUV.y * 42.0);
                      float b2 = 0.5 + 0.5 * sin(uSparkTime * 3.1 - artUV.x * 74.0 + artUV.y * 55.0 + 1.9);
                      float b3 = 0.5 + 0.5 * sin(uSparkTime * 1.8 + (artUV.x + artUV.y) * 34.0 + 3.7);
                      float twinkleMix = 0.45 * pow(b1, 2.2) + 0.35 * pow(b2, 2.6) + 0.2 * pow(b3, 1.8);
                      totalEmissiveRadiance *= 1.12 + 1.65 * twinkleMix;
                    } else if (artUV.y > 0.34 && artUV.y < 0.92) {
                      // Soft ambient shimmer for surrounding gold cover stars
                      float bgTwinkle = 0.5 + 0.5 * sin(uSparkTime * 1.4 + artUV.x * 26.0 - artUV.y * 19.0);
                      totalEmissiveRadiance *= 0.94 + 0.55 * bgTwinkle;
                    }
                  `);
              }}
              map={coverMap}
              metalnessMap={coverMetalMap}
              emissive="#FFFFFF"
              emissiveMap={coverGlow}
              emissiveIntensity={1.12}
              metalness={0.64}
              roughness={0.54}
              sheen={0.5}
              sheenColor="#C44852"
              bumpMap={velvetBump}
              bumpScale={0.01}
            />
          </mesh>

          {/* Planarized Jellycat Star of Bethlehem Cover Emblem (matches the 3D tree-topper Star!) */}
          <group
            position={[0, 0, -CARD_THICKNESS / 2 - 0.022]}
            rotation={[Math.PI, 0, 0]}
          >
            <group ref={coverStarGroupRef} position={[0, 2.3, 0.02]} scale={[1, 1, 0.14]}>
              {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang, i) => (
                <mesh key={`p${i}`} geometry={coverStarPrimaryRayGeo} rotation={[0, 0, ang]}>
                  <meshStandardMaterial
                    color="#FFFDF2"
                    emissive="#FFF2BE"
                    emissiveIntensity={1.85}
                    roughness={0.18}
                    metalness={0.28}
                    toneMapped={false}
                  />
                </mesh>
              ))}
              {[Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4, -Math.PI / 4].map((ang, i) => (
                <mesh key={`s${i}`} geometry={coverStarSecondaryRayGeo} rotation={[0, 0, ang]}>
                  <meshStandardMaterial
                    color="#FFEFA8"
                    emissive={PALETTE.bethlehemGold}
                    emissiveIntensity={1.4}
                    roughness={0.2}
                    metalness={0.32}
                    toneMapped={false}
                  />
                </mesh>
              ))}
              {/* Soft Round Jellycat Plush-Gold Face Medallion */}
              <mesh position={[0, 0, 0.02]}>
                <sphereGeometry args={[0.17, 26, 20]} />
                <meshStandardMaterial
                  color="#FFF1B8"
                  emissive="#FFD46B"
                  emissiveIntensity={0.68}
                  roughness={0.68}
                />
              </mesh>
              {/* Glossy Black Safety Bead Eyes + Catchlights */}
              {[-0.056, 0.056].map((ex, i) => (
                <group key={`e${i}`} position={[ex, 0.018, 0.185]}>
                  <mesh>
                    <sphereGeometry args={[0.02, 14, 12]} />
                    <meshPhysicalMaterial
                      color="#100D14"
                      roughness={0.04}
                      clearcoat={1}
                      clearcoatRoughness={0.02}
                    />
                  </mesh>
                  <mesh position={[-0.006, 0.007, 0.017]}>
                    <sphereGeometry args={[0.0055, 8, 8]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                </group>
              ))}
              {/* Rosy Cheeks */}
              {[-0.088, 0.088].map((cx, i) => (
                <mesh key={`c${i}`} position={[cx, -0.012, 0.168]} scale={[1.3, 0.8, 0.4]}>
                  <sphereGeometry args={[0.022, 12, 10]} />
                  <meshBasicMaterial color="#F2949C" transparent opacity={0.76} />
                </mesh>
              ))}
              {/* Sweet Stitched Smile */}
              <mesh geometry={coverStarSmileGeo} position={[0, -0.02, 0.186]}>
                <meshStandardMaterial color="#181412" roughness={0.85} />
              </mesh>
            </group>
            {/* Warm Golden Halo matching the 3D Star of Bethlehem lighting */}
            <Halo at={[0, 2.3, 0.01]} size={1.85} tint="#ffc255" power={0.38} />
          </group>

          {/* Luxury Illustrated Interior Backdrop: Oatmeal Linen Frame + Midnight Starlit Arch */}
          <mesh position={[0, 0, CARD_THICKNESS / 2 + 0.008]} receiveShadow>
            <planeGeometry args={[CARD_WIDTH - 0.3, CARD_DEPTH - 0.3]} />
            <meshStandardMaterial
              map={interiorBackdropMap} emissiveMap={interiorBackdropMap} emissive="#b9d7ff" emissiveIntensity={.24}
              roughness={0.9}
              metalness={0.05}
              bumpMap={velvetBump}
              bumpScale={0.006}
            />
          </mesh>

          {/* 3 Layered 3D Paper-Cut Rolling Winter Hills stepping forward inside the storybook arch! */}
          <mesh
            geometry={farHillGeo}
            position={[0, -CARD_DEPTH / 2 + 0.48, CARD_THICKNESS / 2 + 0.022]}
            receiveShadow
          >
            <meshStandardMaterial color="#546da0" roughness={0.9} />
          </mesh>
          <mesh
            geometry={midHillGeo}
            position={[0, -CARD_DEPTH / 2 + 0.45, CARD_THICKNESS / 2 + 0.075]}
            receiveShadow
          >
            <meshStandardMaterial color="#8395B5" roughness={0.9} />
          </mesh>
          <mesh
            geometry={nearHillGeo}
            position={[0, -CARD_DEPTH / 2 + 0.42, CARD_THICKNESS / 2 + 0.13]}
            receiveShadow
          >
            <meshStandardMaterial color="#E6DDD0" roughness={0.92} />
          </mesh>

          {/* Embossed 3D Champagne-Gold 4-Point Foil Stars adorning the upper starlit arch */}
          {[
            [-2.55, 1.95, 1.0],
            [-1.55, 2.38, 0.78],
            [1.6, 2.35, 0.85],
            [2.6, 1.88, 1.05],
            [-2.85, 0.85, 0.72],
            [2.85, 0.85, 0.72],
          ].map(([sx, sy, sc], idx) => (
            <mesh
              key={idx}
              geometry={foilStarGeo}
              position={[sx, sy, CARD_THICKNESS / 2 + 0.024]}
              scale={sc}
            >
              <meshStandardMaterial
                color={PALETTE.champagneFoil}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
          ))}

          {/* Cozy, plump 3D Snow Drifts piled across the top crimson edge of the opened card wall */}
          <group ref={archSnowRef} visible={false} position={[0, CARD_DEPTH / 2 + 0.02, 0.05]}>
            {[
              // Main sculpted snow pillows crowning the top rim
              { p: [-4.22, 0.08, 0.04], s: [0.68, 0.26, 0.24] },
              { p: [-3.42, 0.14, 0.05], s: [0.96, 0.36, 0.27] },
              { p: [-2.35, 0.11, 0.05], s: [0.92, 0.28, 0.25] },
              { p: [-1.32, 0.07, 0.04], s: [0.78, 0.22, 0.22] },
              { p: [-0.25, 0.09, 0.04], s: [0.88, 0.25, 0.23] },
              { p: [0.82, 0.08, 0.04], s: [0.82, 0.23, 0.22] },
              { p: [1.85, 0.12, 0.05], s: [0.94, 0.31, 0.26] },
              { p: [2.95, 0.15, 0.05], s: [1.02, 0.38, 0.28] },
              { p: [3.95, 0.1, 0.04], s: [0.84, 0.28, 0.25] },
              { p: [4.42, 0.04, 0.04], s: [0.42, 0.2, 0.22] },
              // Soft overhanging snow tongues draping slightly down the upper crimson border
              { p: [-4.15, -0.06, 0.1], s: [0.48, 0.22, 0.16] },
              { p: [-3.15, -0.04, 0.11], s: [0.56, 0.2, 0.15] },
              { p: [2.75, -0.05, 0.11], s: [0.6, 0.22, 0.16] },
              { p: [4.05, -0.07, 0.1], s: [0.5, 0.24, 0.16] },
            ].map((m, idx) => (
              <mesh
                key={`arch-snow-${idx}`}
                geometry={snowDriftGeo}
                material={snowDriftMat}
                position={m.p as [number, number, number]}
                scale={m.s as [number, number, number]}
                receiveShadow
              />
            ))}
          </group>
        </group>
      </group>

      {/* ===== POP-UP 3D STAGE CONTENTS ===== */}
      <group ref={popUpStageRef} position={[0, 0.03, 0]}>
        <pointLight position={[0, 3.5, -1.75]} color="#83c6ff" intensity={6.2} distance={5.6} />
        <pointLight position={[-2.5,1.15,1.19]} color="#ffd6ae" intensity={1.44} distance={2.28}/>
        <WinterLight/>

        {/* Plump 3D Snow Drifts hugging the rear crease & draping over the front crimson rim */}
        <group position={[0, -0.02, 0]}>
          {[
            // Lush rear-left & rear-right corner snowbanks nestled against the card crease
            { p: [-3.95, 0.18, -2.78], s: [1.15, 0.44, 0.72] },
            { p: [-2.85, 0.14, -2.92], s: [1.18, 0.34, 0.56] },
            { p: [2.88, 0.14, -2.9], s: [1.18, 0.34, 0.56] },
            { p: [3.96, 0.18, -2.76], s: [1.15, 0.44, 0.72] },
            // Soft snow pillows draping right along the dark crimson front card edge (high contrast!)
            { p: [-4.12, 0.09, 3.06], s: [0.82, 0.25, 0.42] },
            { p: [-3.28, 0.07, 3.16], s: [0.76, 0.2, 0.34] },
            { p: [-2.38, 0.05, 3.22], s: [0.64, 0.15, 0.28] },
            { p: [-1.18, 0.05, 3.22], s: [0.68, 0.14, 0.26] },
            { p: [1.32, 0.05, 3.22], s: [0.72, 0.15, 0.27] },
            { p: [2.52, 0.06, 3.18], s: [0.68, 0.18, 0.32] },
            { p: [3.38, 0.08, 3.14], s: [0.78, 0.22, 0.36] },
            { p: [4.16, 0.1, 3.04], s: [0.8, 0.26, 0.42] },
            // Soft side-edge snow cuffs along the far left/right crimson margins
            { p: [-4.38, 0.09, -0.45], s: [0.36, 0.22, 0.88] },
            { p: [4.38, 0.09, -0.55], s: [0.36, 0.22, 0.86] },
          ].map((m, idx) => (
            <mesh
              key={`floor-snow-${idx}`}
              geometry={snowDriftGeo}
              material={snowDriftMat}
              position={m.p as [number, number, number]}
              scale={m.s as [number, number, number]}
              receiveShadow
            />
          ))}
        </group>

        {children}
      </group>
    </group>
  );
}
