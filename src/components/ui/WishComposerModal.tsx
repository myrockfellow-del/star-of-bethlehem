import { useState } from 'react';
import { ArrowLeft, ArrowRight, Mail, Sparkles } from 'lucide-react';
import { WishText } from './ParchmentReaderModal';
import { Letter } from './Letter';
import { FlatOrnamentSvg, ORNAMENT_LABELS } from './PostcardArtwork';
import type { CreateWishInput, WishItem } from '../../types/wish';

export function WishCard({
  wish,
  initialDraft,
  fromSantaCall = false,
  onClose,
  onBack,
  onSubmit,
  step,
  index,
  count,
}: {
  wish: WishItem | null;
  initialDraft?: { author: string; message: string } | null;
  fromSantaCall?: boolean;
  onClose: () => void;
  onBack?: () => void;
  onSubmit: (input: CreateWishInput) => Promise<void>;
  step: (direction: number) => void;
  index: number;
  count: number;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [authorVal, setAuthorVal] = useState(initialDraft?.author ?? '');
  const [messageVal, setMessageVal] = useState(initialDraft?.message ?? '');

  return (
    <Letter
      title="Wish Card"
      close={onClose}
      onBack={!wish ? onBack : undefined}
      busy={busy}
      theme="velvet"
    >
      <h2>WISH CARD</h2>
      {wish ? (
        <>
          <WishText wish={wish} />
          <div className="wish-ornament-foot">
            <FlatOrnamentSvg type={wish.ornamentType} size={70} />
            <small>{ORNAMENT_LABELS[wish.ornamentType]}</small>
          </div>
          <nav className="pages" aria-label="Browse wishes">
            <button disabled={count < 2} onClick={() => step(-1)}>
              <ArrowLeft size={16} /> Previous
            </button>
            <span>
              {index + 1} / {count}
            </span>
            <button disabled={count < 2} onClick={() => step(1)}>
              Next <ArrowRight size={16} />
            </button>
          </nav>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const data = new FormData(e.currentTarget);
            const author = authorVal.trim();
            const message = messageVal.trim();
            if (!author || !message || !data.has('publish'))
              return setError('Enter your nickname and wish, then confirm sharing.');
            setBusy(true);
            setError('');
            try {
              await onSubmit({ author, message, isPublic: true });
            } catch {
              setError('Delivery unconfirmed. Check the tree before trying again.');
              setBusy(false);
            }
          }}
        >
          {fromSantaCall && (
            <p className="santa-transcribed-badge">
              <Sparkles size={14} /> Santa wrote down your wish — review &amp; hang it on the tree!
            </p>
          )}
          <fieldset disabled={busy}>
            <label className="field">
              FROM
              <input
                required
                name="author"
                value={authorVal}
                onChange={(e) => setAuthorVal(e.target.value)}
                autoComplete="off"
                placeholder="Your nickname"
                maxLength={24}
              />
            </label>
            <label className="field">
              MY WISH
              <textarea
                required
                name="message"
                value={messageVal}
                onChange={(e) => setMessageVal(e.target.value)}
                rows={3}
                placeholder="This Christmas, I wish…"
                maxLength={240}
              />
            </label>
            <label className="consent">
              <input required type="checkbox" name="publish" />
              <span>
                I understand that{' '}
                <strong>everyone can read my nickname and wish.</strong> I’ll keep
                personal details private.
              </span>
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="seal">
              <Mail size={17} />
              {busy ? 'Sending…' : 'Hang my wish on the tree'}
            </button>
          </fieldset>
        </form>
      )}
    </Letter>
  );
}
