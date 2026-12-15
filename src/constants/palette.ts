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
  // Front arc, centered around the tree's smile. Flight uses the same radial distances.
  { slotIndex: 0, tier: 'upper', position: [0, 3.55, .63] },
  { slotIndex: 1, tier: 'upper', position: [-.39, 2.99, .81] },
  { slotIndex: 2, tier: 'middle', position: [.39, 3.01, .81] },
  { slotIndex: 3, tier: 'middle', position: [-.79, 2.30, .96] },
  { slotIndex: 4, tier: 'middle', position: [0, 2.42, 1.17] },
  { slotIndex: 5, tier: 'middle', position: [.79, 2.30, .96] },
  { slotIndex: 6, tier: 'lower', position: [1.22, 1.35, .98] },
  { slotIndex: 7, tier: 'lower', position: [-.45, 1.18, 1.61] },
  { slotIndex: 8, tier: 'lower', position: [.45, 1.18, 1.61] },
  { slotIndex: 9, tier: 'lower', position: [-1.22, 1.35, .98] },
];

export const MAILBOX_POSITION: [number, number, number] = [-2.85, 0, 2.12];
export const TREE_CENTER: [number, number, number] = [0, 0, 0.02];
