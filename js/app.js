// The elevator: a mine with 100 floors, which is a vertical number line. See README.md.
// The block world (js/mine.js) is behind; this file draws what is read and pressed, and runs the game.
{
"use strict";
const { G, R, T, IMG, button, board, slot, sleep, tween, drag, party, el } = Draw, K = Tasks.SKILLS;
const $ = s => document.querySelector(s), svg = $("#stage");
const F = Mine.F, H0 = Mine.H0;                           // height of a floor on the screen, bottom line of the lowest floor
const ITEMS = ["torch", "carrot", "log", "bucket", "bone", "flower", "honey", "iron", "lantern", "bow", "map", "shield", "compass", "sword", "gold", "helmet", "potion", "boat", "emerald", "netherite"];
const PER_ITEM = 5;                                       // floors that light up for one new item

/* ---------- what is kept on the tablet ---------- */
const KEY = "ori.lift.v1";
const fresh = () => ({ floors: {}, skills: Object.fromEntries(Object.keys(K).map(k => [k, { lv: 1, hist: [], on: !K[k].off, cap: K[k].max }])), log: [], voice: true, sound: true, trips: 0, ver: 2 });
let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) { S = { ...S, ver: 1, ...o, skills: Object.fromEntries(Object.keys(K).map(k => [k, { ...S.skills[k], ...(o.skills || {})[k] }])) }; } } catch { }
// from the first version: the questions in words are off, and "find a number" got two easier levels
if (S.ver !== 2 || !S.skills.place) { S.ver = 2; for (const k in K) if (K[k].off) S.skills[k].on = false; S.skills.place = { ...fresh().skills.place, on: S.skills.place.on }; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const lit = () => Object.keys(S.floors).length, items = () => Math.min(ITEMS.length, Math.floor(lit() / PER_ITEM));

/* ---------- the voice: the tablet's own Hebrew voice, when it has one ---------- */
const synth = window.speechSynthesis; let voice = null;
const findVoice = () => { voice = synth?.getVoices().find(v => /^(he|iw)/i.test(v.lang)) || null; $("body").classList.toggle("voice", !!voice); }; findVoice(); synth?.addEventListener?.("voiceschanged", findVoice);
function say(t, force) { if (!voice || !(S.voice || force)) return; try { synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = "he-IL"; u.rate = .9; synth.speak(u); } catch { } }

let run = 0;                                              // a new screen makes everything that still waits stop
const clear = () => { run++; svg.classList.remove("busy"); Mine.S.riding = false; Sound.ride(false); svg.replaceChildren(); Draw.tiles(svg, ["stone", "dark_plank", "blank"]); onkeydown = null; };
const wrap = fn => (...a) => { Sound.tap(); fn(...a); };
const fade = async dark => { $("#fade").classList.toggle("on", dark); await new Promise(f => setTimeout(f, 260)); };
Sound.use(() => S.sound); Mine.start($("#world"));
const speaker = (x, y, fn) => { const g = G({ role: "button", tabindex: 0, "aria-label": "הַקְרָאָה", class: "btn spk" }, R(x - 42, y - 42, 84, 88, Draw.LOOK.edge), R(x - 38, y - 38, 76, 76, "url(#t-stone)"), el("path", { d: `M${x - 20} ${y - 9}h11l14-13v44l-14-13h-11z`, fill: "#fff" }), el("path", { d: `M${x + 12} ${y - 11}q9 11 0 22M${x + 19} ${y - 18}q15 18 0 36`, stroke: "#fff", "stroke-width": 4, fill: "none", "stroke-linecap": "round" })); g.addEventListener("click", fn); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } }); return g; };

/* ==================== home: the mine from outside ==================== */
// in stage units: the row signs stand on the gold blocks of the block world
let rows = null; const signs = () => { if (!rows) return; rows.replaceChildren(...[...Array(11)].map((_, d) => { const [x, y] = Mine.project([-6.2, -.2, d - 9.5]); return T(x, y + 10, String(d * 10), { size: 28, ltr: 1, fill: "#3A2608" }); })); };
Mine.onSize(() => requestAnimationFrame(() => requestAnimationFrame(signs)));
// what he has: the hotbar, and how many floors are left to the next item
function bar() {
  const has = items(), page = Math.min(10, Math.floor(Math.min(has, ITEMS.length - 1) / 10) * 10), g = G({ id: "bar" }), X = 270; svg.querySelector("#bar")?.remove();
  const got = has >= ITEMS.length ? PER_ITEM : lit() % PER_ITEM, left = PER_ITEM - got; g.append(R(X - 8, 672, 676, 122, "#1C1420E6"));
  g.append(T(600, 698, has >= ITEMS.length ? "כָּל הַפְּרִיטִים אֶצְלְךָ!" : left === 1 ? "עוֹד קוֹמָה אַחַת לַפְּרִיט הַבָּא" : `עוֹד ${left} קוֹמוֹת לַפְּרִיט הַבָּא`, { fill: "#C8F7A0", size: 24 }));
  for (let i = 0; i < PER_ITEM; i++) { const x = X + 132 * (PER_ITEM - 1 - i) + 1; g.append(R(x, 708, 128, 11, "#0A0710")); if (i < got) g.append(R(x + 2, 710, 124, 7, "#7EDB3E")); }
  for (let i = 0; i < 10; i++) { const n = page + i, x = X + 660 - 66 * (i + 1) + 2; g.append(...slot(x, 726, 62, { on: n < has })); if (n < has) g.append(IMG(ITEMS[n] + ".svg", x + 9, 735, 44)); else if (n === has) g.append(IMG(ITEMS[n] + ".svg", x + 9, 735, 44, { class: "next" })); }
  svg.append(g);
}
function home() {
  clear(); document.body.dataset.screen = "home"; Mine.home(S.floors); fade(false); svg.append(rows = G({})); signs();
  svg.append(...board(660, 14, 500, 82, { hang: 1 }), T(910, 71, "הַמַּעֲלִית שֶׁל אוֹרִי", { size: 44 }));
  svg.append(button(710, 122, 400, 122, "יוֹרְדִים!", down, { size: 62, icon: "dpick.svg", cls: "go" }));
  // Ori says what there is to do
  svg.append(G({ class: "tell" }, R(26, 128, 272, 116, Draw.LOOK.edge), el("path", { d: "M294 176l44 20-44 14z", fill: Draw.LOOK.edge }), R(30, 132, 264, 108, "#FFFDF7"), el("path", { d: "M290 182l34 14-34 8z", fill: "#FFFDF7" }), T(126, 178, "יֵשׁ יַהֲלוֹם", { size: 34 }), T(126, 222, "בְּכָל קוֹמָה!", { size: 34 }), IMG("diamond.svg", 214, 152, 68)));
  bar(); svg.append(button(30, 26, 76, 66, "⚙", wrap(parents), { c: "stone", size: 40, label: "לְהוֹרִים" }));
  const fs = document.documentElement.requestFullscreen && !matchMedia("(display-mode: fullscreen)").matches; if (fs) svg.append(button(122, 26, 76, 66, "⛶", wrap(() => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => { }); } catch { } }), { c: "stone", size: 40, label: "מָסָךְ מָלֵא" }));
}
// the elevator leaves the yard, then the same elevator is seen from the front
async function down() {
  if (svg.classList.contains("busy")) return; const me = run; svg.classList.add("busy"); svg.querySelectorAll(".tell").forEach(e => e.remove()); Sound.tap(); Sound.ride(true); say("יורדים!");
  await tween(1000, p => { if (me === run) { Mine.S.cageZ = 1 - 7 * p; Mine.wake(); } }); if (me !== run) return; await fade(true); if (me !== run) return; trip();
}

/* ==================== one trip: six diamonds ==================== */
let trp;
function trip() {
  const on = Object.keys(K).filter(k => S.skills[k].on); trp = { list: Tasks.trip(on.length ? on : ["place"]), i: 0, res: [], before: items(), lit0: { ...S.floors }, used: [] };
  rows = null; Mine.S.n = 100; Mine.S.cam = 92; Mine.S.to = null; Mine.play(); next(); fade(false);
}
function next() {
  if (trp.i >= trp.list.length) return end();
  const k = trp.list[trp.i], dark = []; for (let n = 1; n <= 100; n++) if (!S.floors[n]) dark.push(n);
  let t; for (let i = 0; i < 30; i++) { t = Tasks.make(k, S.skills[k].lv, dark); if (!trp.used.includes(t.q)) break; } trp.used.push(t.q); play(t);
}
// up to the yard, where the new floors light up one by one
async function end() {
  clear(); const me = run, here = () => me === run, won = trp.res.filter(x => x === 2).length, fresh = items() > trp.before, now = { ...S.floors }, news = Object.keys(now).map(Number).filter(n => now[n] !== trp.lit0[n]).sort((a, b) => a - b);
  document.body.dataset.screen = "end"; S.trips++; save(); svg.classList.add("busy"); Sound.ride(true); const a = Mine.S.n, c = Mine.S.cam; Mine.S.riding = true; Mine.S.to = null;
  await tween(Math.min(1700, 600 + (100 - a) * 16), p => { if (here()) { Mine.S.n = a + (100 - a) * p; Mine.S.cam = c + (92 - c) * p; } }); if (!here()) return; Mine.S.riding = false; Sound.ride(false); await fade(true); if (!here()) return;
  Mine.home(trp.lit0); svg.append(rows = G({})); signs(); svg.classList.remove("busy");
  svg.append(...board(660, 14, 500, 82, { hang: 1 }), T(910, 71, "חָזַרְנוּ לְמַעְלָה!", { size: 44 }));
  trp.res.forEach((x, i) => svg.append(...slot(1084 - i * 74, 112, 66, { on: 1 }), IMG(x === 2 ? "diamond.svg" : "torch.svg", 1093 - i * 74, 121, 48)));
  svg.append(button(908, 196, 246, 74, "עוֹד יְרִידָה", down, { size: 38 }), button(706, 196, 180, 74, "הַבַּיְתָה", wrap(home), { c: "stone", size: 34 })); bar(); fade(false); say(`חזרנו למעלה. ${won === 1 ? "יהלום אחד" : won + " יהלומים"}.`);
  if (fresh) { const it = ITEMS[items() - 1]; svg.append(G({ class: "tell pop" }, R(66, 112, 240, 172, Draw.LOOK.edge), R(70, 116, 232, 164, "#FFC93F"), R(78, 124, 216, 148, "#FFFDF7"), IMG(it + ".svg", 136, 134, 96), T(186, 262, "פְּרִיט חָדָשׁ!", { size: 32 }))); Sound.chest(); party(svg, 186, 190); }
  for (const n of news) { await sleep(280); if (!here()) return; Mine.open(n, now[n]); Sound.pop(); }
}

/* ==================== one task ==================== */
async function play(t) {
  clear(); document.body.dataset.screen = "play"; const me = run, here = () => me === run, keys = t.input === "keys", V = Tasks.WINDOW, Z = Mine.S;
  const camFor = n => Math.max(0, Math.min(92, Math.round(n) - 5));
  let n = Z.n, cam = Z.cam, busy = false, over = false, wait = v => { busy = v; svg.classList.toggle("busy", v); }, tries = [], t0 = Date.now();
  Object.assign(window, { __task: t });                   // for the browser test
  // the numbers on the wall: the blocks are Mine's, the digits are drawn here on top of them
  const all = [...Array(100)].map((_, i) => i + 1); Mine.task(new Set(all.filter(k => Tasks.written(t, k))), S.floors);
  const world = G({}), labs = G({}), dug = G({}); world.append(labs, dug); svg.append(world); const y = k => H0 - k * F, known = {};
  const label = (k, c) => { if (!known[k]) Mine.mark(k); known[k]?.remove(); const ten = k % 10 === 0; labs.append(known[k] = T(ten ? 447 : 472, y(k) - F / 2 + (ten ? 14 : 11), String(k), { fill: c || (ten ? "#3A2608" : "#2A2233"), size: ten ? 40 : 31, ltr: 1 })); if (c) known[k].setAttribute("class", "lit"); };
  all.forEach(k => Tasks.written(t, k) && label(k));
  const cage = G(keys ? {} : { role: "slider", tabindex: 0, "aria-label": "הַמַּעֲלִית", "aria-valuemin": t.view, "aria-valuemax": t.view + V - 1, class: "grab" }, R(504, -152, 192, 166, "#0000"));
  if (!keys) { const arrows = G({ class: "nudge" }); for (const [cy, d] of [[-176, -1], [34, 1]]) arrows.append(el("path", { d: `M${566} ${cy}l34 ${22 * d} 34 ${-22 * d}`, fill: "none", stroke: "#1C1420", "stroke-width": 20 }), el("path", { d: `M${566} ${cy}l34 ${22 * d} 34 ${-22 * d}`, fill: "none", stroke: "#FFE27A", "stroke-width": 11 })); cage.append(arrows); }
  world.append(cage);
  const put = glide => { Z.cam = cam; if (glide) Z.to = n; else { Z.to = null; Z.n = n; } world.setAttribute("transform", `translate(0 ${cam * F})`); cage.setAttribute("transform", `translate(0 ${y(n)})`); }; put();
  const ride = async (to, ms, c1 = keys ? camFor(to) : cam) => { const a = n, c = cam, far = Math.abs(to - a); if (far < .01 && Math.abs(c1 - c) < .01) return; Z.riding = true; Sound.ride(true); await tween(ms ?? Math.min(1300, 350 + far * 50), p => { if (!here()) return; n = a + (to - a) * p; cam = c + (c1 - c) * p; put(); }); if (here()) { n = to; cam = c1; put(); Z.riding = false; Sound.ride(false); } };
  const sy = k => y(k) + cam * F - F / 2;                 // the middle of a floor on the screen now

  // the sign, always in the same place
  const icon = t.icon ? 84 : 0, size = t.icon === "diamond.svg" ? 64 : t.ltr ? 48 : 42, w = Math.max(t.icon === "diamond.svg" ? 260 : 400, t.sign.length * size * (t.ltr ? .56 : .4) + 90 + icon); svg.append(...board(600 - w / 2, 14, w, 92, { hang: 1 }), T(600 + (icon ? 40 : 0), 60 + size * .36, t.sign, { size, ltr: t.ltr }));
  if (t.icon === "diamond.svg") svg.append(IMG(t.icon, 600 - w / 2 + 24, 27, 66)); else if (icon) { const x = 600 - w / 2 + 62, d = t.icon === "up" ? -1 : 1; svg.append(el("path", { d: `M${x} ${60 + 26 * d}l-26 ${-24 * d}h15v${-28 * d}h22v${28 * d}h15z`, fill: d < 0 ? "#36A54F" : "#D8622A" })); }
  svg.append(speaker(600 + w / 2 + 56, 58, () => say(t.say, true)));
  svg.append(button(26, 24, 76, 66, "⌂", wrap(home), { c: "stone", size: 42, label: "הַבַּיְתָה" }));
  trp.list.forEach((_, i) => { const x = 1134 - i * 50; svg.append(...slot(x, 18, 46, { on: i < trp.res.length }), i < trp.res.length ? IMG(trp.res[i] === 2 ? "diamond.svg" : "torch.svg", x + 7, 25, 32) : i === trp.i ? R(x - 2, 16, 50, 50, "none", { stroke: "#fff", "stroke-width": 4 }) : ""); });
  const picks = [0, 1, 2].map(i => { const p = IMG("dpick.svg", 1134 - i * 50, 74, 46); svg.append(p); return p; });
  // Charlie tells what happened, always in the same place
  let bub; const plain = x => x.replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, "");
  const tell = (txt, o = {}) => { bub?.remove(); const L = [].concat(txt), long = Math.max(...L.map(x => plain(x).length)), size = Math.min(48, 250 / (long * .56)), h = L.length * 58 + 34, yy = 470 - h; bub = G({ class: "tell" }, R(884, yy - 4, 296, h + 8, Draw.LOOK.edge), R(888, yy, 288, h, o.c || "#FFFDF7"), ...slot(1112, yy - 50, 68, { on: 1 }), IMG("dog.webp", 1117, yy - 43, 54), ...L.map((x, i) => T(1032, yy + 62 + i * 58, x, { size, ltr: o.ltr }))); svg.append(bub); };

  let digBtn, show = () => { };
  if (keys) {
    let typed = ""; const eq = T(205, 222, "", { size: 46, fill: "#7FF0A0", ltr: 1 }); svg.append(R(42, 128, 314, 588, Draw.LOOK.edge), R(46, 132, 306, 576, "url(#t-stone)"), R(46, 132, 306, 6, "#C3C8D4"), R(46, 702, 306, 6, "#454957"), R(62, 156, 274, 96, "#1C1420"), R(67, 161, 264, 86, "#0E1A12"), eq);
    show = v => { eq.textContent = (t.eq ? t.eq + " = " : "") + (v ?? (typed || "?")); eq.setAttribute("font-size", Math.min(56, 250 / (eq.textContent.length * .5))); }; show();
    const press = k => { if (busy || over) return; Sound.tap(); if (k === "ok") return go(); typed = k === "del" ? typed.slice(0, -1) : (typed.length > 2 ? "" : typed) + k; if (+typed > 100) typed = String(k); if (typed === "0") typed = ""; show(); };
    [1, 2, 3, 4, 5, 6, 7, 8, 9, "del", 0, "ok"].forEach((k, i) => svg.append(button(72 + (i % 3) * 88, 276 + Math.floor(i / 3) * 102, 78, 82, k === "del" ? "⌫" : k === "ok" ? "✓" : String(k), () => press(k), { c: k === "del" ? "stone" : k === "ok" ? "green" : "cream", size: 46, label: k === "del" ? "מְחִיקָה" : k === "ok" ? "סַע לַקּוֹמָה" : String(k) })));
    onkeydown = e => { if (!here()) return; if (/^\d$/.test(e.key)) press(+e.key); else if (e.key === "Backspace") press("del"); else if (e.key === "Enter" && !(document.activeElement?.closest?.(".btn"))) press("ok"); };
    async function go() { if (!typed) return; const v = +typed; typed = ""; wait(true); bub?.remove(); show(v); say(`קומה ${v}`); await ride(v); if (!here()) return; await dig(); }
  } else {
    const lo = t.view, set = v => { if (busy || over) return; v = Math.max(lo, Math.min(lo + V - 1, v)); cage.setAttribute("aria-valuenow", v); if (v === n) return; bub?.remove(); cage.querySelector(".nudge")?.remove(); n = v; put(true); Sound.step(); }; let off = 0;
    drag(svg, cage, (px, py, s) => { if (s) off = py - sy(n); set(Math.round((H0 + cam * F - F / 2 - (py - off)) / F)); });
    cage.addEventListener("keydown", e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(n + d); } });
    svg.append(button(70, 290, 120, 100, "▲", () => set(n + 1), { c: "stone", size: 52, label: "קוֹמָה לְמַעְלָה" }), button(70, 420, 120, 100, "▼", () => set(n - 1), { c: "stone", size: 52, label: "קוֹמָה לְמַטָּה" }));
    svg.append(digBtn = button(890, 630, 280, 122, "חֲפֹר", () => { if (!busy && !over) { wait(true); bub?.remove(); dig(); } }, { icon: "dpick.svg", size: 48 }));
  }
  const post = k => dug.append(G({ class: "tell" }, R(752, y(k) - 47, 84, 48, Draw.LOOK.edge), R(756, y(k) - 43, 76, 40, "#E4BD80"), T(794, y(k) - 11, String(k), { size: 32, ltr: 1 })));   // a sign with the real number

  // digging is the check: either the floor he wanted, or a sign with the number he is really on
  async function dig() {
    const k = n; tries.push(k); await Mine.dig(k, Sound.hit); if (!here()) return; Sound.crumble(); picks[3 - tries.length]?.setAttribute("opacity", .18);
    if (Tasks.right(t, k)) return found(k, tries.length === 1);
    Sound.nope(); post(k); if (!known[k]) label(k); say(`פה זה ${k}`); tell(`פֹּה זֶה ${k}`); await sleep(1300); if (!here()) return;
    if (tries.length >= 3) return explain();
    if (keys) { await ride(t.from, 600); if (!here()) return; show(); }
    if (tries.length === 2) { const h = Tasks.hint(t); tell(h); say(plain(h.flat().join(" "))); }
    wait(false);
  }
  // after three misses the elevator shows the way, in the steps a good explanation takes
  async function explain() {
    bub?.remove(); const c = "#CDEBFF", target = t.target;
    if (keys) { await ride(t.from); if (!here()) return; let at = t.from; for (const s of t.steps) { const to = at + s, e = `${at} ${s > 0 ? "+" : "−"} ${Math.abs(s)} = ${to}`; await ride(to, 900); if (!here()) return; label(to, "#1D5FBF"); tell(e, { ltr: 1, c }); say(`${to}`); await sleep(1500); if (!here()) return; at = to; } show(target); }
    else { const ten = Math.max(t.view, Math.min(t.view + V - 1, Math.round(target / 10) * 10)), d = Math.sign(target - ten); await ride(ten, 700); if (!here()) return; for (let k = ten; ; k += d) { await ride(k, 260); if (!here()) return; if (k % 10) label(k, "#1D5FBF"); tell(String(k), { ltr: 1, c }); say(String(k)); await sleep(620); if (!here()) return; if (k === target) break; } }
    await Mine.dig(target, Sound.hit); if (here()) { Sound.crumble(); found(target, false); }
  }
  async function found(k, first) {
    over = true; svg.classList.remove("busy"); label(k, "#137A35"); Mine.prize(k, first ? "diamond" : "torch"); first ? Sound.gem() : Sound.lamp(); trp.res.push(first ? 2 : 1);
    S.floors[k] = Math.max(S.floors[k] || 0, first ? 2 : 1); const st = S.skills[t.skill], lv = st.lv; Object.assign(st, Tasks.adapt(st, first, st.cap));
    S.log.push({ d: Date.now(), k: t.skill, lv, q: t.q, a: t.skill === "seg" ? null : t.target, v: tries, s: Math.round((Date.now() - t0) / 1000) }); if (S.log.length > 800) S.log = S.log.slice(-800); save();
    const txt = t.eq ? `${t.eq} = ${k}` : first ? "מָצָאנוּ!" : String(k); show(k); tell(txt, { ltr: !!t.eq || !first }); say(first ? `קומה ${k}. מצאנו!` : `קומה ${k}`); if (first) party(svg, 800, sy(k));
    digBtn?.remove(); cage.querySelector(".nudge")?.remove(); await sleep(500); if (!here()) return; svg.append(button(890, 630, 280, 122, "הָלְאָה", wrap(() => { trp.i++; next(); }), { size: 48, c: "green" }));
  }
  // the elevator goes on from where it stopped
  wait(true); setTimeout(() => here() && say(t.say), 350); await ride(t.from, Math.min(1900, 450 + Math.abs(t.from - n) * 24), keys ? camFor(t.from) : t.view); if (here()) { cage.setAttribute("aria-valuenow", n); wait(false); t0 = Date.now(); }
}

/* ==================== for the parents ==================== */
function parents() {
  const box = $("#parents"); $("#skills").innerHTML = Object.entries(K).map(([k, s]) => { const st = S.skills[k], L = S.log.filter(x => x.k === k), ok = L.filter(x => x.v.length === 1).length;
    return `<div class="sk"><label class="sw"><input type="checkbox" id="on-${k}" ${st.on ? "checked" : ""}><b>${s.name}</b></label>
      <label>עכשיו<select id="lv-${k}">${Tasks.LEVELS[k].map((n, i) => `<option value="${i + 1}" ${st.lv === i + 1 ? "selected" : ""}>${/^\d/.test(n) ? "\u2066" + n + "\u2069" : n}</option>`).join("")}</select></label>
      <label>הכי קשה שמותר<select id="cap-${k}">${Tasks.LEVELS[k].map((n, i) => `<option value="${i + 1}" ${st.cap === i + 1 ? "selected" : ""}>${/^\d/.test(n) ? "\u2066" + n + "\u2069" : n}</option>`).join("")}</select></label>
      <p>${L.length ? `${L.length === 1 ? "משימה אחת" : L.length + " משימות"}, ${Math.round(100 * ok / L.length)}% בניסיון ראשון` : "עוד לא שיחק בזה"}</p></div>`; }).join("");
  const bad = S.log.filter(x => x.v.length > 1).slice(-12).reverse(); $("#bad").innerHTML = bad.length ? bad.map(x => `<li><bdi>${x.q}</bdi><span>חפר ב־<bdi>${x.v.slice(0, x.a == null || x.v[x.v.length - 1] === x.a ? -1 : undefined).join(", ")}</bdi></span></li>`).join("") : "<li>עוד אין טעויות.</li>";
  $("#voice").checked = S.voice; $("#sound").checked = S.sound; $("#noVoice").hidden = !!voice; $("#reset").textContent = "איפוס המכרה"; delete $("#reset").dataset.sure; box.showModal();
}
$("#parents").addEventListener("change", e => { const [a, k] = e.target.id.split("-"); if (e.target.id === "voice") S.voice = e.target.checked; else if (e.target.id === "sound") S.sound = e.target.checked; else { const st = S.skills[k]; if (a === "on") st.on = e.target.checked; else { st[a] = +e.target.value; st.hist = []; if (st.lv > st.cap) { a === "lv" ? st.cap = st.lv : st.lv = st.cap; } $("#lv-" + k).value = st.lv; $("#cap-" + k).value = st.cap; } } save(); });
$("#close").onclick = () => $("#parents").close(); $("#parents").addEventListener("close", home);
$("#reset").onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "בטוח? כל הקומות יכבו"; return; } S = fresh(); save(); $("#parents").close(); };

home();
if ("serviceWorker" in navigator && isSecureContext && !/claude/.test(location.hostname)) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
}
