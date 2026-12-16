import { useState } from 'react';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { WishText } from './ParchmentReaderModal';
import { Letter } from './Letter';
import { FlatOrnamentSvg, ORNAMENT_LABELS } from './PostcardArtwork';
import type { CreateWishInput, WishItem } from '../../types/wish';

export function WishCard({
  wish,
  onClose,
  onSubmit,
  step,
  index,
  count,
}: {
  wish: WishItem | null;
  onClose: () => void;
  onSubmit: (input: CreateWishInput) => Promise<void>;
  step: (direction: number) => void;
  index: number;
  count: number;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Letter title="Wish Card" close={onClose} busy={busy} theme="velvet">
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
            const author = String(data.get('author')).trim();
            const message = String(data.get('message')).trim();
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
          <fieldset disabled={busy}>
            <label className="field">
              FROM
              <input
                required
                name="author"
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
              {busy ? 'Sending…' : 'Hang my wish'}
            </button>
          </fieldset>
        </form>
      )}
    </Letter>
  );
}
