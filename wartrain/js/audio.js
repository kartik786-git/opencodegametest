export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    } catch (e) {
      console.warn('Audio not available');
    }
  }

  ensureResumed() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _noise(len) {
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _env(gain, dur, type) {
    const now = this.ctx.currentTime;
    const g = gain.gain;
    if (type === 'pistol') {
      g.setValueAtTime(0, now);
      g.linearRampToValueAtTime(1, now + 0.005);
      g.exponentialRampToValueAtTime(0.001, now + dur);
    } else if (type === 'hit') {
      g.setValueAtTime(0, now);
      g.linearRampToValueAtTime(1, now + 0.002);
      g.exponentialRampToValueAtTime(0.001, now + dur);
    } else {
      g.setValueAtTime(0, now);
      g.linearRampToValueAtTime(1, now + 0.01);
      g.exponentialRampToValueAtTime(0.001, now + dur);
    }
  }

  playGunfire() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const dur = 0.08;
    const noise = this._noise(dur);
    const src = c.createBufferSource();
    src.buffer = noise;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2000;
    bp.Q.value = 0.5;

    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 800;

    const gain = c.createGain();
    this._env(gain, dur, 'pistol');

    src.connect(bp);
    bp.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    src.stop(c.currentTime + dur);
  }

  playSwordSwish() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const dur = 0.15;
    const noise = this._noise(dur);
    const src = c.createBufferSource();
    src.buffer = noise;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(400, c.currentTime);
    bp.frequency.exponentialRampToValueAtTime(2000, c.currentTime + dur);
    bp.Q.value = 2;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.4, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    src.stop(c.currentTime + dur);
  }

  playSwordHit() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const dur = 0.1;
    const noise = this._noise(dur);
    const src = c.createBufferSource();
    src.buffer = noise;

    const bp = c.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = 800;
    bp.Q.value = 3;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.5, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    src.stop(c.currentTime + dur);

    const hit = c.createOscillator();
    hit.type = 'square';
    hit.frequency.value = 120;
    const hGain = c.createGain();
    hGain.gain.setValueAtTime(0.2, c.currentTime);
    hGain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.05);
    hit.connect(hGain);
    hGain.connect(this.masterGain);
    hit.start();
    hit.stop(c.currentTime + 0.05);
  }

  playKnifeThrow() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const dur = 0.12;
    const src = c.createBufferSource();
    src.buffer = this._noise(dur);

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500, c.currentTime);
    bp.frequency.exponentialRampToValueAtTime(4000, c.currentTime + dur);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.25, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  playExplosion() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const dur = 0.4;
    const src = c.createBufferSource();
    src.buffer = this._noise(dur);

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2000, c.currentTime);
    lp.frequency.exponentialRampToValueAtTime(100, c.currentTime + dur);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.6, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    src.stop(c.currentTime + dur);
  }

  playHitMarker() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const now = c.currentTime;
    [800, 1200].forEach((freq, i) => {
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.15, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.08);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.08);
    });
  }

  playPickup() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const now = c.currentTime;
    [523, 659, 784].forEach((freq, i) => {
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.2, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.15);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.15);
    });
  }

  playDamage() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const noise = this._noise(0.05);
    const src = c.createBufferSource();
    src.buffer = noise;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    const g = c.createGain();
    g.gain.setValueAtTime(0.3, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.05);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start();
    src.stop(c.currentTime + 0.05);
  }

  playDodge() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const dur = 0.2;
    const src = c.createBufferSource();
    src.buffer = this._noise(dur);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(300, c.currentTime);
    bp.frequency.exponentialRampToValueAtTime(2500, c.currentTime + dur);
    bp.Q.value = 1.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start();
  }

  playEnemyDeath() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const noise = this._noise(0.15);
    const src = c.createBufferSource();
    src.buffer = noise;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600, c.currentTime);
    lp.frequency.exponentialRampToValueAtTime(80, c.currentTime + 0.15);
    const g = c.createGain();
    g.gain.setValueAtTime(0.3, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start();
    src.stop(c.currentTime + 0.15);
  }

  playHorn() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const now = c.currentTime;
    [110, 165, 220].forEach((freq, i) => {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      const g = c.createGain();
      g.gain.setValueAtTime(0, now + i * 0.1);
      g.gain.linearRampToValueAtTime(0.15, now + i * 0.1 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.6);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 400;
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.6);
    });
  }

  startAmbiance() {
    if (!this.initialized) return;
    this.ensureResumed();
    const c = this.ctx;
    const loop = (time) => {
      const dur = 2 + Math.random() * 3;
      const src = c.createBufferSource();
      src.buffer = this._noise(dur);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 80 + Math.random() * 40;
      const g = c.createGain();
      g.gain.setValueAtTime(0.03, c.currentTime);
      g.gain.linearRampToValueAtTime(0.06, c.currentTime + dur * 0.3);
      g.gain.linearRampToValueAtTime(0.03, c.currentTime + dur);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start();
      src.stop(c.currentTime + dur);
      this._ambTimeout = setTimeout(loop, (1 + Math.random() * 2) * 1000);
    };
    loop();
  }

  stopAmbiance() {
    if (this._ambTimeout) clearTimeout(this._ambTimeout);
  }

  dispose() {
    this.stopAmbiance();
    if (this.ctx) this.ctx.close();
  }
}
