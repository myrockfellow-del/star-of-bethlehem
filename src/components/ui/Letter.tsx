import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { FlatBethlehemStarSvg } from './PostcardArtwork';

export function Letter({
  title,
  children,
  close,
  busy = false,
  theme = 'velvet',
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
  theme?: 'velvet' | 'vellum';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`letter letter--${theme}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="folio">
        <button
          type="button"
          className="dismiss"
          disabled={busy}
          onClick={close}
          aria-label="Close"
        >
          <X size={19} />
        </button>
        <div className="letter-star-head">
          <FlatBethlehemStarSvg size={70} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
