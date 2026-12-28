// 효과음: 파일 없이 WebAudio로 합성 (나중에 실제 음원으로 바꾸기 쉬운 자리만 마련)
export class Sfx {
  constructor() { this.ctx = null; this.vol = 0.35; this.muted = false; }
  ensure() { if (!this.ctx) { try { this.ctx = new AudioContext(); } catch { this.ctx = null; } } if (this.ctx?.state === 'suspended') this.ctx.resume(); return this.ctx; }
  tone({ f = 440, f2 = null, dur = 0.1, type = 'square', vol = 1, noise = false, delay = 0 }) {
    const c = this.ensure(); if (!c || this.muted) return; const t = c.currentTime + delay;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(this.vol * vol * 0.25, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src;
    if (noise) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; src = c.createBufferSource(); src.buffer = b; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 0.8; src.connect(bp); bp.connect(g); }
    else { src = c.createOscillator(); src.type = type; src.frequency.setValueAtTime(f, t); if (f2) src.frequency.exponentialRampToValueAtTime(f2, t + dur); src.connect(g); }
    g.connect(c.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  play(name) {
    const T = (o) => this.tone(o);
    switch (name) {
      case 'step': T({ f: 900, dur: 0.03, noise: true, vol: 0.25 }); break;
      case 'swing': T({ f: 2400, dur: 0.08, noise: true, vol: 0.5 }); break;
      case 'hit': T({ f: 180, f2: 70, dur: 0.12, type: 'square', vol: 0.6 }); T({ f: 1200, dur: 0.05, noise: true, vol: 0.4 }); break;
      case 'enemyHit': T({ f: 1600, dur: 0.06, noise: true, vol: 0.4 }); break;
      case 'hurt': T({ f: 220, f2: 90, dur: 0.2, type: 'sawtooth', vol: 0.7 }); break;
      case 'die': T({ f: 300, f2: 40, dur: 0.35, type: 'sawtooth', vol: 0.6 }); break;
      case 'card': T({ f: 660, f2: 990, dur: 0.07, type: 'triangle', vol: 0.5 }); break;
      case 'shuffle': for (let i = 0; i < 5; i++) T({ f: 3000, dur: 0.03, noise: true, vol: 0.3, delay: i * 0.04 }); break;
      case 'block': T({ f: 520, f2: 380, dur: 0.12, type: 'triangle', vol: 0.5 }); break;
      case 'heal': T({ f: 523, dur: 0.1, type: 'sine', vol: 0.5 }); T({ f: 784, dur: 0.15, type: 'sine', vol: 0.5, delay: 0.08 }); break;
      case 'coin': T({ f: 1318, dur: 0.06, type: 'square', vol: 0.3 }); T({ f: 1760, dur: 0.1, type: 'square', vol: 0.3, delay: 0.05 }); break;
      case 'pickup': T({ f: 880, f2: 1320, dur: 0.1, type: 'triangle', vol: 0.4 }); break;
      case 'alert': T({ f: 880, dur: 0.06, type: 'square', vol: 0.4 }); T({ f: 1175, dur: 0.08, type: 'square', vol: 0.4, delay: 0.07 }); break;
      case 'warn': T({ f: 220, dur: 0.18, type: 'square', vol: 0.4 }); T({ f: 220, dur: 0.18, type: 'square', vol: 0.4, delay: 0.22 }); break;
      case 'combat': T({ f: 196, dur: 0.15, type: 'sawtooth', vol: 0.5 }); T({ f: 262, dur: 0.25, type: 'sawtooth', vol: 0.5, delay: 0.12 }); break;
      case 'calm': T({ f: 392, dur: 0.15, type: 'sine', vol: 0.4 }); T({ f: 523, dur: 0.3, type: 'sine', vol: 0.4, delay: 0.12 }); break;
      case 'fire': T({ f: 400, dur: 0.3, noise: true, vol: 0.6 }); break;
      case 'zap': T({ f: 2000, f2: 200, dur: 0.25, type: 'sawtooth', vol: 0.5 }); break;
      case 'boom': T({ f: 120, f2: 40, dur: 0.4, type: 'sine', vol: 0.9 }); T({ f: 300, dur: 0.3, noise: true, vol: 0.6 }); break;
      case 'throw': T({ f: 1800, f2: 900, dur: 0.1, type: 'triangle', vol: 0.3 }); break;
      case 'blink': T({ f: 300, f2: 1800, dur: 0.18, type: 'sine', vol: 0.5 }); break;
      case 'roar': T({ f: 90, f2: 60, dur: 0.6, type: 'sawtooth', vol: 0.8 }); break;
      case 'chest': T({ f: 523, dur: 0.1, type: 'triangle' }); T({ f: 659, dur: 0.1, type: 'triangle', delay: 0.1 }); T({ f: 784, dur: 0.2, type: 'triangle', delay: 0.2 }); break;
      case 'click': T({ f: 1200, dur: 0.03, type: 'square', vol: 0.25 }); break;
      case 'deny': T({ f: 160, dur: 0.12, type: 'square', vol: 0.35 }); break;
      case 'stairs': T({ f: 392, f2: 196, dur: 0.5, type: 'triangle', vol: 0.6 }); break;
    }
  }
}
