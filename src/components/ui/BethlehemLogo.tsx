interface BethlehemLogoProps {
  compact?: boolean;
}

/**
 * Section 7: Woven plush toy-tag Logo component using Zen Maru Gothic + Fredoka + Quicksand,
 * pulsing 4-point Bethlehem Star SVG, and dashed stitched border.
 */
export function BethlehemLogo({ compact = false }: BethlehemLogoProps) {
  return (
    <div
      className={`stitched-tag pointer-events-auto inline-flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#E5C158]/80 backdrop-blur-md transition-all duration-500 ${
        compact ? 'px-3.5 py-2' : 'px-5 py-3'
      }`}
    >
      {/* Breathing Bethlehem 4-Point Star SVG */}
      <div className="animate-star-breathe flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A1128]/55 ring-1 ring-[#FFD166]/45">
        <svg
          viewBox="0 0 48 48"
          className="h-7 w-7"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M24 3L28.5 18.5L44 24L28.5 29.5L24 45L19.5 29.5L4 24L19.5 18.5L24 3Z"
            fill="#FFD166"
          />
          <path
            d="M24 10L26.2 21.8L38 24L26.2 26.2L24 38L21.8 26.2L10 24L21.8 21.8L24 10Z"
            fill="#FFF7DA"
          />
          <circle cx="21.5" cy="24" r="1.4" fill="#111111" />
          <circle cx="26.5" cy="24" r="1.4" fill="#111111" />
        </svg>
      </div>

      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <h1
            className={`font-zh font-black tracking-wide text-[#FAF7F2] ${
              compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            The Wishing Tree
          </h1>
          <span className="hidden text-xs font-bold text-[#FFD166]/90 sm:inline">
            · Christmas 2026
          </span>
        </div>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="font-en-display text-xs font-bold tracking-wide text-[#E5C158]">
            Star of Bethlehem
          </span>
          <span className="font-en-sub text-[10px] font-bold uppercase tracking-widest text-[#F3EDE2]/75">
            A Pop-Up Noel
          </span>
        </div>
      </div>
    </div>
  );
}
