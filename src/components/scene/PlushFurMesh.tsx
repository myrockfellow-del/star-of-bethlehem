import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export interface PlushFurPreset {
  rootColor: string;
  baseColor: string;
  tipColor: string;
  sheenColor: string;
  sheenStrength: number;
  /** Soft hazy halo thickness outside the core mesh */
  furLength: number;
  /** Number of soft alpha-blended misty fuzz shells */
  shells: number;
  /** Low-to-mid frequency soft wool cloud scale (lower = dreamier, fluffier, hazier!) */
  fuzzScale: number;
  /** Overall opacity/density of the outer hazy fuzz mist */
  fuzzOpacity: number;
  /** How much soft mottled wool variation appears on the plush surface */
  cloudContrast: number;
  /** Gentle organic droop/softness toward outer mist */
  softDrift: number;
}

export const FUR_PRESETS = {
  /** Santa's rich, saturated vintage crimson-wine hazy plush velvet coat & hat */
  santaWinePlush: {
    rootColor: '#690913',
    baseColor: '#A81220',
    tipColor: '#D62435',
    sheenColor: '#FF8A96',
    sheenStrength: 0.44,
    furLength: 0.026,
    shells: 12,
    fuzzScale: 24,
    fuzzOpacity: 0.3,
    cloudContrast: 0.38,
    softDrift: 0.25,
  },
  /** Santa's deep wine-red plush mittens */
  santaMittenPlush: {
    rootColor: '#56070F',
    baseColor: '#8D0E1B',
    tipColor: '#BC1E2E',
    sheenColor: '#F07582',
    sheenStrength: 0.4,
    furLength: 0.018,
    shells: 10,
    fuzzScale: 28,
    fuzzOpacity: 0.26,
    cloudContrast: 0.32,
    softDrift: 0.18,
  },
  /** Santa's warm buttercream hazy sherpa (beard, moustache, hat brim, cuffs, pom-pom) */
  creamSherpa: {
    rootColor: '#DFD2BC',
    baseColor: '#FAF3E6',
    tipColor: '#FFFDF8',
    sheenColor: '#FFFDF7',
    sheenStrength: 0.46,
    furLength: 0.03,
    shells: 14,
    fuzzScale: 20,
    fuzzOpacity: 0.34,
    cloudContrast: 0.48,
    softDrift: 0.3,
  },
  /** Reindeer's rich warm frosted caramel-cinnamon hazy shaggy wool (Ref 1!) */
  reindeerShaggy: {
    rootColor: '#7A4F30',
    baseColor: '#AF7E54',
    tipColor: '#EBD5B8',
    sheenColor: '#FFE8CC',
    sheenStrength: 0.46,
    furLength: 0.038,
    shells: 14,
    fuzzScale: 22,
    fuzzOpacity: 0.36,
    cloudContrast: 0.58,
    softDrift: 0.44,
  },
  /** Reindeer's warm toasted biscuit suede antlers */
  antlerSuede: {
    rootColor: '#9C7E63',
    baseColor: '#BD9E80',
    tipColor: '#DDC5AD',
    sheenColor: '#FBEEDC',
    sheenStrength: 0.32,
    furLength: 0.01,
    shells: 8,
    fuzzScale: 32,
    fuzzOpacity: 0.2,
    cloudContrast: 0.24,
    softDrift: 0.1,
  },
  /** Reindeer's deep velvety charcoal-black hooves */
  blackVelvetHoof: {
    rootColor: '#100F15',
    baseColor: '#1D1C24',
    tipColor: '#373543',
    sheenColor: '#757088',
    sheenStrength: 0.38,
    furLength: 0.014,
    shells: 10,
    fuzzScale: 30,
    fuzzOpacity: 0.26,
    cloudContrast: 0.25,
    softDrift: 0.12,
  },
  /** Snowman's soft creamy-white hazy plush cloud halo (Ref 2!) */
  snowmanVelour: {
    rootColor: '#E8E1D5',
    baseColor: '#FAF7F1',
    tipColor: '#FFFFFF',
    sheenColor: '#FFFFFF',
    sheenStrength: 0.48,
    furLength: 0.02,
    shells: 12,
    fuzzScale: 28,
    fuzzOpacity: 0.28,
    cloudContrast: 0.24,
    softDrift: 0.15,
  },
  /** Snowman's vivid warm tangerine plush nub nose */
  carrotPlush: {
    rootColor: '#C2470E',
    baseColor: '#F26619',
    tipColor: '#FF9248',
    sheenColor: '#FFC494',
    sheenStrength: 0.38,
    furLength: 0.012,
    shells: 8,
    fuzzScale: 34,
    fuzzOpacity: 0.24,
    cloudContrast: 0.24,
    softDrift: 0.1,
  },
  /** Rockefeller Plush Tree — Deep Midnight Forest Pine (rich dark contrast so 1,600 rainbow lights blaze!) */
  treeDeepPine: {
    rootColor: '#0A1E17',
    baseColor: '#15382C',
    tipColor: '#2E6652',
    sheenColor: '#6EB59A',
    sheenStrength: 0.44,
    furLength: 0.04,
    shells: 12,
    fuzzScale: 21,
    fuzzOpacity: 0.3,
    cloudContrast: 0.28,
    softDrift: 0.28,
  },
  /** Rockefeller Plush Tree — Lush Mid Spruce (Middle canopy tiers) */
  treeMidSpruce: {
    rootColor: '#102B22',
    baseColor: '#1E493A',
    tipColor: '#3C7A64',
    sheenColor: '#7EC4AA',
    sheenStrength: 0.46,
    furLength: 0.038,
    shells: 12,
    fuzzScale: 22,
    fuzzOpacity: 0.3,
    cloudContrast: 0.28,
    softDrift: 0.26,
  },
  /** Rockefeller Plush Tree — Soft Deep Sage (Upper canopy tiers) */
  treeSoftSage: {
    rootColor: '#16382C',
    baseColor: '#275948',
    tipColor: '#4A8C75',
    sheenColor: '#92D4BC',
    sheenStrength: 0.48,
    furLength: 0.034,
    shells: 12,
    fuzzScale: 23,
    fuzzOpacity: 0.3,
    cloudContrast: 0.26,
    softDrift: 0.24,
  },
  /** Star of Bethlehem — Champagne Gold & Silver Soft Plush Center */
  starChampagnePlush: {
    rootColor: '#C59A3D',
    baseColor: '#F3CB68',
    tipColor: '#FFF0B8',
    sheenColor: '#FFF7D6',
    sheenStrength: 0.65,
    furLength: 0.022,
    shells: 10,
    fuzzScale: 24,
    fuzzOpacity: 0.32,
    cloudContrast: 0.35,
    softDrift: 0.14,
  },
  /** North Pole Red Plush Mailbox — Vivid festive berry-red hazy wool plush */
  mailboxPlushRed: {
    rootColor: '#8A1522',
    baseColor: '#D42E3F',
    tipColor: '#F25A6A',
    sheenColor: '#FFAAB3',
    sheenStrength: 0.46,
    furLength: 0.02,
    shells: 10,
    fuzzScale: 24,
    fuzzOpacity: 0.3,
    cloudContrast: 0.32,
    softDrift: 0.18,
  },
  /** Fairy-Tale Cottage 1 — Warm Baked Golden-Cinnamon Gingerbread Cookie Felt */
  feltGingerbread: {
    rootColor: '#7A4016',
    baseColor: '#BA6D32',
    tipColor: '#E69F5E',
    sheenColor: '#FFE0B5',
    sheenStrength: 0.42,
    furLength: 0.017,
    shells: 8,
    fuzzScale: 24,
    fuzzOpacity: 0.25,
    cloudContrast: 0.26,
    softDrift: 0.12,
  },
  /** Gingerbread Roof — Slightly darker toasted gingerbread cookie roof so white royal icing pops! */
  feltGingerbreadRoof: {
    rootColor: '#663412',
    baseColor: '#9E5824',
    tipColor: '#CA8147',
    sheenColor: '#F7CCA0',
    sheenStrength: 0.38,
    furLength: 0.016,
    shells: 8,
    fuzzScale: 24,
    fuzzOpacity: 0.24,
    cloudContrast: 0.26,
    softDrift: 0.12,
  },
  /** Fairy-Tale Cottage 2 — North Pole Brick-Red Workshop Wool Felt */
  feltWorkshopRed: {
    rootColor: '#6F1C22',
    baseColor: '#AD333B',
    tipColor: '#DC6169',
    sheenColor: '#FFA8AE',
    sheenStrength: 0.42,
    furLength: 0.018,
    shells: 8,
    fuzzScale: 22,
    fuzzOpacity: 0.26,
    cloudContrast: 0.3,
    softDrift: 0.14,
  },
  /** Fairy-Tale Cottage 3 — Sage Green Cozy Cabin Wool Felt */
  feltSageCabin: {
    rootColor: '#3D5E4A',
    baseColor: '#638C73',
    tipColor: '#94BD9F',
    sheenColor: '#D0F0D9',
    sheenStrength: 0.42,
    furLength: 0.018,
    shells: 8,
    fuzzScale: 22,
    fuzzOpacity: 0.26,
    cloudContrast: 0.3,
    softDrift: 0.14,
  },
  /** Cottage Roof — Deep Forest Pine Felt */
  feltRoofPine: {
    rootColor: '#16362B',
    baseColor: '#285B49',
    tipColor: '#4E8B75',
    sheenColor: '#94D1BA',
    sheenStrength: 0.44,
    furLength: 0.018,
    shells: 8,
    fuzzScale: 22,
    fuzzOpacity: 0.28,
    cloudContrast: 0.28,
    softDrift: 0.14,
  },
  /** Cottage Roof — Warm Chestnut Cocoa Felt */
  feltRoofCocoa: {
    rootColor: '#56291E',
    baseColor: '#8B4635',
    tipColor: '#BA6F5B',
    sheenColor: '#F0B6A6',
    sheenStrength: 0.4,
    furLength: 0.018,
    shells: 8,
    fuzzScale: 22,
    fuzzOpacity: 0.26,
    cloudContrast: 0.28,
    softDrift: 0.14,
  },
  /** Overhead Clickable Wool-Felt Clouds — Bright dreamy creamy snow-cloud halo (zero dark grey bottoms!) */
  cloudWoolFelt: {
    rootColor: '#EAE4DA',
    baseColor: '#FAF7F0',
    tipColor: '#FFFFFF',
    sheenColor: '#FFFDF8',
    sheenStrength: 0.56,
    furLength: 0.032,
    shells: 10,
    fuzzScale: 16,
    fuzzOpacity: 0.34,
    cloudContrast: 0.24,
    softDrift: 0.16,
  },
  /* ===== Jolly GLB Model Presets (aligned with docs/jolly/MATERIAL_SPEC.md) ===== */
  /** Santa coat & hat (#9E0821) — short lush plush retaining deep crimson shadows */
  jollySantaCoat: {
    rootColor: '#69091A',
    baseColor: '#A61128',
    tipColor: '#CF2B44',
    sheenColor: '#FF9EAA',
    sheenStrength: 0.42,
    furLength: 0.036,
    shells: 9,
    fuzzScale: 28,
    fuzzOpacity: 0.38,
    cloudContrast: 0.22,
    softDrift: 0.22,
  },
  /** Santa brushed downward cream beard (#FFFAEF) — fluffy soft downward drape */
  jollySantaBeard: {
    rootColor: '#E3D9C7',
    baseColor: '#FFFAEF',
    tipColor: '#FFFFFF',
    sheenColor: '#FFFDF8',
    sheenStrength: 0.54,
    furLength: 0.062,
    shells: 10,
    fuzzScale: 22,
    fuzzOpacity: 0.44,
    cloudContrast: 0.25,
    softDrift: 0.54,
  },
  /** Santa curly sherpa hat brim, cuffs & pom-pom (#FFFAEF) */
  jollyCreamSherpa: {
    rootColor: '#E2D8C6',
    baseColor: '#FFFAEF',
    tipColor: '#FFFFFF',
    sheenColor: '#FFFDF8',
    sheenStrength: 0.5,
    furLength: 0.044,
    shells: 9,
    fuzzScale: 24,
    fuzzOpacity: 0.42,
    cloudContrast: 0.28,
    softDrift: 0.26,
  },
  /** Santa forest-green plush pants (#0C3029) — low-sheen short plush */
  jollySantaPants: {
    rootColor: '#0A241F',
    baseColor: '#123A32',
    tipColor: '#285C51',
    sheenColor: '#69998E',
    sheenStrength: 0.28,
    furLength: 0.028,
    shells: 6,
    fuzzScale: 26,
    fuzzOpacity: 0.32,
    cloudContrast: 0.2,
    softDrift: 0.14,
  },
  /** Santa dark charcoal mittens & boots (#352C31) — low-sheen short plush */
  jollyCharcoalPlush: {
    rootColor: '#201A1D',
    baseColor: '#352C31',
    tipColor: '#54484F',
    sheenColor: '#8B7D85',
    sheenStrength: 0.28,
    furLength: 0.026,
    shells: 6,
    fuzzScale: 26,
    fuzzOpacity: 0.32,
    cloudContrast: 0.2,
    softDrift: 0.12,
  },
  /** Reindeer round camel-tan plush body & dangling legs (#CCA27C) — lush fine shaggy wool */
  jollyReindeerBody: {
    rootColor: '#7C573A',
    baseColor: '#B88D67',
    tipColor: '#DFC1A3',
    sheenColor: '#FFEAD3',
    sheenStrength: 0.48,
    furLength: 0.06,
    shells: 10,
    fuzzScale: 28,
    fuzzOpacity: 0.46,
    cloudContrast: 0.26,
    softDrift: 0.42,
  },
  /** Reindeer beige antlers & inner ears (#C49F80) — short soft suede */
  jollyReindeerAntler: {
    rootColor: '#9C7B5F',
    baseColor: '#C49F80',
    tipColor: '#E1C8B0',
    sheenColor: '#F9EBDC',
    sheenStrength: 0.32,
    furLength: 0.018,
    shells: 6,
    fuzzScale: 28,
    fuzzOpacity: 0.24,
    cloudContrast: 0.18,
    softDrift: 0.1,
  },
  /** Reindeer matte black velvet hooves (#19151E) */
  jollyReindeerHoof: {
    rootColor: '#100D14',
    baseColor: '#1C1722',
    tipColor: '#383042',
    sheenColor: '#756C82',
    sheenStrength: 0.34,
    furLength: 0.024,
    shells: 8,
    fuzzScale: 26,
    fuzzOpacity: 0.28,
    cloudContrast: 0.18,
    softDrift: 0.12,
  },
  /** Snowman pure creamy-white seamless plush body (#FFFAEF) */
  jollySnowmanBody: {
    rootColor: '#E8E0D2',
    baseColor: '#FFFAEF',
    tipColor: '#FFFFFF',
    sheenColor: '#FFFFFF',
    sheenStrength: 0.5,
    furLength: 0.022,
    shells: 10,
    fuzzScale: 24,
    fuzzOpacity: 0.32,
    cloudContrast: 0.24,
    softDrift: 0.14,
  },
  /** Snowman stubby orange plush nose (#FF6505) */
  jollySnowmanNose: {
    rootColor: '#C44500',
    baseColor: '#FF6505',
    tipColor: '#FF984D',
    sheenColor: '#FFC99E',
    sheenStrength: 0.38,
    furLength: 0.012,
    shells: 6,
    fuzzScale: 30,
    fuzzOpacity: 0.24,
    cloudContrast: 0.22,
    softDrift: 0.08,
  },
  /** Snowman cocoa velvet twig arms (#AF7246) */
  jollySnowmanTwigs: {
    rootColor: '#784826',
    baseColor: '#AF7246',
    tipColor: '#D69A6E',
    sheenColor: '#F2C8A5',
    sheenStrength: 0.36,
    furLength: 0.014,
    shells: 6,
    fuzzScale: 26,
    fuzzOpacity: 0.24,
    cloudContrast: 0.24,
    softDrift: 0.08,
  },
} satisfies Record<string, PlushFurPreset>;

const NOISE_GLSL = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float valueNoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  // Smooth, dreamy 3-octave wool-cloud FBM (NO sharp spikes, NO crunchy static!)
  float woolFbm(vec3 p) {
    float v = 0.0;
    float a = 0.55;
    v += a * valueNoise3(p);
    p = p * 2.03 + vec3(4.1, 7.3, 2.9);
    a *= 0.5;
    v += a * valueNoise3(p);
    p = p * 2.07 + vec3(1.8, 5.4, 9.2);
    a *= 0.5;
    v += a * valueNoise3(p);
    return v;
  }

  vec3 computePlushLight(vec3 N) {
    vec3 keyDir = normalize(vec3(0.45, 0.78, 0.75));
    vec3 frontDir = normalize(vec3(-0.12, 0.25, 0.96));
    vec3 fillDir = normalize(vec3(-0.78, 0.45, 0.35));
    vec3 rimDir = normalize(vec3(0.05, 0.55, -0.82));

    float keyDiff = clamp(dot(N, keyDir) * 0.42 + 0.58, 0.0, 1.0);
    float frontDiff = clamp(dot(N, frontDir) * 0.35 + 0.65, 0.0, 1.0);
    float fillDiff = clamp(dot(N, fillDir) * 0.4 + 0.6, 0.0, 1.0);
    float rimDiff = clamp(dot(N, rimDir) * 0.45 + 0.55, 0.0, 1.0);

    return
      vec3(1.0, 0.96, 0.91) * (keyDiff * 0.56) +
      vec3(1.0, 0.97, 0.93) * (frontDiff * 0.30) +
      vec3(0.88, 0.92, 1.0) * (fillDiff * 0.20) +
      vec3(1.0, 0.91, 0.79) * (rimDiff * 0.18);
  }
`;

/* Pass 1: Soft opaque velvet-wool core (writes depth cleanly & casts soft shadow) */
const CORE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uRootColor;
  uniform vec3 uBaseColor;
  uniform vec3 uTipColor;
  uniform vec3 uSheenColor;
  uniform float uSheenStrength;
  uniform float uFuzzScale;
  uniform float uCloudContrast;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  ${NOISE_GLSL}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Dreamy soft painterly wool-cloud variation on the core surface
    float cloud = woolFbm(vLocalPos * uFuzzScale);
    float fineSoft = valueNoise3(vLocalPos * (uFuzzScale * 2.6));
    float wool = mix(cloud, fineSoft, 0.28);

    // Subtle soft velvet color depth (zero harsh dark holes!)
    vec3 col = mix(uRootColor, uBaseColor, smoothstep(0.18, 0.72, wool));
    col = mix(col, uTipColor, smoothstep(0.58, 0.95, wool) * uCloudContrast * 0.75);

    vec3 light = computePlushLight(N);

    // Soft hazy peach-fuzz velvet rim glow
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 1.9);
    vec3 sheen = uSheenColor * fresnel * uSheenStrength * 0.85;

    vec3 finalColor = col * light + sheen;
    gl_FragColor = vec4(finalColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* Pass 2: Concentric alpha-blended dreamy hazy wool mist shells */
const SHELL_VERTEX_SHADER = /* glsl */ `
  attribute float aShellHeight;

  uniform float uFurLength;
  uniform float uSoftDrift;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vHeight;

  void main() {
    vHeight = aShellHeight;
    vLocalPos = position;

    vec3 n = normalize(normal);
    float h = aShellHeight;

    // Gentle outward halo expansion + ultra-soft organic drift
    vec3 displaced = position + n * (h * uFurLength);
    vec3 drift = vec3(
      sin(position.y * 13.0 + position.z * 11.0) * 0.35,
      -0.45,
      cos(position.x * 13.0 + position.y * 11.0) * 0.35
    ) * (h * h * uFurLength * uSoftDrift);
    displaced += drift;

    vec4 wp = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHELL_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uTipColor;
  uniform vec3 uSheenColor;
  uniform float uSheenStrength;
  uniform float uFuzzScale;
  uniform float uFuzzOpacity;
  uniform float uCloudContrast;

  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying float vHeight;

  ${NOISE_GLSL}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float h = vHeight;

    // Soft, misty wool puffs (NO sharp binary discard, purely smooth dreamy alpha!)
    float cloud = woolFbm(vLocalPos * uFuzzScale + vec3(0.0, h * 0.85, 0.0));
    float tuft = valueNoise3(vLocalPos * (uFuzzScale * 2.1) + vec3(h * 1.4));
    float woolDensity = mix(cloud, tuft, 0.38);

    // Outer shells thin gently into airy backlit wool wisps
    float threshold = mix(0.24, 0.62, h);
    float softMask = smoothstep(threshold - 0.24, threshold + 0.22, woolDensity);

    // Grazing silhouette boost: front stays silky-soft, edges bloom into dreamy misty fuzz!
    float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float rimFactor = mix(0.32, 1.0, pow(1.0 - ndv, 0.85));

    // Smooth exponential fade into air at the outermost shell
    float heightFade = pow(1.0 - h, 1.25);
    float alpha = softMask * rimFactor * heightFade * uFuzzOpacity;

    if (alpha < 0.004) discard;

    // Luminous airy frosted-tip blend
    vec3 col = mix(uBaseColor, uTipColor, smoothstep(0.15, 0.95, h) * (0.55 + 0.45 * uCloudContrast));
    vec3 light = computePlushLight(N);

    float fresnel = pow(1.0 - ndv, 1.7);
    vec3 backlitMist = uSheenColor * (0.28 + 0.72 * fresnel) * uSheenStrength * (0.45 + 0.55 * h);

    vec3 finalColor = col * light + backlitMist;

    gl_FragColor = vec4(finalColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface PlushFurMeshProps {
  geometry: THREE.BufferGeometry;
  preset: PlushFurPreset;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Two-Pass Dreamy Hazy Plush Renderer ("朦朧毛絨柔焦質感"):
 * - Pass 1: Opaque velvety wool-cloud core (depthWrite: true, casts clean soft shadow)
 * - Pass 2: Single-draw-call InstancedMesh of smooth alpha-blended misty wool shells
 *   that bloom gently around silhouettes with zero crunchy pixel noise or dark gaps!
 */
export function PlushFurMesh({
  geometry,
  preset,
  position,
  rotation,
  scale,
  castShadow = true,
  receiveShadow = true,
}: PlushFurMeshProps) {
  const instRef = useRef<THREE.InstancedMesh>(null);
  // Adaptive shell count on narrow/mobile viewports to preserve silhouette & FPS
  const isCompactViewport =
    typeof window !== 'undefined' && window.innerWidth < 768;
  const shellCount = isCompactViewport
    ? Math.max(4, Math.round(preset.shells * 0.55))
    : preset.shells;

  const instancedGeo = useMemo(() => {
    const g = geometry.clone();
    const heights = new Float32Array(shellCount);
    for (let i = 0; i < shellCount; i++) {
      heights[i] = (i + 1) / shellCount;
    }
    g.setAttribute('aShellHeight', new THREE.InstancedBufferAttribute(heights, 1));
    return g;
  }, [geometry, shellCount]);

  useEffect(() => {
    return () => {
      instancedGeo.dispose();
    };
  }, [instancedGeo]);

  const coreMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: CORE_VERTEX_SHADER,
      fragmentShader: CORE_FRAGMENT_SHADER,
      uniforms: {
        uRootColor: { value: new THREE.Color(preset.rootColor) },
        uBaseColor: { value: new THREE.Color(preset.baseColor) },
        uTipColor: { value: new THREE.Color(preset.tipColor) },
        uSheenColor: { value: new THREE.Color(preset.sheenColor) },
        uSheenStrength: { value: preset.sheenStrength },
        uFuzzScale: { value: preset.fuzzScale },
        uCloudContrast: { value: preset.cloudContrast },
      },
    });
  }, [preset]);

  const shellMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SHELL_VERTEX_SHADER,
      fragmentShader: SHELL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      uniforms: {
        uBaseColor: { value: new THREE.Color(preset.baseColor) },
        uTipColor: { value: new THREE.Color(preset.tipColor) },
        uSheenColor: { value: new THREE.Color(preset.sheenColor) },
        uSheenStrength: { value: preset.sheenStrength },
        uFurLength: { value: preset.furLength },
        uFuzzScale: { value: preset.fuzzScale },
        uFuzzOpacity: {
          value: isCompactViewport ? Math.min(0.55, preset.fuzzOpacity * 1.25) : preset.fuzzOpacity,
        },
        uCloudContrast: { value: preset.cloudContrast },
        uSoftDrift: { value: preset.softDrift },
      },
    });
  }, [preset]);

  useEffect(() => {
    return () => {
      coreMaterial.dispose();
      shellMaterial.dispose();
    };
  }, [coreMaterial, shellMaterial]);

  useEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    const identity = new THREE.Matrix4();
    for (let i = 0; i < shellCount; i++) {
      mesh.setMatrixAt(i, identity);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [shellCount]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Pass 1: Opaque velvety core */}
      <mesh
        geometry={geometry}
        material={coreMaterial}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
        renderOrder={1}
      />
      {/* Pass 2: Soft alpha-blended misty wool halo shells */}
      <instancedMesh
        ref={instRef}
        args={[instancedGeo, shellMaterial, shellCount]}
        renderOrder={2}
        frustumCulled={false}
      />
    </group>
  );
}
