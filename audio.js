// Lightweight Web Audio API sound effects (no external files required)
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this._bindUnlock();
  }

  _bindUnlock() {
    if (typeof window === "undefined") return;
    const unlock = () => {
      this._ensureContext();
    };
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true, passive: true });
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

  click() {
    this._tone(660, 0.05, "triangle", 0.16);
  }

  toggleOn() {
    this._tone(523.25, 0.08, "triangle", 0.2);
    this._tone(783.99, 0.14, "triangle", 0.22, 0.07);
  }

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
