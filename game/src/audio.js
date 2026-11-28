// audio.js — every sound is synthesized with WebAudio, no audio files.
//
// Gobbles, corn dings, dash whooshes, alarm stings and the escape
// fanfare are short oscillator envelopes. The context is created on
// the first user gesture (browsers require it), and M mutes the bank.
// Nothing here ever throws: a silent game still plays.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    // Ramp the master gain so muting never clicks.
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.5, t + 0.08);
    }
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.2, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  gobble() {
    // Three quick descending chirps — the turkey objects.
    this.tone(700, 0.09, 'square', 0.16, 420);
    this.tone(640, 0.09, 'square', 0.16, 380, 0.1);
    this.tone(580, 0.14, 'square', 0.18, 300, 0.2);
  }

  cornDing() {
    this.tone(1180, 0.08, 'sine', 0.25);
    this.tone(1560, 0.12, 'sine', 0.2, null, 0.06);
  }

  featherChime() {
    this.tone(880, 0.12, 'triangle', 0.25);
    this.tone(1174, 0.16, 'triangle', 0.25, null, 0.09);
    this.tone(1568, 0.22, 'triangle', 0.22, null, 0.18);
  }

  dashWhoosh() {
    this.noise(0.18, 0.22);
    this.tone(300, 0.16, 'sine', 0.1, 700);
  }

  knifeWhistle() {
    this.tone(1800, 0.3, 'sine', 0.1, 500);
  }

  knifeClang() {
    this.noise(0.08, 0.25);
    this.tone(2400, 0.1, 'square', 0.08, 900);
  }

  alarmSting() {
    this.tone(196, 0.22, 'sawtooth', 0.28);
    this.tone(147, 0.3, 'sawtooth', 0.28, null, 0.12);
  }

  dogBark() {
    this.noise(0.07, 0.3);
    this.tone(420, 0.07, 'square', 0.2, 180);
    this.noise(0.07, 0.25, 0.13);
    this.tone(400, 0.07, 'square', 0.18, 170, 0.13);
  }

  gateOpen() {
    this.tone(523, 0.12, 'triangle', 0.25);
    this.tone(659, 0.12, 'triangle', 0.25, null, 0.1);
    this.tone(784, 0.2, 'triangle', 0.28, null, 0.2);
  }

  stageClear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.25, null, i * 0.1));
  }

  escapeFanfare() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.28, null, i * 0.11));
    this.noise(0.5, 0.06, 0.5);
  }

  caughtSting() {
    this.tone(330, 0.25, 'sawtooth', 0.3, 110);
    this.tone(165, 0.4, 'sawtooth', 0.3, 82, 0.2);
  }

  upgradePick() {
    this.tone(659, 0.1, 'sine', 0.25);
    this.tone(988, 0.18, 'sine', 0.25, null, 0.08);
  }

  uiClick() {
    this.tone(800, 0.05, 'sine', 0.15);
  }
}
