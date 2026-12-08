// Lightweight Web Audio API sound effects (no external files required)
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _init() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  _tone(freq, duration, type = "triangle", gainVal = 0.14, delay = 0) {
    if (!this.enabled) return;
    this._init();
    if (!this.ctx) return;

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

  batHit() {
    this._tone(180, 0.07, "square", 0.12);
    this._tone(520, 0.12, "triangle", 0.12, 0.03);
  }

  four() {
    this.batHit();
    this._tone(523.25, 0.12, "triangle", 0.14, 0.08);
    this._tone(659.25, 0.18, "triangle", 0.14, 0.18);
  }

  six() {
    this.batHit();
    this._tone(523.25, 0.1, "triangle", 0.15, 0.08);
    this._tone(659.25, 0.1, "triangle", 0.15, 0.16);
    this._tone(783.99, 0.12, "triangle", 0.15, 0.24);
    this._tone(1046.5, 0.28, "triangle", 0.16, 0.34);
  }

  wicket() {
    this._tone(220, 0.15, "sawtooth", 0.14);
    this._tone(130, 0.28, "sawtooth", 0.14, 0.12);
  }
}

window.soundFX = new SoundFX();
