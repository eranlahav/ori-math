// The mine as a block world, drawn behind the SVG stage. One block = one number.
// Two sets: "home" (the mine from outside, every row a ten) and "play" (the shaft from the front, floor n is the block at height n).
const Mine = (() => {
  "use strict";
  const F = 50, H0 = 795;                                 // play: height of a floor in stage units, bottom line of the lowest floor
  const HF = 37;                                          // home: size of a block in stage units
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = +new URLSearchParams(location.search).get("q") || 0; // ?q=0.5 fixes the sharpness
  const { hash, fbm, M } = VOX, rnd = (a, b) => a + Math.random() * (b - a), opt = { dpr: asked || 1.25, w: 1200, h: 800, shadowSize: 1024 };
  let cv, v, mode = "", H, P, t0 = 0, seen = 0, hot = 0, ok = false, last = null;
  const S = { n: 100, cam: 92, look: "", bits: [], lit: {}, cageZ: 1, shake: 0, armR: 0, item: null, happy: 0, look2: 0 };

  /* ---------- every ten has its own rock ---------- */
  const TEN = [["obsidian", "lava", .16], ["deep", "deep_diamond", .16], ["deep", "red_ore", .16], ["packed_ice", "ice", .3], ["geode", "crystal", .1], ["stone", "gold_vein", .16], ["sandstone", "copper", .16], ["mossy_stone", "iron_ore", .18], ["stone", "coal_ore", .18], ["dirt", "root_dirt", .1]];
  const rock = (d, x, y, z) => { const [a, b, k] = TEN[Math.max(0, Math.min(9, d))]; return hash(x * 3 + 7, y * 5 + z * 11, 9) < k ? b : a; };
  const rockAt = (x, y, z) => z >= 101 ? 0 : z === 100 ? "grass" : z < 1 ? "bedrock" : rock(Math.floor(z / 10), x, y, z);

  function start(canvas) {
    cv = canvas; try { v = VOX.create(cv, opt); ok = true; } catch (e) { v = null; ok = false; }
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ok = false; }); cv.addEventListener("webglcontextrestored", () => { v = VOX.create(cv, opt); ok = true; H = P = null; const m = mode; mode = ""; m === "home" ? home(S.lit) : m && play(); });
    addEventListener("resize", size); size(); requestAnimationFrame(loop);
  }
  const listeners = [], onSize = f => listeners.push(f);
  let fit = 1; function size() { opt.w = Math.max(1, innerWidth); opt.h = Math.max(1, innerHeight); fit = Math.min(opt.w / 1200, opt.h / 800); hot = performance.now() + 300; listeners.forEach(f => f()); }
  const toStage = (x, y) => [(x - opt.w / 2) / fit + 600, (y - opt.h / 2) / fit + 400];

  /* ==================== the set of the home screen ==================== */
  const GX = 0, SX = -4;                                  // the wall of numbers starts at x = 0, the shaft covers x = -5..-2
  const cell = n => n === 100 ? null : [GX + n % 10, Math.floor(n / 10) - 10];
  function buildHome() {
    const w = new VOX.World(), back = 16;
    const hill = (x, y) => y < 5 ? 0 : Math.max(0, Math.round((fbm(x * .11 + 3, y * .12, 3) - .42) * 11 * Math.min(1, (y - 4) / 5)));
    for (let x = -26; x <= 28; x++) for (let z = -30; z <= 0; z++) for (let y = 0; y <= (z === 0 ? back : 2); y++) {
      if (x >= -5 && x <= -2 && y < 3) continue;          // the shaft
      if (z < 0 && z >= -10 && x >= GX && x < GX + 10 && y === 0) continue;   // the wall of numbers is made of loose blocks
      const wild = (x > 11 || x < -8) && z < -1 && z > -13 && y === 0 && fbm(x * .3 + 5, z * .33, 3) > .6; if (wild) continue;
      w.set(x, y, z, z === 0 ? "grass" : z < -10 ? "bedrock" : rock(z + 10, x, y, z));
    }
    for (let x = -26; x <= 28; x++) for (let y = 5; y <= back; y++) for (let k = 1; k <= hill(x, y); k++) w.set(x, y, k, k === hill(x, y) ? "grass" : "dirt");
    for (let z = -13; z <= 0; z++) for (let x = -5; x <= -2; x++) w.set(x, 3, z, x === -5 || x === -2 ? "dark_plank" : z % 2 ? "deep" : "cobble"); for (let x = -5; x <= -2; x++) for (let y = 0; y < 4; y++) for (let z = -30; z <= -14; z++) w.set(x, y, z, "bedrock");
    VOX.tree(w, 14, 3, 1, { h: 5 }); VOX.tree(w, 20, 7, 1 + hill(20, 7), { h: 6 }); VOX.tree(w, -11, 4, 1, { h: 5 }); VOX.tree(w, -17, 6, 1 + hill(-17, 6), { h: 6, leaf: "leaves_gold" }); VOX.tree(w, 25, 9, 1 + hill(25, 9), { h: 6, leaf: "leaves_pink" });
    // timber round the wall of numbers, and round the mouth of the shaft
    for (let z = -11; z <= 0; z++) { w.set(-1, 0, z, z === 0 || z === -11 ? "log" : "dark_plank"); w.set(10, 0, z, z === 0 || z === -11 ? "log" : "dark_plank"); }
    // the head frame
    for (let z = 1; z <= 6; z++) for (const x of [-6, -1]) w.set(x, 2, z, "log"); for (let x = -7; x <= 0; x++) w.set(x, 2, 7, "dark_plank"); for (let x = -6; x <= -1; x++) w.set(x, 2, 8, "roof"); for (let x = -5; x <= -2; x++) w.set(x, 2, 9, "roof");
    w.set(1, 1, 1, "lantern"); w.set(-8, 1, 1, "lantern"); w.set(12, 1, 1, "cobble"); w.set(12, 1, 2, "lantern");
    for (const [x, z] of [[13, -5], [16, -8], [-11, -4], [-10, -9], [12, -9]]) if (!w.get(x, 0, z)) w.set(x, 1, z, "lantern");
    const cloud = VOX.clouds(new VOX.World(), 17, -34, 40, 22, 44, 5, .54, 5), deco = [];
    for (let i = 0; i < 60; i++) { const x = Math.floor(hash(i, 3) * 50) - 24, y = Math.floor(hash(i, 4) * 6); if (x >= -7 && x <= 1 || hill(x, y) || w.get(x, y, 1)) continue; const c = ["#E86A7A", "#F6D04A", "#FFFFFF", "#B98AF0"][i % 4]; deco.push({ p: [x + .5, y + .5, 1.2], s: [.08, .08, .4], c: "#3E8638" }, { p: [x + .5, y + .5, 1.44], s: [.26, .26, .18], c }); }
    const plates = []; for (let d = 0; d < 10; d++) plates.push({ p: [-6.2, -.08, d - 9.5], s: [1.9, .2, .9], tile: "plate10" }); plates.push({ p: [-6.2, -.08, .5], s: [1.9, .2, .9], tile: "plate10" });
    for (let z = -13; z <= 1; z++) for (const x of [-4.55, -2.45]) deco.push({ p: [x + .05, 2.93, z + .5], s: [.12, .12, 1], c: "#8D93A3" });
    H = { world: v.mesh(w), cloud: v.mesh(cloud, { shadow: false }), deco: v.boxes([...deco, ...plates]), wall: v.boxes([]), cage: v.boxes(Figures.cage()), chain: v.boxes([]), who: v.boxes([]), bits: v.boxes([], { shadow: false }), hid: {} };
  }
  // the wall: a block for every number that is still closed, a small room with a light for every number he found
  function wall() {
    const L = []; H.glow = []; for (let n = 1; n < 100; n++) { const [x, z] = cell(n), c = [x + .5, .5, z + .5], f = S.lit[n];
      if (!f) { L.push({ p: [c[0], .47, c[2]], s: [.97, .97, .97], tile: rock(Math.floor(n / 10), x, 0, z), n }); continue; }
      if (f === 2) { L.push(...Figures.gem([c[0], .45, c[2]], .42, n)); H.glow.push({ p: [c[0], .3, c[2]], r: .8, c: "#56D6E2", k: .5 }); } else { L.push(...Figures.torch([c[0], .5, c[2] - .45], 1)); H.glow.push({ p: [c[0], .3, c[2]], r: .9, c: "#FFB65A", k: .55 }); } }
    L.push({ p: [GX + .5, .47, -9.5], s: [.97, .97, .97], tile: "bedrock" }); H.wall.update(L);
  }
  function home(lit) { S.lit = { ...lit }; S.cageZ = 1; S.bits = []; if (ok) { if (!H) buildHome(); wall(); } mode = "home"; hot = performance.now() + 400; frame(performance.now()); }
  async function open(n, kind) { S.lit[n] = kind; const c = cell(n); if (c) { burst([c[0] + .5, -.2, c[1] + .5], rock(Math.floor(n / 10), c[0], 0, c[1]), 10, .6); if (ok) wall(); } hot = performance.now() + 900; }
  const homeEye = { eye: [4.6, -30, 5.2], target: [1.3, 0, -2.3] };
  function homeScene(T) {
    const lights = [], near = Object.keys(S.lit).slice(-4).map(Number).filter(n => n < 100); lights.push({ p: [-3.5, .8, S.cageZ + 2.1], r: 6, c: "#FFC46B", k: 2 });
    for (const n of near) { const [x, z] = cell(n); lights.push({ p: [x + .5, -.4, z + .5], r: 2.6, c: S.lit[n] === 2 ? "#56D6E2" : "#FFB65A", k: 1.6 }); }
    lights.push({ p: [13, .4, -5], r: 5, c: "#FFB65A", k: 1.6 }, { p: [-10.5, .4, -7], r: 6, c: "#FFB65A", k: 1.6 });
    const wave = Math.sin(T * 5) * 16, idle = S.cageZ >= 1;
    H.who.update([...Figures.ori([-3.05, 1.2, S.cageZ], idle ? -62 : -50, { armL: idle ? -150 + wave : -10, armR: -20, item: "dpick", happy: true, blink: T % 4 < .14, look: Math.sin(T * .7) * 8, k: 1.12 }), ...Figures.charlie([-4.45, 1.1, S.cageZ], -48, { tail: Math.sin(T * 14) * 28, happy: true, tilt: Math.sin(T * .9) * 9, k: 1.05 })]);
    H.cage.m = at([-3.5 + .5, 0, S.cageZ]); H.cage.m[12] = -3; H.chain.update(Figures.chain(S.cageZ + 3.1, 7).map(b => ({ ...b, p: [b.p[0] - 3, b.p[1], b.p[2]] })));
    // now and then a closed block gives away that something shines behind it
    const g = [...H.glow]; const i = Math.floor(T / 1.1), u = T / 1.1 - i; for (const q of [0, 1]) { const n = 1 + Math.floor(hash(i, q + 3) * 98); if (!S.lit[n]) { const [x, z] = cell(n); g.push({ p: [x + .3 + hash(i, 9) * .4, -.12, z + .7], r: .42 * Math.sin(u * Math.PI), c: "#CFFBFF", k: .9 }); } }
    return { ...homeEye, fov: fovFor(HF, 30.8), sun: [-.55, -.75, .95], sunPower: 1.7, amb: 1.05, sky: { top: "#3f8fe0", horizon: "#cfeafa", sun: "#fff4c2", sunSize: .05 }, fog: { color: "#cfeafa", near: 46, far: 90 }, lights, glows: g, shadow: { center: [1, 3, -3], radius: 22 }, exposure: 1.05, sat: 1, draw: [H.world, H.cloud, H.deco, H.wall, H.cage, H.chain, H.who, H.bits] };
  }

  /* ==================== the set of a trip ==================== */
  function buildPlay() {
    const w = new VOX.World(), X = 20, hill = (x, y) => y < 6 ? 0 : Math.max(0, Math.round((fbm(x * .12 + 3, y * .12, 3) - .42) * 10));
    for (let z = -9; z <= 100; z++) for (let x = -X; x <= X; x++) for (let y = 0; y < 3; y++) {
      if (x >= -2 && x < 2) continue; if (x === 2 && y < 2 && z > 0) continue;   // the shaft, and the column that Ori digs
      const free = (x > 6 || x < -5) && z > 2 && z < 99, c = free ? fbm(x * .23 + 9, z * .21, 3) : 0; if (y === 0 && c > .55 || y === 1 && c > .64) continue;
      w.set(x, y, z, rockAt(x, y, z)); if (y === 2 && c > .66 && hash(x, z, 5) > .86) w.set(x, 1, z, "lantern");
    }
    for (let z = -9; z <= 101; z++) for (let x = -2; x < 2; x++) if (z < 101) w.set(x, 3, z, z % 10 === 0 ? "log" : z < 1 ? "bedrock" : x === -2 || x === 1 ? "dark_plank" : (hash(x, z) > .5 ? "deep" : "cobble")); for (let x = -2; x < 2; x++) for (let y = 0; y < 3; y++) w.set(x, y, 0, "bedrock");
    for (let x = -30; x <= 30; x++) for (let y = 3; y <= 22; y++) { if (y === 3 && x >= -2 && x < 2) continue; w.set(x, y, 100, "grass"); for (let k = 1; k <= hill(x, y); k++) w.set(x, y, 100 + k, k === hill(x, y) ? "grass" : "dirt"); }
    for (const [x, y, o] of [[9, 3, {}], [14, 8, { h: 6 }], [-10, 4, {}], [-15, 9, { leaf: "leaves_gold" }], [5, 12, { leaf: "leaves_pink" }]]) VOX.tree(w, x, y, 101 + hill(x, y), { h: 5, ...o });
    for (let z = 101; z <= 105; z++) for (const x of [-3, 2]) w.set(x, 2, z, "log"); for (let x = -4; x <= 3; x++) w.set(x, 2, 106, "dark_plank"); for (let x = -3; x <= 2; x++) w.set(x, 2, 107, "roof");
    const deco = []; for (const x of [-1.05, 1.05]) deco.push({ p: [x, 2.93, 46], s: [.12, .12, 111], c: "#9AA0B0" }); for (let z = -8; z < 101; z++) deco.push({ p: [0, 2.97, z + .5], s: [2.7, .1, .24], tile: "plank", px: 1 });
    for (let z = 5; z < 100; z += 10) deco.push(...Figures.torch([-1.62, 2.8, z + .3], 1.2), ...Figures.torch([1.62, 2.8, z + .3], 1.2));
    const side = []; for (let z = 1; z <= 99; z++) for (let x = 6; x <= 14; x++) if (!w.get(x, 0, z) && !w.get(x, 1, z) && hash(x, z, 8) > .6) side.push({ p: [x + .5, 1.6, z + .3], s: [.24, .24, .6], q: M.quat([0, 1, 0], rnd(-.4, .4)), tile: z >= 30 && z < 50 ? "crystal" : z < 10 ? "lava" : "mossy_stone", e: z >= 30 && z < 50 || z < 10 ? .6 : 0 });
    P = { world: v.mesh(w), deco: v.boxes([...deco, ...side]), dig: v.boxes([]), nums: v.boxes([]), torches: v.boxes([]), cage: v.boxes(Figures.cage()), chain: v.boxes([]), who: v.boxes([]), bits: v.boxes([], { shadow: false }), frame: v.boxes([], { shadow: false }), prize: v.boxes([]), cracks: v.boxes([], { shadow: false }) }; P.gone = { ...P2.gone }; P.marks = new Set(S.marks); 
    wallOfPlay();
  }
  function wallOfPlay() {
    if (!P) return; const d = [], n = [], t = []; for (let k = 1; k <= 100; k++) {
      if (!P.gone[k]) d.push({ p: [2.5, .44, k + .5], s: [.97, 1, .97], block: k === 100 ? "grass" : undefined, tile: k === 100 ? undefined : rock(Math.floor(k / 10), 2, 0, k) });
      n.push(k % 10 === 0 ? { p: [-3.05, -.08, k + .5], s: [1.98, .22, .94], tile: "plate10" } : { p: [-2.55, -.05, k + .5], s: [.94, .16, .92], tile: P.marks.has(k) ? (k % 5 ? "plate" : "plate5") : "blank" });
      if (S.lit[k] && !P.gone[k]) t.push(...Figures.torch([3.5, -.08, k + .15], .9));
    }
    P.dig.update(d); P.nums.update(n); P.torches.update(t);
  }
  // marks: the numbers that are written on the wall
  function task(marks, lit) { S.lit = { ...lit }; S.happy = 0; S.marks = marks; P2.gone = {}; if (P) { P.marks = marks; P.gone = {}; P.cracks.update([]); P.prize.update([]); P.prizeAt = null; wallOfPlay(); } hot = performance.now() + 300; }
  function mark(k) { if (P) { P.marks.add(k); wallOfPlay(); } hot = performance.now() + 200; }
  function play() { mode = "play"; S.bits = []; if (ok && !P) buildPlay(); hot = performance.now() + 400; }

  /* ---------- digging ---------- */
  const wait = ms => new Promise(r => setTimeout(r, calm ? ms / 4 : ms));
  function burst(p, tile, n = 16, k = 1) { for (let i = 0; i < n; i++) S.bits.push({ p: [p[0] + rnd(-.4, .4), p[1] + rnd(-.2, .1), p[2] + rnd(-.4, .4)], v: [rnd(-2, 2) * k, rnd(-3.4, -.6) * k, rnd(1, 4.6) * k], s: rnd(.08, .22), q: M.quat([rnd(-1, 1), rnd(-1, 1), rnd(.1, 1)], rnd(0, 6)), tile, l: 0, m: rnd(.6, 1.1) }); hot = performance.now() + 1300; }
  function crack(k, stage) { const L = []; for (let i = 0; i < stage * 9; i++) { const a = hash(i, 5) * 6.28, r = Math.sqrt(hash(i, 6)) * (.16 + stage * .11), w = hash(i, 7) > .5; L.push({ p: [2.5 + Math.round(Math.cos(a) * r * 16) / 16, -.07, k + .5 + Math.round(Math.sin(a) * r * 16) / 16], s: w ? [.19, .02, .0626] : [.0626, .02, .19], c: "#0E0B16", px: .001 }); } P?.cracks.update(L); }
  const tileOf = k => k === 100 ? "dirt" : rock(Math.floor(k / 10), 2, 0, k);
  // three blows and the block breaks; hit() is called at every blow, for the sound
  async function dig(k, hit) {
    if (P2.gone[k]) return; for (let i = 1; i <= 3; i++) { S.swing = performance.now(); hot = S.swing + 500; await wait(170); hit?.(i); S.shake = 1; if (ok) { crack(k, i); burst([2.5, -.1, k + .5], tileOf(k), 5, .7); } await wait(130); }
    P2.gone[k] = 1; if (P) { P.cracks.update([]); P.gone[k] = 1; wallOfPlay(); burst([2.5, 0, k + .5], tileOf(k), 22, 1); }
  }
  function prize(k, name) { if (P) P.prizeAt = { k, name, t: performance.now() }; S.happy = 1; hot = performance.now() + 4000; }

  const at = p => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...p, 1]);
  const fovFor = (px, D) => 2 * Math.atan(opt.h / (px * fit) / 2 / D) * 180 / Math.PI;
  function playScene(T, now) {
    const n = S.n, camZ = S.cam + (H0 - 400) / F, deep = Math.max(0, Math.min(1, (101 - camZ) / 12)), riding = S.riding;
    const sw = (now - (S.swing || -1e4)) / 280, arm = sw < 1 ? -150 + 105 * Math.sin(Math.min(1, sw * 1.25) * Math.PI) : -28 + Math.sin(T * 2) * 3, dy = riding ? Math.sin(T * 40) * .012 : 0;
    P.cage.m = at([0, 0, n + dy]); P.chain.update(Figures.chain(n + 3.1, Math.min(106, S.cam + 26)));
    P.who.update([...Figures.ori([.62, .95, n + dy], sw < 1 ? -14 : S.happy ? -58 : riding ? -70 : -38, { armR: arm, armL: S.happy ? -160 + Math.sin(T * 12) * 14 : 8, item: S.item || "dpick", happy: !!S.happy, blink: T % 4.3 < .13, look: S.happy ? 0 : Math.sin(T * .8) * 9, k: 1.04 }), ...Figures.charlie([-.85, 1.25, n + dy], S.happy ? -60 : -40, { tail: Math.sin(T * (S.happy ? 20 : 8)) * 26, happy: S.happy || T % 9 < 3, tilt: Math.sin(T) * 8, k: .9 })]);
    const k = Math.round(n), L = []; if (!riding && S.pick !== false) for (const [x0, w] of [[2, 1], [k % 10 ? -3.05 : -4.05, k % 10 ? 1 : 2]]) for (const [a, b, c, d] of [[0, .5, .06, 1.06], [w, .5, .06, 1.06], [w / 2, 0, w + .06, .06], [w / 2, 1, w + .06, .06]]) L.push({ p: [x0 + a, -.17, k + b], s: [c, .06, d], c: "#FFFFFF", e: .5 + Math.sin(T * 5) * .3, px: .001 }); P.frame.update(L);
    const lights = [{ p: [-.25, .3, n + 2.1], r: 11, c: "#FFC06A", k: 2.5 + Math.sin(T * 9) * .12 + Math.sin(T * 23) * .08 }], glows = [{ p: [-.25, .9, n + 2.1], r: 1.6, c: "#FFB04A", k: .4 }];
    const z0 = Math.floor(camZ / 10) * 10 + 5; for (const z of [z0 - 10, z0, z0 + 10]) if (z > 0 && z < 100) { lights.push({ p: [0, 1.6, z + .9], r: 6, c: "#FFA94D", k: 1.5 }); }
    lights.push({ p: [-9, -5, camZ], r: 15, c: "#B9C4FF", k: .55 }, { p: [9, -5, camZ], r: 15, c: "#B9C4FF", k: .6 });
    if (P.prizeAt) { const q = P.prizeAt, u = Math.min(1, (now - q.t) / 500), pz = [2.55 + u * .9, .4 - u * 1.3, q.k + .5 + u * .35 + Math.sin(T * 3) * .07]; P.prize.update(Figures.thing(q.name, pz, .7 + u * .75, T * 2.2)); lights.push({ p: [pz[0], pz[1] - .6, pz[2]], r: 5, c: q.name === "diamond" ? "#56D6E2" : "#FFB65A", k: 2.2 }); glows.push({ p: [pz[0], pz[1] + .5, pz[2]], r: 1.7, c: q.name === "diamond" ? "#56D6E2" : "#FFB65A", k: .55 }); }
    const sh = S.shake > .02 ? Math.sin(T * 90) * .05 * S.shake : 0;
    return { eye: [sh, -26, camZ], target: [sh, 0, camZ], fov: fovFor(F, 26), sun: [-.5, -1, 1.1], sunColor: deep > .5 ? "#cfd6ff" : "#fff0d0", sunPower: 1.7 - deep * 1.02, ambTop: "#b5c2f0", ambBottom: "#8a7f9a", amb: 1 - deep * .3, sky: { top: "#3f8fe0", horizon: "#cfeafa", sunSize: 0 }, fog: { color: "#bfe0f5", near: 60, far: 120 }, lights, glows, shadow: { center: [0, 1, camZ], radius: 17 }, exposure: 1.02, sat: 1.05, draw: [P.world, P.deco, P.dig, P.nums, P.torches, P.cage, P.chain, P.who, P.bits, P.frame, P.prize, P.cracks] };
  }

  /* ---------- the loop: full speed while something moves, slower when only the lamp flickers ---------- */
  let slow = 0, lastN = 0;
  function loop(now) {
    requestAnimationFrame(loop); const busy = now < hot || S.bits.length || S.n !== lastN || (S.to != null && S.to !== S.n) || S.riding; if (!mode || document.hidden || (!busy && now - seen < 48)) return;
    const gap = now - seen; if (busy && gap < 1500 && !asked) { slow = gap > 42 ? slow + (gap > 110 ? 4 : 1) : Math.max(0, slow - .5); if (slow > 14) { slow = 0; if (opt.dpr > .6) opt.dpr = opt.dpr > 1 ? 1 : opt.dpr > .8 ? .75 : .55; else if (!last) last = "flat"; } }
    frame(now);
  }
  function frame(now) {
    const dt = Math.min(.05, (now - seen) / 1000); seen = now; if (S.to != null) { const d = S.to - S.n; S.n = Math.abs(d) < .02 || calm ? S.to : S.n + d * Math.min(1, dt * 20); } lastN = S.n; S.shake *= .86; if (!ok) return flat();
    const T = calm ? 1 : now / 1000, set = mode === "home" ? H : P; if (!set) return;
    for (const b of S.bits) { b.l += dt; b.v[2] -= 13 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; } S.bits = S.bits.filter(b => b.l < b.m); set.bits.update(S.bits.map(b => ({ p: b.p, s: [b.s, b.s, b.s], q: b.q, tile: b.tile })));
    const s = mode === "home" ? homeScene(T) : playScene(T, now); if (last === "flat") s.draw.forEach(d => d.shadow = false); s.time = T; api.view = v.render(s);
  }
  // no 3D on this device: the same places, flat
  function flat() {
    const g = cv.getContext("2d"); if (!g) return; cv.width = opt.w; cv.height = opt.h; g.imageSmoothingEnabled = false; const px = (x, y) => [(x - 600) * fit + opt.w / 2, (y - 400) * fit + opt.h / 2], tile = (n, x, y, w, h = w) => { const [a, b] = px(x, y); let i = pics[n]; if (!i) { i = pics[n] = new Image(); i.onload = () => { hot = performance.now() + 100; }; i.src = VOX.tileURI(n); } if (i.complete && i.width) g.drawImage(i, a, b, w * fit + 1, h * fit + 1); };
    const T2 = b => b === "grass" ? "grass_side" : b; g.fillStyle = "#8CC8EE"; g.fillRect(0, 0, opt.w, opt.h);
    if (mode === "home") { for (let x = -19; x < 22; x++) for (let z = -13; z <= 0; z++) tile(z === 0 ? "grass_side" : z < -10 ? "bedrock" : rock(z + 10, x, 0, z), 600 + (x - 1.3) * HF, 292 - z * HF, HF); for (let z = -13; z <= 0; z++) tile("blank", 600 - 6.3 * HF, 292 - z * HF, HF * 4, HF); for (let n = 1; n < 100; n++) if (S.lit[n]) { const [x, z] = cell(n); tile(S.lit[n] === 2 ? "diamond_ore" : "glow", 600 + (x - 1.3) * HF, 292 - z * HF, HF); } for (let d = 0; d < 11; d++) tile("plate10", 600 - 8.4 * HF, 292 - (d - 10) * HF, HF * 1.9, HF); tile("plank", 600 - 6.2 * HF, 292 - (S.cageZ - 1) * HF, HF * 3.8, HF * .3); return; }
    for (let k = Math.floor(S.cam) - 3; k < S.cam + 20; k++) { const y = H0 - (k + 1 - S.cam) * F; if (k > 100) break; for (let x = -18; x < 18; x++) tile(x >= -2 && x < 2 ? "blank" : T2(rockAt(x, 0, k) || "dirt"), 600 + x * F, y, F); if (k > 0) k % 10 ? tile(P2.marks.has(k) ? "plate" : "blank", 600 - 3 * F, y, F) : tile("plate10", 600 - 4 * F, y, F * 2, F); if (P2.gone[k]) tile("blank", 700, y, F); }
    const y = H0 - (S.n - S.cam) * F; tile("plank", 600 - 1.8 * F, y, F * 3.6, 12); tile("dark_plank", 600 - 1.8 * F, y - 2.8 * F, F * 3.6, 12); tile("glow", 588, y - 2.4 * F, 22); for (const [c, x, dy, w, h] of [["#33263A", 612, 104, 36, 12], ["#EDBE94", 614, 94, 32, 26], ["#2A2233", 634, 84, 5, 8], ["#E8732C", 612, 68, 36, 38], ["#3D5A8C", 614, 32, 32, 32]]) { const [q, r] = px(x, y - dy); g.fillStyle = c; g.fillRect(q, r, w * fit, h * fit); }
  }
  const pics = {}, P2 = { get marks() { return S.marks || new Set(); }, gone: {} };
  const api = { F, H0, HF, S, start, size, home, play, open, task, mark, dig, prize, onSize, toStage, view: null, wake(ms = 400) { hot = Math.max(hot, performance.now() + ms); }, get solid() { return ok; },
    project(p) { const q = api.view?.project(p); return ok && q ? toStage(q[0], q[1]) : [600 + (p[0] - 1.3) * HF, 332 - p[2] * HF]; } };
  return api;
})();
