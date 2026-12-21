export type SantaCallState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'busy'
  | 'ended'
  | 'error';

export type SantaEndReason = 'user' | 'timeout' | 'remote' | 'wish_saved';

export interface SantaCallTranscript {
  userText: string;
  modelText: string;
}

export interface ExtractedSantaWish {
  hasWish: boolean;
  author: string;
  wish: string;
}

export type SantaHotlineStatusReason =
  | 'available'
  | 'ip_daily_limit'
  | 'global_daily_limit'
  | 'upstream_quota'
  | 'off_duty'
  | 'not_configured';

export interface SantaHotlineStatus {
  available: boolean;
  reason: SantaHotlineStatusReason;
}

export async function fetchSantaHotlineStatus(): Promise<SantaHotlineStatus> {
  try {
    const res = await fetch('/api/santa/status', {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return { available: true, reason: 'available' };
    const data = (await res.json()) as Partial<SantaHotlineStatus>;
    return {
      available: Boolean(data.available),
      reason: (data.reason as SantaHotlineStatusReason) ?? (data.available ? 'available' : 'upstream_quota'),
    };
  } catch {
    return { available: true, reason: 'available' };
  }
}

export interface SantaCallCallbacks {
  onStateChange: (state: SantaCallState) => void;
  onCountdown: (remainingSec: number, isFarewellWindow: boolean) => void;
  onLevels: (micLevel: number, santaLevel: number) => void;
  onTranscriptUpdate: (transcript: SantaCallTranscript) => void;
  onEnded: (reason: SantaEndReason, transcript: SantaCallTranscript) => void;
  onError: (code: string, message: string) => void;
}

interface SessionResponse {
  interactionId: string;
  authToken: string;
  maxDurationSec: number;
  model: string;
  voice: string;
}

const DEFAULT_BUSY_MESSAGE =
  'Santa is busy feeding the reindeers right now! Please leave him a written wish instead.';

const FAREWELL_CUE_RE =
  /merry christmas|goodbye|bye[- ]?bye|hang .* on the tree|聖誕快樂|再見|拜拜|掛上聖誕樹|掛到樹上/i;

function computeRmsLevel(
  analyser: AnalyserNode | null,
  buffer: Uint8Array<ArrayBuffer>
): number {
  if (!analyser) return 0;
  analyser.getByteTimeDomainData(buffer);
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    const centered = (buffer[i] - 128) / 128;
    sum += centered * centered;
  }
  const rms = Math.sqrt(sum / buffer.length);
  return Math.min(1, rms * 3.8);
}

/**
 * Distill the spoken call transcript into a clean { author, wish } via Worker + Gemini Flash,
 * with instant local fallback so a caller's spoken wish is never lost.
 */
export async function extractSpokenWish(
  transcript: SantaCallTranscript
): Promise<ExtractedSantaWish> {
  const cleanUser = transcript.userText.trim();
  const cleanModel = transcript.modelText.trim();
  if (!cleanUser) {
    return { hasWish: false, author: '', wish: '' };
  }
  const fallback: ExtractedSantaWish = {
    hasWish: true,
    author: '',
    wish: cleanUser.slice(0, 200),
  };
  try {
    const res = await fetch('/api/santa/extract-wish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userTranscript: cleanUser.slice(0, 1500),
        modelTranscript: cleanModel.slice(0, 1500),
      }),
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as Partial<ExtractedSantaWish>;
    const wish = typeof data.wish === 'string' ? data.wish.trim().slice(0, 200) : '';
    const author = typeof data.author === 'string' ? data.author.trim().slice(0, 24) : '';
    if (!wish) {
      return { hasWish: false, author: '', wish: '' };
    }
    return {
      hasWish: data.hasWish !== false,
      author,
      wish,
    };
  } catch {
    return fallback;
  }
}

export class SantaHotlineController {
  private callbacks: SantaCallCallbacks;
  private localStream: MediaStream | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private meterCtx: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private remoteAnalyser: AnalyserNode | null = null;
  private remoteAttachedStream: MediaStream | null = null;
  private rafId: number | null = null;
  private timerId: number | null = null;
  private wrapUpTimerId: number | null = null;
  private modelSpeakIdleTimerId: number | null = null;
  private muted = false;
  private closed = false;
  private lastSantaVoiceAt = 0;
  private modelTranscriptActive = false;
  private currentState: SantaCallState = 'idle';
  private utterances: Array<{ id: string; source: 'user' | 'model'; text: string }> = [];
  private utteranceMap = new Map<string, { id: string; source: 'user' | 'model'; text: string }>();
  private transport: {
    setAudioEnabled: (enabled: boolean) => boolean;
    close: () => void;
    remoteMediaStream?: MediaStream;
  } | null = null;
  private connection: {
    cancel: () => Promise<void>;
    detach: () => void;
    receive: () => AsyncGenerator<unknown>;
  } | null = null;

  constructor(callbacks: SantaCallCallbacks) {
    this.callbacks = callbacks;
  }

  private setState(next: SantaCallState) {
    if (this.currentState === next) return;
    this.currentState = next;
    this.callbacks.onStateChange(next);
  }

  private getTranscriptSnapshot(): SantaCallTranscript {
    const userParts: string[] = [];
    const modelParts: string[] = [];
    for (const u of this.utterances) {
      const t = u.text.trim();
      if (!t) continue;
      if (u.source === 'user') userParts.push(t);
      else modelParts.push(t);
    }
    return {
      userText: userParts.join(' ').replace(/\s+/g, ' ').trim(),
      modelText: modelParts.join(' ').replace(/\s+/g, ' ').trim(),
    };
  }

  async start(): Promise<void> {
    this.closed = false;
    this.muted = false;
    this.utterances = [];
    this.utteranceMap.clear();
    this.modelTranscriptActive = false;
    this.setState('connecting');

    // 1. Acquire microphone FIRST (preserves iOS Safari user-gesture & avoids consuming daily quota if denied)
    if (!navigator.mediaDevices?.getUserMedia) {
      this.setState('error');
      this.callbacks.onError(
        'mic_unsupported',
        'Microphone is not available in this browser. Open in Safari or Chrome, or leave Santa a written wish!'
      );
      return;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch {
      this.setState('error');
      this.callbacks.onError(
        'mic_denied',
        'Microphone permission is needed to talk to Santa. Please allow microphone access or write a wish instead!'
      );
      return;
    }

    if (this.closed) {
      this.cleanupMedia();
      return;
    }

    // 2. Prepare remote audio element inside user-gesture chain (iOS Safari autoplay compliance)
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', 'true');
    audioEl.muted = false;
    audioEl.volume = 1;
    this.audioEl = audioEl;

    // 3. Mint ephemeral interaction token from Cloudflare Worker (enforces origin, IP & daily limits)
    let session: SessionResponse;
    try {
      const res = await fetch('/api/santa/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(15000),
      });
      const body = (await res.json().catch(() => ({}))) as Partial<SessionResponse> & {
        code?: string;
        error?: string;
      };
      if (!res.ok || !body.interactionId || !body.authToken) {
        this.cleanupMedia();
        this.setState('busy');
        this.callbacks.onError(body.code || `http_${res.status}`, body.error || DEFAULT_BUSY_MESSAGE);
        return;
      }
      session = {
        interactionId: body.interactionId,
        authToken: body.authToken,
        maxDurationSec: body.maxDurationSec ?? 60,
        model: body.model ?? 'gemini-live-duplex-1',
        voice: body.voice ?? 'Umbriel',
      };
    } catch {
      this.cleanupMedia();
      this.setState('error');
      this.callbacks.onError(
        'network_error',
        'Unable to reach the North Pole right now. Please check your connection or leave a written wish!'
      );
      return;
    }

    if (this.closed) {
      this.cleanupMedia();
      return;
    }

    // 4. Lazy-load @google/genai and connect full-duplex WebRTC transport (pure audio—NO text input!)
    try {
      const { GoogleGenAI, InteractionWebRTCTransport } = await import('@google/genai');
      if (this.closed) {
        this.cleanupMedia();
        return;
      }

      const transport = new InteractionWebRTCTransport({
        mediaStream: this.localStream,
        audioElement: this.audioEl,
      });
      this.transport = transport as unknown as SantaHotlineController['transport'];

      const ai = new GoogleGenAI({
        apiKey: session.authToken,
        apiVersion: 'v1beta',
      });

      const connection = await ai.interactions.connect(session.interactionId, {
        transport,
        api_version: 'v1beta',
      });
      this.connection = connection as unknown as SantaHotlineController['connection'];

      if (this.closed) {
        await this.end('user');
        return;
      }

      this.setState('listening');
      this.startAudioMetering();
      this.startCountdown(session.maxDurationSec);
      this.listenServerEvents();
    } catch {
      await this.cleanupAll();
      if (!this.closed) {
        this.setState('busy');
        this.callbacks.onError('connect_failed', DEFAULT_BUSY_MESSAGE);
      }
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.transport?.setAudioEnabled(!muted);
    this.localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }

  isMuted(): boolean {
    return this.muted;
  }

  async end(reason: SantaEndReason = 'user'): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    const finalTranscript = this.getTranscriptSnapshot();
    await this.cleanupAll();
    this.setState('ended');
    this.callbacks.onEnded(reason, finalTranscript);
  }

  private startCountdown(maxDurationSec: number) {
    let remaining = Math.max(15, Math.round(maxDurationSec));
    this.callbacks.onCountdown(remaining, remaining <= 15);

    this.timerId = window.setInterval(() => {
      if (this.closed) return;
      remaining -= 1;
      const isFarewell = remaining <= 15;
      this.callbacks.onCountdown(Math.max(0, remaining), isFarewell);

      if (remaining <= 0) {
        void this.end('timeout');
      }
    }, 1000);
  }

  private listenServerEvents() {
    const conn = this.connection;
    if (!conn) return;
    void (async () => {
      try {
        for await (const rawEvt of conn.receive()) {
          if (this.closed) break;
          const evt = rawEvt as {
            event_type?: string;
            transcript_id?: string;
            source?: string;
            text?: string;
            transcription_type?: string;
          };

          if (evt?.event_type === 'output.transcript.start' && evt.transcript_id) {
            const src: 'user' | 'model' = evt.source === 'user' ? 'user' : 'model';
            let entry = this.utteranceMap.get(evt.transcript_id);
            if (!entry) {
              entry = { id: evt.transcript_id, source: src, text: '' };
              this.utteranceMap.set(evt.transcript_id, entry);
              this.utterances.push(entry);
            }
            if (src === 'model') {
              this.modelTranscriptActive = true;
              this.lastSantaVoiceAt = performance.now();
              if (this.modelSpeakIdleTimerId !== null) {
                window.clearTimeout(this.modelSpeakIdleTimerId);
                this.modelSpeakIdleTimerId = null;
              }
              this.setState('speaking');
            } else if (this.wrapUpTimerId !== null) {
              // Caller kept speaking — cancel pending auto-hangup so we never cut them off!
              window.clearTimeout(this.wrapUpTimerId);
              this.wrapUpTimerId = null;
            }
          } else if (evt?.event_type === 'output.transcript.delta' && evt.transcript_id) {
            const entry = this.utteranceMap.get(evt.transcript_id);
            if (entry && typeof evt.text === 'string' && evt.transcription_type !== 'interim') {
              entry.text += evt.text;
              if (entry.source === 'model') {
                this.lastSantaVoiceAt = performance.now();
                this.setState('speaking');
              } else {
                this.callbacks.onTranscriptUpdate(this.getTranscriptSnapshot());
              }
            }
          } else if (evt?.event_type === 'output.transcript.stop' && evt.transcript_id) {
            const entry = this.utteranceMap.get(evt.transcript_id);
            if (entry?.source === 'model') {
              this.modelTranscriptActive = false;
              this.lastSantaVoiceAt = performance.now();
              if (this.modelSpeakIdleTimerId !== null) {
                window.clearTimeout(this.modelSpeakIdleTimerId);
              }
              this.modelSpeakIdleTimerId = window.setTimeout(() => {
                if (!this.closed && !this.modelTranscriptActive && this.currentState === 'speaking') {
                  this.setState('listening');
                }
              }, 550);

              const snapshot = this.getTranscriptSnapshot();
              if (
                snapshot.userText.length >= 4 &&
                FAREWELL_CUE_RE.test(entry.text)
              ) {
                if (this.wrapUpTimerId !== null) window.clearTimeout(this.wrapUpTimerId);
                // Let the last 2.2s of Santa's Merry Christmas audio finish cleanly, then hang wish!
                this.wrapUpTimerId = window.setTimeout(() => {
                  if (!this.closed && !this.modelTranscriptActive) {
                    void this.end('wish_saved');
                  }
                }, 2200);
              }
            } else if (entry?.source === 'user') {
              this.callbacks.onTranscriptUpdate(this.getTranscriptSnapshot());
            }
          }
        }
        if (!this.closed) {
          const snap = this.getTranscriptSnapshot();
          await this.end(snap.userText.length >= 2 ? 'wish_saved' : 'remote');
        }
      } catch {
        if (!this.closed) {
          const snap = this.getTranscriptSnapshot();
          await this.end(snap.userText.length >= 2 ? 'wish_saved' : 'remote');
        }
      }
    })();
  }

  private startAudioMetering() {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.meterCtx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }

      if (this.localStream) {
        const localSrc = ctx.createMediaStreamSource(this.localStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        localSrc.connect(analyser);
        this.localAnalyser = analyser;
      }

      const localBuf = new Uint8Array(new ArrayBuffer(256));
      const remoteBuf = new Uint8Array(new ArrayBuffer(256));

      const tick = () => {
        if (this.closed) return;

        // Attach remote MediaStream analyser once WebRTC remote audio track arrives
        const remoteStream = this.transport?.remoteMediaStream;
        if (
          remoteStream &&
          remoteStream !== this.remoteAttachedStream &&
          remoteStream.getAudioTracks().length > 0
        ) {
          try {
            this.remoteAttachedStream = remoteStream;
            const remoteSrc = ctx.createMediaStreamSource(remoteStream);
            const rAnalyser = ctx.createAnalyser();
            rAnalyser.fftSize = 256;
            remoteSrc.connect(rAnalyser);
            this.remoteAnalyser = rAnalyser;
          } catch {
            // Safari fallback if remote stream cannot be tapped by AnalyserNode
          }
        }

        const micLvl = this.muted ? 0 : computeRmsLevel(this.localAnalyser, localBuf);
        const measuredSantaLvl = computeRmsLevel(this.remoteAnalyser, remoteBuf);
        // On iOS Safari where remote WebRTC AnalyserNode may read 0, gently pulse while Santa's transcript is active
        const santaLvl =
          measuredSantaLvl > 0.02
            ? measuredSantaLvl
            : this.modelTranscriptActive
              ? 0.28 + 0.16 * Math.sin(performance.now() * 0.012)
              : 0;
        this.callbacks.onLevels(micLvl, santaLvl);

        const now = performance.now();
        if (measuredSantaLvl > 0.045) {
          this.lastSantaVoiceAt = now;
          this.setState('speaking');
        } else if (
          !this.modelTranscriptActive &&
          now - this.lastSantaVoiceAt > 420 &&
          this.currentState === 'speaking'
        ) {
          this.setState('listening');
        }

        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    } catch {
      // Metering is decorative; voice call works even if AnalyserNode fails
    }
  }

  private cleanupMedia() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.wrapUpTimerId !== null) {
      window.clearTimeout(this.wrapUpTimerId);
      this.wrapUpTimerId = null;
    }
    if (this.modelSpeakIdleTimerId !== null) {
      window.clearTimeout(this.modelSpeakIdleTimerId);
      this.modelSpeakIdleTimerId = null;
    }
    this.localStream?.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore already-stopped track
      }
    });
    this.localStream = null;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.srcObject = null;
      } catch {
        // Ignore
      }
      this.audioEl = null;
    }
    if (this.meterCtx) {
      void this.meterCtx.close().catch(() => {});
      this.meterCtx = null;
    }
    this.localAnalyser = null;
    this.remoteAnalyser = null;
    this.remoteAttachedStream = null;
  }

  private async cleanupAll() {
    const conn = this.connection;
    const transport = this.transport;
    this.connection = null;
    this.transport = null;

    this.cleanupMedia();

    if (conn) {
      try {
        await Promise.race([
          conn.cancel(),
          new Promise((r) => window.setTimeout(r, 800)),
        ]);
      } catch {
        try {
          conn.detach();
        } catch {
          // Ignore
        }
      }
    }
    if (transport) {
      try {
        transport.close();
      } catch {
        // Ignore
      }
    }
  }
}
