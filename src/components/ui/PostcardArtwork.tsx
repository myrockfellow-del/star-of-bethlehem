import type { OrnamentType } from '../../types/wish';

export type FriendCharacterId = 'santa' | 'reindeer' | 'snowman' | 'elisa' | 'charis';

export interface FriendCharacterMeta {
  id: FriendCharacterId;
  name: string;
  caption: string;
}

export const FRIEND_CHARACTERS: FriendCharacterMeta[] = [
  { id: 'santa', name: 'Jolly Santa', caption: 'Delivered with cheer by Jolly Santa' },
  { id: 'reindeer', name: 'Shaggy Reindeer', caption: 'Guided by a glowing red nose' },
  { id: 'snowman', name: 'Bowtie Snowman', caption: 'Glided over by Bowtie Snowman' },
  { id: 'elisa', name: 'ELISA', caption: 'Carried through the snow by ELISA' },
  { id: 'charis', name: 'CHARIS', caption: 'Sent with warm music from CHARIS' },
];

export function pickRandomCharacterId(): FriendCharacterId {
  const idx = Math.floor(Math.random() * FRIEND_CHARACTERS.length);
  return FRIEND_CHARACTERS[idx]?.id ?? 'santa';
}

export const FLAT_STAR_SVG_MARKUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <polygon points="50,4 56,42 50,50 44,42" fill="#FFF7D6"/>
  <polygon points="50,96 56,58 50,50 44,58" fill="#FFF7D6"/>
  <polygon points="4,50 42,44 50,50 42,56" fill="#FFF7D6"/>
  <polygon points="96,50 58,44 50,50 58,56" fill="#FFF7D6"/>
  <polygon points="18,18 48,43 50,50 43,48" fill="#FFD166"/>
  <polygon points="82,18 57,48 50,50 52,43" fill="#FFD166"/>
  <polygon points="18,82 43,52 50,50 48,57" fill="#FFD166"/>
  <polygon points="82,82 52,57 50,50 57,52" fill="#FFD166"/>
  <circle cx="50" cy="50" r="18" fill="#FFE699" stroke="#F4BE4E" stroke-width="2"/>
  <ellipse cx="40.5" cy="52.5" rx="3.4" ry="2" fill="#F4969F" fill-opacity="0.72"/>
  <ellipse cx="59.5" cy="52.5" rx="3.4" ry="2" fill="#F4969F" fill-opacity="0.72"/>
  <circle cx="44" cy="48" r="2.5" fill="#141019"/>
  <circle cx="43.2" cy="47.2" r="0.85" fill="#FFFFFF"/>
  <circle cx="56" cy="48" r="2.5" fill="#141019"/>
  <circle cx="55.2" cy="47.2" r="0.85" fill="#FFFFFF"/>
  <path d="M46 53.5 Q50 57.2 54 53.5" stroke="#241918" stroke-width="1.8" stroke-linecap="round" fill="none"/>
</svg>`;

export const CHARACTER_SVG_MARKUP: Record<FriendCharacterId, string> = {
  santa: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <ellipse cx="50" cy="60" rx="30" ry="27" fill="#A61428"/>
    <path d="M22 44 Q50 10 74 36 Q78 44 68 46 L26 46 Z" fill="#A61428"/>
    <circle cx="77" cy="44" r="7" fill="#FFF9EE"/>
    <rect x="24" y="40" width="52" height="9" rx="4.5" fill="#FFF9EE"/>
    <ellipse cx="50" cy="53" rx="19" ry="12" fill="#FFE8D6"/>
    <path d="M28 55 Q50 82 72 55 Q60 62 50 58 Q40 62 28 55 Z" fill="#FFF9EE"/>
    <circle cx="43" cy="50" r="2.6" fill="#120E18"/><circle cx="42.2" cy="49.2" r="0.9" fill="#FFFFFF"/>
    <circle cx="57" cy="50" r="2.6" fill="#120E18"/><circle cx="56.2" cy="49.2" r="0.9" fill="#FFFFFF"/>
    <ellipse cx="50" cy="54" rx="4" ry="3" fill="#F4B597"/>
    <rect x="22" y="69" width="56" height="6" rx="3" fill="#231921"/>
    <rect x="44" y="67" width="12" height="10" rx="2.5" fill="#E8BE54" stroke="#B68A2E" stroke-width="1.5"/>
    <ellipse cx="38" cy="87" rx="7" ry="5" fill="#2C252B"/><ellipse cx="62" cy="87" rx="7" ry="5" fill="#2C252B"/>
  </svg>`,
  reindeer: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <path d="M38 30 L32 13 M35 20 L27 17 M62 30 L68 13 M65 20 L73 17" stroke="#C59F7D" stroke-width="5.5" stroke-linecap="round"/>
    <ellipse cx="28" cy="36" rx="10" ry="5.5" transform="rotate(-22 28 36)" fill="#BE926C"/>
    <ellipse cx="72" cy="36" rx="10" ry="5.5" transform="rotate(22 72 36)" fill="#BE926C"/>
    <ellipse cx="50" cy="60" rx="28" ry="27" fill="#C49872"/>
    <ellipse cx="50" cy="48" rx="18" ry="15" fill="#CCA27C"/>
    <circle cx="44" cy="42" r="2.6" fill="#120E18"/><circle cx="43.2" cy="41.2" r="0.9" fill="#FFFFFF"/>
    <circle cx="56" cy="42" r="2.6" fill="#120E18"/><circle cx="55.2" cy="41.2" r="0.9" fill="#FFFFFF"/>
    <circle cx="50" cy="49" r="6" fill="#E22841"/>
    <path d="M45 57 Q50 61 55 57" stroke="#221922" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="36" cy="87" rx="7.5" ry="5.5" fill="#1E1924"/><ellipse cx="64" cy="87" rx="7.5" ry="5.5" fill="#1E1924"/>
  </svg>`,
  snowman: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <path d="M28 56 L12 48 M19 51 L15 41 M72 56 L88 48 M81 51 L85 41" stroke="#9B623C" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="50" cy="67" r="22" fill="#FFFDF8" stroke="#E7DFD2" stroke-width="1.5"/>
    <circle cx="50" cy="37" r="17" fill="#FFFDF8" stroke="#E7DFD2" stroke-width="1.5"/>
    <circle cx="43.5" cy="34" r="2.4" fill="#120E18"/><circle cx="42.8" cy="33.3" r="0.8" fill="#FFFFFF"/>
    <circle cx="56.5" cy="34" r="2.4" fill="#120E18"/><circle cx="55.8" cy="33.3" r="0.8" fill="#FFFFFF"/>
    <ellipse cx="38" cy="39" rx="3.4" ry="2" fill="#F49A9C" fill-opacity="0.7"/>
    <ellipse cx="62" cy="39" rx="3.4" ry="2" fill="#F49A9C" fill-opacity="0.7"/>
    <ellipse cx="50" cy="38.5" rx="4.2" ry="3" fill="#FF6B1A"/>
    <path d="M45 43.5 Q50 47 55 43.5" stroke="#1E1920" stroke-width="1.7" stroke-linecap="round"/>
    <polygon points="50,53 39,48 39,58" fill="#19161E"/><polygon points="50,53 61,48 61,58" fill="#19161E"/>
    <circle cx="50" cy="53" r="3" fill="#2A2630"/>
    <circle cx="50" cy="65" r="2.2" fill="#1E1920"/><circle cx="50" cy="73" r="2.2" fill="#1E1920"/>
  </svg>`,
  elisa: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <ellipse cx="50" cy="40" rx="22" ry="22" fill="#2D1E24"/>
    <path d="M29 44 Q25 66 33 76 L67 76 Q75 66 71 44 Z" fill="#2D1E24"/>
    <path d="M36 56 L64 56 L72 86 Q50 92 28 86 Z" fill="#FFFDF8" stroke="#E5ECF2" stroke-width="1.5"/>
    <path d="M32 68 Q50 74 68 68 L73 86 Q50 92 27 86 Z" fill="#EAF6FF" fill-opacity="0.65"/>
    <circle cx="50" cy="38" r="15" fill="#FFF0E2"/>
    <path d="M35 33 Q48 24 65 34 Q55 21 35 33 Z" fill="#2D1E24"/>
    <circle cx="44" cy="38" r="2.2" fill="#141019"/><circle cx="43.3" cy="37.3" r="0.7" fill="#FFFFFF"/>
    <circle cx="56" cy="38" r="2.2" fill="#141019"/><circle cx="55.3" cy="37.3" r="0.7" fill="#FFFFFF"/>
    <ellipse cx="39" cy="42" rx="3" ry="1.8" fill="#F69B94" fill-opacity="0.7"/>
    <ellipse cx="61" cy="42" rx="3" ry="1.8" fill="#F69B94" fill-opacity="0.7"/>
    <path d="M47 44 Q50 46.8 53 44" stroke="#6E352D" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="66" cy="70" r="8" fill="#99B19E" stroke="#7A9480" stroke-width="1.2"/>
    <polygon points="60,64 62,58 66,63" fill="#99B19E"/><polygon points="72,64 70,58 66,63" fill="#99B19E"/>
    <circle cx="64" cy="70" r="1.2" fill="#0A4B54"/><circle cx="68" cy="70" r="1.2" fill="#0A4B54"/>
  </svg>`,
  charis: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <path d="M29 36 A21 21 0 0 1 71 36" stroke="#C5CDD8" stroke-width="4.5" fill="none"/>
    <rect x="24" y="31" width="7" height="15" rx="3.5" fill="#D5DAE3" stroke="#9AA4B2"/>
    <rect x="69" y="31" width="7" height="15" rx="3.5" fill="#D5DAE3" stroke="#9AA4B2"/>
    <ellipse cx="50" cy="42" rx="20" ry="20" fill="#15141E"/>
    <rect x="34" y="56" width="32" height="30" rx="12" fill="#1C1C26"/>
    <circle cx="50" cy="40" r="14.5" fill="#FFF0E2"/>
    <path d="M35 35 H65 V27 Q50 20 35 27 Z" fill="#15141E"/>
    <path d="M62 34 Q66 52 63 68" stroke="#E5AF52" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="44" cy="41" r="2.2" fill="#141019"/><circle cx="43.3" cy="40.3" r="0.7" fill="#FFFFFF"/>
    <circle cx="56" cy="41" r="2.2" fill="#141019"/><circle cx="55.3" cy="40.3" r="0.7" fill="#FFFFFF"/>
    <ellipse cx="39.5" cy="44.5" rx="3" ry="1.7" fill="#F69B94" fill-opacity="0.7"/>
    <ellipse cx="60.5" cy="44.5" rx="3" ry="1.7" fill="#F69B94" fill-opacity="0.7"/>
    <path d="M47 46.5 Q50 49 53 46.5" stroke="#6E352D" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="24" y="64" width="15" height="11" rx="4" fill="#FFFDFA" stroke="#D8D2C8"/>
    <circle cx="35" cy="66" r="2.4" fill="#D91B3A"/>
  </svg>`,
};

export const ORNAMENT_SVG_MARKUP: Record<OrnamentType, string> = {
  star: FLAT_STAR_SVG_MARKUP,
  stocking: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <path d="M50 8 V18" stroke="#E5C158" stroke-width="3" stroke-linecap="round"/>
    <path d="M36 24 H64 V58 C64 70 55 82 38 82 C26 82 22 73 26 65 C30 58 36 58 36 50 Z" fill="#B81F36"/>
    <rect x="32" y="18" width="36" height="12" rx="6" fill="#FFF9EE"/>
    <circle cx="47" cy="48" r="2.4" fill="#120E18"/><circle cx="57" cy="48" r="2.4" fill="#120E18"/>
    <path d="M49 54 Q52 57 55 54" stroke="#120E18" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,
  gift_box: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <rect x="22" y="34" width="56" height="48" rx="10" fill="#25B3A6"/>
    <rect x="19" y="28" width="62" height="14" rx="5" fill="#2BC2B4"/>
    <rect x="46" y="28" width="8" height="54" fill="#FFF6E6"/>
    <rect x="22" y="52" width="56" height="7" fill="#FFF6E6"/>
    <ellipse cx="42" cy="24" rx="9" ry="5" transform="rotate(-18 42 24)" fill="#FFD166"/>
    <ellipse cx="58" cy="24" rx="9" ry="5" transform="rotate(18 58 24)" fill="#FFD166"/>
    <circle cx="38" cy="58" r="2.4" fill="#120E18"/><circle cx="62" cy="58" r="2.4" fill="#120E18"/>
    <path d="M46 65 Q50 68 54 65" stroke="#120E18" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,
  gingerbread: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <circle cx="50" cy="32" r="16" fill="#A96434"/>
    <rect x="34" y="46" width="32" height="32" rx="12" fill="#A96434"/>
    <rect x="18" y="48" width="64" height="12" rx="6" fill="#A96434"/>
    <circle cx="44" cy="30" r="2.4" fill="#120E18"/><circle cx="56" cy="30" r="2.4" fill="#120E18"/>
    <path d="M45 36 Q50 40 55 36" stroke="#FFF9EE" stroke-width="2" stroke-linecap="round"/>
    <circle cx="50" cy="57" r="3" fill="#E63946"/><circle cx="50" cy="68" r="3" fill="#2EC4B6"/>
  </svg>`,
  candy_cane: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
    <path d="M36 38 C36 20 64 20 64 38 V82" stroke="#FFF9F0" stroke-width="14" stroke-linecap="round"/>
    <path d="M36 38 C36 20 64 20 64 38 V82" stroke="#D9253B" stroke-width="14" stroke-dasharray="9 11" stroke-linecap="butt"/>
    <ellipse cx="64" cy="48" rx="9" ry="5" fill="#1B6B54"/>
  </svg>`,
};

/** Soft scalloped snow drift draped across the top edge of any postcard or letter modal */
export function SnowDrapeEdge() {
  return (
    <svg
      aria-hidden="true"
      className="snow-drape"
      viewBox="0 0 420 40"
      preserveAspectRatio="none"
      fill="none"
    >
      <path
        d="M0 0 H420 V12 C394 23, 368 9, 340 18 C312 27, 282 10, 254 15 C224 20, 196 8, 166 18 C134 28, 102 10, 72 17 C44 23, 20 11, 0 20 Z"
        fill="url(#cardSnowGrad)"
      />
      <path
        d="M22 11 C48 16, 72 10, 102 14"
        stroke="#FFFFFF"
        strokeOpacity="0.92"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M288 10 C316 16, 346 9, 378 13"
        stroke="#FFFFFF"
        strokeOpacity="0.88"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="56" cy="23" r="2.2" fill="#FFFFFF" fillOpacity="0.92" />
      <circle cx="356" cy="22" r="2" fill="#FFFFFF" fillOpacity="0.88" />
      <defs>
        <linearGradient id="cardSnowGrad" x1="210" y1="0" x2="210" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="0.7" stopColor="#F3F9FF" stopOpacity="0.94" />
          <stop offset="1" stopColor="#DCEBFF" stopOpacity="0.72" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function FlatBethlehemStarSvg({ size = 68 }: { size?: number }) {
  return (
    <span
      className="flat-star-emblem"
      style={{ width: size, height: size, display: 'inline-block' }}
      dangerouslySetInnerHTML={{ __html: FLAT_STAR_SVG_MARKUP }}
    />
  );
}

export function FlatCharacterSvg({
  characterId,
  size = 84,
}: {
  characterId: FriendCharacterId;
  size?: number;
}) {
  return (
    <span
      style={{ width: size, height: size, display: 'inline-block' }}
      dangerouslySetInnerHTML={{
        __html: CHARACTER_SVG_MARKUP[characterId] ?? CHARACTER_SVG_MARKUP.santa,
      }}
    />
  );
}

export function FlatOrnamentSvg({
  type,
  size = 66,
}: {
  type: OrnamentType;
  size?: number;
}) {
  return (
    <span
      style={{ width: size, height: size, display: 'inline-block' }}
      dangerouslySetInnerHTML={{
        __html: ORNAMENT_SVG_MARKUP[type] ?? ORNAMENT_SVG_MARKUP.star,
      }}
    />
  );
}
