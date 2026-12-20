// Gugu Aurora Patrol — synthesised WebAudio: engine hum, cannon, chimes,
// rescue squeaks, loop whoosh, explosions, fanfares. No audio files.
'use strict';
const Sound = (() => {
  let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    } catch { return false; }
    return true;
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.25, freq = 800) {
    if (!ensure()) return;
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }
  return {
    unlock: ensure,
    get muted() { return muted; },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    engine(on, rpm = 0.5) {
      if (!ensure()) return;
      if (on && !engineOsc) {
        engineOsc = ctx.createOscillator(); engineGain = ctx.createGain();
        engineOsc.type = 'sawtooth'; engineGain.gain.value = 0.035;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
        engineOsc.connect(f); f.connect(engineGain); engineGain.connect(master); engineOsc.start();
      }
      if (engineOsc) engineOsc.frequency.value = 55 + rpm * 85;
      if (!on && engineOsc) { try { engineOsc.stop(); } catch {} engineOsc = null; }
    },
    shoot() { tone(880, 0.09, 'square', 0.07, 220); },
    hit() { noise(0.12, 0.16, 1200); tone(180, 0.12, 'triangle', 0.14, 70); },
    boom() { noise(0.5, 0.34, 500); tone(120, 0.45, 'sine', 0.3, 38); },
    ring() { tone(1046, 0.16, 'sine', 0.18); tone(1568, 0.22, 'sine', 0.16, null, 0.07); },
    fish() { tone(740, 0.1, 'sine', 0.13, 1180); },
    cargo() { tone(520, 0.14, 'triangle', 0.16, 300); },
    cargoHit() { tone(659, 0.15, 'sine', 0.17); tone(988, 0.24, 'sine', 0.17, null, 0.09); },
    thermal() { tone(392, 0.4, 'sine', 0.1, 784); },
    roll() { noise(0.35, 0.12, 1600); tone(300, 0.35, 'sine', 0.09, 700); },
    loop() { noise(0.7, 0.13, 1400); tone(240, 0.75, 'sine', 0.11, 880); tone(880, 0.4, 'sine', 0.08, 320, 0.45); },
    rescue() { tone(1180, 0.1, 'sine', 0.16, 1560); tone(1560, 0.14, 'sine', 0.16, 1180, 0.11); },
    deliver() { [659, 880, 1174].forEach((f, i) => tone(f, 0.2, 'sine', 0.16, null, i * 0.09)); },
    gate(chain = 1) { const b = 620 + chain * 90; tone(b, 0.14, 'triangle', 0.17); tone(b * 1.5, 0.2, 'triangle', 0.15, null, 0.06); },
    photo() { noise(0.06, 0.2, 4000); tone(1568, 0.12, 'sine', 0.1); },
    festival() { [784, 988, 1174].forEach((f, i) => tone(f, 0.22, 'sine', 0.13, null, i * 0.08)); },
    hurt() { noise(0.18, 0.22, 700); tone(160, 0.2, 'sawtooth', 0.12, 70); },
    click() { tone(660, 0.06, 'triangle', 0.1); },
    buy() { tone(880, 0.12, 'sine', 0.15); tone(1318, 0.2, 'sine', 0.15, null, 0.08); },
    denied() { tone(220, 0.18, 'square', 0.09, 170); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.18, null, i * 0.13)); },
    lose() { [440, 392, 330, 262].forEach((f, i) => tone(f, 0.36, 'triangle', 0.16, null, i * 0.16)); },
    count(final) { tone(final ? 1046 : 587, final ? 0.3 : 0.14, 'sine', 0.16); },
  };
})();
