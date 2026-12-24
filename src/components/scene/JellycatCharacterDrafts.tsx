import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getVelourPlushBumpMap } from '../../utils/proceduralTextures';
import { soundFX } from '../../utils/soundEffects';
import { FUR_PRESETS, PlushFurMesh, type PlushFurPreset } from './PlushFurMesh';

export interface DraftCharacterProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  waveSignal?: number;
  onShowToast?: (msg: string) => void;
  showSideGift?: boolean;
}

const SANTA_URL = `${import.meta.env.BASE_URL}models/jolly/Santa.glb`;
const REINDEER_URL = `${import.meta.env.BASE_URL}models/jolly/Reindeer.glb`;
const SNOWMAN_URL = `${import.meta.env.BASE_URL}models/jolly/Snowman.glb`;

interface ExtractedFurEntry {
  key: string;
  geometry: THREE.BufferGeometry;
  preset: PlushFurPreset;
}

/**
 * Helper to clone a GLTF scene safely (including geometries & materials) so each
 * mounted character instance (studio vs main card) owns independent mutable state.
 */
function cloneGltfScene(source: THREE.Group): THREE.Group {
  const clone = source.clone(true);
  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry = obj.geometry.clone();
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return clone;
}

/**
 * Creates a pivot group positioned at `pivotPos` inside `root` and reparents all
 * matching meshes using `attach()` so their world transforms remain unchanged.
 */
function attachNodesToPivot(
  root: THREE.Group,
  pivotPos: [number, number, number],
  predicate: (name: string) => boolean
): THREE.Group {
  root.updateMatrixWorld(true);
  const pivot = new THREE.Group();
  pivot.position.set(...pivotPos);
  root.add(pivot);
  pivot.updateMatrixWorld(true);

  const matches: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if (obj !== pivot && obj instanceof THREE.Mesh && predicate(obj.name)) {
      matches.push(obj);
    }
  });
  for (const m of matches) {
    pivot.attach(m);
  }
  return pivot;
}

/**
 * Extracts geometries of meshes matching `resolvePreset(meshName)` so they can be
 * rendered via PlushFurMesh in the exact same parent/pivot group, while hiding the
 * underlying flat GLB mesh.
 */
function extractFurOverlays(
  container: THREE.Object3D,
  resolvePreset: (name: string) => PlushFurPreset | null
): ExtractedFurEntry[] {
  const entries: ExtractedFurEntry[] = [];
  container.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const preset = resolvePreset(obj.name);
    if (!preset) return;
    // Clone geometry with mesh's local matrix baked relative to its immediate parent pivot
    const geo = obj.geometry.clone();
    obj.updateMatrix();
    if (!obj.matrix.equals(new THREE.Matrix4())) {
      geo.applyMatrix4(obj.matrix);
    }
    geo.computeVertexNormals();
    entries.push({ key: obj.name, geometry: geo, preset });
    obj.visible = false;
  });
  return entries;
}

/* ============================================================================
 * 1. Jolly 圓胖 Santa (GLB + PlushFurMesh + Shoulder/Pom-Pom Pivots)
 * Source: public/models/jolly/Santa.glb (origin at seat y=0, legs dangle to y=-0.455)
 * ============================================================================ */
export function SphericalMochiSanta({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  waveSignal = 0,
  onShowToast,
}: DraftCharacterProps) {
  const { scene: sourceScene } = useGLTF(SANTA_URL);
  const rootRef = useRef<THREE.Group>(null);
  const armRPivotRef = useRef<THREE.Group>(null);
  const pomPivotRef = useRef<THREE.Group>(null);
  const waveEnergyRef = useRef(0);
  const lastSignalRef = useRef(waveSignal);

  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);

  useEffect(() => {
    if (waveSignal !== lastSignalRef.current) {
      lastSignalRef.current = waveSignal;
      waveEnergyRef.current = 1.8;
    }
  }, [waveSignal]);

  const {
    clonedScene,
    torsoFurs,
    armRFurs,
    pomFurs,
    armRPivotObj,
    pomPivotObj,
  } = useMemo(() => {
    const cloned = cloneGltfScene(sourceScene);

    // Style non-fur meshes strictly per docs/jolly/MATERIAL_SPEC.md
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const n = obj.name;

      if (n.includes('_Bead')) {
        // Glossy obsidian beady eyes (#100B16) with soft crisp reflection, NO fur shell
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#100B16',
          roughness: 0.04,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.025,
          envMapIntensity: 2.0,
        });
        obj.renderOrder = 4;
      } else if (n.includes('_Foil')) {
        // Champagne gold buckle (#E8BE54), NO fur shell
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#E8BE54',
          metalness: 0.85,
          roughness: 0.24,
          clearcoat: 0.35,
        });
        obj.renderOrder = 3;
      } else if (n.includes('241720')) {
        // Matte dark suede belt
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#241720',
          roughness: 0.9,
          sheen: 0.45,
          sheenColor: '#523C4A',
          bumpMap: velourBump,
          bumpScale: 0.012,
        });
      } else if (n.includes('ffc8a6')) {
        // Silky soft matte peach face (no coarse shell pores on skin; subtle warm bounce prevents dark hat shadow)
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#F9CEA9',
          emissive: '#F5C49E',
          emissiveIntensity: 0.15,
          roughness: 0.9,
          sheen: 0.85,
          sheenRoughness: 0.76,
          sheenColor: '#FFF3E8',
          bumpMap: velourBump,
          bumpScale: 0.005,
        });
      } else if (n.includes('f5c4a1')) {
        // Soft warm peach-rosy button nose
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#F3BF9C',
          emissive: '#EEB58E',
          emissiveIntensity: 0.13,
          roughness: 0.88,
          sheen: 0.85,
          sheenRoughness: 0.74,
          sheenColor: '#FFEAD9',
          bumpMap: velourBump,
          bumpScale: 0.006,
        });
      }
    });

    // Attach right arm & hat pom-pom to dedicated pivot groups via attach()
    const armRPivot = attachNodesToPivot(cloned, [-0.52, 1.07, 0.02], (n) =>
      n.startsWith('Santa_ArmR_')
    );
    const pomPivot = attachNodesToPivot(cloned, [-0.55, 1.62, 0.15], (n) =>
      n.startsWith('Santa_Pom_')
    );

    const resolveSantaFur = (name: string): PlushFurPreset | null => {
      if (name.startsWith('Santa_Beard_')) return FUR_PRESETS.jollySantaBeard;
      if (name.includes('fffaef')) return FUR_PRESETS.jollyCreamSherpa;
      if (name.includes('9e0821')) return FUR_PRESETS.jollySantaCoat;
      if (name.includes('0c3029')) return FUR_PRESETS.jollySantaPants;
      if (name.includes('352c31')) return FUR_PRESETS.jollyCharcoalPlush;
      return null;
    };

    const aRFurs = extractFurOverlays(armRPivot, resolveSantaFur);
    const pFurs = extractFurOverlays(pomPivot, resolveSantaFur);

    // Extract torso & left arm fur overlays directly on root (excluding already-moved pivots)
    const tFurs: ExtractedFurEntry[] = [];
    for (const child of cloned.children) {
      if (child === armRPivot || child === pomPivot) continue;
      tFurs.push(...extractFurOverlays(child, resolveSantaFur));
    }

    return {
      clonedScene: cloned,
      torsoFurs: tFurs,
      armRFurs: aRFurs,
      pomFurs: pFurs,
      armRPivotObj: armRPivot,
      pomPivotObj: pomPivot,
    };
  }, [sourceScene, velourBump]);

  useEffect(() => {
    return () => {
      for (const f of [...torsoFurs, ...armRFurs, ...pomFurs]) {
        f.geometry.dispose();
      }
    };
  }, [torsoFurs, armRFurs, pomFurs]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    if (waveEnergyRef.current > 0) {
      waveEnergyRef.current = Math.max(0, waveEnergyRef.current - dt * 0.72);
    }
    const excited = Math.min(1, waveEnergyRef.current);

    if (rootRef.current) {
      rootRef.current.position.y =
        position[1] + Math.abs(Math.sin(t * 7.2)) * 0.045 * excited;
      rootRef.current.rotation.z =
        rotation[2] + Math.sin(t * 1.8) * 0.018 + Math.sin(t * 8) * 0.025 * excited;
    }

    // Wave Santa's right arm (character's right = -X side; rotating -Z lifts arm outward/up!)
    const armWaveZ = -excited * (1.05 + Math.sin(t * 14) * 0.3);
    armRPivotObj.rotation.z = armWaveZ;
    if (armRPivotRef.current) {
      armRPivotRef.current.rotation.z = armWaveZ;
    }

    // Hat pom-pom gentle idle bob + joyful bounce when waving
    const pomSwingZ = Math.sin(t * 2.3) * 0.045 + Math.sin(t * 11) * 0.14 * excited;
    const pomSwingX = Math.cos(t * 2.0) * 0.03 + Math.cos(t * 9) * 0.08 * excited;
    pomPivotObj.rotation.set(pomSwingX, 0, pomSwingZ);
    if (pomPivotRef.current) {
      pomPivotRef.current.rotation.set(pomSwingX, 0, pomSwingZ);
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        waveEnergyRef.current = 1.7;
        soundFX.playHappyJingle();
        onShowToast?.('🎅 Jolly Santa 開心地揮揮右手，帽球也跟著輕輕晃動！');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Non-fur GLB meshes (eyes, gold buckle, belt, silky peach face/nose) + pivots */}
      <primitive object={clonedScene} />

      {/* Torso / Coat / Beard / Brim / Pants / Left Arm hazy plush overlays */}
      {torsoFurs.map((f) => (
        <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
      ))}

      {/* Right Arm plush overlay synced to shoulder pivot [-0.52, 1.07, 0.02] */}
      <group ref={armRPivotRef} position={[-0.52, 1.07, 0.02]}>
        {armRFurs.map((f) => (
          <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
        ))}
      </group>

      {/* Hat Pom-Pom plush overlay synced to hat-tip pivot [-0.55, 1.62, 0.15] */}
      <group ref={pomPivotRef} position={[-0.55, 1.62, 0.15]}>
        {pomFurs.map((f) => (
          <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
        ))}
      </group>
    </group>
  );
}

/* ============================================================================
 * 2. Jolly 圓胖麋鹿 (GLB + PlushFurMesh + Antler/Boot Pivots + Glowing Red Nose)
 * Source: public/models/jolly/Reindeer.glb (origin at seat y=0, legs dangle to y=-0.455)
 * ============================================================================ */
export function ShaggyDangleReindeer({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onShowToast,
}: DraftCharacterProps) {
  const { scene: sourceScene } = useGLTF(REINDEER_URL);
  const antlersPivotRef = useRef<THREE.Group>(null);
  const bootLPivotRef = useRef<THREE.Group>(null);
  const bootRPivotRef = useRef<THREE.Group>(null);
  const noseMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const bounceEnergyRef = useRef(0);
  const [noseBright, setNoseBright] = useState(false);

  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);

  const {
    clonedScene,
    torsoFurs,
    antlerFurs,
    bootLFurs,
    bootRFurs,
    antlersPivotObj,
    bootLPivotObj,
    bootRPivotObj,
    redNoseMat,
  } = useMemo(() => {
    const cloned = cloneGltfScene(sourceScene);
    let foundNoseMat: THREE.MeshPhysicalMaterial | null = null;

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const n = obj.name;

      if (n.includes('_Bead')) {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#100B16',
          roughness: 0.04,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.025,
          envMapIntensity: 2.0,
        });
        obj.renderOrder = 4;
      } else if (n.includes('_Thread')) {
        // Smile thread stays dark matte charcoal, NEVER glows!
        obj.material = new THREE.MeshStandardMaterial({
          color: '#161118',
          roughness: 0.9,
          metalness: 0,
        });
        obj.renderOrder = 4;
      } else if (n.includes('d31330')) {
        // ONLY Reindeer_Nose_Cashmere d31330 gets gentle localized red glow!
        const mat = new THREE.MeshPhysicalMaterial({
          color: '#D31330',
          emissive: '#FF2244',
          emissiveIntensity: 0.28,
          roughness: 0.78,
          sheen: 0.85,
          sheenColor: '#FF98A8',
          bumpMap: velourBump,
          bumpScale: 0.012,
          toneMapped: false,
        });
        obj.material = mat;
        obj.renderOrder = 3;
        foundNoseMat = mat;
      }
    });

    const antlersPivot = attachNodesToPivot(cloned, [0.08, 1.72, 0.33], (n) =>
      n.startsWith('Reindeer_Antlers_')
    );
    const bootLPivot = attachNodesToPivot(cloned, [0.32, 0.22, 0.3], (n) =>
      n.startsWith('Reindeer_BootL_')
    );
    const bootRPivot = attachNodesToPivot(cloned, [-0.32, 0.25, 0.3], (n) =>
      n.startsWith('Reindeer_BootR_')
    );

    const resolveReindeerFur = (name: string): PlushFurPreset | null => {
      if (name.includes('_Bead') || name.includes('_Thread') || name.includes('d31330')) {
        return null;
      }
      if (name.includes('cca27c')) return FUR_PRESETS.jollyReindeerBody;
      if (name.includes('c49f80')) return FUR_PRESETS.jollyReindeerAntler;
      if (name.includes('19151e')) return FUR_PRESETS.jollyReindeerHoof;
      return null;
    };

    const aFurs = extractFurOverlays(antlersPivot, resolveReindeerFur);
    const bLFurs = extractFurOverlays(bootLPivot, resolveReindeerFur);
    const bRFurs = extractFurOverlays(bootRPivot, resolveReindeerFur);

    const tFurs: ExtractedFurEntry[] = [];
    for (const child of cloned.children) {
      if (child === antlersPivot || child === bootLPivot || child === bootRPivot) continue;
      tFurs.push(...extractFurOverlays(child, resolveReindeerFur));
    }

    return {
      clonedScene: cloned,
      torsoFurs: tFurs,
      antlerFurs: aFurs,
      bootLFurs: bLFurs,
      bootRFurs: bRFurs,
      antlersPivotObj: antlersPivot,
      bootLPivotObj: bootLPivot,
      bootRPivotObj: bootRPivot,
      redNoseMat: foundNoseMat,
    };
  }, [sourceScene, velourBump]);

  useEffect(() => {
    noseMatRef.current = redNoseMat;
  }, [redNoseMat]);

  useEffect(() => {
    return () => {
      for (const f of [...torsoFurs, ...antlerFurs, ...bootLFurs, ...bootRFurs]) {
        f.geometry.dispose();
      }
    };
  }, [torsoFurs, antlerFurs, bootLFurs, bootRFurs]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    if (bounceEnergyRef.current > 0) {
      bounceEnergyRef.current = Math.max(0, bounceEnergyRef.current - dt * 1.05);
    }
    const b = bounceEnergyRef.current;

    const antlerZ = Math.sin(t * 1.9) * 0.022 + Math.sin(t * 20) * 0.14 * b;
    antlersPivotObj.rotation.z = antlerZ;
    if (antlersPivotRef.current) antlersPivotRef.current.rotation.z = antlerZ;

    const legLX = Math.sin(t * 2.1) * 0.045 + Math.sin(t * 13) * 0.14 * b;
    const legRX = Math.sin(t * 2.1 + Math.PI) * 0.045 + Math.sin(t * 13 + Math.PI) * 0.14 * b;
    bootLPivotObj.rotation.x = legLX;
    bootRPivotObj.rotation.x = legRX;
    if (bootLPivotRef.current) bootLPivotRef.current.rotation.x = legLX;
    if (bootRPivotRef.current) bootRPivotRef.current.rotation.x = legRX;

    if (noseMatRef.current) {
      const targetIntensity = noseBright ? 1.55 : 0.28 + Math.sin(t * 2.6) * 0.09;
      noseMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        noseMatRef.current.emissiveIntensity,
        targetIntensity,
        Math.min(1, dt * 6)
      );
    }
  });

  const handleClick = () => {
    bounceEnergyRef.current = 1.4;
    setNoseBright(true);
    soundFX.playDing();
    onShowToast?.('🦌 叮！圓胖小麋鹿的紅鼻子發亮了，鹿角與小短腿開心地輕擺～');
    window.setTimeout(() => setNoseBright(false), 1600);
  };

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        handleClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <primitive object={clonedScene} />

      {torsoFurs.map((f) => (
        <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
      ))}

      <group ref={antlersPivotRef} position={[0.08, 1.72, 0.33]}>
        {antlerFurs.map((f) => (
          <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
        ))}
      </group>

      <group ref={bootLPivotRef} position={[0.32, 0.22, 0.3]}>
        {bootLFurs.map((f) => (
          <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
        ))}
      </group>

      <group ref={bootRPivotRef} position={[-0.32, 0.25, 0.3]}>
        {bootRFurs.map((f) => (
          <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
        ))}
      </group>
    </group>
  );
}

/* ============================================================================
 * 3. Jolly 極簡黑領結胖雪人 (GLB + PlushFurMesh + Roly-Poly Sway & Click Spin)
 * Source: public/models/jolly/Snowman.glb (origin at bottom y=0)
 * ============================================================================ */
export function MinimalistBowtieSnowman({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onShowToast,
}: DraftCharacterProps) {
  const { scene: sourceScene } = useGLTF(SNOWMAN_URL);
  const bodyRef = useRef<THREE.Group>(null);
  const spinEnergyRef = useRef(0);

  const velourBump = useMemo(() => getVelourPlushBumpMap(), []);

  const { clonedScene, bodyFurs } = useMemo(() => {
    const cloned = cloneGltfScene(sourceScene);

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const n = obj.name;

      if (n.includes('_Bead')) {
        // Glossy safety eyes & black satin bow tie (NO fur shell!)
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#100B16',
          roughness: 0.08,
          metalness: 0.06,
          clearcoat: 0.92,
          clearcoatRoughness: 0.05,
          sheen: 0.5,
          sheenColor: '#4E4658',
          envMapIntensity: 1.9,
        });
        obj.renderOrder = 4;
      } else if (n.includes('_Thread')) {
        // Stitched smile & 3 belly buttons (NO fur shell!)
        obj.material = new THREE.MeshStandardMaterial({
          color: '#161118',
          roughness: 0.88,
        });
        obj.renderOrder = 4;
      } else if (n.includes('ff8681')) {
        // Soft matte rosy blush cheeks (NO fur shell!)
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#FF8681',
          roughness: 0.92,
          sheen: 0.65,
          sheenColor: '#FFC4C2',
          bumpMap: velourBump,
          bumpScale: 0.004,
        });
        obj.renderOrder = 3;
      }
    });

    const resolveSnowmanFur = (name: string): PlushFurPreset | null => {
      if (name.includes('_Bead') || name.includes('_Thread') || name.includes('ff8681')) {
        return null;
      }
      if (name.includes('fffaef')) return FUR_PRESETS.jollySnowmanBody;
      if (name.includes('ff6505')) return FUR_PRESETS.jollySnowmanNose;
      if (name.includes('af7246')) return FUR_PRESETS.jollySnowmanTwigs;
      return null;
    };

    const furs = extractFurOverlays(cloned, resolveSnowmanFur);
    return { clonedScene: cloned, bodyFurs: furs };
  }, [sourceScene, velourBump]);

  useEffect(() => {
    return () => {
      for (const f of bodyFurs) {
        f.geometry.dispose();
      }
    };
  }, [bodyFurs]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, delta);
    if (spinEnergyRef.current > 0) {
      spinEnergyRef.current = Math.max(0, spinEnergyRef.current - dt * 1.15);
    }
    if (bodyRef.current) {
      bodyRef.current.rotation.z = Math.sin(t * 3.2) * 0.06;
      bodyRef.current.rotation.y =
        rotation[1] + spinEnergyRef.current * Math.PI * 3.2;
      bodyRef.current.position.y =
        position[1] + Math.abs(Math.sin(t * 3.2)) * 0.015;
    }
  });

  return (
    <group
      ref={bodyRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        spinEnergyRef.current = 1.3;
        soundFX.playHappyJingle();
        onShowToast?.('⛄ 極簡黑領結胖雪人像不倒翁一樣開心地轉了好幾圈！');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <primitive object={clonedScene} />
      {bodyFurs.map((f) => (
        <PlushFurMesh key={f.key} geometry={f.geometry} preset={f.preset} />
      ))}
    </group>
  );
}

useGLTF.preload(SANTA_URL);
useGLTF.preload(REINDEER_URL);
useGLTF.preload(SNOWMAN_URL);
