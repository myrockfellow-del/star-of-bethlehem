import { useMemo, useState } from 'react';
import { Check, Copy, Download, Mail, RefreshCw, Share2, Shuffle } from 'lucide-react';
import { BLESSING_VERSES } from '../../constants/blessings';
import {
  buildFriendShareUrl,
  buildLineShareUrl,
  cardRepository,
  type FriendCard,
  type FriendCardTheme,
} from '../../services/cardRepository';
import { saveFriendPostcard, shareFriendPostcardImage } from '../../utils/blessingCard';
import { soundFX } from '../../utils/soundEffects';
import { Letter } from './Letter';
import {
  FlatCharacterSvg,
  FRIEND_CHARACTERS,
  pickRandomCharacterId,
  type FriendCharacterId,
} from './PostcardArtwork';

export function FriendCardModal({
  initialCard,
  isRecipientView = false,
  onClose,
  onBack,
  onCreated,
  onSendReply,
}: {
  initialCard: FriendCard | null;
  isRecipientView?: boolean;
  onClose: () => void;
  onBack?: () => void;
  onCreated?: (card: FriendCard) => void;
  onSendReply?: () => void;
}) {
  const [savedCard, setSavedCard] = useState<FriendCard | null>(initialCard);
  const [toName, setToName] = useState('');
  const [fromName, setFromName] = useState('');
  const [message, setMessage] = useState('');
  const [verseIndex, setVerseIndex] = useState(() =>
    Math.floor(Math.random() * BLESSING_VERSES.length)
  );
  const [characterId, setCharacterId] = useState<FriendCharacterId>(() =>
    pickRandomCharacterId()
  );
  const [theme, setTheme] = useState<FriendCardTheme>(initialCard?.theme ?? 'velvet');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const activeCard = savedCard;
  const activeTheme: FriendCardTheme = activeCard?.theme ?? theme;
  const activeVerse =
    BLESSING_VERSES[activeCard ? activeCard.verseIndex : verseIndex] ?? BLESSING_VERSES[0];
  const activeCharId: FriendCharacterId = activeCard ? activeCard.characterId : characterId;
  const activeCharMeta = useMemo(
    () => FRIEND_CHARACTERS.find((c) => c.id === activeCharId) ?? FRIEND_CHARACTERS[0],
    [activeCharId]
  );

  const shareUrl = activeCard ? buildFriendShareUrl(activeCard.id) : '';

  const cycleVerse = () => {
    soundFX.playChime(2);
    setVerseIndex((i) => (i + 1) % BLESSING_VERSES.length);
  };

  const cycleCharacter = () => {
    soundFX.playChime(4);
    const curIdx = FRIEND_CHARACTERS.findIndex((c) => c.id === characterId);
    const next = FRIEND_CHARACTERS[(curIdx + 1) % FRIEND_CHARACTERS.length];
    if (next) setCharacterId(next.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanTo = toName.trim();
    const cleanFrom = fromName.trim();
    const cleanMsg = message.trim();
    if (!cleanTo || !cleanFrom || !cleanMsg) {
      setError('Please fill in your friend’s name, your blessing, and your name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await cardRepository.createCard({
        toName: cleanTo,
        fromName: cleanFrom,
        message: cleanMsg,
        verseIndex,
        characterId,
        theme,
      });
      setSavedCard(created);
      soundFX.playWishLanded();
      onCreated?.(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seal card. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      soundFX.playChime(5);
      setStatus('Link copied!');
    } catch {
      setStatus('Copy the link from the box below.');
    }
  };

  const handleSaveImage = async () => {
    if (!activeCard) return;
    try {
      soundFX.playChime(3);
      await saveFriendPostcard(activeCard, activeVerse);
      setStatus('Saved 1080×1350 card PNG!');
    } catch {
      setStatus('Could not save image on this browser.');
    }
  };

  const handleShareImage = async () => {
    if (!activeCard) return;
    try {
      soundFX.playChime(4);
      const outcome = await shareFriendPostcardImage(activeCard, activeVerse, shareUrl);
      setStatus(outcome === 'shared' ? 'Shared!' : 'Saved card image!');
    } catch {
      // User cancelled native share sheet
    }
  };

  return (
    <Letter
      title={activeCard ? `Christmas Card for ${activeCard.toName}` : 'Send a Wish Card'}
      close={onClose}
      onBack={!isRecipientView ? onBack : undefined}
      busy={busy}
      theme={activeTheme}
    >
      {/* Top Scripture Verse */}
      <div className="fc-scripture">
        <p className="fc-eyebrow">STAR OF BETHLEHEM · 2026</p>
        <blockquote>“{activeVerse.text}”</blockquote>
        <cite>{activeVerse.ref}</cite>
        {!activeCard && (
          <div className="fc-mini-tools">
            <button type="button" className="fc-chip" onClick={cycleVerse}>
              <RefreshCw size={12} /> Next verse
            </button>
            <button
              type="button"
              className="fc-chip"
              onClick={() => setTheme((t) => (t === 'velvet' ? 'vellum' : 'velvet'))}
            >
              {theme === 'velvet' ? 'Style: Velvet Red' : 'Style: Warm Vellum'}
            </button>
          </div>
        )}
      </div>

      <div className="fc-divider" aria-hidden="true">
        <span />
        <i>✧</i>
        <span />
      </div>

      {activeCard ? (
        /* ===== POSTCARD PREVIEW & SHARE / RECIPIENT VIEW ===== */
        <div className="fc-preview">
          <p className="fc-dear">
            Dear <bdi>{activeCard.toName}</bdi>,
          </p>
          <p className="fc-message">{activeCard.message}</p>
          <p className="fc-from">
            With warmth, <bdi>{activeCard.fromName}</bdi>
          </p>

          <div className="fc-character-slot">
            <FlatCharacterSvg characterId={activeCharId} size={86} />
            <small>{activeCharMeta.caption}</small>
          </div>

          {status && (
            <p className="fc-status" role="status" aria-live="polite">
              ✦ {status}
            </p>
          )}

          {isRecipientView ? (
            <div className="fc-actions">
              <button type="button" className="seal" onClick={onClose}>
                Explore the 3D Tree
              </button>
              <div className="fc-action-grid">
                <button type="button" className="fc-btn" onClick={handleSaveImage}>
                  <Download size={15} /> Save PNG
                </button>
                <button
                  type="button"
                  className="fc-btn"
                  onClick={() => {
                    soundFX.playChime(3);
                    onSendReply?.();
                  }}
                >
                  <Mail size={15} /> Send a Card Back
                </button>
              </div>
            </div>
          ) : (
            <div className="fc-actions">
              <a
                className="fc-line-btn"
                href={buildLineShareUrl(activeCard)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => soundFX.playChime(5)}
              >
                <Share2 size={16} /> Share to LINE
              </a>
              <div className="fc-action-grid">
                <button type="button" className="fc-btn" onClick={handleCopyLink}>
                  {status === 'Link copied!' ? <Check size={15} /> : <Copy size={15} />}
                  Copy Link
                </button>
                <button type="button" className="fc-btn" onClick={handleSaveImage}>
                  <Download size={15} /> Save PNG
                </button>
                <button type="button" className="fc-btn fc-btn--wide" onClick={handleShareImage}>
                  <Share2 size={15} /> Share Image (IG / Social)
                </button>
              </div>
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Shareable card URL"
                className="fc-url-box"
                onFocus={(e) => e.currentTarget.select()}
              />
            </div>
          )}
        </div>
      ) : (
        /* ===== COMPOSE A FRIEND WISH CARD ===== */
        <form onSubmit={handleSubmit} className="fc-form">
          <fieldset disabled={busy}>
            <label className="field">
              TO (FRIEND’S NAME)
              <input
                required
                value={toName}
                onChange={(e) => setToName(e.target.value)}
                autoComplete="off"
                placeholder="e.g. Emily"
                maxLength={24}
              />
            </label>

            <label className="field">
              <span className="fc-label-row">
                <span>YOUR BLESSING</span>
                <span className="fc-counter">{message.length} / 140</span>
              </span>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a warm Christmas wish for your friend…"
                maxLength={140}
              />
            </label>

            <label className="field">
              FROM
              <input
                required
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                autoComplete="off"
                placeholder="Your name"
                maxLength={24}
              />
            </label>

            {/* Random Flat Character Picker */}
            <div className="fc-character-picker">
              <FlatCharacterSvg characterId={activeCharId} size={74} />
              <div className="fc-character-picker-info">
                <strong>{activeCharMeta.name}</strong>
                <span>Random companion on your postcard</span>
                <button type="button" className="fc-chip" onClick={cycleCharacter}>
                  <Shuffle size={12} /> Switch friend
                </button>
              </div>
            </div>

            {error && <p role="alert">{error}</p>}

            <button type="submit" className="seal">
              <Mail size={17} />
              {busy ? 'Sealing card…' : 'Create & Share Wish Card'}
            </button>
          </fieldset>
        </form>
      )}
    </Letter>
  );
}
