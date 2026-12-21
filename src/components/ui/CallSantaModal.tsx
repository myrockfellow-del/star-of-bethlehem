import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PenLine, PhoneCall, PhoneOff, Radio, Snowflake } from 'lucide-react';
import {
  SantaHotlineController,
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
  const ringScale = isListening
    ? 1 + Math.min(0.42, micLevel * 0.55)
    : isSpeaking
      ? 1.08 + Math.min(0.32, santaLevel * 0.45)
      : 1;
  const mouthOpen = isSpeaking ? 4.5 + Math.min(6.5, santaLevel * 12) : 0;

  return (
    <div
      className={`santa-avatar-stage santa-avatar-stage--${state}`}
      style={
        {
          '--mic-scale': String(ringScale),
          '--santa-glow': String(isSpeaking ? 0.55 + Math.min(0.45, santaLevel * 0.7) : 0.28),
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {/* Dynamic outer reactive soundwave / halo rings */}
      <span className="santa-ring santa-ring--outer" />
      <span className="santa-ring santa-ring--inner" />

      {/* Cozy Plush Santa Portrait SVG */}
      <div className="santa-portrait-shell">
        <svg viewBox="0 0 120 120" className="santa-portrait-svg" fill="none">
          {/* Warm winter night medallion backdrop */}
          <defs>
            <radialGradient id="santaMedallionBg" cx="50%" cy="38%" r="62%">
              <stop offset="0%" stopColor="#263B6B" />
              <stop offset="100%" stopColor="#0D1630" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="56" fill="url(#santaMedallionBg)" stroke="#E8C67A" strokeWidth="2.5" />
          {/* Tiny stars behind Santa */}
          <circle cx="24" cy="30" r="1.8" fill="#FFE69E" opacity="0.85" />
          <circle cx="96" cy="34" r="1.5" fill="#FFE69E" opacity="0.75" />
          <circle cx="88" cy="22" r="2.2" fill="#FFF4CC" opacity="0.9" />

          {/* Animated Santa Head & Shoulders Group */}
          <g className="santa-head-group">
            {/* Plush red coat shoulders */}
            <path d="M22 108 C24 84, 96 84, 98 108 Z" fill="#B11B33" />
            <rect x="55" y="88" width="10" height="20" rx="3" fill="#FFF8EC" />

            {/* Red Santa Hat */}
            <path d="M28 50 Q58 8 92 42 Q97 50 86 52 L32 52 Z" fill="#B81C35" />
            {/* Fluffy white hat pom-pom */}
            <circle cx="95" cy="48" r="8.5" fill="#FFF9EE" />
            {/* Fluffy white hat brim */}
            <rect x="28" y="45" width="64" height="12" rx="6" fill="#FFF9EE" />

            {/* Warm rosy plush face */}
            <ellipse cx="60" cy="62" rx="22" ry="15" fill="#FFE8D6" />

            {/* Rosy cheeks */}
            <ellipse cx="44" cy="65" rx="4.5" ry="2.6" fill="#F4949D" fillOpacity="0.68" />
            <ellipse cx="76" cy="65" rx="4.5" ry="2.6" fill="#F4949D" fillOpacity="0.68" />

            {/* Glossy Jellycat safety eyes + catchlights */}
            <circle cx="51" cy="60" r="3.2" fill="#14101A" />
            <circle cx="50" cy="59" r="1.1" fill="#FFFFFF" />
            <circle cx="69" cy="60" r="3.2" fill="#14101A" />
            <circle cx="68" cy="59" r="1.1" fill="#FFFFFF" />

            {/* Fluffy Beard + Animated Mouth Group */}
            <g className="santa-beard-group">
              <path
                d="M33 66 Q60 104 87 66 Q73 74 60 70 Q47 74 33 66 Z"
                fill="#FFF9EE"
              />
              {/* Round nose */}
              <ellipse cx="60" cy="64.5" rx="4.8" ry="3.4" fill="#F3A68A" />
              {/* Mustache puffs */}
              <ellipse cx="52.5" cy="70" rx="8.5" ry="4.2" fill="#FFFFFF" />
              <ellipse cx="67.5" cy="70" rx="8.5" ry="4.2" fill="#FFFFFF" />
              {/* Smile or speaking mouth */}
              {isSpeaking ? (
                <ellipse
                  cx="60"
                  cy="75.5"
                  rx="5.4"
                  ry={Math.max(2.6, mouthOpen * 0.55)}
                  fill="#7A1828"
                />
              ) : (
                <path
                  d="M55 74.5 Q60 78.2 65 74.5"
                  stroke="#5E232C"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* Status pill indicator */}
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
}: {
  onClose: () => void;
  onBack: () => void;
  onSwitchToWrite: () => void;
}) {
  const controllerRef = useRef<SantaHotlineController | null>(null);
  const [callState, setCallState] = useState<SantaCallState>('connecting');
  const [remainingSec, setRemainingSec] = useState(60);
  const [farewellWindow, setFarewellWindow] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [santaLevel, setSantaLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  const [endReason, setEndReason] = useState<SantaEndReason | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ code: string; message: string } | null>(null);
  const [inAppWarn] = useState(() => isInAppBrowser());

  const startCall = () => {
    setErrorInfo(null);
    setEndReason(null);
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
      onEnded: (reason) => {
        setEndReason(reason);
        setMicLevel(0);
        setSantaLevel(0);
      },
      onError: (code, message) => {
        setErrorInfo({ code, message });
      },
    });
    controllerRef.current = ctrl;
    void ctrl.start();
  };

  // Duck background music box during the entire lifetime of the phone modal & auto-dial on entry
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
    soundFX.playChime(0);
    await controllerRef.current?.end('user');
  };

  const handleClose = () => {
    void controllerRef.current?.end('user');
    onClose();
  };

  const handleBack = () => {
    void controllerRef.current?.end('user');
    onBack();
  };

  const handleSwitchWrite = () => {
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
            : 'Listening — share your wish!'
          : callState === 'busy'
            ? 'North Pole Hotline Busy'
            : callState === 'ended'
              ? endReason === 'timeout'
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

        {/* Live Signal & Countdown Header */}
        {(isLive || isConnecting) && (
          <div className={`santa-timer-pill ${farewellWindow ? 'is-urgent' : ''}`}>
            <Radio size={14} />
            <span>{isConnecting ? 'RINGING' : formatClock(remainingSec)}</span>
          </div>
        )}

        {/* Animated Plush Santa Avatar */}
        <AnimatedSantaAvatar state={callState} micLevel={micLevel} santaLevel={santaLevel} />

        <p className="santa-call-status" role="status" aria-live="polite">
          {statusText}
        </p>

        {/* Humorous Blizzard Air-Traffic-Jam Signal Banner during live/dialing call */}
        {(isLive || isConnecting) && (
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

        {/* Call Ended Wrap-Up */}
        {callState === 'ended' && (
          <div className="santa-fallback-box">
            <p>
              {endReason === 'timeout'
                ? 'The North Pole blizzard cut our 60-second line! Ho ho ho — would you like to send a keepsake wish card too?'
                : 'Ho ho ho! Thank you for ringing the North Pole. Would you like to send a keepsake wish card to a friend?'}
            </p>
            <div className="santa-fallback-actions">
              <button type="button" className="seal" onClick={handleSwitchWrite}>
                <PenLine size={17} /> Write a Wish Card
              </button>
              <button type="button" className="fc-btn fc-btn--wide" onClick={handleClose}>
                Back to the Tree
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
              aria-label="End call"
            >
              <PhoneOff size={22} />
              <span>End Call</span>
            </button>
          </div>
        )}
      </div>
    </Letter>
  );
}
