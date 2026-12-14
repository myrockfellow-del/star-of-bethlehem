import { useState, type FormEvent } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { ORNAMENT_OPTIONS, type CreateWishInput, type OrnamentType } from '../../types/wish';
import { OrnamentPreviewSvg } from './OrnamentPreviewSvg';

interface WishComposerModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: CreateWishInput) => void;
}

export function WishComposerModal({
  open,
  onClose,
  onSubmit,
}: WishComposerModalProps) {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [ornamentType, setOrnamentType] = useState<OrnamentType>('gingerbread');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedAuthor = author.trim();
    const trimmedMsg = message.trim();

    if (!trimmedAuthor) {
      setError('請留下你的名字或暱稱喔 ✨');
      return;
    }
    if (!trimmedMsg) {
      setError('請寫下一句聖誕願望或祝福吧 🎄');
      return;
    }

    onSubmit({
      author: trimmedAuthor,
      message: trimmedMsg,
      ornamentType,
    });

    setAuthor('');
    setMessage('');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1128]/72 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="parchment-card relative w-full max-w-lg rounded-3xl border-2 border-dashed border-[#E5C158]/80 p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉視窗"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#2B2118]/8 text-[#2B2118] transition hover:bg-[#2B2118]/15"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D93848] text-[#FAF7F2] shadow-md">
            <Sparkles className="h-6 w-6 text-[#FFD166]" />
          </div>
          <div>
            <h2 className="font-zh text-xl font-black text-[#2B2118]">
              寫一張北極聖誕許願卡
            </h2>
            <p className="text-xs font-medium text-[#2B2118]/70">
              投入紅絨毛郵筒後，願望將化作金色流光掛上聖誕樹！
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 5 Jellycat Felt Ornament Selector */}
          <div>
            <label className="mb-2 block text-xs font-bold tracking-wide text-[#2B2118]/85">
              1. 挑選你的 Jellycat 毛氈豆豆眼吊飾
            </label>
            <div className="grid grid-cols-5 gap-2">
              {ORNAMENT_OPTIONS.map((opt) => {
                const selected = ornamentType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setOrnamentType(opt.type)}
                    className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 p-2 text-center transition-all ${
                      selected
                        ? 'scale-[1.03] border-[#E63946] bg-[#FFF4E0] shadow-md'
                        : 'border-[#D5CBBF]/70 bg-white/60 hover:border-[#E5C158]'
                    }`}
                  >
                    <OrnamentPreviewSvg type={opt.type} className="h-10 w-10" />
                    <span className="mt-1 text-[11px] font-bold leading-tight text-[#2B2118]">
                      {opt.label.replace('微笑', '').replace('紅白條紋', '').replace('胖嘟嘟', '').replace('閃亮絨毛', '').replace('蝴蝶結', '')}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-center text-[11px] font-medium text-[#7B1E26]">
              已選：
              {ORNAMENT_OPTIONS.find((o) => o.type === ornamentType)?.label}（
              {ORNAMENT_OPTIONS.find((o) => o.type === ornamentType)?.subtitle}）
            </p>
          </div>

          {/* Author input */}
          <div>
            <label
              htmlFor="wish-author"
              className="mb-1.5 block text-xs font-bold tracking-wide text-[#2B2118]/85"
            >
              2. 你的名字 / 暱稱
            </label>
            <input
              id="wish-author"
              type="text"
              maxLength={18}
              value={author}
              onChange={(e) => {
                setAuthor(e.target.value);
                if (error) setError('');
              }}
              placeholder="例如：Charis、小星..."
              className="w-full rounded-xl border border-[#D5CBBF] bg-white/90 px-3.5 py-2.5 text-sm font-medium text-[#2B2118] outline-none transition focus:border-[#E63946] focus:ring-2 focus:ring-[#E63946]/20"
            />
          </div>

          {/* Message textarea */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="wish-message"
                className="text-xs font-bold tracking-wide text-[#2B2118]/85"
              >
                3. 聖誕願望或祝福
              </label>
              <span className="text-[11px] text-[#2B2118]/50">
                {message.length} / 100
              </span>
            </div>
            <textarea
              id="wish-message"
              rows={3}
              maxLength={100}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError('');
              }}
              placeholder="寫下你最想對聖誕老公公說的心願，或送給大家的祝福..."
              className="w-full resize-none rounded-xl border border-[#D5CBBF] bg-white/90 px-3.5 py-2.5 text-sm font-medium text-[#2B2118] outline-none transition focus:border-[#E63946] focus:ring-2 focus:ring-[#E63946]/20"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#E63946]/10 px-3 py-2 text-xs font-bold text-[#B91C1C]">
              {error}
            </p>
          )}

          {/* Submit CTA */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full px-4 py-2.5 text-sm font-bold text-[#2B2118]/70 transition hover:bg-[#2B2118]/8"
            >
              先等等
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#E63946] px-6 py-2.5 text-sm font-bold text-[#FAF7F2] shadow-[0_8px_20px_rgba(230,57,70,0.4)] transition hover:scale-[1.02] hover:bg-[#D62E3B] active:scale-95"
            >
              <Send className="h-4 w-4" />
              投入郵筒，掛上聖誕樹！
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
