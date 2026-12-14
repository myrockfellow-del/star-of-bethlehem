class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Bright "叮!" bell sound for Reindeer glowing nose */
  playDing() {
    this.playTone(1567.98, 0.55, 'sine', 0.09, 0); // G6
    this.playTone(3135.96, 0.35, 'triangle', 0.04, 0.01); // G7 overtone
  }

  /** Soft music-box pluck for ornaments, cottages, lamps, gift boxes */
  playChime(step = 0) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = notes[Math.abs(step) % notes.length];
    this.playTone(freq, 0.45, 'sine', 0.075, 0);
    this.playTone(freq * 2, 0.25, 'sine', 0.025, 0.01);
  }

  /** Playful spin arpeggio for Snowman or Santa */
  playHappyJingle() {
    this.playTone(659.25, 0.22, 'triangle', 0.07, 0);
    this.playTone(783.99, 0.22, 'triangle', 0.07, 0.08);
    this.playTone(1046.5, 0.38, 'sine', 0.08, 0.16);
  }

  /** Grand magical Bethlehem Star blessing fanfare on wish landing */
  playWishLanded() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.9, 'sine', 0.065, idx * 0.07);
    });
  }

  /** Gentle flutter for snow cloud flurry */
  playSnowFlurry() {
    const notes = [1174.66, 1318.51, 1567.98, 1396.91];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.3, 'sine', 0.04, idx * 0.055);
    });
  }
}

export const soundFX = new ChristmasAudioEngine();
