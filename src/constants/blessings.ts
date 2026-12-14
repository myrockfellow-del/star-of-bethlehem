export interface BlessingVerse {
  text: string;
  ref: string;
}

/**
 * 隨機聖經經文池（開發預留陣列，後續可直接替換為正式經文）
 */
export const BLESSING_VERSES: BlessingVerse[] = [
  {
    text: '（預留經文 1：之後補上正式經文內容）',
    ref: '（章節出處）',
  },
  {
    text: '（預留經文 2：之後補上正式經文內容）',
    ref: '（章節出處）',
  },
  {
    text: '（預留經文 3：之後補上正式經文內容）',
    ref: '（章節出處）',
  },
];

export function pickRandomBlessingVerse(): BlessingVerse {
  const idx = Math.floor(Math.random() * BLESSING_VERSES.length);
  return BLESSING_VERSES[idx] ?? BLESSING_VERSES[0];
}
