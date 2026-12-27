// The quiet mine: one stone in two close tones, one lamp. Colour is only Ori, the lamp and what he found.
// One block = one floor. Two sets: "home" (the mine from outside, what he found shines in the rock) and "play" (the shaft from the front).
// Nothing is drawn while nothing moves.
const Mine = (() => {
  "use strict";
  const { hash, fbm, M } = VOX, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = +new URLSearchParams(location.search).get("q") || 0; // ?q=0.5 fixes the sharpness
  const ROWS = 13.2, MID = 6.35, FIRST = -8;              // floors from top to bottom of the panel; its middle, counted from the lowest whole floor
  const nz = (s, x, y) => hash(x + s * 131, y + s * 57, s), pick = (p, r) => p[Math.min(p.length - 1, Math.floor(r * p.length))], rnd = (a, b) => a + Math.random() * (b - a);
  const rough = (p, s) => (x, y) => { const b = fbm(x / 5 + s, y / 4 + s * 2, 2); return y === 15 ? p[0] : pick(p, Math.min(.99, Math.max(0, b * 1.1 - .05 + (nz(s, x, y) - .5) * .22))); };
  // the whole palette of the world is here
  const STONE = { m_a: ["#45424c", "#494650", "#4d4a55", "#514e59"], m_b: ["#3f3c46", "#43404a", "#47444e", "#4b4852"], m_back: ["#1f1c25", "#221f28", "#25222b"], m_dark: ["#2a2731", "#2d2a34", "#302d37"], m_soil: ["#4a4243", "#504748", "#564c4c"], m_top: ["#4c6250", "#526955", "#58705a", "#5f7860"], m_leaf: ["#33473d", "#395044", "#40594b", "#476252"] };
  Object.entries(STONE).forEach(([n, p], i) => VOX.defineTile(n, rough(p, i + 1)));
  VOX.defineTile("m_side", (x, y) => y < 3 + nz(7, x, 0) * 3 ? pick(STONE.m_top, nz(8, x, y)) : pick(STONE.m_soil, nz(5, x, y)));
  VOX.defineTile("m_wood", (x, y) => x % 8 === 7 ? "#4a3a38" : pick(["#5d4a44", "#634f48", "#69544c"], nz(9, x >> 1, y >> 3)));
  VOX.defineBlock("m_grass", ["m_top", "m_side", "m_soil"]);
  const rock = z => z >= 100 ? "m_grass" : z < 1 ? "m_dark" : Math.floor(z / 10) % 2 ? "m_a" : "m_b";
  const cage = () => Figures.cage().filter(b => b.c !== "#FFC93F").map(b => /gold|plank/.test(b.tile || "") ? { ...b, tile: "m_wood" } : b);
  const chain = (a, b) => Figures.chain(a, b).map(q => ({ ...q, c: "#6f6c82" }));
  const at = p => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...p, 1]), fov = (h, d) => 2 * Math.atan(h / 2 / d) * 180 / Math.PI;

  const opt = { dpr: asked || 1.5, w: 600, h: 600, shadowSize: 1024 };
  let cv, v = null, mode = "", H = null, P = null, hot = 0, seen = 0, swing = -1e4, bits = [], prizeAt = null, gone = {}, crackAt = null, onFrame = () => { };
  const S = { n: 100, to: null, cam: 89, cageZ: 1, lit: {}, happy: false };          // n: the floor of the elevator, cam: the lowest floor in the panel
  const wake = (ms = 120) => { hot = Math.max(hot, performance.now() + ms); };

  function start(canvas, frameFn) {
    cv = canvas; onFrame = frameFn; make();
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); v = null; }); cv.addEventListener("webglcontextrestored", () => { H = P = null; make(); wake(); });
    new ResizeObserver(size).observe(cv.parentElement); size(); requestAnimationFrame(loop);
  }
  function make() { try { v = VOX.create(cv, opt); } catch { v = null; } }
  function size() { opt.w = Math.max(1, cv.parentElement.clientWidth); opt.h = Math.max(1, cv.parentElement.clientHeight); wake(); if (mode) frame(performance.now()); }
  const floor = () => Math.min(opt.h / ROWS, opt.w / 12.4);                          // height of one floor on the screen
  const y = k => opt.h / 2 - (k + .5 - S.cam - MID) * floor();                       // the middle of floor k on the screen

  /* ---------- home ---------- */
  const cell = n => [3 + n % 10, Math.floor(n / 10) - 11];
  function homeWorld() {
    const W = new VOX.World(), hill = (x, y) => y < 5 ? 0 : Math.max(0, Math.round((fbm(x * .11 + 3, y * .12, 3) - .42) * 9 * Math.min(1, (y - 4) / 5)));
    for (let x = -20; x <= 26; x++) for (let z = -22; z <= 0; z++) for (let y = 0; y <= (z === 0 ? 18 : 2); y++) if (!(x >= -2 && x <= 1 && y < 3)) W.set(x, y, z, z === 0 ? "m_grass" : "m_a");
    for (let x = -20; x <= 26; x++) for (let y = 5; y <= 18; y++) for (let k = 1; k <= hill(x, y); k++) W.set(x, y, k, k === hill(x, y) ? "m_grass" : "m_soil");
    for (let z = -22; z <= 0; z++) for (let x = -2; x <= 1; x++) W.set(x, 3, z, "m_back");
    for (const [x, y, t] of [[13, 8, 5], [-9, 7, 5]]) { const b = 1 + hill(x, y); for (let i = 0; i < t; i++) W.set(x, y, b + i, "m_wood"); for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (let d = -2; d <= 1; d++) if (Math.abs(a) + Math.abs(c) < (d > 0 ? 2 : 4)) W.set(x + a, y + c, b + t + d, "m_leaf"); }
    for (let z = 1; z <= 4; z++) for (const x of [-3, 2]) W.set(x, 2, z, "m_wood"); for (let x = -4; x <= 3; x++) W.set(x, 2, 5, "m_wood");
    for (const n in S.lit) { const [x, z] = cell(+n); W.set(x, 0, z, null); W.set(x, 1, z, "m_dark"); }
    return W;
  }
  function found() {                                      // what he found: a diamond, or a torch when he needed help
    v.free(H.world); H.world = v.mesh(homeWorld()); const L = []; H.glow = [];
    for (const n in S.lit) { const [x, z] = cell(+n), gem = S.lit[n] === 2; L.push(...(gem ? Figures.gem([x + .5, .5, z + .5], .34, +n) : Figures.torch([x + .5, .5, z + .12], .8))); H.glow.push({ p: [x + .5, .2, z + .5], r: .9, c: gem ? "#56D6E2" : "#FFB04A", k: .16 }); }
    H.gems.update(L);
  }
  function home(lit) { mode = "home"; S.lit = { ...lit }; S.cageZ = 1; bits = []; if (v) { ready(); found(); } size(); }
  function open(n, kind) { S.lit[n] = kind; if (v) { ready(); found(); } wake(); }
  function homeScene() {
    const z = S.cageZ; H.cage.m = at([0, 0, z]); H.chain.update(chain(z + 3.1, 5)); H.who.update([...Figures.ori([.6, 1, z], -62, { armL: -150, armR: -18, item: "dpick", happy: true, k: 1.1 }), ...Figures.charlie([-.85, 1.1, z], -52, { happy: true, tail: 20 })]);
    return { eye: [6.6, -36, 5.6], target: [4.6, 0, -2.2], fov: fov(Math.max(20.5, 20.2 * opt.h / opt.w), 36.8), sun: [-.7, -.6, .6], sunColor: "#e6d6cc", sunPower: 1.05, ambTop: "#b8b6cc", ambBottom: "#968e9c", amb: .85, sky: { top: "#2b2738", horizon: "#4e4657", sun: "#f3d9c0", sunSize: 0 }, fog: { color: "#3d3747", near: 40, far: 75 }, sat: .92,
      lights: [{ p: [-.25, -.2, z + 2.1], r: 9, c: "#FFC06A", k: 2.4 }], glows: [{ p: [-.25, .9, z + 2.1], r: 2.6, c: "#FFB04A", k: .35 }, ...H.glow], shadow: { center: [1, 3, -3], radius: 20 }, draw: [H.world, H.gems, H.cage, H.chain, H.who] };
  }

  /* ---------- a trip ---------- */
  function buildPlay() {
    const W = new VOX.World(), X = 14;
    for (let z = FIRST; z <= 100; z++) { for (let x = -X; x <= X; x++) for (let y = 0; y < 3; y++) if (!(x >= -2 && x < 2) && !(x === 2 && y === 0 && z > 0)) W.set(x, y, z, x === 2 && y === 1 && z > 0 ? "m_dark" : rock(z)); for (let x = -2; x < 2; x++) W.set(x, 3, z, z % 10 === 0 && z > 0 ? "m_wood" : "m_back"); }
    for (let x = -2; x < 2; x++) for (let y = 0; y < 3; y++) W.set(x, y, 0, "m_dark");
    for (let z = 101; z <= 104; z++) for (const x of [-3, 2]) W.set(x, 2, z, "m_wood"); for (let x = -4; x <= 3; x++) W.set(x, 2, 105, "m_wood");
    P = { world: v.mesh(W), rails: v.boxes([-1.05, 1.05].map(x => ({ p: [x, 2.95, 50], s: [.1, .08, 116], c: "#5d5a70" }))), dig: v.boxes([]), cage: v.boxes(cage()), chain: v.boxes([]), who: v.boxes([]), bits: v.boxes([], { shadow: false }), cracks: v.boxes([], { shadow: false }), prize: v.boxes([]) };
  }
  const column = () => { const L = []; for (let k = 1; k <= 100; k++) if (!gone[k]) L.push({ p: [2.5, .5, k + .5], s: [1, 1, 1], block: rock(k) }); P.dig.update(L); };
  function ready() { if (!v) return; if (mode === "home" && !H) H = { world: v.mesh(homeWorld()), glow: [], gems: v.boxes([]), cage: v.boxes(cage()), chain: v.boxes([]), who: v.boxes([]) }, found(); if (mode === "play" && !P) { buildPlay(); column(); } }
  function play() { mode = "play"; bits = []; ready(); size(); }
  function task() { gone = {}; S.happy = false; prizeAt = crackAt = null; ready(); if (P) column(); wake(); }
  const wait = ms => new Promise(r => setTimeout(r, calm ? ms / 4 : ms));
  function burst(k, n) { for (let i = 0; i < n; i++) bits.push({ p: [2.5 + rnd(-.4, .4), rnd(-.2, .1), k + .5 + rnd(-.4, .4)], v: [rnd(-1.4, 1.4), rnd(-2, -.4), rnd(.6, 3)], s: rnd(.08, .2), q: M.quat([rnd(-1, 1), rnd(-1, 1), rnd(.1, 1)], rnd(0, 6)), tile: k === 100 ? "m_soil" : rock(k), l: 0, m: rnd(.5, .9) }); wake(1000); }
  function cracks() { const L = []; if (crackAt) for (let i = 0; i < crackAt.s * 9; i++) { const a = hash(i, 5) * 6.28, r = Math.sqrt(hash(i, 6)) * (.16 + crackAt.s * .11), w = hash(i, 7) > .5; L.push({ p: [2.5 + Math.round(Math.cos(a) * r * 16) / 16, -.02, crackAt.k + .5 + Math.round(Math.sin(a) * r * 16) / 16], s: w ? [.19, .02, .0626] : [.0626, .02, .19], c: "#17151d", px: .001 }); } P.cracks.update(L); }
  // three blows and the block breaks; hit(i) is called at every blow, for the sound
  async function dig(k, hit) {
    if (gone[k]) return; for (let i = 1; i <= 3; i++) { swing = performance.now(); wake(500); await wait(170); hit?.(i); crackAt = { k, s: i }; burst(k, 3); await wait(130); }
    crackAt = null; gone[k] = 1; if (v && P) column(); burst(k, 12);
  }
  function prize(k, name) { prizeAt = { k, name, t: performance.now() }; S.happy = true; wake(900); }
  function playScene(now) {
    const n = S.n, z = S.cam + MID, F = floor(), sw = (now - swing) / 280, arm = sw < 1 ? -150 + 105 * Math.sin(Math.min(1, sw * 1.25) * Math.PI) : -24;
    P.cage.m = at([0, 0, n]); P.chain.update(chain(n + 3.1, Math.min(105, S.cam + 22))); cracks();
    P.who.update([...Figures.ori([.6, .95, n], sw < 1 ? -14 : S.happy ? -58 : -40, { armR: arm, armL: S.happy ? -155 : 0, item: "dpick", happy: S.happy, k: 1.06 }), ...Figures.charlie([-.85, 1.25, n], S.happy ? -58 : -42, { happy: S.happy, tail: S.happy ? 24 : 0, k: .9 })]);
    P.bits.update(bits.map(b => ({ p: b.p, s: [b.s, b.s, b.s], q: b.q, tile: b.tile })));
    const lights = [{ p: [-.25, .4, n + 2.1], r: 7, c: "#FFC06A", k: 1.7 }], glows = [{ p: [-.25, .9, n + 2.1], r: 1.2, c: "#FFB04A", k: .25 }], L = [];
    if (prizeAt) { const q = prizeAt, u = calm ? 1 : Math.min(1, (now - q.t) / 450), c = q.name === "diamond" ? "#56D6E2" : "#FFB04A"; L.push(...(q.name === "diamond" ? Figures.gem([2.5, .35, q.k + .5], .3 + .28 * u, 1 + u) : Figures.torch([2.5, .4, q.k + .1], 1.3))); lights.push({ p: [2.5, -.7, q.k + .5], r: 4, c, k: 1.5 * u }); glows.push({ p: [2.5, .1, q.k + .5], r: 1.3, c, k: .32 * u }); }
    P.prize.update(L);
    return { eye: [0, -26, z], target: [0, 0, z], fov: fov(opt.h / F, 26), sun: [-.5, -1, 1.1], sunColor: "#e2dde6", sunPower: .95, ambTop: "#c4c0d0", ambBottom: "#968e9c", amb: .9, sky: { top: "#221C30", horizon: "#221C30", sunSize: 0 }, fog: { color: "#221C30", near: 60, far: 120 }, sat: .95, lights, glows, shadow: { center: [0, 1, z], radius: 14 }, draw: [P.world, P.rails, P.dig, P.cage, P.chain, P.who, P.bits, P.cracks, P.prize] };
  }

  /* ---------- drawing ---------- */
  let slow = 0;
  function loop(now) {
    requestAnimationFrame(loop); if (!mode || document.hidden || !(now < hot || bits.length || S.to != null)) { seen = now; return; }
    const gap = now - seen; if (gap < 1500 && !asked) { slow = gap > 42 ? slow + (gap > 110 ? 4 : 1) : Math.max(0, slow - .5); if (slow > 14 && opt.dpr > .75) { slow = 0; opt.dpr = opt.dpr > 1 ? 1 : .75; } }   // less sharp on a slow tablet
    frame(now);
  }
  function frame(now) {
    const dt = Math.min(.05, (now - seen) / 1000); seen = now;
    if (S.to != null) { const d = S.to - S.n; S.n = Math.abs(d) < .02 || calm ? S.to : S.n + d * Math.min(1, dt * 16); if (S.n === S.to) { S.to = null; wake(); } }
    for (const b of bits) { b.l += dt; b.v[2] -= 13 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } bits = bits.filter(b => b.l < b.m);
    onFrame(); if (!v) return flat(now); ready(); v.render(mode === "home" ? homeScene() : playScene(now));
  }
  // no 3D on this device: the same places, flat
  function flat(now) {
    const c2 = cv.getContext("2d"); if (!c2) return; const { w, h } = opt; cv.width = w; cv.height = h; const box = (a, b, c, d, f) => { c2.fillStyle = f; c2.fillRect(a, b, c, d); };
    const paint = (list, X, Y, F, dz = 0) => [...list].sort((a, b) => b.p[1] - a.p[1]).forEach(b => { const col = typeof b.c === "string" ? b.c : "#6b5650"; box(X + (b.p[0] - b.s[0] / 2) * F, Y - (b.p[2] + dz + b.s[2] / 2) * F, b.s[0] * F, b.s[2] * F, col); });
    if (mode === "home") { const F = Math.min(h / 20.5, w / 20.2), X = w / 2 - 4.4 * F, Y = h / 2 - 2.8 * F; box(0, 0, w, h, "#3d3747"); box(0, Y, w, h, "#494650"); box(0, Y - F, w, F, "#526955"); box(X - 2 * F, Y - F, 4 * F, h, "#1f1c25"); paint(cage().concat(Figures.charlie([-.85, 1.1, 0], 0), Figures.ori([.6, 1, 0], 0, { happy: true })), X, Y - F, F, S.cageZ - 1); for (const n in S.lit) { const [x, z] = cell(+n); box(X + (x + .2) * F, Y - (z + .8) * F, .6 * F, .6 * F, S.lit[n] === 2 ? "#4FE6E6" : "#FFB04A"); } return; }
    const F = floor(), X = w / 2, Y = y(0) + F / 2; box(0, 0, w, h, "#221C30"); for (let k = Math.floor(S.cam) - 3; k < S.cam + 18; k++) if (k <= 100) { const t = y(k) - F / 2; box(0, t, w, F + 1, k === 100 ? "#526955" : STONE[rock(k)][1]); box(X - 2 * F, t, 4 * F, F + 1, k % 10 ? "#1f1c25" : "#4a3a38"); if (gone[k]) box(X + 2 * F, t, F, F, "#17151d"); }
    paint(cage().concat(Figures.charlie([-.85, 1.25, 0], 0), Figures.ori([.6, .95, 0], 0, { happy: S.happy, armR: now - swing < 200 ? -90 : 0 })), X, Y, F, S.n); if (prizeAt) box(X + 2.25 * F, y(prizeAt.k) - F / 4, F / 2, F / 2, prizeAt.name === "diamond" ? "#4FE6E6" : "#FFB04A");
  }
  return { S, ROWS, start, home, open, play, task, dig, prize, wake, floor, y, get solid() { return !!v; } };
})();
