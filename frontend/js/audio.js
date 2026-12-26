// Lightweight Web Audio API sound effects + 124 BPM Math-Cricket Techno Sequencer
class SoundFX {
  constructor() {
    this.enabled = true;
    this.musicEnabled = this._readMusicPref();
    this.musicPlaying = false;
    this.ctx = null;
    this._musicTimer = null;
    this._step = 0;
    this._noiseBuffer = null;
    this._bindUnlock();
    if (this.musicEnabled) {
      this.startMusic();
    }
  }

  _readMusicPref() {
    try {
      return localStorage.getItem("gpl_music_v1") !== "off";
    } catch {
      return true;
    }
  }

  _bindUnlock() {
    if (typeof window === "undefined") return;
    const events = ["touchend", "touchstart", "click", "pointerdown", "keydown"];
    const unlock = () => {
      this._ensureContext().then(() => {
        if (this.musicEnabled && !this.musicPlaying) {
          this.startMusic();
        }
        if (this.ctx && this.ctx.state === "running") {
          events.forEach((ev) => window.removeEventListener(ev, unlock));
        }
      });
    };
    events.forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && this.musicEnabled && this.ctx?.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  _ensureContext() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      return this.ctx.resume().catch(() => {});
    }
    return Promise.resolve();
  }

  _getNoiseBuffer() {
    if (this._noiseBuffer || !this.ctx) return this._noiseBuffer;
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buffer;
    return buffer;
  }

  _scheduleTone(freq, duration, type, gainVal, delay) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  _tone(freq, duration, type = "triangle", gainVal = 0.2, delay = 0) {
    if (!this.enabled) return;
    const ready = this._ensureContext();
    if (!this.ctx) return;

    if (this.ctx.state === "running") {
      this._scheduleTone(freq, duration, type, gainVal, delay);
    } else {
      ready.then(() => {
        if (this.ctx && this.ctx.state === "running") {
          this._scheduleTone(freq, duration, type, gainVal, delay);
        }
      });
    }
  }

  // --- Vedic Sitar + Tanpura + Tabla Groove (96 BPM, Raga Yaman / Bhupali) ---
  _playBayan(now) {
    // Warm woody tabla bass (Dha / Ge)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(104, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  _playDayan(now, accent = false) {
    // Gentle tabla treble tap (Na / Tin)
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(accent ? 360 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.05);
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(750, now);
    filter.Q.setValueAtTime(1.5, now);
    gain.gain.setValueAtTime(accent ? 0.055 : 0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  _playSitar(now, freq, glide = true) {
    // Sitar-inspired plucked string with subtle meend (pitch glide) & warm resonant filter
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = "triangle";
    osc2.type = "sawtooth";

    const startFreq = glide ? freq * 0.96 : freq;
    osc1.frequency.setValueAtTime(startFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.045);
    osc2.frequency.setValueAtTime(startFreq * 2, now);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2, now + 0.045);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(560, now + 0.36);
    filter.Q.setValueAtTime(2.8, now); // sympathetic string shimmer without harshness

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.065, now);
    g2.gain.setValueAtTime(0.014, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.46);
    osc2.stop(now + 0.46);
  }

  _playTanpura(now) {
    // Warm Sa-Pa drone (D3 + A3)
    [146.83, 220.0].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.026 : 0.018, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 2.35);
    });
  }

  _tickMusic() {
    if (!this.ctx || this.ctx.state !== "running" || !this.musicEnabled) return;
    const now = this.ctx.currentTime + 0.02;
    const step = this._step % 64;
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // Tanpura drone breathes gently every bar
    if (beatStep === 0) {
      this._playTanpura(now);
    }

    // 8-beat Tintal-inspired tabla groove (warm, never tense)
    if (beatStep === 0 || beatStep === 8) {
      this._playBayan(now);
    }
    if (beatStep === 4 || beatStep === 12) {
      this._playDayan(now, true);
    } else if (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14) {
      this._playDayan(now, false);
    }

    // Raga Bhupali / Yaman melodic sitar phrases (D4, E4, F#4, A4, B4, D5)
    // Nulls create natural breathing space so it's calm and meditative
    const melodyBars = [
      [293.66, null, 329.63, null, 369.99, null, 440.0, null, 493.88, null, 440.0, null, 369.99, null, 329.63, null],
      [293.66, null, 369.99, null, 440.0, null, 493.88, null, 587.33, null, 493.88, null, 440.0, null, 369.99, null],
      [440.0, null, 493.88, null, 587.33, null, 493.88, null, 440.0, null, 369.99, null, 329.63, null, 293.66, null],
      [329.63, null, 369.99, null, 440.0, null, 369.99, null, 329.63, null, 293.66, null, 220.0, null, 293.66, null],
    ];
    const note = melodyBars[bar][beatStep];
    if (note) {
      this._playSitar(now, note, beatStep % 4 === 0);
    }

    this._step = (this._step + 1) % 64;
  }

  startMusic() {
    if (this.musicPlaying || !this.musicEnabled) return;
    this._ensureContext().then(() => {
      if (this.musicPlaying || !this.musicEnabled) return;
      this.musicPlaying = true;
      const stepMs = 156; // ~96 BPM calm, focused Vedic rhythm
      this._musicTimer = setInterval(() => this._tickMusic(), stepMs);
    });
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem("gpl_music_v1", this.musicEnabled ? "on" : "off");
    } catch {}
    if (this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  // --- Game SFX (no UI tick sounds) ---
  click() {}

  toggleOn() {}

  batHit() {
    this._tone(180, 0.07, "square", 0.16);
    this._tone(520, 0.12, "triangle", 0.18, 0.03);
  }

  four() {
    this.batHit();
    this._tone(523.25, 0.12, "triangle", 0.2, 0.08);
    this._tone(659.25, 0.18, "triangle", 0.2, 0.18);
  }

  six() {
    this.batHit();
    this._tone(523.25, 0.1, "triangle", 0.2, 0.08);
    this._tone(659.25, 0.1, "triangle", 0.2, 0.16);
    this._tone(783.99, 0.12, "triangle", 0.2, 0.24);
    this._tone(1046.5, 0.28, "triangle", 0.22, 0.34);
  }

  wicket() {
    this._tone(220, 0.15, "sawtooth", 0.18);
    this._tone(130, 0.28, "sawtooth", 0.18, 0.12);
  }
}

window.soundFX = new SoundFX();
