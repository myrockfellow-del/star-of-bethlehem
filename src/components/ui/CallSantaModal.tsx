import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PenLine, PhoneCall, PhoneOff, Radio, Snowflake, Sparkles } from 'lucide-react';
import {
  SantaHotlineController,
  type CapturedSantaWish,
  type SantaCallState,
  type SantaEndReason,
} from '../../services/santaCallService';
import { isInAppBrowser } from '../../utils/deviceTier';
import { soundFX } from '../../utils/soundEffects';
import { Letter } from './Letter';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function AnimatedSantaAvatar({
  state,
  micLevel,
  santaLevel,
}: {
  state: SantaCallState;
  micLevel: number;
  santaLevel: number;
}) {
  const isConnecting = state === 'connecting';
  const isListening = state === 'listening';
  const isSpeaking = state === 'speaking';
  // Keep reactive ring strictly bounded (<= 1.16) so it never clips or bursts outside the card!
  const ringScale = isListening
    ? 1 + Math.min(0.16, micLevel * 0.24)
    : isSpeaking
      ? 1.04 + Math.min(0.12, santaLevel * 0.2)
      : 1;

  return (
    <div
      className={`santa-avatar-stage santa-avatar-stage--${state}`}
      style={
        {
          '--mic-scale': String(ringScale),
          '--santa-glow': String(isSpeaking ? 0.55 + Math.min(0.42, santaLevel * 0.65) : 0.26),
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {/* Dynamic outer reactive soundwave / halo rings cleanly contained inside stage */}
      <span className="santa-ring santa-ring--outer" />
      <span className="santa-ring santa-ring--inner" />

      {/* Real 3D Scene SphericalMochiSanta Portrait Medallion (zero overflow, crisp gold rim) */}
      <div className="santa-portrait-shell">
        <img
          src={`${import.meta.env.BASE_URL}santa-avatar.jpg`}
          alt="3D Plush Santa Claus"
          className="santa-portrait-img"
          draggable={false}
        />
      </div>

      {/* Live status indicator dot */}
      {isConnecting && <span className="santa-badge-dot santa-badge-dot--dial" />}
      {isListening && <span className="santa-badge-dot santa-badge-dot--live" />}
      {isSpeaking && <span className="santa-badge-dot santa-badge-dot--speak" />}
    </div>
  );
}

export function CallSantaModal({
  onClose,
  onBack,
  onSwitchToWrite,
  onOpenWishCard,
}: {
  onClose: () => void;
  onBack: () => void;
  onSwitchToWrite: () => void;
  onOpenWishCard: (draft: { author: string; message: string } | null) => void;
}) {
  const controllerRef = useRef<SantaHotlineController | null>(null);
  const autoOpenedRef = useRef(false);
  const [callState, setCallState] = useState<SantaCallState>('connecting');
  const [remainingSec, setRemainingSec] = useState(60);
  const [farewellWindow, setFarewellWindow] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [santaLevel, setSantaLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  const [capturedWish, setCapturedWish] = useState<CapturedSantaWish | null>(null);
  const [endReason, setEndReason] = useState<SantaEndReason | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);
  const [inAppWarn] = useState(() => isInAppBrowser());

  const startCall = () => {
    autoOpenedRef.current = false;
    setErrorInfo(null);
    setEndReason(null);
    setCapturedWish(null);
    setMuted(false);
    setRemainingSec(60);
    setFarewellWindow(false);
    setCallState('connecting');

    const prev = controllerRef.current;
    if (prev) {
      void prev.end('user');
    }

    const ctrl = new SantaHotlineController({
      onStateChange: (next) => setCallState(next),
      onCountdown: (sec, isFarewell) => {
        setRemainingSec(sec);
        setFarewellWindow(isFarewell);
      },
      onLevels: (mic, santa) => {
        setMicLevel(mic);
        setSantaLevel(santa);
      },
      onWishCaptured: (draft) => {
        setCapturedWish(draft);
        soundFX.playChime(5);
      },
      onEnded: (reason, finalWish) => {
        setEndReason(reason);
        setMicLevel(0);
        setSantaLevel(0);
        if (finalWish) {
          setCapturedWish(finalWish);
          if (!autoOpenedRef.current) {
            autoOpenedRef.current = true;
            // Seamlessly hand off to the pre-filled Velvet Wish Card so ELISA can hang it on the 3D tree!
            window.setTimeout(() => {
              onOpenWishCard({ author: finalWish.author, message: finalWish.wish });
            }, 360);
          }
        }
      },
      onError: (code, message) => {
        setErrorInfo({ code, message });
      },
    });
    controllerRef.current = ctrl;
    void ctrl.start();
  };

  useEffect(() => {
    soundFX.setCallActive(true);
    if (!inAppWarn) {
      startCall();
    } else {
      setCallState('idle');
    }
    return () => {
      const ctrl = controllerRef.current;
      controllerRef.current = null;
      if (ctrl) {
        void ctrl.end('user');
      }
      soundFX.setCallActive(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHangUp = async () => {
    soundFX.playChime(capturedWish ? 5 : 0);
    await controllerRef.current?.end(capturedWish ? 'wish_saved' : 'user');
  };

  const handleClose = () => {
    autoOpenedRef.current = true;
    void controllerRef.current?.end('user');
    onClose();
  };

  const handleBack = () => {
    autoOpenedRef.current = true;
    void controllerRef.current?.end('user');
    onBack();
  };

  const handleSwitchWrite = () => {
    autoOpenedRef.current = true;
    void controllerRef.current?.end('user');
    onSwitchToWrite();
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    controllerRef.current?.setMuted(next);
  };

  const isLive = callState === 'listening' || callState === 'speaking';
  const isConnecting = callState === 'connecting';

  const statusText =
    callState === 'connecting'
      ? 'Dialing the North Pole…'
      : callState === 'speaking'
        ? 'Ho ho ho! Santa is speaking…'
        : callState === 'listening'
          ? muted
            ? 'Microphone muted'
            : 'Listening — tell Santa your wish!'
          : callState === 'busy'
            ? 'North Pole Hotline Busy'
            : callState === 'ended'
              ? capturedWish
                ? 'Preparing your Wish Card…'
                : endReason === 'timeout'
                  ? 'Signal lost in the snowstorm!'
                  : 'Call ended · Merry Christmas!'
              : callState === 'error'
                ? 'Unable to connect'
                : 'North Pole Hotline Ready';

  return (
    <Letter
      title="Call Out Santa — North Pole Hotline"
      close={handleClose}
      onBack={handleBack}
      hideStar
      theme="velvet"
    >
      <div className="santa-call">
        <p className="fc-eyebrow">NORTH POLE HOTLINE</p>
        <h2 className="santa-call-title">Santa Claus</h2>

        {(isLive || isConnecting) && (
          <div className={`santa-timer-pill ${farewellWindow ? 'is-urgent' : ''}`}>
            <Radio size={14} />
            <span>{isConnecting ? 'RINGING' : formatClock(remainingSec)}</span>
          </div>
        )}

        <AnimatedSantaAvatar state={callState} micLevel={micLevel} santaLevel={santaLevel} />

        <p className="santa-call-status" role="status" aria-live="polite">
          {statusText}
        </p>

        {/* Live notification when Santa captures the caller's spoken wish! */}
        {capturedWish && (isLive || isConnecting) && (
          <div className="santa-captured-pill">
            <Sparkles size={14} />
            <span>Santa wrote down your wish! Wrapping up to hang it on the tree…</span>
          </div>
        )}

        {/* Humorous Blizzard Air-Traffic-Jam Signal Banner during live/dialing call */}
        {(isLive || isConnecting) && !capturedWish && (
          <div className={`santa-storm-banner ${farewellWindow ? 'is-urgent' : ''}`}>
            <Snowflake size={15} />
            <span>
              {farewellWindow
                ? 'Blizzard signal fading fast — say goodbye to Santa!'
                : 'Santa is in an air traffic jam (blizzard)! Signal is choppy — make your wish quick!'}
            </span>
          </div>
        )}

        {/* In-App Browser (LINE / IG) Gentle Notice before calling */}
        {callState === 'idle' && inAppWarn && (
          <div className="santa-fallback-box">
            <p>
              In-app browsers (like LINE or IG) often block microphones. For the clearest call with
              Santa, open in Safari or Chrome — or try calling right here!
            </p>
            <div className="santa-fallback-actions">
              <button type="button" className="seal" onClick={startCall}>
                <PhoneCall size={17} /> Try Calling Santa
              </button>
              <button type="button" className="fc-btn fc-btn--wide" onClick={handleSwitchWrite}>
                <PenLine size={15} /> Write a Wish Instead
              </button>
            </div>
          </div>
        )}

        {/* 429 Quota Busy / Error Graceful Fallback */}
        {(callState === 'busy' || callState === 'error') && (
          <div className="santa-fallback-box">
            <p>
              {errorInfo?.message ||
                'Santa is busy feeding the reindeers right now! Please leave him a written wish instead.'}
            </p>
            <div className="santa-fallback-actions">
              <button type="button" className="seal" onClick={handleSwitchWrite}>
                <PenLine size={17} /> Write a Wish Instead
              </button>
              {callState === 'error' && errorInfo?.code === 'mic_denied' && (
                <button type="button" className="fc-btn fc-btn--wide" onClick={startCall}>
                  <PhoneCall size={15} /> Try Again
                </button>
              )}
            </div>
          </div>
        )}

        {/* Call Ended Wrap-Up (when caller hung up before sharing a wish) */}
        {callState === 'ended' && !capturedWish && (
          <div className="santa-fallback-box">
            <p>
              {endReason === 'timeout'
                ? 'The North Pole blizzard cut our 60-second line! Ready to write your wish and hang it on the Christmas tree?'
                : 'Ho ho ho! Ready to turn your wish into a velvet card and hang it on the Christmas tree?'}
            </p>
            <div className="santa-fallback-actions">
              <button
                type="button"
                className="seal"
                onClick={() => onOpenWishCard(null)}
              >
                <Sparkles size={17} /> Hang My Wish on the Tree
              </button>
              <button type="button" className="fc-btn fc-btn--wide" onClick={handleSwitchWrite}>
                <PenLine size={15} /> Send a Postcard to a Friend
              </button>
            </div>
          </div>
        )}

        {/* Active Phone Call Controls: Mute + Red End Call */}
        {(isLive || isConnecting) && (
          <div className="santa-controls">
            <button
              type="button"
              className={`santa-ctrl-btn ${muted ? 'is-muted' : ''}`}
              onClick={handleToggleMute}
              disabled={!isLive}
              aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {muted ? <MicOff size={21} /> : <Mic size={21} />}
              <span>{muted ? 'Unmute' : 'Mute'}</span>
            </button>

            <button
              type="button"
              className="santa-ctrl-btn santa-ctrl-btn--hangup"
              onClick={() => void handleHangUp()}
              aria-label={capturedWish ? 'Finish and hang wish' : 'End call'}
            >
              <PhoneOff size={22} />
              <span>{capturedWish ? 'Hang Wish' : 'End Call'}</span>
            </button>
          </div>
        )}
      </div>
    </Letter>
  );
}
