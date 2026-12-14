import type { OrnamentType } from '../../types/wish';

interface OrnamentPreviewSvgProps {
  type: OrnamentType;
  className?: string;
}

/** Handcrafted Jellycat beady-eye felt ornament vector icons for 2D modals */
export function OrnamentPreviewSvg({
  type,
  className = 'h-12 w-12',
}: OrnamentPreviewSvgProps) {
  switch (type) {
    case 'gingerbread':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="32" y1="3" x2="32" y2="12" stroke="#E5C158" strokeWidth="2.5" />
          <circle cx="32" cy="22" r="11" fill="#B57445" />
          <rect x="20" y="30" width="24" height="20" rx="10" fill="#B57445" />
          <rect x="11" y="32" width="14" height="7" rx="3.5" fill="#B57445" />
          <rect x="39" y="32" width="14" height="7" rx="3.5" fill="#B57445" />
          <rect x="23" y="48" width="6" height="10" rx="3" fill="#734F3E" />
          <rect x="35" y="48" width="6" height="10" rx="3" fill="#734F3E" />
          <circle cx="28" cy="22" r="2.2" fill="#111111" />
          <circle cx="36" cy="22" r="2.2" fill="#111111" />
          <circle cx="27.3" cy="21.2" r="0.8" fill="#FFFFFF" />
          <circle cx="35.3" cy="21.2" r="0.8" fill="#FFFFFF" />
          <path d="M29 26 Q32 28.8 35 26" stroke="#111111" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="37" r="2.2" fill="#FAF7F2" />
          <circle cx="32" cy="44" r="2.2" fill="#FAF7F2" />
        </svg>
      );

    case 'stocking':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="32" y1="3" x2="32" y2="12" stroke="#E5C158" strokeWidth="2.5" />
          <path
            d="M22 18 H42 V40 C42 46 49 46 49 52 C49 57 44 59 37 59 H26 C21 59 19 54 22 46 V18 Z"
            fill="#D93848"
          />
          <rect x="22" y="29" width="20" height="6" fill="#FAF7F2" />
          <rect x="19" y="11" width="26" height="10" rx="5" fill="#FAF7F2" />
          <circle cx="28" cy="39" r="2.1" fill="#111111" />
          <circle cx="36" cy="39" r="2.1" fill="#111111" />
          <circle cx="27.4" cy="38.3" r="0.75" fill="#FFFFFF" />
          <circle cx="35.4" cy="38.3" r="0.75" fill="#FFFFFF" />
          <path d="M29.5 42.5 Q32 44.8 34.5 42.5" stroke="#111111" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'candy_cane':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="34" y1="3" x2="34" y2="11" stroke="#E5C158" strokeWidth="2.5" />
          <path
            d="M27 54 V24 C27 14 43 14 43 24"
            stroke="#FAF7F2"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M27 54 V24 C27 14 43 14 43 24"
            stroke="#E63946"
            strokeWidth="12"
            strokeDasharray="6 7"
            strokeLinecap="round"
            fill="none"
          />
          <rect x="20" y="30" width="14" height="5" rx="2.5" fill="#1F4538" />
          <circle cx="24" cy="41" r="2" fill="#111111" />
          <circle cx="30" cy="41" r="2" fill="#111111" />
          <path d="M25.5 44.2 Q27 46 28.5 44.2" stroke="#111111" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'star':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="32" y1="3" x2="32" y2="12" stroke="#E5C158" strokeWidth="2.5" />
          <path
            d="M32 10 L38.5 23.5 L53 25.5 L42.5 36 L45 50.5 L32 43.5 L19 50.5 L21.5 36 L11 25.5 L25.5 23.5 Z"
            fill="#FFBE0B"
            stroke="#FFD166"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="27.5" cy="31.5" r="2.2" fill="#111111" />
          <circle cx="36.5" cy="31.5" r="2.2" fill="#111111" />
          <circle cx="26.8" cy="30.8" r="0.8" fill="#FFFFFF" />
          <circle cx="35.8" cy="30.8" r="0.8" fill="#FFFFFF" />
          <path d="M29.5 35.5 Q32 38 34.5 35.5" stroke="#111111" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'gift_box':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="32" y1="3" x2="32" y2="14" stroke="#E5C158" strokeWidth="2.5" />
          <rect x="16" y="20" width="32" height="28" rx="6" fill="#2EC4B6" />
          <rect x="29" y="20" width="6" height="28" fill="#E5C158" />
          <rect x="16" y="31" width="32" height="6" fill="#E5C158" />
          <circle cx="26" cy="18" r="5" fill="#E5C158" />
          <circle cx="38" cy="18" r="5" fill="#E5C158" />
          <rect x="23" y="48" width="5.5" height="9" rx="2.75" fill="#734F3E" />
          <rect x="35.5" y="48" width="5.5" height="9" rx="2.75" fill="#734F3E" />
          <circle cx="26.5" cy="35" r="2.1" fill="#111111" />
          <circle cx="37.5" cy="35" r="2.1" fill="#111111" />
          <circle cx="25.9" cy="34.3" r="0.75" fill="#FFFFFF" />
          <circle cx="36.9" cy="34.3" r="0.75" fill="#FFFFFF" />
          <path d="M29.5 39.2 Q32 41.5 34.5 39.2" stroke="#111111" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
}
