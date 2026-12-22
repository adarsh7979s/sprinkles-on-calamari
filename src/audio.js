// Rich Multi-Track Procedural Web Audio Soundtrack & SFX Engine
// 4 Distinct Adaptive Soundtracks:
//  - Chill Tropical Beach (Fmaj7 - Dm7 - Bbmaj7 - C7 marimba + steel-drum + shaker + surf)
//  - Carnival Boardwalk (C - Am - F - G7 bouncy calliope + oom-pah tuba + brush snare)
//  - Haunted Zones (Dm - Bb - Gm - A7 celesta music-box + choir pad + distant bell + wind)
//  - Kraken Boss Chaos (Cm - Db - G7 - Ab driving organ + pounding drums + rising brass)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.musicTimer = null;
    this.chaosMode = false;
    this.hauntLevel = 0;
    this.zoneMood = 'chill'; // 'chill' | 'carnival' | 'haunted' | 'chaos'
    this.step = 0;
    this.noiseBuf = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.44;
        this.master.connect(this.ctx.destination);
        // Reusable 1-second noise buffer for percussion/surf/SFX (fast on mobile!)
        const sr = this.ctx.sampleRate || 44100;
        this.noiseBuf = this.ctx.createBuffer(1, sr, sr);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {}
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    try {
      if (this.master && this.ctx && this.ctx.state === 'running') {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.44, this.ctx.currentTime, 0.05);
      }
    } catch {}
  }

  toggleMute() { this.setMuted(!this.muted); return this.muted; }
  startMusic() { if (!this.musicTimer) { this.step = 0; this.tickMusic(); } }
  setChaos(chaos) { this.chaosMode = Boolean(chaos); if (chaos) this.zoneMood = 'chaos'; }
  setHaunt(level) { this.hauntLevel = Math.max(0, Math.min(1, Number(level) || 0)); }
  setMood(mood) { if (!this.chaosMode) this.zoneMood = mood; }

  getTrackName() {
    if (this.chaosMode) return '🔥 Kraken Storm';
    if (this.zoneMood === 'haunted' || this.hauntLevel > 0.45) return '🕯️ Haunted Box';
    if (this.zoneMood === 'carnival') return '🎡 Pier Calliope';
    return '🌴 Sunset Steel';
  }

  tickMusic() {
    const mood = this.chaosMode ? 'chaos' : (this.hauntLevel > 0.45 ? 'haunted' : this.zoneMood);
    let stepMs = 205;

    if (this.ctx && this.ctx.state === 'running' && !this.muted) {
      const s = this.step % 32;
      const bar = Math.floor(s / 8); // 4 chords across 32 eighth-note steps

      if (mood === 'chill') {
        stepMs = 225;
        // Fmaj7 -> Dm7 -> Bbmaj7 -> C7 tropical bossa!
        const roots = [174.61, 146.83, 116.54, 130.81];
        const chords = [
          [349.23, 440.0, 523.25, 659.25],
          [293.66, 349.23, 440.0, 523.25],
          [233.08, 293.66, 349.23, 440.0],
          [261.63, 329.63, 392.0, 466.16],
        ];
        const lead = [
          659.25, 0, 523.25, 587.33, 659.25, 0, 783.99, 0,
          698.46, 0, 587.33, 523.25, 440.0, 0, 523.25, 0,
          587.33, 0, 466.16, 523.25, 587.33, 0, 698.46, 0,
          659.25, 0, 587.33, 523.25, 392.0, 0, 0, 0,
        ];
        const ch = chords[bar];
        // Warm steel-drum melody
        if (lead[s] > 0) {
          this.playTone(lead[s], 'triangle', 0.34, 0.085, 2200);
          this.playTone(lead[s] * 2, 'sine', 0.14, 0.025);
        }
        // Tropical marimba arpeggio
        if (s % 2 === 0) this.playTone(ch[(s / 2) % 4], 'sine', 0.22, 0.04);
        // Syncopated warm bass
        if (s % 8 === 0 || s % 8 === 3 || s % 8 === 6) this.playTone(roots[bar] * 0.5, 'sine', 0.35, 0.11);
        // Soft shaker & ocean surf swell
        this.playHat(s % 2 === 0 ? 0.018 : 0.011, 5200);
        if (s % 16 === 0) this.playSurf(1.8, 0.028);
      } else if (mood === 'carnival') {
        stepMs = 190;
        // C -> Am -> F -> G7 lively boardwalk calliope waltz!
        const roots = [130.81, 110.0, 174.61, 196.0];
        const chords = [
          [261.63, 329.63, 392.0],
          [220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63],
          [196.0, 246.94, 349.23],
        ];
        const lead = [
          523.25, 659.25, 783.99, 659.25, 783.99, 880.0, 783.99, 0,
          659.25, 587.33, 523.25, 659.25, 523.25, 440.0, 523.25, 0,
          698.46, 659.25, 587.33, 523.25, 440.0, 523.25, 698.46, 0,
          783.99, 698.46, 659.25, 587.33, 493.88, 587.33, 783.99, 0,
        ];
        // Bright calliope pipe lead
        if (lead[s] > 0) {
          this.playTone(lead[s], 'triangle', 0.19, 0.075, 2400);
          this.playTone(lead[s] * 1.004, 'sawtooth', 0.14, 0.018, 1600);
        }
        // Oom-pah tuba & offbeat organ stab
        if (s % 4 === 0) this.playTone(roots[bar] * 0.5, 'triangle', 0.24, 0.11, 450);
        if (s % 4 === 2) chords[bar].forEach((f) => this.playTone(f, 'sawtooth', 0.11, 0.022, 1100));
        // Snare brush & kick
        if (s % 4 === 0) this.playKick(0.11);
        if (s % 4 === 2) this.playHat(0.028, 3200);
      } else if (mood === 'haunted') {
        stepMs = 290;
        // Creepy Dm -> Bb -> Gm -> A7 music-box + ghostly choir pad!
        const pads = [
          [146.83, 220.0, 261.63],
          [116.54, 174.61, 233.08],
          [98.0, 146.83, 196.0],
          [110.0, 164.81, 207.65],
        ];
        const box = [
          587.33, 0, 698.46, 0, 659.25, 0, 554.37, 0,
          466.16, 0, 587.33, 0, 523.25, 0, 0, 0,
          392.0, 0, 466.16, 0, 440.0, 0, 349.23, 0,
          329.63, 0, 440.0, 0, 554.37, 493.88, 0, 0,
        ];
        if (box[s] > 0) {
          this.playTone(box[s] + (Math.random() - 0.5) * 4, 'sine', 0.72, 0.075);
          this.playTone(box[s] * 2.01, 'sine', 0.35, 0.02);
        }
        if (s % 8 === 0) {
          pads[bar].forEach((f) => this.playTone(f, 'triangle', 2.2, 0.032, 420));
          this.playSurf(2.0, 0.035);
        }
        if (s === 0) this.playTone(73.42, 'sine', 2.4, 0.12); // distant sub toll
      } else {
        // KRAKEN BOSS CHAOS — fast driving drums + cathedral organ + frantic chromatic riff!
        stepMs = 155;
        const bass = [65.41, 69.3, 98.0, 103.83];
        const riff = [
          261.63, 311.13, 392.0, 311.13, 415.3, 392.0, 311.13, 293.66,
          277.18, 329.63, 415.3, 329.63, 466.16, 415.3, 369.99, 311.13,
          392.0, 466.16, 493.88, 523.25, 493.88, 392.0, 311.13, 293.66,
          415.3, 392.0, 369.99, 349.23, 311.13, 293.66, 261.63, 246.94,
        ];
        this.playTone(riff[s], 'sawtooth', 0.14, 0.045, 1300);
        if (s % 2 === 0) this.playTone(bass[bar], 'sawtooth', 0.18, 0.09, 280);
        if (s % 4 === 0) this.playKick(0.18);
        if (s % 4 === 2) this.playHat(0.045, 2400);
        if (s % 8 === 0) this.playTone(bass[bar] * 2, 'square', 0.55, 0.03, 520);
      }
      this.step++;
    }
    this.musicTimer = setTimeout(() => this.tickMusic(), stepMs);
  }

  playKick(vol = 0.14) {
    try {
      if (!this.ctx || !this.master || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(g); g.connect(this.master); osc.start(now); osc.stop(now + 0.16);
    } catch {}
  }

  playHat(vol = 0.025, freq = 4200) {
    try {
      if (!this.ctx || !this.master || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      src.connect(f); f.connect(g); g.connect(this.master); src.start(now); src.stop(now + 0.06);
    } catch {}
  }

  playSurf(dur = 1.6, vol = 0.03) {
    try {
      if (!this.ctx || !this.master || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 460;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + dur * 0.45);
      g.gain.linearRampToValueAtTime(0.0001, now + dur);
      src.connect(f); f.connect(g); g.connect(this.master); src.start(now); src.stop(now + dur + 0.05);
    } catch {}
  }

  playTone(freq, type, duration, volume, filterFreq = 0, slideTo = 0) {
    try {
      if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;
      if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(duration) || duration <= 0) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, now);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, Math.min(0.45, volume)), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      if (filterFreq > 0) {
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
        osc.connect(f); f.connect(gain);
      } else osc.connect(gain);
      gain.connect(this.master); osc.start(now); osc.stop(now + duration + 0.04);
    } catch {}
  }

  playNoise(duration, volume, filterFreq = 1200) {
    try {
      if (!this.ctx || !this.master || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(filterFreq, now);
      f.frequency.exponentialRampToValueAtTime(Math.max(120, filterFreq * 0.25), now + duration);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.0002, Math.min(0.45, volume)), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(f); f.connect(gain); gain.connect(this.master); src.start(now); src.stop(now + duration + 0.05);
    } catch {}
  }

  playAchievement() { this.unlock(); [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => setTimeout(() => this.playTone(n, 'triangle', 0.34, 0.14), i * 68)); }
  playInteract() { this.playTone(580, 'triangle', 0.11, 0.12, 0, 880); }
  playJump() { this.playTone(220, 'sine', 0.16, 0.12, 0, 520); }
  playBoing() { this.playTone(170, 'sine', 0.42, 0.2, 0, 740); setTimeout(() => this.playTone(340, 'triangle', 0.26, 0.12, 0, 580), 60); }
  playFootstep(onWood) { if (onWood) this.playTone(110 + Math.random() * 25, 'triangle', 0.06, 0.05); else this.playNoise(0.06, 0.04, 1500); }
  playSplash() { this.playNoise(0.7, 0.26, 1800); this.playTone(240, 'sine', 0.26, 0.1, 0, 75); }
  playCrumble() { this.playNoise(0.4, 0.2, 700); this.playTone(150, 'square', 0.18, 0.07, 450, 65); }
  playSquawk() { this.playTone(980, 'sawtooth', 0.14, 0.07, 2400, 1450); setTimeout(() => this.playTone(1180, 'sawtooth', 0.12, 0.06, 2400, 820), 90); }
  playPop() { this.playTone(460, 'sine', 0.12, 0.13, 0, 920); }
  playMystic() { [392, 493.88, 622.25, 783.99].forEach((n, i) => setTimeout(() => this.playTone(n, 'sine', 0.6, 0.085), i * 95)); }
  playThunder() { this.playNoise(1.2, 0.24, 480); }
  playSlurp() { this.playTone(140, 'sawtooth', 0.55, 0.2, 620, 48); this.playNoise(0.48, 0.22, 1400); }
  playBoatEscape() { this.playTone(88, 'sawtooth', 1.0, 0.13, 320, 140); setTimeout(() => this.playAchievement(), 260); }
  playRitual() {
    this.unlock();
    [130.81, 196.0, 233.08, 293.66].forEach((n, i) => setTimeout(() => this.playTone(n, 'sawtooth', 0.85, 0.065, 680, n * 1.12), i * 110));
    setTimeout(() => { this.playTone(98, 'triangle', 1.5, 0.22, 420); this.playNoise(0.8, 0.16, 900); }, 360);
  }
  playJumpscare(kind = 0) {
    this.unlock();
    this.playNoise(0.65, 0.38, 3000);
    if (kind % 2 === 0) {
      this.playTone(760, 'sawtooth', 0.45, 0.2, 2600, 160);
      this.playTone(812, 'square', 0.4, 0.15, 2200, 130);
      this.playTone(76, 'sawtooth', 0.65, 0.24, 280, 38);
    } else {
      this.playTone(415, 'sawtooth', 0.48, 0.18, 1900, 290);
      this.playTone(587, 'sawtooth', 0.46, 0.16, 1900, 240);
      this.playTone(62, 'square', 0.55, 0.21, 260, 36);
    }
  }
  playBellAndRoar() {
    this.playTone(196, 'triangle', 2.0, 0.25, 1200);
    this.playTone(392, 'sine', 1.6, 0.16);
    setTimeout(() => {
      this.playNoise(1.6, 0.28, 650);
      this.playTone(62, 'sawtooth', 2.2, 0.22, 240, 44);
      this.playTone(93, 'sawtooth', 1.8, 0.13, 300, 62);
    }, 320);
  }
  playPickup() { [587.33, 783.99, 1046.5, 1318.5].forEach((n, i) => setTimeout(() => this.playTone(n, 'triangle', 0.26, 0.14), i * 55)); }
  playAxeChop() { this.playNoise(0.14, 0.22, 950); this.playTone(140, 'triangle', 0.12, 0.16, 400, 58); }
  playSwordSlash() { this.playNoise(0.16, 0.16, 2600); this.playTone(640, 'sawtooth', 0.12, 0.08, 2200, 190); }
  playSaberSwing() { this.playTone(190, 'sawtooth', 0.22, 0.12, 1600, 420); this.playTone(96, 'square', 0.2, 0.09, 600, 180); }
  playPistolShot() { this.playNoise(0.11, 0.24, 3400); this.playTone(420, 'square', 0.09, 0.12, 1800, 88); }
  playMissileLaunch() { this.playNoise(0.45, 0.22, 1800); this.playTone(180, 'sawtooth', 0.36, 0.11, 900, 560); }
  playRocketLaunch() { this.playNoise(0.65, 0.3, 1200); this.playTone(95, 'sawtooth', 0.55, 0.18, 520, 290); }
  playExplosion(big = false) {
    this.playNoise(big ? 1.5 : 0.85, big ? 0.42 : 0.32, big ? 620 : 950);
    this.playTone(big ? 58 : 88, 'sawtooth', big ? 1.2 : 0.55, big ? 0.28 : 0.2, 260, 26);
  }
  playNpcBonk() { this.playTone(320, 'sine', 0.14, 0.14, 0, 720); this.playNoise(0.08, 0.12, 1900); }
  playUniverseCharge() {
    this.unlock();
    this.playTone(82, 'sawtooth', 1.8, 0.18, 600, 680);
    this.playTone(164, 'triangle', 1.8, 0.15, 1800, 1320);
    this.playNoise(1.6, 0.14, 2400);
  }
  playUniverseBlast() {
    this.unlock();
    this.playNoise(2.4, 0.44, 1400);
    [55, 110, 165, 220, 330, 440, 660].forEach((f, i) => {
      setTimeout(() => this.playTone(f, i < 2 ? 'sawtooth' : 'triangle', 2.6, i < 2 ? 0.22 : 0.1, 2400, f * 0.45), i * 35);
    });
  }
  playTreeCrack() {
    this.playNoise(0.26, 0.26, 780);
    this.playTone(185, 'sawtooth', 0.18, 0.15, 520, 52);
    setTimeout(() => this.playTone(92, 'triangle', 0.34, 0.18, 320, 36), 240);
  }
  playDirtSplash() {
    this.playNoise(0.32, 0.24, 620);
    this.playTone(98, 'sine', 0.18, 0.16, 0, 34);
  }
  playBoulderWarn() {
    this.playTone(540, 'triangle', 0.18, 0.12, 1600, 290);
    setTimeout(() => this.playTone(420, 'sawtooth', 0.22, 0.1, 1400, 180), 110);
  }
  playBlackHoleVortex() {
    this.unlock();
    this.playNoise(3.2, 0.36, 480);
    this.playTone(46, 'sawtooth', 3.4, 0.24, 320, 92);
    this.playTone(110, 'triangle', 3.0, 0.16, 980, 48);
  }
  playPunch() { this.playNoise(0.09, 0.24, 1100); this.playTone(160, 'sine', 0.11, 0.22, 0, 52); }
  playKick() { this.playNoise(0.14, 0.3, 820); this.playTone(125, 'triangle', 0.16, 0.26, 420, 38); }
  playShotgun() { this.playNoise(0.26, 0.36, 2200); this.playTone(110, 'sawtooth', 0.18, 0.24, 800, 38); }
  playFreeze() { this.playTone(980, 'sine', 0.28, 0.14, 0, 1880); this.playNoise(0.18, 0.1, 4200); }
  playFlame() { this.playNoise(0.2, 0.2, 1100); this.playTone(130, 'sawtooth', 0.14, 0.08, 480, 72); }
  playPlayerHurt() { this.playTone(190, 'sawtooth', 0.18, 0.2, 900, 70); this.playNoise(0.12, 0.18, 1200); }
  playBlueVortex() {
    this.unlock();
    this.playTone(260, 'sine', 0.9, 0.18, 1200, 68);
    this.playTone(520, 'triangle', 0.65, 0.09, 2400, 140);
    this.playNoise(0.75, 0.14, 1500);
  }
  playRedReversal() {
    this.unlock();
    this.playTone(880, 'triangle', 0.16, 0.12, 3200, 1320);
    setTimeout(() => {
      this.playNoise(0.7, 0.36, 1250);
      this.playTone(120, 'sawtooth', 0.55, 0.24, 520, 32);
    }, 90);
  }
  playLimitlessMix() {
    this.unlock();
    this.playTone(196, 'sine', 1.4, 0.16, 1400, 784);
    this.playTone(293.66, 'sawtooth', 1.4, 0.08, 1800, 1174);
    this.playNoise(1.3, 0.14, 2400);
    setTimeout(() => {
      this.playNoise(0.95, 0.38, 1600);
      [261.63, 392, 523.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'triangle', 0.8, 0.12, 2600, f * 0.92), i * 40);
      });
    }, 1250);
  }
  playHollowPurple() {
    this.unlock();
    this.playNoise(1.6, 0.36, 1800);
    this.playTone(140, 'sawtooth', 1.45, 0.22, 1200, 42);
    this.playTone(440, 'triangle', 1.15, 0.14, 2800, 110);
    this.playTone(880, 'sine', 0.6, 0.09, 0, 220);
  }
}
