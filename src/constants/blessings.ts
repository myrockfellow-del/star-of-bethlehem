export interface BlessingVerse {
  text: string;
  ref: string;
}

/**
 * Curated English Christmas Bible verses for both Wish Cards and Friend Postcards.
 */
export const BLESSING_VERSES: BlessingVerse[] = [
  {
    text: 'Glory to God in the highest, and on earth peace, good will toward men.',
    ref: 'Luke 2:14 · KJV',
  },
  {
    text: 'When they saw the star, they rejoiced with exceeding great joy.',
    ref: 'Matthew 2:10 · KJV',
  },
  {
    text: 'The light shines in the darkness, and the darkness has not overcome it.',
    ref: 'John 1:5 · NIV',
  },
  {
    text: 'The LORD bless you and keep you; the LORD make his face shine on you.',
    ref: 'Numbers 6:24–25 · NIV',
  },
  {
    text: 'For unto us a child is born… and His name shall be called Prince of Peace.',
    ref: 'Isaiah 9:6 · KJV',
  },
  {
    text: 'I bring you good news that will cause great joy for all the people.',
    ref: 'Luke 2:10 · NIV',
  },
];

export function pickRandomBlessingVerse(): BlessingVerse {
  const idx = Math.floor(Math.random() * BLESSING_VERSES.length);
  return BLESSING_VERSES[idx] ?? BLESSING_VERSES[0];
}
