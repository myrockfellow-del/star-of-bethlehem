export const PALETTE = {
  // 3.1 Space & Pop-up Card Paper (70%)
  skyTop: '#0A1128',
  skyBottom: '#1C2541',
  velvetRed: '#7B1E26',
  champagneFoil: '#E5C158',
  oatmealPaper: '#F3EDE2',
  paperBuildingBase: '#D5CBBF',

  // 3.2 Jellycat Plush Characters & Tree (25%)
  treeDarkGreen: '#1F4538',
  treeSoftGreen: '#437664',
  treeRimLight: '#7EB09B',
  corduroyCocoa: '#734F3E',
  shortLegSilver: '#C8CDD0',
  rinkIceBlue: '#BBE1FA',
  beadyEyeBlack: '#111111',

  // Character-specific colors from Section 4.2
  santaWineRed: '#A41623',
  reindeerCaramel: '#9C6644',
  snowmanCream: '#FAF7F2',
  gingerbreadWall: '#9E6843',
  workshopBrick: '#A9383E',
  sageCabin: '#6B8F78',

  // 3.3 Rockefeller Colorful Lights & Interactive Accents (5%)
  lights: {
    berryRed: '#FF2E54',
    tangerineOrange: '#FF7B1A',
    honeyAmber: '#FFD014',
    mintGreen: '#1EE698',
    electricBlue: '#29A8FF',
    royalViolet: '#9B4DFF',
    lavenderMagenta: '#FF3EC8',
  },
  mailboxRed: '#D93848',
  ctaRed: '#E63946',
  bethlehemGold: '#FFD166',
  parchmentBg: '#FAF7F2',
  cocoaText: '#2B2118',
} as const;

export const ROCKEFELLER_LIGHT_ARRAY = [
  PALETTE.lights.berryRed,
  PALETTE.lights.tangerineOrange,
  PALETTE.lights.honeyAmber,
  PALETTE.lights.mintGreen,
  PALETTE.lights.electricBlue,
  PALETTE.lights.royalViolet,
  PALETTE.lights.lavenderMagenta,
  PALETTE.lights.honeyAmber, // subtle warm gold anchor weaving through the 7 rainbow hues
] as const;

export interface TreeSlotConfig {
  slotIndex: number;
  position: [number, number, number];
  tier: 'upper' | 'middle' | 'lower';
}

/**
 * 10 golden spiral hanging slots on the Rockefeller Plush Tree:
 * - Upper tier: 2 slots
 * - Middle tier: 4 slots
 * - Lower tier: 4 slots
 * Carefully positioned around the tree circumference while leaving the front
 * lower-mid face (angle ~0 rad, y ~1.25..1.65) unobstructed for the tree's
 * beady eyes and stitched smile.
 */
export const TREE_ORNAMENT_SLOTS: TreeSlotConfig[] = [
  // Upper tier (2)
  { slotIndex: 0, tier: 'upper', position: [0.46, 3.35, 0.34] },
  { slotIndex: 1, tier: 'upper', position: [-0.52, 3.18, 0.25] },

  // Middle tier (4)
  { slotIndex: 2, tier: 'middle', position: [0.88, 2.55, 0.44] },
  { slotIndex: 3, tier: 'middle', position: [-0.84, 2.48, 0.50] },
  { slotIndex: 4, tier: 'middle', position: [0.55, 2.62, -0.82] },
  { slotIndex: 5, tier: 'middle', position: [-0.62, 2.38, -0.78] },

  // Lower tier (4) — flanking the front smile & wrapping around
  { slotIndex: 6, tier: 'lower', position: [1.14, 1.56, 0.68] },
  { slotIndex: 7, tier: 'lower', position: [-1.12, 1.62, 0.72] },
  { slotIndex: 8, tier: 'lower', position: [0.98, 1.48, -0.92] },
  { slotIndex: 9, tier: 'lower', position: [-0.96, 1.52, -0.94] },
];

export const MAILBOX_POSITION: [number, number, number] = [-3.38, 0, 1.36];
export const TREE_CENTER: [number, number, number] = [0, 0, -0.04];
