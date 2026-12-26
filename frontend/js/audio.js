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

  // --- Techno Background Music (124 BPM: Driving Kick + Math Arp + Stadium Chords) ---
  _playKick(now) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  _playHat(now, accent = false) {
    const buf = this._getNoiseBuffer();
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(7000, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.045 : 0.02, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.04);
  }

  _playArp(now, freq) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    gain.gain.setValueAtTime(0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  _playStadiumStab(now, freqs) {
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(950, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  _tickMusic() {
    if (!this.ctx || this.ctx.state !== "running" || !this.musicEnabled) return;
    const now = this.ctx.currentTime + 0.02;
    const step = this._step % 64;
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // 4-on-the-floor techno kick
    if (beatStep % 4 === 0) {
      this._playKick(now);
    }

    // Off-beat crisp hi-hat + subtle 16th pulse
    if (beatStep % 4 === 2) {
      this._playHat(now, true);
    } else if (beatStep % 2 === 1) {
      this._playHat(now, false);
    }

    // Mathematical 16th-note arpeggio (Am -> F -> C -> G)
    const arpRoots = [
      [220.0, 261.63, 329.63, 392.0, 440.0, 329.63, 293.66, 261.63], // Am
      [174.61, 220.0, 261.63, 349.23, 392.0, 261.63, 220.0, 196.0], // F
      [196.0, 261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63], // C
      [196.0, 246.94, 293.66, 392.0, 440.0, 293.66, 246.94, 220.0], // G
    ];
    const pattern = arpRoots[bar];
    this._playArp(now, pattern[beatStep % pattern.length]);

    // Stadium anthem chord stabs on bar downbeats & syncopated 10th step
    const chords = [
      [110.0, 220.0, 261.63, 329.63],
      [87.31, 174.61, 220.0, 261.63],
      [130.81, 261.63, 329.63, 392.0],
      [98.0, 196.0, 246.94, 293.66],
    ];
    if (beatStep === 0 || beatStep === 10) {
      this._playStadiumStab(now, chords[bar]);
    }

    this._step = (this._step + 1) % 64;
  }

  startMusic() {
    if (this.musicPlaying || !this.musicEnabled) return;
    this._ensureContext().then(() => {
      if (this.musicPlaying || !this.musicEnabled) return;
      this.musicPlaying = true;
      const stepMs = 121; // ~124 BPM 16th-note grid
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
