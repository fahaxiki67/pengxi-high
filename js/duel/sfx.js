// 蓬溪中学 · 决斗场轻量程序化 Web Audio 招式音效引擎（零外部音频文件，严格尊重静音状态）

export class DuelSoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.lastPlayedKey = '';
    this.lastPlayMs = 0;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    if (this.enabled) this.play('chime');
    return this.enabled;
  }

  _noiseBurst(ctx, dur, filterType, freqStart, freqEnd, gainPeak, delay = 0) {
    const sampleRate = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * dur));
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    const t0 = ctx.currentTime + delay;
    flt.frequency.setValueAtTime(freqStart, t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.03, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(gain).connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  _toneSweep(ctx, type, f0, f1, dur, gainPeak, delay = 0) {
    const osc = ctx.createOscillator();
    osc.type = type;
    const t0 = ctx.currentTime + delay;
    osc.frequency.setValueAtTime(Math.max(30, f0), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.025, dur * 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  play(style, key = '') {
    if (!this.enabled) return;
    const now = performance.now();
    if (key && key === this.lastPlayedKey && now - this.lastPlayMs < 350) return;
    if (now - this.lastPlayMs < 65) return;
    const ctx = this._ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    this.lastPlayedKey = key;
    this.lastPlayMs = now;

    if (style === 'lightning') {
      this._noiseBurst(ctx, 0.28, 'bandpass', 2800, 650, 0.11);
      this._toneSweep(ctx, 'sawtooth', 980, 140, 0.24, 0.06);
      this._toneSweep(ctx, 'square', 1480, 320, 0.16, 0.04, 0.06);
    } else if (style === 'flame' || style === 'rainbow_fire') {
      this._noiseBurst(ctx, 0.42, 'lowpass', 920, 220, 0.14);
      this._toneSweep(ctx, 'triangle', 220, 82, 0.36, 0.06);
      if (style === 'rainbow_fire') this._toneSweep(ctx, 'sine', 660, 1320, 0.32, 0.04, 0.05);
    } else if (style === 'water' || style === 'water_twin') {
      this._noiseBurst(ctx, 0.38, 'bandpass', 1200, 420, 0.12);
      this._toneSweep(ctx, 'sine', 420, 180, 0.32, 0.05);
    } else if (style === 'ice') {
      this._toneSweep(ctx, 'triangle', 1760, 940, 0.22, 0.05);
      this._toneSweep(ctx, 'sine', 2480, 1280, 0.24, 0.04, 0.05);
      this._noiseBurst(ctx, 0.26, 'highpass', 2200, 900, 0.08);
    } else if (style === 'psychic') {
      this._toneSweep(ctx, 'sine', 280, 740, 0.34, 0.06);
      this._toneSweep(ctx, 'triangle', 560, 310, 0.36, 0.045, 0.04);
    } else if (style === 'plates_judgment' || style === 'solar') {
      this._toneSweep(ctx, 'sine', 523.25, 1046.5, 0.38, 0.055);
      this._toneSweep(ctx, 'triangle', 659.25, 1318.5, 0.42, 0.045, 0.06);
      this._noiseBurst(ctx, 0.35, 'bandpass', 1400, 420, 0.08, 0.08);
    } else if (style === 'greysword' || style === 'holy_arrow' || style === 'holy_fist') {
      this._noiseBurst(ctx, 0.22, 'bandpass', 1900, 480, 0.11);
      this._toneSweep(ctx, 'sawtooth', 620, 160, 0.22, 0.055);
    } else if (style === 'leaf' || style === 'vine') {
      this._noiseBurst(ctx, 0.22, 'highpass', 1600, 700, 0.08);
      this._toneSweep(ctx, 'triangle', 840, 360, 0.18, 0.045);
    } else if (style === 'fire_ice_helix' || style === 'boom') {
      this._noiseBurst(ctx, 0.58, 'lowpass', 1100, 95, 0.16);
      this._toneSweep(ctx, 'sawtooth', 180, 48, 0.48, 0.08);
      this._toneSweep(ctx, 'sine', 880, 220, 0.35, 0.04, 0.04);
    } else {
      this._toneSweep(ctx, 'sine', 587, 880, 0.18, 0.045);
    }
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
