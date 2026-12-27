// The elevator: a mine with 100 floors, which is a vertical number line. See README.md.
{
"use strict";
const { G, R, T, IMG, button, sleep, tween, drag, party, el } = Draw, K = Tasks.SKILLS;
const $ = s => document.querySelector(s), svg = $("#stage");
const F = 47, Y0 = 770;                                   // height of a floor on the screen, line of the lowest floor
const ITEMS = ["torch", "carrot", "log", "bucket", "bone", "flower", "honey", "iron", "lantern", "bow", "map", "shield", "compass", "sword", "gold", "helmet", "potion", "boat", "emerald", "netherite"];
const PER_ITEM = 5;                                       // floors that light up for one new item

/* ---------- what is kept on the tablet ---------- */
const KEY = "ori.lift.v1";
const fresh = () => ({ floors: {}, skills: Object.fromEntries(Object.keys(K).map(k => [k, { lv: 1, hist: [], on: true, cap: K[k].max }])), log: [], voice: true, trips: 0 });
let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) { S = { ...S, ...o, skills: Object.fromEntries(Object.keys(K).map(k => [k, { ...S.skills[k], ...(o.skills || {})[k] }])) }; } } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const lit = () => Object.keys(S.floors).length, items = () => Math.min(ITEMS.length, Math.floor(lit() / PER_ITEM));

/* ---------- the voice: the tablet's own Hebrew voice, when it has one ---------- */
const synth = window.speechSynthesis; let voice = null;
const findVoice = () => { voice = synth?.getVoices().find(v => /^(he|iw)/i.test(v.lang)) || null; $("body").classList.toggle("voice", !!voice); }; findVoice(); synth?.addEventListener?.("voiceschanged", findVoice);
function say(t, force) { if (!voice || !(S.voice || force)) return; try { synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = "he-IL"; u.rate = .9; synth.speak(u); } catch { } }

let run = 0;                                              // a new screen makes everything that still waits stop
const clear = () => { run++; svg.classList.remove("busy"); svg.replaceChildren(IMG("bg-mine.webp", 0, 0, 800, { width: 1200 })); };
const board = (x, y, w, h) => [R(x + 5, y + 8, w, h, "#0003", { rx: 8 }), R(x, y, w, h, "#7A4E2B", { rx: 8 }), R(x + 9, y + 9, w - 18, h - 18, "#E4BD80", { rx: 4 })];
const speaker = (x, y, fn) => { const g = G({ role: "button", tabindex: 0, "aria-label": "הַקְרָאָה", class: "btn spk" }, R(x - 38, y - 38, 76, 76, "#5B4E7E", { rx: 16 }), el("path", { d: `M${x - 20} ${y - 9}h11l14-13v44l-14-13h-11z`, fill: "#fff" }), el("path", { d: `M${x + 12} ${y - 11}q9 11 0 22M${x + 19} ${y - 18}q15 18 0 36`, stroke: "#fff", "stroke-width": 4, fill: "none", "stroke-linecap": "round" })); g.addEventListener("click", fn); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } }); return g; };

/* ==================== home: the whole mine ==================== */
function home() {
  clear(); document.body.dataset.screen = "home";
  // the 100 floors, 1 at the bottom, ten in a row
  const C = 46, X = 70, Y = 150; svg.append(R(X - 14, Y - 14, C * 10 + 28, C * 10 + 28, "#120E1E", { rx: 10 }));
  for (let n = 1; n <= 100; n++) { const i = (n - 1) % 10, j = 9 - Math.floor((n - 1) / 10), v = S.floors[n], x = X + i * C, y = Y + j * C;
    svg.append(R(x + 2, y + 2, C - 4, C - 4, v === 2 ? "#1F5F6E" : v ? "#8A5A1E" : "#4A4462", { rx: 5 })); if (v === 2) svg.append(IMG("diamond.svg", x + 7, y + 7, C - 14)); else if (v) svg.append(IMG("torch.svg", x + 7, y + 7, C - 14)); else svg.append(R(x + 10, y + 14, 12, 6, "#5B5478")); }
  svg.append(T(X + C * 5, 678, `${lit()} מִתּוֹךְ 100 קוֹמוֹת דּוֹלְקוֹת`, { fill: "#F3EAD7", size: 34 }));
  // what he has collected
  const SX = 610, SY = 136, SC = 108; ITEMS.forEach((it, i) => { const x = SX + (4 - i % 5) * SC, y = SY + Math.floor(i / 5) * 92, has = i < items(); svg.append(R(x, y, 98, 82, has ? "#8B8B96" : "#2A2440", { rx: 8 }), R(x, y, 98, 6, "#0004", { rx: 3 })); has ? svg.append(IMG(it + ".svg", x + 18, y + 10, 62)) : svg.append(T(x + 49, y + 54, "?", { fill: "#5B4E7E", size: 34 })); });
  svg.append(...board(330, 18, 540, 88), T(600, 78, "הַמַּעֲלִית שֶׁל אוֹרִי", { size: 46 }));
  svg.append(IMG("oripick.webp", 1010, 526, 220), IMG("dog.webp", 610, 640, 118));
  svg.append(button(744, 560, 250, 150, "יוֹרְדִים!", trip, { size: 50 }));
  svg.append(button(30, 26, 84, 74, "⚙", parents, { c: "#5B4E7E", size: 44, label: "לְהוֹרִים" }));
  const fs = document.documentElement.requestFullscreen && !matchMedia("(display-mode: fullscreen)").matches; if (fs) svg.append(button(130, 26, 84, 74, "⛶", () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => { }); } catch { } }, { c: "#5B4E7E", size: 44, label: "מָסָךְ מָלֵא" }));
}

/* ==================== one trip: six diamonds ==================== */
let trp;
function trip() {
  const on = Object.keys(K).filter(k => S.skills[k].on); trp = { list: Tasks.trip(on.length ? on : ["place"]), i: 0, res: [], before: items(), lit0: lit(), used: [] }; next();
}
function next() {
  if (trp.i >= trp.list.length) return end();
  const k = trp.list[trp.i], dark = []; for (let n = 1; n <= 100; n++) if (!S.floors[n]) dark.push(n);
  let t; for (let i = 0; i < 30; i++) { t = Tasks.make(k, S.skills[k].lv, dark); if (!trp.used.includes(t.q)) break; } trp.used.push(t.q); play(t);
}
function end() {
  clear(); document.body.dataset.screen = "end"; S.trips++; save(); const me = run, won = trp.res.filter(r => r === 2).length, fresh = items() > trp.before;
  svg.append(...board(330, 18, 540, 88), T(600, 78, "חָזַרְנוּ לְמַעְלָה!", { size: 46 }), IMG("oripick.webp", 60, 440, 280), IMG("dog.webp", 940, 580, 150));
  trp.res.forEach((r, i) => svg.append(R(858 - i * 104, 150, 92, 92, "#120E1E", { rx: 12 }), IMG(r === 2 ? "diamond.svg" : "torch.svg", 870 - i * 104, 162, 68)));
  svg.append(T(600, 304, won === 1 ? "יַהֲלוֹם אֶחָד" : `${won} יַהֲלוֹמִים`, { fill: "#F3EAD7", size: 44 }));
  if (fresh) { const it = ITEMS[items() - 1]; svg.append(R(505, 336, 190, 190, "#F2A541", { rx: 22 }), R(517, 348, 166, 166, "#8B8B96", { rx: 14 }), IMG(it + ".svg", 540, 371, 120), T(600, 574, "פְּרִיט חָדָשׁ!", { fill: "#FFE27A", size: 40 })); party(svg, 600, 430); }
  else { const left = PER_ITEM - lit() % PER_ITEM; if (items() < ITEMS.length) svg.append(T(600, 440, left === 1 ? "עוֹד קוֹמָה אַחַת לַפְּרִיט הַבָּא" : `עוֹד ${left} קוֹמוֹת לַפְּרִיט הַבָּא`, { fill: "#FFE27A", size: 40 })); }
  svg.append(button(615, 640, 300, 110, "עוֹד יְרִידָה", trip), button(385, 640, 210, 110, "הַבַּיְתָה", home, { c: "#5B4E7E" })); if (me === run) say(`חזרנו למעלה. ${won} יהלומים.`);
}

/* ==================== one task ==================== */
function play(t) {
  clear(); document.body.dataset.screen = "play"; const me = run, here = () => me === run, keys = t.input === "keys", V = Tasks.WINDOW;
  const camFor = n => Math.max(1, Math.min(100 - V + 1, Math.round(n) - 5));
  let n = t.from, cam = keys ? camFor(n) : t.view, busy = false, over = false, wait = v => { busy = v; svg.classList.toggle("busy", v); }, tries = [], t0 = Date.now();
  Object.assign(window, { __task: t });                   // for the browser test
  // the shaft
  const id = "clip"; svg.append(el("clipPath", { id }, R(0, 124, 1200, 676, "#000"))); const clip = G({ "clip-path": `url(#${id})` }), world = G({}); svg.append(clip); clip.append(R(484, 124, 222, 676, "#120E1E"), world);
  const y = k => Y0 - k * F, dug = G({}), line = G({}), labs = G({}); world.append(dug, line, labs);
  for (let k = 1; k <= 100; k++) { const ten = k % 10 === 0, five = k % 5 === 0; line.append(R(500, y(k), 190, 3, "#2B2440"), R(ten ? 440 : five ? 452 : 464, y(k) - (ten ? 5 : 3), ten ? 60 : five ? 48 : 36, ten ? 10 : 6, ten ? "#FF5A4A" : "#F3EAD7"));
    if (S.floors[k]) line.append(R(706, y(k) - 26, 30, 28, "#4A3626"), IMG("lantern.svg", 706, y(k) - 28, 30)); }
  clip.append(R(484, 124, 16, 676, "#7A4E2B"), R(690, 124, 16, 676, "#7A4E2B"));
  const known = {}, label = (k, c = "#FFE27A", s = 38) => { known[k]?.remove(); labs.append(known[k] = T(k === 100 ? 396 : 408, y(k) + 14, String(k), { fill: c, size: s, ltr: 1 })); };
  for (let k = 10; k <= 100; k += 10) label(k, "#FF8A7A", 50);
  if (keys && t.from % 10) label(t.from, "#F2A541", 44);
  const cage = G(keys ? {} : { role: "slider", tabindex: 0, "aria-label": "הַמַּעֲלִית", class: "grab" }, R(506, -128, 178, 138, "#0001"), R(506, -128, 178, 12, "#B5854A"), R(506, -4, 178, 14, "#B5854A"), R(506, -128, 12, 134, "#8A5A2E"), R(672, -128, 12, 134, "#8A5A2E"), IMG("ori.webp", 570, -116, 112), el("path", { d: "M500 -18l-36 18 36 18z", fill: "#F2A541" }), R(496, -20, 16, 40, "#F2A541")); world.append(cage);
  const put = () => { world.setAttribute("transform", `translate(0 ${cam * F})`); cage.setAttribute("transform", `translate(0 ${y(n)})`); }; put();
  const ride = async (to, ms) => { const a = n, c = cam, c1 = keys ? camFor(to) : cam; await tween(ms ?? Math.min(1100, 350 + Math.abs(to - a) * 50), p => { if (!here()) return; n = a + (to - a) * p; cam = c + (c1 - c) * p; put(); }); if (here()) { n = to; put(); } };
  const sy = k => y(k) + cam * F;                         // where a floor is on the screen now

  // the sign, always in the same place
  const w = Math.max(470, t.sign.length * (t.ltr ? 21 : 16.5) + 120); svg.append(...board(600 - w / 2, 14, w, 92), T(600, 76, t.sign, { size: t.ltr ? 48 : 42, ltr: t.ltr }));
  svg.append(speaker(600 + w / 2 + 52, 60, () => say(t.say, true)));
  svg.append(button(22, 20, 78, 70, "⌂", home, { c: "#5B4E7E", size: 46, label: "הַבַּיְתָה" }));
  trp.list.forEach((_, i) => svg.append(R(1156 - i * 30, 26, 22, 22, i < trp.res.length ? (trp.res[i] === 2 ? "#56D6E2" : "#F2A541") : i === trp.i ? "#fff" : "#0007", { rx: 4 })));
  const picks = [0, 1, 2].map(i => { const p = IMG("dpick.svg", 1130 - i * 58, 62, 50); svg.append(p); return p; });
  // Charlie tells what happened, always in the same place
  svg.append(IMG("dog.webp", 960, 484, 118)); let bub; const plain = x => x.replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, "");
  const tell = (txt, o = {}) => { bub?.remove(); const L = [].concat(txt), long = Math.max(...L.map(x => plain(x).length)), size = Math.min(48, 270 / (long * .56)), h = L.length * 58 + 34, yy = 460 - h; bub = G({ class: "tell" }, R(890, yy + 5, 290, h, "#0003", { rx: 20 }), el("path", { d: `M1010 ${yy + h - 4}l18 30 16 -30z`, fill: o.c || "#FFFDF7" }), R(890, yy, 290, h, o.c || "#FFFDF7", { rx: 20 }), ...L.map((x, i) => T(1035, yy + 62 + i * 58, x, { size, ltr: o.ltr }))); svg.append(bub); };

  let digBtn, show = () => { };
  if (keys) {
    let typed = ""; const eq = T(205, 222, "", { size: 46, fill: "#7FF0A0", ltr: 1 }); svg.append(R(52, 140, 306, 574, "#0003", { rx: 26 }), R(46, 132, 306, 574, "#3D3454", { rx: 26 }), R(62, 160, 274, 92, "#15101F", { rx: 14 }), eq);
    show = v => { eq.textContent = (t.eq ? t.eq + " = " : "") + (v ?? (typed || "?")); eq.setAttribute("font-size", Math.min(56, 250 / (eq.textContent.length * .5))); }; show();
    const press = k => { if (busy || over) return; if (k === "ok") return go(); typed = k === "del" ? typed.slice(0, -1) : (typed.length > 2 ? "" : typed) + k; if (+typed > 100) typed = String(k); if (typed === "0") typed = ""; show(); };
    [1, 2, 3, 4, 5, 6, 7, 8, 9, "del", 0, "ok"].forEach((k, i) => svg.append(button(72 + (i % 3) * 88, 276 + Math.floor(i / 3) * 102, 78, 82, k === "del" ? "⌫" : k === "ok" ? "✓" : String(k), () => press(k), { c: k === "del" ? "#5B4E7E" : k === "ok" ? "#36A54F" : "#F0E3C8", ink: typeof k === "number" ? "#2A2233" : "#fff", size: 46, label: k === "del" ? "מְחִיקָה" : k === "ok" ? "סַע לַקּוֹמָה" : String(k) })));
    onkeydown = e => { if (!here()) return; if (/^\d$/.test(e.key)) press(+e.key); else if (e.key === "Backspace") press("del"); else if (e.key === "Enter" && !(document.activeElement?.closest?.(".btn"))) press("ok"); };
    async function go() { if (!typed) return; const v = +typed; typed = ""; wait(true); bub?.remove(); show(v); say(`קומה ${v}`); await ride(v); if (!here()) return; await dig(); }
  } else {
    onkeydown = null; const lo = t.view, set = v => { if (busy || over) return; bub?.remove(); n = Math.max(lo, Math.min(lo + V - 1, v)); put(); }; let off = 0;
    drag(svg, cage, (px, py, s) => { if (s) off = py - sy(n); set(Math.round((Y0 + cam * F - (py - off)) / F)); });
    cage.addEventListener("keydown", e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(n + d); } });
    svg.append(button(70, 290, 120, 100, "▲", () => set(n + 1), { c: "#5B4E7E", size: 52, label: "קוֹמָה לְמַעְלָה" }), button(70, 420, 120, 100, "▼", () => set(n - 1), { c: "#5B4E7E", size: 52, label: "קוֹמָה לְמַטָּה" }));
    svg.append(digBtn = button(890, 640, 280, 122, "חֲפֹר", () => { if (!busy && !over) { wait(true); bub?.remove(); dig(); } }, { icon: "dpick.svg", c: "#F08A24", size: 48 }));
  }
  const tunnel = (k, good) => { dug.append(R(706, y(k) - 40, 166, 46, good ? "#7A5230" : "#4A3626"), R(706, y(k) + 2, 166, 6, "#2A1D14")); if (!good) dug.append(R(790, y(k) - 42, 76, 44, "#E4BD80"), T(828, y(k) - 9, String(k), { size: 34, ltr: 1 })); };

  // digging is the check: either the floor he wanted, or a sign with the number he is really on
  async function dig() {
    const k = n; tries.push(k); picks[3 - tries.length]?.setAttribute("opacity", .18);
    if (Tasks.right(t, k)) return found(k, tries.length === 1);
    tunnel(k); if (k % 10 && k !== (keys ? t.from : -1)) label(k); say(`פה זה ${k}`); tell(`פֹּה זֶה ${k}`); await sleep(1300); if (!here()) return;
    if (tries.length >= 3) return explain();
    if (keys) { await ride(t.from, 600); if (!here()) return; show(); }
    if (tries.length === 2) { const h = Tasks.hint(t); tell(h); say(plain(h.flat().join(" "))); }
    wait(false);
  }
  // after three misses the elevator shows the way, in the steps a good explanation takes
  async function explain() {
    bub?.remove(); const c = "#CDEBFF", target = t.target;
    if (keys) { await ride(t.from); if (!here()) return; let at = t.from; for (const s of t.steps) { const to = at + s, e = `${at} ${s > 0 ? "+" : "−"} ${Math.abs(s)} = ${to}`; await ride(to, 900); if (!here()) return; label(to, to % 10 ? "#CDEBFF" : "#FF8A7A", to % 10 ? 40 : 50); tell(e, { ltr: 1, c }); say(`${to}`); await sleep(1500); if (!here()) return; at = to; } show(target); }
    else { const ten = Math.max(t.view, Math.min(t.view + V - 1, Math.round(target / 10) * 10)), d = Math.sign(target - ten); await ride(ten, 700); if (!here()) return; for (let k = ten; ; k += d) { await ride(k, 260); if (!here()) return; if (k % 10) label(k, "#CDEBFF"); tell(String(k), { ltr: 1, c }); say(String(k)); await sleep(620); if (!here()) return; if (k === target) break; } }
    found(target, false);
  }
  async function found(k, first) {
    over = true; svg.classList.remove("busy"); tunnel(k, true); label(k, k % 10 ? "#7FF0A0" : "#FF8A7A", 46); dug.append(IMG(first ? "diamond.svg" : "torch.svg", 796, y(k) - 56, 68)); trp.res.push(first ? 2 : 1);
    S.floors[k] = Math.max(S.floors[k] || 0, first ? 2 : 1); const st = S.skills[t.skill], lv = st.lv; Object.assign(st, Tasks.adapt(st, first, st.cap));
    S.log.push({ d: Date.now(), k: t.skill, lv, q: t.q, a: t.skill === "seg" ? null : t.target, v: tries, s: Math.round((Date.now() - t0) / 1000) }); if (S.log.length > 800) S.log = S.log.slice(-800); save();
    const txt = t.eq ? `${t.eq} = ${k}` : first ? "מָצָאנוּ!" : String(k); show(k); tell(txt, { ltr: !!t.eq || !first }); say(first ? `קומה ${k}. מצאנו!` : `קומה ${k}`); if (first) party(svg, 830, sy(k) - 20);
    digBtn?.remove(); await sleep(500); if (!here()) return; svg.append(button(890, 640, 280, 122, "הָלְאָה", () => { trp.i++; next(); }, { size: 48 }));
  }
  setTimeout(() => here() && say(t.say), 350);
}

/* ==================== for the parents ==================== */
function parents() {
  const box = $("#parents"); $("#skills").innerHTML = Object.entries(K).map(([k, s]) => { const st = S.skills[k], L = S.log.filter(x => x.k === k), ok = L.filter(x => x.v.length === 1).length;
    return `<div class="sk"><label class="sw"><input type="checkbox" id="on-${k}" ${st.on ? "checked" : ""}><b>${s.name}</b></label>
      <label>עכשיו<select id="lv-${k}">${Tasks.LEVELS[k].map((n, i) => `<option value="${i + 1}" ${st.lv === i + 1 ? "selected" : ""}>${/^\d/.test(n) ? "\u2066" + n + "\u2069" : n}</option>`).join("")}</select></label>
      <label>הכי קשה שמותר<select id="cap-${k}">${Tasks.LEVELS[k].map((n, i) => `<option value="${i + 1}" ${st.cap === i + 1 ? "selected" : ""}>${/^\d/.test(n) ? "\u2066" + n + "\u2069" : n}</option>`).join("")}</select></label>
      <p>${L.length ? `${L.length === 1 ? "משימה אחת" : L.length + " משימות"}, ${Math.round(100 * ok / L.length)}% בניסיון ראשון` : "עוד לא שיחק בזה"}</p></div>`; }).join("");
  const bad = S.log.filter(x => x.v.length > 1).slice(-12).reverse(); $("#bad").innerHTML = bad.length ? bad.map(x => `<li><bdi>${x.q}</bdi><span>חפר ב־<bdi>${x.v.slice(0, x.a == null || x.v[x.v.length - 1] === x.a ? -1 : undefined).join(", ")}</bdi></span></li>`).join("") : "<li>עוד אין טעויות.</li>";
  $("#voice").checked = S.voice; $("#noVoice").hidden = !!voice; $("#reset").textContent = "איפוס המכרה"; delete $("#reset").dataset.sure; box.showModal();
}
$("#parents").addEventListener("change", e => { const [a, k] = e.target.id.split("-"); if (e.target.id === "voice") S.voice = e.target.checked; else { const st = S.skills[k]; if (a === "on") st.on = e.target.checked; else { st[a] = +e.target.value; st.hist = []; if (st.lv > st.cap) { a === "lv" ? st.cap = st.lv : st.lv = st.cap; } $("#lv-" + k).value = st.lv; $("#cap-" + k).value = st.cap; } } save(); });
$("#close").onclick = () => $("#parents").close(); $("#parents").addEventListener("close", home);
$("#reset").onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "בטוח? כל הקומות יכבו"; return; } S = fresh(); save(); $("#parents").close(); };

home();
if ("serviceWorker" in navigator && isSecureContext && !/claude/.test(location.hostname)) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
}
