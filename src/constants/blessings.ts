export interface BlessingVerse {
  text: string;
  ref: string;
}

/**
 * 隨機聖經經文池（開發預留陣列，後續可直接替換為正式經文）
 */
export const BLESSING_VERSES: BlessingVerse[] = [
  {
    text: 'Glory to God in the highest, and on earth peace, good will toward men.',
    ref: 'Luke 2:14 · KJV',
  },
  {
    text: 'The LORD bless thee, and keep thee.',
    ref: 'Numbers 6:24 · KJV',
  },
  {
    text: 'When they saw the star, they rejoiced with exceeding great joy.',
    ref: 'Matthew 2:10 · KJV',
  },
];

export function pickRandomBlessingVerse(): BlessingVerse {
  const idx = Math.floor(Math.random() * BLESSING_VERSES.length);
  return BLESSING_VERSES[idx] ?? BLESSING_VERSES[0];
}
