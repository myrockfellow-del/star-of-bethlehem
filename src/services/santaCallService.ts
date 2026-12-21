export type SantaCallState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'busy'
  | 'ended'
  | 'error';

export type SantaEndReason = 'user' | 'timeout' | 'remote' | 'wish_saved';

export interface CapturedSantaWish {
  author: string;
  wish: string;
}

export interface SantaCallCallbacks {
  onStateChange: (state: SantaCallState) => void;
  onCountdown: (remainingSec: number, isFarewellWindow: boolean) => void;
  onLevels: (micLevel: number, santaLevel: number) => void;
  onWishCaptured: (draft: CapturedSantaWish) => void;
  onEnded: (reason: SantaEndReason, capturedWish: CapturedSantaWish | null) => void;
  onError: (code: string, message: string) => void;
}

interface SantaSessionResponse {
  interactionId: string;
  authToken: string;
  maxDurationSec: number;
  model: string;
  voice: string;
}

const DEFAULT_BUSY_MESSAGE =
  'Santa is busy feeding the reindeers right now! Please leave him a written wish instead.';

function computeRmsLevel(analyser: AnalyserNode | null, buf: Uint8Array<ArrayBuffer>): number {
  if (!analyser) return 0;
  analyser.getByteTimeDomainData(buf);
  let sumSq = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / buf.length);
  return Math.min(1, rms * 3.4);
}

/**
 * Manages a single time-bounded, full-duplex voice call with Santa via
 * Cloudflare Worker ephemeral token + Gemini Live Interactions WebRTC (`gemini-live-duplex-1`).
 */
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
  private muted = false;
  private closed = false;
  private lastSantaVoiceAt = 0;
  private wishCaptured: CapturedSantaWish | null = null;
  private wishCapturedAt = 0;
  private santaSpokeAfterWish = false;
  private currentState: SantaCallState = 'idle';
  private transport: {
    setAudioEnabled: (enabled: boolean) => boolean;
    close: () => void;
    remoteMediaStream?: MediaStream;
  } | null = null;
  private connection: {
    send: (input: string | Record<string, unknown>) => Promise<void>;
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

  async start(): Promise<void> {
    this.closed = false;
    this.muted = false;
    this.setState('connecting');

    // 1. Check WebRTC + Microphone availability first (before consuming daily quota!)
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof RTCPeerConnection === 'undefined'
    ) {
      this.setState('error');
      this.callbacks.onError(
        'unsupported_browser',
        'Your browser does not support live voice calls. Open in Safari or Chrome, or leave Santa a written wish!'
      );
      return;
    }

    // 2. Request microphone directly inside user gesture (critical for iOS Safari)
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      this.setState('error');
      this.callbacks.onError(
        'mic_denied',
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'Microphone access was blocked. Please allow microphone permission in your browser, or leave Santa a written wish instead!'
          : 'No microphone was detected on this device. Please leave Santa a written wish instead!'
      );
      return;
    }

    if (this.closed) {
      this.cleanupMedia();
      return;
    }

    // Prepare <audio> element synchronously while still near the tap gesture for iOS autoplay
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', 'true');
    audioEl.volume = 1;
    this.audioEl = audioEl;

    // 3. Mint ephemeral session token from Cloudflare Worker (enforces origin, IP 1/day, global 50/day)
    let session: SantaSessionResponse;
    try {
      const res = await fetch('/api/santa/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const body = (await res.json().catch(() => ({}))) as Partial<SantaSessionResponse> & {
        code?: string;
        error?: string;
      };
      if (!res.ok || !body.interactionId || !body.authToken) {
        this.cleanupMedia();
        const isQuotaOrBusy =
          res.status === 429 ||
          res.status === 503 ||
          body.code === 'ip_daily_limit' ||
          body.code === 'global_daily_limit' ||
          body.code === 'off_duty' ||
          body.code === 'not_configured';
        this.setState(isQuotaOrBusy ? 'busy' : 'error');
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

    // 4. Lazy-load @google/genai and connect full-duplex WebRTC transport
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

      // Nudge Santa to open warmly with a soft "Ho ho ho!" immediately upon pickup
      void this.connection
        ?.send(
          'The caller just connected to the North Pole Hotline! Greet them warmly right away with a soft "Ho ho ho!" and invite them to share their name and Christmas wish.'
        )
        .catch(() => {});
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
    await this.cleanupAll();
    this.setState('ended');
    this.callbacks.onEnded(reason, this.wishCaptured);
  }

  private startCountdown(maxDurationSec: number) {
    let remaining = Math.max(15, Math.round(maxDurationSec));
    let farewellSent = false;
    this.callbacks.onCountdown(remaining, remaining <= 15);

    this.timerId = window.setInterval(() => {
      if (this.closed) return;
      remaining -= 1;
      const isFarewell = remaining <= 15;
      this.callbacks.onCountdown(Math.max(0, remaining), isFarewell);

      if (isFarewell && !farewellSent) {
        farewellSent = true;
        void this.connection
          ?.send(
            '[System notice: The North Pole snowstorm is making our signal fade — only 15 seconds left! Please warmly wrap up with a heartfelt Christmas blessing and say Merry Christmas and goodbye now.]'
          )
          .catch(() => {});
      }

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
            call_id?: string;
            name?: string;
            arguments?: Record<string, unknown>;
          };
          if (evt?.event_type === 'function_call' && evt.name === 'save_christmas_wish') {
            const rawAuthor =
              typeof evt.arguments?.author === 'string' ? evt.arguments.author.trim() : '';
            const rawWish =
              typeof evt.arguments?.wish === 'string' ? evt.arguments.wish.trim() : '';
            if (rawWish) {
              const draft: CapturedSantaWish = {
                author: rawAuthor.slice(0, 24),
                wish: rawWish.slice(0, 240),
              };
              this.wishCaptured = draft;
              this.wishCapturedAt = performance.now();
              this.santaSpokeAfterWish = false;
              this.callbacks.onWishCaptured(draft);
            }
            if (evt.call_id) {
              void conn
                .send({
                  event_type: 'function_result',
                  call_id: evt.call_id,
                  name: evt.name,
                  result: {
                    saved: true,
                    instruction:
                      'Wish card is ready! Give one joyful Merry Christmas farewell sentence and invite them to hang it on the tree.',
                  },
                })
                .catch(() => {});
            }
            // Soft safety auto-wrap-up after Santa finishes his warm goodbye (max 9s)
            if (this.wrapUpTimerId !== null) window.clearTimeout(this.wrapUpTimerId);
            this.wrapUpTimerId = window.setTimeout(() => {
              if (!this.closed && this.wishCaptured) {
                void this.end('wish_saved');
              }
            }, 9000);
          }
        }
        if (!this.closed) {
          await this.end(this.wishCaptured ? 'wish_saved' : 'remote');
        }
      } catch {
        if (!this.closed) {
          await this.end(this.wishCaptured ? 'wish_saved' : 'remote');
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
        const santaLvl = computeRmsLevel(this.remoteAnalyser, remoteBuf);
        this.callbacks.onLevels(micLvl, santaLvl);

        const now = performance.now();
        if (santaLvl > 0.045) {
          this.lastSantaVoiceAt = now;
          if (this.wishCaptured && now - this.wishCapturedAt > 350) {
            this.santaSpokeAfterWish = true;
          }
          this.setState('speaking');
        } else if (now - this.lastSantaVoiceAt > 360 && this.currentState === 'speaking') {
          this.setState('listening');
        }

        // Once Santa finishes his farewell sentence after saving the wish, gracefully wrap up!
        if (
          this.wishCaptured &&
          this.santaSpokeAfterWish &&
          now - this.lastSantaVoiceAt > 1750 &&
          now - this.wishCapturedAt > 2400
        ) {
          void this.end('wish_saved');
          return;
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
