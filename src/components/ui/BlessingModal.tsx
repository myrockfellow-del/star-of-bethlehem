import { useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';
import type { BlessingVerse } from '../../constants/blessings';

interface BlessingModalProps {
  open: boolean;
  author: string;
  verse: BlessingVerse | null;
  onClose: () => void;
}

/**
 * Section 6: Post-Wish Blessing Modal ("來自 Santa 的回禮小卡")
 * Pops up automatically right after the wish lands on the tree & Star of Bethlehem shines.
 */
export function BlessingModal({
  open,
  author,
  verse,
  onClose,
}: BlessingModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open || !verse) return null;

  const handleCopy = async () => {
    const shareText = "Merry Christmas, " + author + "!\n" + verse.text + " — " + verse.ref;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1128]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="parchment-card relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-dashed border-[#FFD166] p-6 text-center sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top warm gold glow ribbon */}
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD166] to-[#E5C158] shadow-[0_0_28px_rgba(255,209,102,0.75)]">
          <Sparkles className="h-8 w-8 text-[#7B1E26]" />
        </div>

        <p className="font-en-sub text-xs font-bold uppercase tracking-widest text-[#7B1E26]/80">
          Gift From Santa & Star of Bethlehem
        </p>

        {/* Fixed Title per Section 6 */}
        <h2 className="font-zh mt-1.5 text-xl font-black text-[#2B2118] sm:text-2xl">
          Merry Christmas, {author}!
        </h2>

        <p className="mt-1.5 text-xs font-medium text-[#2B2118]/70">
          Your wish is on the tree. Here is a blessing for you.
        </p>

        {/* Random Bible Verse Card */}
        <div className="my-5 rounded-2xl border border-[#E5C158]/60 bg-gradient-to-b from-[#FFFDF9] to-[#F7EEDB] px-5 py-5 shadow-inner">
          <p className="font-zh text-base font-bold leading-relaxed text-[#2B2118]">
            {verse.text}
          </p>
          <p className="mt-2.5 text-xs font-bold tracking-wide text-[#7B1E26]">
            — {verse.ref}
          </p>
        </div>

        {/* Two Interactive Action Buttons per Section 6 */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#D5CBBF] bg-white px-4 py-2.5 text-xs font-bold text-[#2B2118] transition hover:border-[#E5C158] hover:bg-[#FFF9ED]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#1F4538]" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy blessing
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#E63946] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] shadow-[0_8px_20px_rgba(230,57,70,0.38)] transition hover:scale-[1.02] hover:bg-[#D62E3B]"
          >
            Back to the tree
          </button>
        </div>
      </div>
    </div>
  );
}
