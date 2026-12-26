// Lightweight Web Audio API sound effects + 116 BPM Vedic-Electronic Fusion Sequencer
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

  // --- 116 BPM Vedic-Electronic Fusion (D Major / Raga Bhupali) ---
  _playKick(now) {
    // Punchy, warm electronic kick for arcade momentum
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  _playHat(now, open = false) {
    const buf = this._getNoiseBuffer();
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6800, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(open ? 0.032 : 0.016, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (open ? 0.09 : 0.032));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + (open ? 0.1 : 0.04));
  }

  _playBass(now, freq) {
    // Grooving warm synth bassline
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(560, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    filter.Q.setValueAtTime(2.0, now);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  _playDayan(now, accent = false) {
    // Syncopated tabla treble tap for Indian rhythmic bounce
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(accent ? 380 : 330, now);
    osc.frequency.exponentialRampToValueAtTime(285, now + 0.05);
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(820, now);
    filter.Q.setValueAtTime(1.6, now);
    gain.gain.setValueAtTime(accent ? 0.048 : 0.026, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  _playSitar(now, freq, glide = true) {
    // Expressive sitar-synth lead with meend (pitch glide) and warm filter
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = "triangle";
    osc2.type = "sawtooth";

    const startFreq = glide ? freq * 0.955 : freq;
    osc1.frequency.setValueAtTime(startFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.035);
    osc2.frequency.setValueAtTime(startFreq * 2, now);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2, now + 0.035);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(720, now + 0.28);
    filter.Q.setValueAtTime(2.6, now);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.055, now);
    g2.gain.setValueAtTime(0.015, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.34);
    osc2.stop(now + 0.34);
  }

  _playPad(now, rootFreq) {
    // Subtle warm tanpura-inspired synth pad (root + fifth)
    [rootFreq, rootFreq * 1.5].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.018 : 0.012, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.95);
    });
  }

  _tickMusic() {
    if (!this.ctx || this.ctx.state !== "running" || !this.musicEnabled) return;
    const now = this.ctx.currentTime + 0.02;
    const step = this._step % 64;
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // 4-bar chord roots: D2, B1, G1, A1
    const bassRoots = [73.42, 61.74, 49.0, 55.0];
    const barRoot = bassRoots[bar];

    // Warm pad on bar 1 & 3 (D3 / G2)
    if (beatStep === 0 && (bar === 0 || bar === 2)) {
      this._playPad(now, barRoot * 2);
    }

    // 4-on-the-floor electronic kick
    if (beatStep % 4 === 0) {
      this._playKick(now);
    }

    // Off-beat open hat + 16th closed hat groove
    if (beatStep % 4 === 2) {
      this._playHat(now, true);
    } else if (beatStep % 2 === 1) {
      this._playHat(now, false);
    }

    // Bouncy off-beat & syncopated synth bass
    if (beatStep === 2 || beatStep === 6 || beatStep === 10 || beatStep === 14) {
      this._playBass(now, barRoot);
    } else if (beatStep === 7 || beatStep === 15) {
      this._playBass(now, barRoot * 2); // octave pop
    }

    // Syncopated tabla dayan accents
    if (beatStep === 3 || beatStep === 11) {
      this._playDayan(now, true);
    } else if (beatStep === 5 || beatStep === 13) {
      this._playDayan(now, false);
    }

    // Catchy Raga Bhupali sitar-synth hook (D4, E4, F#4, A4, B4, D5, E5)
    const melodyBars = [
      [293.66, null, 369.99, 440.0, null, 493.88, 440.0, null, 369.99, null, 329.63, 293.66, null, 369.99, 440.0, null],
      [493.88, null, 440.0, 369.99, null, 329.63, 369.99, null, 440.0, null, 493.88, 587.33, null, 493.88, 440.0, null],
      [587.33, null, 493.88, 440.0, null, 369.99, 440.0, null, 493.88, null, 587.33, 659.25, null, 587.33, 493.88, null],
      [440.0, null, 493.88, 587.33, null, 493.88, 440.0, null, 369.99, null, 329.63, 369.99, null, 440.0, 293.66, null],
    ];
    const note = melodyBars[bar][beatStep];
    if (note) {
      this._playSitar(now, note, beatStep === 0 || beatStep === 8);
    }

    this._step = (this._step + 1) % 64;
  }

  startMusic() {
    if (this.musicPlaying || !this.musicEnabled) return;
    this._ensureContext().then(() => {
      if (this.musicPlaying || !this.musicEnabled) return;
      this.musicPlaying = true;
      const stepMs = 129; // ~116 BPM energetic Vedic-electronic fusion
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
