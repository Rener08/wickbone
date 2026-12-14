// 《残灯 WICKBONE》的声音全部由 Web Audio 即时合成，不加载任何外部音频。
// 一次点击后才会真正建立 AudioContext，符合浏览器的自动播放限制。

const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
const STORE_KEY = 'wickbone.mute.v1';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = this._readMuted();
    this.volume = 0.62;
    this.last = Object.create(null);
    this.ready = false;
  }

  _readMuted() {
    try {
      if (typeof localStorage === 'undefined') return false;
      return localStorage.getItem(STORE_KEY) === '1';
    } catch { return false; }
  }

  _writeMuted() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORE_KEY, this.muted ? '1' : '0');
    } catch { /* 忽略隐私模式或 file:// 限制 */ }
  }

  isMuted() { return this.muted; }

  toggleMute() {
    this.muted = !this.muted;
    this._writeMuted();
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      const g = this.master.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(this.muted ? 0 : this.volume, t + 0.06);
    }
    return this.muted;
  }

  unlock() {
    if (!AC) return;
    try {
      if (!this.ctx) {
        const ctx = new AC();
        this.ctx = ctx;
        const master = ctx.createGain();
        master.gain.value = this.muted ? 0 : this.volume;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 20;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.22;
        master.connect(comp);
        comp.connect(ctx.destination);
        this.master = master;

        const len = Math.floor(ctx.sampleRate * 1.4);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
        this._startAmbient();
        this.ready = true;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
      this.master = null;
      this.ready = false;
    }
  }

  // 非常轻声的地下室底噪：一个缓慢呼吸的低频嗡鸣。
  _startAmbient() {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    try {
      const bed = ctx.createGain();
      bed.gain.value = 0.014;
      bed.connect(this.master);

      for (const [freq, type, gain] of [[55, 'sine', 0.9], [82.41, 'triangle', 0.3], [110, 'sine', 0.16]]) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = gain;
        osc.connect(g);
        g.connect(bed);
        osc.start();
      }

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 250;
      lp.Q.value = 0.4;
      const ng = ctx.createGain();
      ng.gain.value = 0.035;
      src.connect(lp);
      lp.connect(ng);
      ng.connect(bed);
      src.start();

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.065;
      const lg = ctx.createGain();
      lg.gain.value = 0.005;
      lfo.connect(lg);
      lg.connect(bed.gain);
      lfo.start();
    } catch { /* 环境音不是必要的 */ }
  }

  // ─────────────────────────── 合成积木 ───────────────────────────
  _tone({ freq = 440, end = null, type = 'sine', dur = 0.2, gain = 0.05, delay = 0, attack = 0.006 }) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + Math.max(0, delay);
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freq), t);
    if (end != null && end !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(attack, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  _noise({ dur = 0.15, gain = 0.04, type = 'bandpass', freq = 900, end = null, q = 0.8, delay = 0 }) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf) return;
    const t = ctx.currentTime + Math.max(0, delay);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(20, freq), t);
    if (end != null && end !== freq) filter.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.6, dur + 0.05);
  }

  _bell(freq, dur = 0.3, gain = 0.03, delay = 0) {
    this._tone({ freq, dur, gain, delay, type: 'sine' });
    this._tone({ freq: freq * 2.01, dur: dur * 0.62, gain: gain * 0.34, delay, type: 'sine' });
    this._tone({ freq: freq * 3.01, dur: dur * 0.4, gain: gain * 0.15, delay, type: 'sine' });
  }

  play(name) {
    if (!this.ctx || !this.master) return;
    const fn = SOUNDS[name];
    if (!fn) return;
    const now = this.ctx.currentTime;
    const gap = THROTTLE[name] ?? 0.024;
    if (this.last[name] != null && now - this.last[name] < gap) return;
    this.last[name] = now;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    try { fn(this); } catch { /* 声音失败不能影响游戏 */ }
  }
}

const THROTTLE = {
  shoot: 0.045, hit: 0.032, kill: 0.05, break: 0.05, pickup: 0.05, ui: 0.03,
  tick: 0.05, blink: 0.07, thread: 0.07, bell: 0.22, spiral: 0.18, windup: 0.2,
  flame: 0.1, charge: 0.18, roar: 0.3, lane: 0.08,
};

const SOUNDS = {
  ui: (a) => {
    a._tone({ freq: 420, end: 280, dur: 0.065, gain: 0.03, type: 'triangle' });
    a._noise({ dur: 0.04, gain: 0.012, type: 'highpass', freq: 1800 });
  },
  page: (a) => {
    a._noise({ dur: 0.17, gain: 0.035, type: 'highpass', freq: 1500, end: 2800 });
    a._noise({ dur: 0.1, gain: 0.018, type: 'bandpass', freq: 2600, delay: 0.07 });
  },
  pickup: (a) => {
    a._bell(880, 0.17, 0.028);
    a._bell(1320, 0.14, 0.016, 0.035);
  },
  heal: (a) => {
    a._tone({ freq: 523, end: 659, dur: 0.26, gain: 0.032, type: 'sine' });
    a._tone({ freq: 659, end: 880, dur: 0.34, gain: 0.03, type: 'sine', delay: 0.1 });
    a._bell(1046, 0.3, 0.014, 0.16);
  },
  shoot: (a) => {
    a._noise({ dur: 0.065, gain: 0.019, type: 'highpass', freq: 900, end: 2600 });
    a._tone({ freq: 600, end: 310, dur: 0.07, gain: 0.014, type: 'triangle' });
  },
  hit: (a) => {
    a._noise({ dur: 0.08, gain: 0.032, type: 'bandpass', freq: 650, end: 260, q: 0.8 });
    a._tone({ freq: 190, end: 85, dur: 0.07, gain: 0.02, type: 'triangle' });
  },
  kill: (a) => {
    a._noise({ dur: 0.18, gain: 0.042, type: 'bandpass', freq: 430, end: 140, q: 0.9 });
    a._tone({ freq: 250, end: 96, dur: 0.15, gain: 0.022, type: 'sawtooth' });
  },
  hurt: (a) => {
    a._tone({ freq: 195, end: 62, dur: 0.34, gain: 0.075, type: 'sawtooth' });
    a._noise({ dur: 0.24, gain: 0.06, type: 'lowpass', freq: 360, end: 110 });
  },
  shield: (a) => {
    a._bell(1320, 0.3, 0.032);
    a._bell(1760, 0.22, 0.018, 0.025);
    a._noise({ dur: 0.08, gain: 0.014, type: 'highpass', freq: 3200 });
  },
  dash: (a) => {
    a._noise({ dur: 0.13, gain: 0.04, type: 'bandpass', freq: 700, end: 2400, q: 0.6 });
    a._tone({ freq: 280, end: 760, dur: 0.12, gain: 0.02, type: 'triangle' });
  },
  deny: (a) => {
    a._tone({ freq: 160, end: 130, dur: 0.075, gain: 0.035, type: 'square' });
    a._tone({ freq: 150, end: 120, dur: 0.085, gain: 0.03, type: 'square', delay: 0.115 });
  },
  item: (a) => {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => a._bell(f, 0.7, 0.032, i * 0.075));
    a._tone({ freq: 130.8, dur: 0.8, gain: 0.025, type: 'sine' });
  },
  buy: (a) => {
    a._bell(659.25, 0.28, 0.03);
    a._bell(880, 0.34, 0.025, 0.08);
    a._noise({ dur: 0.1, gain: 0.014, type: 'highpass', freq: 2400, delay: 0.02 });
  },
  break: (a) => {
    a._noise({ dur: 0.2, gain: 0.055, type: 'bandpass', freq: 1600, end: 350, q: 0.7 });
    a._bell(940, 0.09, 0.014);
    a._bell(1350, 0.08, 0.01, 0.03);
  },
  match: (a) => {
    a._noise({ dur: 0.16, gain: 0.034, type: 'highpass', freq: 2400, end: 4200 });
    a._noise({ dur: 0.3, gain: 0.02, type: 'bandpass', freq: 900, end: 1800, q: 0.6, delay: 0.1 });
    a._tone({ freq: 1700, end: 1100, dur: 0.08, gain: 0.012, type: 'triangle' });
  },
  boom: (a) => {
    a._tone({ freq: 95, end: 32, dur: 0.65, gain: 0.11, type: 'sine' });
    a._tone({ freq: 72, end: 28, dur: 0.45, gain: 0.045, type: 'sawtooth' });
    a._noise({ dur: 0.55, gain: 0.095, type: 'lowpass', freq: 800, end: 110, q: 0.5 });
  },
  stairs: (a) => {
    [392, 329.6, 261.6].forEach((f, i) => a._tone({ freq: f, dur: 0.38, gain: 0.035, type: 'sine', delay: i * 0.15 }));
    a._noise({ dur: 0.7, gain: 0.025, type: 'lowpass', freq: 600, end: 220 });
    a._bell(196, 0.7, 0.025, 0.45);
  },
  clear: (a) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => a._bell(f, 0.5, 0.028, i * 0.095));
    a._tone({ freq: 130.8, dur: 0.85, gain: 0.025, type: 'sine' });
  },
  bossIntro: (a) => {
    a._bell(110, 1.1, 0.085);
    a._bell(164.8, 0.95, 0.042, 0.01);
    a._tone({ freq: 55, dur: 1.0, gain: 0.05, type: 'sawtooth' });
    a._noise({ dur: 0.9, gain: 0.045, type: 'lowpass', freq: 300, end: 90 });
  },
  bossDown: (a) => {
    a._tone({ freq: 100, end: 28, dur: 1.1, gain: 0.1, type: 'sine' });
    a._noise({ dur: 0.8, gain: 0.07, type: 'lowpass', freq: 700, end: 100 });
    a._bell(196, 1.0, 0.05);
    [392, 329.6, 261.6, 196].forEach((f, i) => a._tone({ freq: f, dur: 0.6, gain: 0.028, type: 'sine', delay: 0.1 + i * 0.16 }));
  },
  death: (a) => {
    [220, 174.61, 146.83, 110].forEach((f, i) => {
      a._tone({ freq: f, dur: 0.85, gain: 0.035, type: 'triangle', delay: i * 0.22 });
      a._tone({ freq: f * 0.5, dur: 0.95, gain: 0.025, type: 'sine', delay: i * 0.22 });
    });
    a._noise({ dur: 1.1, gain: 0.035, type: 'lowpass', freq: 330, end: 90 });
  },
  victory: (a) => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => a._bell(f, 0.9, 0.026, i * 0.16));
    a._tone({ freq: 261.63, dur: 1.8, gain: 0.03, type: 'sine' });
    a._tone({ freq: 392, dur: 1.6, gain: 0.018, type: 'sine' });
    a._noise({ dur: 1.5, gain: 0.016, type: 'highpass', freq: 3000 });
  },
  windup: (a) => {
    a._tone({ freq: 220, end: 270, dur: 0.17, gain: 0.017, type: 'triangle' });
    a._noise({ dur: 0.16, gain: 0.016, type: 'bandpass', freq: 800, q: 1.2 });
  },
  charge: (a) => {
    a._noise({ dur: 0.42, gain: 0.035, type: 'bandpass', freq: 220, end: 1300, q: 0.7 });
    a._tone({ freq: 80, end: 165, dur: 0.4, gain: 0.028, type: 'sawtooth' });
  },
  blink: (a) => {
    a._bell(1400, 0.09, 0.018);
    a._noise({ dur: 0.11, gain: 0.015, type: 'highpass', freq: 2400, end: 4800 });
  },
  bell: (a) => {
    a._bell(392, 0.58, 0.045);
    a._bell(523.25, 0.45, 0.022, 0.02);
    a._tone({ freq: 98, dur: 0.5, gain: 0.022, type: 'sine' });
  },
  thread: (a) => {
    a._noise({ dur: 0.09, gain: 0.022, type: 'highpass', freq: 2100, end: 4200 });
    a._tone({ freq: 920, end: 480, dur: 0.12, gain: 0.016, type: 'triangle' });
  },
  lane: (a) => {
    a._noise({ dur: 0.21, gain: 0.05, type: 'bandpass', freq: 1300, end: 380, q: 0.6 });
    a._tone({ freq: 115, end: 45, dur: 0.22, gain: 0.032, type: 'triangle' });
  },
  roar: (a) => {
    a._tone({ freq: 72, end: 44, dur: 0.8, gain: 0.07, type: 'sawtooth' });
    a._tone({ freq: 91, end: 58, dur: 0.7, gain: 0.035, type: 'square' });
    a._noise({ dur: 0.7, gain: 0.055, type: 'lowpass', freq: 300, end: 100 });
  },
  flame: (a) => {
    a._noise({ dur: 0.42, gain: 0.045, type: 'bandpass', freq: 420, end: 1700, q: 0.8 });
    a._tone({ freq: 100, end: 132, dur: 0.24, gain: 0.016, type: 'triangle' });
  },
  spiral: (a) => {
    [880, 987.8, 1174.7, 1318.5].forEach((f, i) => a._bell(f, 0.24, 0.016, i * 0.055));
  },
  tick: (a) => {
    a._noise({ dur: 0.035, gain: 0.02, type: 'highpass', freq: 3200 });
    a._tone({ freq: 1800, end: 1500, dur: 0.035, gain: 0.008, type: 'square' });
  },
};
