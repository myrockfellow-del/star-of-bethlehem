import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { ORNAMENT_OPTIONS, type WishItem } from '../../types/wish';
import { OrnamentPreviewSvg } from './OrnamentPreviewSvg';

interface ParchmentReaderModalProps {
  wishes: WishItem[];
  selectedWishId: string | null;
  onSelectWishId: (id: string) => void;
  onClose: () => void;
  onOpenCompose: () => void;
}

/**
 * 2D Parchment Wish Reader (#FAF7F2 background, #2B2118 deep cocoa text)
 * Supports left/right pagination through all stored wishes (up to 50).
 */
export function ParchmentReaderModal({
  wishes,
  selectedWishId,
  onSelectWishId,
  onClose,
  onOpenCompose,
}: ParchmentReaderModalProps) {
  if (!selectedWishId || wishes.length === 0) return null;

  const currentIndex = Math.max(
    0,
    wishes.findIndex((w) => w.id === selectedWishId)
  );
  const current = wishes[currentIndex] ?? wishes[0];
  const meta = ORNAMENT_OPTIONS.find((o) => o.type === current.ornamentType);

  const handlePrev = () => {
    const prevIdx = (currentIndex - 1 + wishes.length) % wishes.length;
    onSelectWishId(wishes[prevIdx].id);
  };

  const handleNext = () => {
    const nextIdx = (currentIndex + 1) % wishes.length;
    onSelectWishId(wishes[nextIdx].id);
  };

  const dateText = new Date(current.createdAt).toLocaleDateString('zh-TW', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1128]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-card relative w-full max-w-md rounded-3xl border-2 border-dashed border-[#E5C158]/85 p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉閱讀器"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#2B2118]/8 text-[#2B2118] transition hover:bg-[#2B2118]/15"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Ornament & Status Badge */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E5C158]/55 bg-[#FFF9ED] shadow-inner">
            <OrnamentPreviewSvg type={current.ornamentType} className="h-13 w-13" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-zh text-lg font-black text-[#2B2118]">
                {current.author}
              </span>
              {current.isOnTree ? (
                <span className="rounded-full bg-[#437664]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#1F4538]">
                  🎄 正掛在樹上 #{(current.slotIndex ?? 0) + 1}
                </span>
              ) : (
                <span className="rounded-full bg-[#734F3E]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#734F3E]">
                  📦 珍藏願望庫
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#2B2118]/60">
              {meta?.label} · {dateText}
            </p>
          </div>
        </div>

        {/* Wish Body */}
        <div className="my-5 rounded-2xl border border-[#E5C158]/40 bg-white/75 p-5 shadow-inner">
          <p className="font-zh text-base font-bold leading-relaxed text-[#2B2118]">
            「{current.message}」
          </p>
        </div>

        {/* Pagination through all up to 50 stored wishes */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D5CBBF] bg-white/80 px-3.5 py-2 text-xs font-bold text-[#2B2118] transition hover:border-[#E5C158] hover:bg-[#FFF9ED]"
          >
            <ChevronLeft className="h-4 w-4" />
            上一則
          </button>

          <span className="font-en-sub text-xs font-bold text-[#2B2118]/65">
            {currentIndex + 1} / {wishes.length}
          </span>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D5CBBF] bg-white/80 px-3.5 py-2 text-xs font-bold text-[#2B2118] transition hover:border-[#E5C158] hover:bg-[#FFF9ED]"
          >
            下一則
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Quick link to write own wish */}
        <div className="mt-4 border-t border-[#D5CBBF]/60 pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCompose();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#D93848] transition hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            我也想寫下一個聖誕願望掛上樹
          </button>
        </div>
      </div>
    </div>
  );
}
