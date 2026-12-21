import { useEffect, useState } from 'react';
import { PenLine, PhoneCall, PhoneOff } from 'lucide-react';
import {
  fetchSantaHotlineStatus,
  type SantaHotlineStatus,
} from '../../services/santaCallService';
import { soundFX } from '../../utils/soundEffects';
import { Letter } from './Letter';

export function WishEntryModal({
  onClose,
  onChooseWrite,
  onChooseCall,
}: {
  onClose: () => void;
  onChooseWrite: () => void;
  onChooseCall: () => void;
}) {
  const [hotline, setHotline] = useState<SantaHotlineStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchSantaHotlineStatus().then((status) => {
      if (!cancelled) setHotline(status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isChecking = hotline === null;
  const isAvailable = hotline?.available === true;
  const isFull = hotline !== null && !hotline.available;
  const isUsedByMe = hotline?.reason === 'ip_daily_limit';

  const callTagLabel = isChecking
    ? 'Checking…'
    : isAvailable
      ? 'Spots Open · Live'
      : isUsedByMe
        ? 'Used Today'
        : 'Quota Full';

  const callSubtext = isChecking
    ? 'Checking North Pole voice hotline availability…'
    : isAvailable
      ? 'Free voice spots are available right now — try talking to Santa live!'
      : isUsedByMe
        ? 'You’ve already called Santa today — come back tomorrow or write a Wish Card!'
        : 'Today’s free voice quota is full (resets daily at 16:00 UTC+8). Write a Wish instead!';

  return (
    <Letter title="North Pole Post & Hotline" close={onClose} theme="velvet">
      <div className="wish-entry">
        <p className="fc-eyebrow">THE WISHING TREE · 2026</p>
        <h2 className="wish-entry-title">Make a Christmas Wish</h2>
        <p className="wish-entry-sub">
          Write a velvet wish card or call Santa live — ELISA will hang your wish right on the tree!
        </p>

        <div className="wish-entry-grid">
          <button
            type="button"
            className="wish-entry-card"
            onClick={() => {
              soundFX.playChime(3);
              onChooseWrite();
            }}
          >
            <span className="wish-entry-icon wish-entry-icon--write" aria-hidden="true">
              <PenLine size={22} />
            </span>
            <span className="wish-entry-body">
              <span className="wish-entry-head">
                <strong>Write a Wish</strong>
                <em className="wish-entry-tag">Velvet Wish Card</em>
              </span>
              <small>Write your wish on a velvet card and watch ELISA hang it on the tree.</small>
            </span>
          </button>

          <button
            type="button"
            disabled={isChecking || isFull}
            className={`wish-entry-card wish-entry-card--hotline ${
              isAvailable ? 'is-available' : isFull ? 'is-full' : ''
            }`}
            onClick={() => {
              if (!isAvailable) return;
              soundFX.playChime(5);
              onChooseCall();
            }}
          >
            <span
              className={`wish-entry-icon ${
                isFull ? 'wish-entry-icon--disabled' : 'wish-entry-icon--call'
              }`}
              aria-hidden="true"
            >
              {isFull ? <PhoneOff size={21} /> : <PhoneCall size={22} />}
            </span>
            <span className="wish-entry-body">
              <span className="wish-entry-head">
                <strong>Call Out Santa</strong>
                <em
                  className={`wish-entry-tag ${
                    isAvailable
                      ? 'wish-entry-tag--live'
                      : isFull
                        ? 'wish-entry-tag--full'
                        : ''
                  }`}
                >
                  {isAvailable && <span className="wish-live-dot" aria-hidden="true" />}
                  {callTagLabel}
                </em>
              </span>
              <small>{callSubtext}</small>
            </span>
          </button>
        </div>

        <p className="wish-entry-note">
          {isFull
            ? '✦ Written wish cards are always open & unlimited'
            : '✦ Free voice spots open now · 1 call per visitor/day · Written wishes are unlimited'}
        </p>
      </div>
    </Letter>
  );
}
