class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private output?: GainNode;
  private music?: number;
  private active = true;
  private opened = false;
  private callActive = false;
  private bar = 0;
  private next = 0;

  set enabled(value:boolean){
    this.active=value;
    this.sync();
  }
  get enabled(){return this.active}

  // Resume only after a gesture. Suspend the tune between visits and on hidden tabs.
  unlock(){
    if(!this.enabled)return;
    this.ensureContext();
    this.sync();
  }
  setOpen(value:boolean){
    this.opened=value;
    this.sync();
  }
  setCallActive(value:boolean){
    this.callActive=value;
    this.sync();
  }
  sync(){
    const ctx=this.ctx;
    if(!ctx||!this.output)return;
    const audible=this.enabled&&!document.hidden&&!this.callActive;
    if(audible&&ctx.state!=='running'){
      void ctx.resume().catch(()=>{});
    }
    this.output.gain.setTargetAtTime(audible? .76:0,ctx.currentTime,.015);
    if(!audible||!this.opened){
      if(this.music!==undefined)window.clearInterval(this.music);
      this.music=undefined;
      this.tune?.gain.setTargetAtTime(0,ctx.currentTime,.075);
      this.tune=undefined;
      return;
    }
    if(this.music!==undefined)return;
    this.tune=ctx.createGain();
    this.tune.connect(this.output);
    this.next=ctx.currentTime+.18;
    this.bar=0;
    this.score();
    this.music=window.setInterval(()=>this.score(),120);
  }
  private tune?: GainNode;

  // Original 6/8 music-box phrase. Bass, broken chords and softly struck upper bells.
  private score(){
    const ctx=this.ctx;
    if(!ctx||!this.tune||ctx.state!=='running')return;
    const pattern=[
      [48,55,64,72,76,79],[43,55,62,83,79,0],[45,52,60,81,76,72],[41,53,60,74,77,0],
      [40,52,59,76,79,83],[41,48,57,84,81,77],[43,50,59,79,74,71],[48,55,64,72,0,0],
      [45,52,60,76,81,84],[40,52,59,83,79,76],[41,48,57,81,77,72],[48,55,64,79,0,76],
      [38,50,57,77,81,86],[43,50,59,83,79,74],[48,55,64,76,72,0],[43,50,59,0,67,71]
    ];
    if(this.next>ctx.currentTime+.32)return;
    this.next=Math.max(ctx.currentTime+.025,this.next);
    const row=pattern[this.bar++%pattern.length];
    const beat=.295;
    const offset=this.next-ctx.currentTime;
    row.forEach((midi,i)=>{
      if(!midi)return;
      const hz=440*2**((midi-69)/12);
      const when=offset+[0,2,4,0,3,5][i]*beat;
      this.playTone(hz,i<3?2:1.65,'sine',i===0?.044:i<3?.023:.031,when,this.tune);
      if(i>=3)this.playTone(hz*2.007,.46,'sine',.008,when,this.tune);
    });
    this.next+=6*beat;
  }

  playPage(){
    const ctx=this.ensureContext();
    if(!ctx||!this.output)return;
    const sample=ctx.createBuffer(1,Math.floor(.42*ctx.sampleRate),ctx.sampleRate);
    const data=sample.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const t=i/data.length;
      data[i]=(Math.random()-.5)*.18*Math.sin(Math.PI*t)**2*(.62+.38*Math.sin(11*t));
    }
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    src.buffer=sample;
    filter.type='bandpass';
    filter.frequency.setValueAtTime(900,ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3900,ctx.currentTime+.35);
    src.connect(filter).connect(this.output);
    src.start();
  }
  finale(){
    [523,659,784,1047,1319,1568,2093].forEach((hz,i)=>{
      this.playTone(hz,1.65,'sine',.058,i*.105);
      this.playTone(hz*2.01,.38,'sine',.012,i*.105);
    });
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try{this.ctx = new AudioCtx()}catch{return null}
      this.output=this.ctx.createGain();
      this.output.connect(this.ctx.destination);
      this.sync();
    }
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(()=>{});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0, bus?: GainNode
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
    gain.connect(bus??this.output!);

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
