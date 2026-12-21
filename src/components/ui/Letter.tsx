import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { FlatBethlehemStarSvg } from './PostcardArtwork';

export function Letter({
  title,
  children,
  close,
  onBack,
  hideStar = false,
  busy = false,
  theme = 'velvet',
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  onBack?: () => void;
  hideStar?: boolean;
  busy?: boolean;
  theme?: 'velvet' | 'vellum';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    // Focus the dialog container instead of the first top-left button (avoids stuck yellow ring on iOS!)
    el.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className={`letter letter--${theme}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="folio">
        {onBack && (
          <button
            type="button"
            className="back-btn"
            disabled={busy}
            onClick={onBack}
            aria-label="Back to options"
          >
            <ArrowLeft size={19} />
          </button>
        )}
        <button
          type="button"
          className="dismiss"
          disabled={busy}
          onClick={close}
          aria-label="Close"
        >
          <X size={19} />
        </button>
        {!hideStar && (
          <div className="letter-star-head">
            <FlatBethlehemStarSvg size={70} />
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
