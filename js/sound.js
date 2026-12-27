// The sounds of the mine, made on the tablet itself: no files.
const Sound = (() => {
  "use strict";
  let A = null, out, on = () => true, hum = null, noise;
  const wake = () => { if (A) { if (A.state === "suspended") A.resume().catch(() => { }); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = .5; out.connect(A.destination); noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { A = null; } };
  addEventListener("pointerdown", wake, true); addEventListener("keydown", wake, true);
  const env = (g, t, peak, len) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); };
  function tone(f, len, peak, type = "square", at = 0, to) { if (!A || !on()) return; const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); env(g, t, peak, len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
  function hiss(freq, len, peak, at = 0, q = 1) { if (!A || !on()) return; const t = A.currentTime + at, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; env(g, t, peak, len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .05); }
  return {
    use(f) { on = f; },
    tap() { hiss(1800, .05, .5); }, step() { hiss(900, .05, .35, 0, 3); tone(150, .05, .12, "square"); },
    hit(i) { hiss(1300 + i * 180, .09, 1.1, 0, 1.4); tone(190 - i * 12, .08, .35, "square", 0, 90); }, crumble() { hiss(700, .3, 1.2); hiss(380, .4, .9, .05); },
    gem() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .35, .22, "triangle", i * .08)); }, lamp() { tone(523, .3, .2, "triangle"); tone(659, .4, .2, "triangle", .1); }, nope() { tone(210, .16, .2, "triangle", 0, 160); tone(160, .22, .2, "triangle", .13, 120); },
    chest() { hiss(500, .25, .5, 0, 4); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .45, .2, "triangle", .15 + i * .09)); }, pop() { tone(420, .09, .25, "sine", 0, 900); },
    ride(go) { if (!A) return; if (hum) { hum.g.gain.setTargetAtTime(.0001, A.currentTime, .06); hum.s.stop(A.currentTime + .4); clearInterval(hum.c); hum = null; if (!go) hiss(420, .14, .7, 0, 2); } if (!go || !on()) return; const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; f.type = "lowpass"; f.frequency.value = 210; g.gain.setValueAtTime(.0001, A.currentTime); g.gain.setTargetAtTime(.9, A.currentTime, .08); s.connect(f).connect(g).connect(out); s.start(); hum = { s, g, c: setInterval(() => hiss(2300, .035, .3, 0, 8), 120) }; },
  };
})();
