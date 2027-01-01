// The sounds of the mine, made on the tablet itself: no files. They come only after Ori dug: soft blows, and then what he found.
const Sound = (() => {
  "use strict";
  let A = null, out, on = () => true, noise;
  const wake = () => { if (A) { if (A.state === "suspended") A.resume().catch(() => { }); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = .3; out.connect(A.destination); noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { A = null; } };
  addEventListener("pointerdown", wake, true); addEventListener("keydown", wake, true);
  const env = (g, t, peak, len) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); };
  function tone(f, len, peak, at = 0) { if (!A || !on()) return; const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f, t); env(g, t, peak, len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
  function hiss(freq, len, peak) { if (!A || !on()) return; const t = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; f.type = "lowpass"; f.frequency.value = freq; env(g, t, peak, len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .05); }
  return { use(f) { on = f; }, hit() { hiss(700, .08, .6); }, crumble() { hiss(420, .3, .6); }, gem() { tone(659, .5, .3); tone(988, .8, .3, .13); }, lamp() { tone(523, .6, .28); }, pop() { tone(784, .3, .16); } };
})();
