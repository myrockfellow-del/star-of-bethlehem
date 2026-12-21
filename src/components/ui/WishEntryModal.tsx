import { PenLine, PhoneCall } from 'lucide-react';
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
            className="wish-entry-card wish-entry-card--hotline"
            onClick={() => {
              soundFX.playChime(5);
              onChooseCall();
            }}
          >
            <span className="wish-entry-icon wish-entry-icon--call" aria-hidden="true">
              <PhoneCall size={22} />
            </span>
            <span className="wish-entry-body">
              <span className="wish-entry-head">
                <strong>Call Out Santa</strong>
                <em className="wish-entry-tag wish-entry-tag--live">Live Voice · 60s</em>
              </span>
              <small>Tell Santa your wish live — he’ll hang it straight onto the tree!</small>
            </span>
          </button>
        </div>

        <p className="wish-entry-note">
          ✦ 1 live North Pole call per day · Written wish cards are always unlimited
        </p>
      </div>
    </Letter>
  );
}
