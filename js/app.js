// The elevator: a mine with 100 floors, which is a vertical number line. See README.md.
// js/mine.js draws the mine; this file writes the question, the numbers and the buttons, and runs the game.
{
"use strict";
const K = Tasks.SKILLS, V = Tasks.WINDOW, Z = Mine.S, $ = s => document.querySelector(s), app = $("#app"), ask = $("#ask"), act = $("#act"), wall = $("#wall"), arrows = $("#arrows"), world = $("#world");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, sleep = ms => new Promise(r => setTimeout(r, calm ? ms / 3 : ms));
const tween = (ms, f) => calm ? (f(1), Promise.resolve()) : new Promise(r => { const t0 = performance.now(), k = now => { const p = Math.max(0, Math.min(1, (now - t0) / ms)); f(p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2); p < 1 ? requestAnimationFrame(k) : r(); }; requestAnimationFrame(k); });
// the record that all the games share, when the page has it; without it the game goes on as usual
let base = null; try { base = window.OriElevator?.connect(Tasks, OriBase.open()); } catch { }
const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- what is kept on the tablet ---------- */
const KEY = "ori.lift.v1", VER = 3;
const fresh = () => ({ floors: {}, skills: Object.fromEntries(Object.keys(K).map(k => [k, { lv: 1, hist: [], on: !K[k].off, cap: K[k].max }])), log: [], sound: true, trips: 0, ver: VER });
let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) S = { ...S, ver: 1, ...o, skills: Object.fromEntries(Object.keys(K).map(k => [k, { ...S.skills[k], ...(o.skills || {})[k] }])) }; } catch { }
// from older versions: the questions in words are off, and "find a number" has three levels of its own
if (S.ver < 2) for (const k in K) if (K[k].off) S.skills[k].on = false;
if (S.ver < VER) { const p = S.skills.place; S.skills.place = { ...p, hist: [], lv: S.ver < 2 ? 1 : Math.max(1, Math.min(3, p.lv - 1)), cap: 3 }; S.ver = VER; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
// a question that was left after a mistake: the mistake is kept, also when the page closes at once
function left() { const o = S.open; if (!o) return; S.open = null; S.log.push({ d: Date.now(), k: o.t.skill, lv: o.t.lv, q: o.t.q, a: o.t.skill === "seg" ? null : o.t.target, v: o.v, s: o.s }); save(); base?.record(o.t, o.v, o.s); }
const gems = f => Object.values(f).filter(x => x === 2).length, count = n => n === 1 ? "יַהֲלוֹם אֶחָד" : `${n} יַהֲלוֹמִים`;

let run = 0, onAct = null, onStep = null;                 // a new screen makes everything that still waits stop
function screen(name) { run++; app.dataset.screen = document.body.dataset.screen = name; ask.replaceChildren(); wall.replaceChildren(); arrows.hidden = true; arrows.className = ""; onAct = onStep = onkeydown = null; act.disabled = false; }
const button = (text, fn) => { act.textContent = text; onAct = fn; act.disabled = false; };
act.onclick = () => onAct?.(); const HUB = window.ORI_HOME; document.body.classList.toggle("hub", !!HUB); $("#home").onclick = () => app.dataset.screen === "home" ? HUB && (location.href = HUB) : home();
const fade = async on => { document.body.classList.toggle("dark", on); await sleep(210); };

/* ---------- the numbers and the pointer follow the elevator ---------- */
let hand = null;
function follow() {
  const F = Mine.floor(); world.style.setProperty("--F", F + "px"); world.style.setProperty("--bw", Math.max(56, Math.min(124, world.clientWidth / 2 - 4.32 * F - 16)) + "px");
  wall.style.transform = `translateY(${Mine.y(0)}px)`; hand?.style.setProperty("--k", Z.n);
}
Sound.use(() => S.sound); Mine.start($("#world canvas"), follow);

/* ==================== home: the mine from outside ==================== */
function words(title, line, gem) { ask.append(node("h1", "", title)); const p = node("p", "got"); if (gem) { const i = node("img"); i.src = "img/diamond.svg"; i.alt = ""; p.append(i); } p.append(line); ask.append(p); }
function home() { screen("home"); left(); document.body.classList.remove("dark"); const n = gems(S.floors); words("הַמַּעֲלִית שֶׁל אוֹרִי", n ? `מָצָאתָ ${count(n)}` : "יֵשׁ יַהֲלוֹם בְּכָל קוֹמָה", true); button("יוֹרְדִים!", down); Mine.home(S.floors); }
async function down() { const me = run; onAct = null; await tween(700, p => { if (me === run) { Z.cageZ = 1 - 5 * p; Mine.wake(); } }); if (me !== run) return; await fade(true); if (me === run) trip(); }

/* ==================== one trip: six diamonds ==================== */
let trp;
function trip() {
  const on = Object.keys(K).filter(k => S.skills[k].on); trp = { list: Tasks.trip(on.length ? on : ["place"]), i: 0, res: [], lit0: { ...S.floors }, used: [] };
  Z.n = 100; Z.cam = 91; Z.to = null; Mine.play(); next(); fade(false);
}
function next() {
  if (trp.i >= trp.list.length) return end();
  const on = Object.keys(K).filter(k => S.skills[k].on), chk = base?.due(trp.i, on); if (chk) { trp.used.push(chk.q); return play(chk); }   // a question that checks an old mistake
  const k = trp.list[trp.i], dark = []; for (let n = 1; n <= 100; n++) if (!S.floors[n]) dark.push(n);
  let t; for (let i = 0; i < 30; i++) { t = Tasks.make(k, S.skills[k].lv, dark); if (!trp.used.includes(t.q)) break; } trp.used.push(t.q); play(t);
}
// back up, where what he found begins to shine in the rock, one by one
async function end() {
  screen("end"); const me = run, here = () => me === run, now = { ...S.floors }, news = Object.keys(now).map(Number).filter(n => now[n] !== trp.lit0[n]).sort((a, b) => a - b), won = news.filter(n => now[n] === 2).length, lit = news.length; S.trips++; save();
  document.body.classList.add("dark"); words("חָזַרְנוּ לְמַעְלָה!", won ? `מָצָאתָ עוֹד ${count(won)}` : lit ? `הֵאַרְתָּ ${lit === 1 ? "קוֹמָה אַחַת" : lit + " קוֹמוֹת"}` : "סִיַּמְנוּ אֶת הַיְרִידָה", won > 0); button("עוֹד יְרִידָה", down); await sleep(210); if (!here()) return; Mine.home(trp.lit0); fade(false);
  await sleep(400); for (const n of news) { if (!here()) return; Mine.open(n, now[n]); Sound.pop(); await sleep(320); }
}

/* ==================== one question ==================== */
async function play(t) {
  screen("play"); const me = run, here = () => me === run, keys = t.input === "keys", tries = []; let busy = true, over = false, typed = "", t0 = Date.now();
  window.__task = t;                                      // for the browser test
  const wait = v => { busy = v; act.disabled = v || (keys && !typed); arrows.classList.toggle("off", v); pad?.classList.toggle("off", v); };

  // the words: a big number, or a sum with an empty place
  let box, pad; const note = node("p", "note"), say = (x = "", good) => { note.textContent = [].concat(x).join(" "); note.classList.toggle("good", !!good); };
  if (t.skill === "place") ask.append(node("p", "", "סַע לְקוֹמָה"), node("b", "", t.target), note);
  else if (!keys) ask.append(node("p", "long", t.sign), note);
  else {
    const eq = node("div", "eq" + (t.seq ? " seq" : "")); box = node("i"); eq.append(...(t.seq ? t.seq.map((n, i) => i === t.hole ? box : node("span", "", n)) : [node("span", "", t.eq), node("span", "", "="), box])); pad = node("div", "pad");
    const press = k => { if (busy || over || !here()) return; typed = k === "del" ? typed.slice(0, -1) : (typed.length > 2 ? "" : typed) + k; if (+typed > 100) typed = String(k); if (typed === "0") typed = ""; box.textContent = typed; say(); act.disabled = !typed; };
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "del"]) { const b = node(k === "" ? "span" : "button", k === "" ? "" : "kb", k === "del" ? "" : k); if (k === "del") { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>'; b.setAttribute("aria-label", "מחיקה"); } if (k !== "") b.onclick = () => press(k); pad.append(b); }
    ask.append(eq, note, pad); onkeydown = e => { if (/^\d$/.test(e.key)) press(+e.key); else if (e.key === "Backspace") press("del"); else if (e.key === "Enter" && e.target.tagName !== "BUTTON") onAct?.(); };
  }
  $("#dots").replaceChildren(...trp.list.map((_, i) => node("i", i < trp.res.length ? "done" : i === trp.i ? "now" : "")));

  // the wall: a line for every floor, a number on some of them, and the pointer of the elevator
  const known = {}, label = (k, cls = "") => { known[k]?.remove(); const e = node("span", `num ${k % 10 ? "" : k === 100 ? "ten max" : "ten"} ${cls}`, k); e.style.setProperty("--k", k); wall.append(known[k] = e); };
  for (let k = 1; k <= 100; k++) { const e = node("i", k % 10 ? "tick" : "tick ten"); e.style.setProperty("--k", k); wall.append(e); if (Tasks.written(t, k)) label(k); }
  hand = node("i"); hand.id = "hand"; hand.style.setProperty("--k", Z.n); wall.append(hand); Mine.task();

  const camFor = n => Math.max(0, Math.min(91, Math.round(n) - 5)), cam = keys ? camFor : () => t.view;
  const ride = async (to, ms) => { Z.to = null; const a = Z.n, c = Z.cam, c1 = cam(to), far = Math.abs(to - a); if (far < .01 && c1 === c) return; await tween(ms ?? Math.min(1200, 350 + far * 45), p => { if (here()) { Z.n = a + (to - a) * p; Z.cam = c + (c1 - c) * p; Mine.wake(); } }); if (here()) { Z.n = to; Z.cam = c1; Mine.wake(); } };

  let at = t.from;
  if (keys) button("סַע", async () => { if (busy || over || !typed) return; const v = +typed; wait(true); say(); await ride(v); if (here()) { at = v; dig(); } });
  else {
    const set = v => { if (busy || over) return; v = Math.max(t.view, Math.min(t.view + V - 1, v)); if (v === at) return; at = v; say(); arrows.classList.remove("teach"); Z.to = v; Mine.wake(); world.dataset.at = v; };
    arrows.hidden = false; onStep = d => set(at + d); drag = (dy, start) => { if (start) base = at; else set(base + Math.round(dy / Mine.floor())); }; let base = at;
    onkeydown = e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(at + d); } };
    button("חֲפֹר", () => { if (!busy && !over) { wait(true); say(); dig(); } });
  }

  // digging is the check: a diamond, or the number he is really on
  async function dig() {
    const k = at; if (Z.to != null) { await sleep(180); if (!here()) return; } tries.push(k); await Mine.dig(k, Sound.hit); if (!here()) return; Sound.crumble();
    if (Tasks.right(t, k)) return found(k, tries.length === 1);
    S.open = { t, v: tries, s: Math.round((Date.now() - t0) / 1000) }; save(); label(k, known[k] ? "" : "new"); const last = tries.length >= 3, hint = tries.length === 2 && Tasks.hint(t);
    if (!keys) say(`פֹּה זֶה ${k}`); else say("לֹא פֹּה. נַסֶּה שׁוּב"); if (last) say("בּוֹא נִרְאֶה יַחַד"); await sleep(hint && !keys || last ? 1300 : 700); if (!here()) return;
    if (last) return explain();
    if (keys) { typed = box.textContent = ""; await ride(t.from, 500); if (!here()) return; at = t.from; }
    if (hint) say(hint); wait(false);
  }
  // after three misses the elevator shows the way, in the steps a good explanation takes
  async function explain() {
    const target = t.target;
    if (keys) { typed = box.textContent = ""; await ride(t.from, 500); if (!here()) return; let a = t.from; for (const s of t.steps) { const to = a + s; say(`${s > 0 ? "עוֹד" : "פָּחוֹת"} ${Math.abs(s)}`); await ride(to, 900); if (!here()) return; if (!known[to]) label(to, "new"); await sleep(1100); if (!here()) return; a = to; } }
    else { const from = Tasks.mark(t), d = Math.sign(target - from); await ride(from, 600); if (!here()) return; say(`מַתְחִילִים כָּאן: ${from}`); await sleep(900); for (let k = from; here(); k += d) { if (k !== from) { await ride(k, 260); if (!here()) return; if (!known[k]) label(k, "new"); await sleep(520); if (!here()) return; } if (k === target) break; } }
    await Mine.dig(target, Sound.hit); if (here()) { Sound.crumble(); found(target, false); }
  }
  function found(k, first) {
    over = true; S.open = null; label(k, "good"); Mine.prize(k, first ? "diamond" : "torch"); first ? Sound.gem() : Sound.lamp(); trp.res.push(first ? 2 : 1);
    S.floors[k] = Math.max(S.floors[k] || 0, first ? 2 : 1); const st = S.skills[t.skill], lv = st.lv; if (!t.check) Object.assign(st, Tasks.adapt(st, first, st.cap)); base?.record(t, tries, Math.round((Date.now() - t0) / 1000));
    S.log.push({ d: Date.now(), k: t.skill, lv, q: t.q, a: t.skill === "seg" ? null : t.target, v: tries, s: Math.round((Date.now() - t0) / 1000) }); if (S.log.length > 800) S.log = S.log.slice(-800); save();
    if (box) { box.textContent = k; box.classList.add("good"); } say(first ? "מָצָאתָ יַהֲלוֹם!" : keys ? "הִגַּעְנוּ!" : `זֹאת קוֹמָה ${k}`, true); arrows.classList.add("off", "done"); pad?.classList.add("done");
    button("הָלְאָה", () => { trp.i++; next(); });
  }
  // the elevator goes on from where it stopped; the question is already there
  act.disabled = true; wait(true); await sleep(60); await ride(t.from); if (!here()) return; world.dataset.at = at; wait(false); t0 = Date.now(); if (!keys && !S.log.length) arrows.classList.add("teach");
}

/* ---------- the arrows: one press is one floor, holding goes on; and the elevator can be dragged from anywhere on the wall ---------- */
let drag = null;
for (const side of ["l", "r"]) for (const [cls, d, name, path] of [["up", 1, "קומה למעלה", "M4 16l8-8 8 8"], ["down", -1, "קומה למטה", "M4 8l8 8 8-8"]]) {
  const b = node("button", `kb ib ${side} ${cls}`); b.setAttribute("aria-label", name); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`; let timer, by = false; const stop = () => clearTimeout(timer);
  b.addEventListener("pointerdown", e => { if (e.button) return; e.stopPropagation(); by = true; stop(); onStep?.(d); const again = () => { onStep?.(d); timer = setTimeout(again, 250); }; timer = setTimeout(again, 500); });
  for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, stop); b.addEventListener("click", () => { if (!by) onStep?.(d); by = false; }); b.addEventListener("contextmenu", e => e.preventDefault()); arrows.append(b);
}
{ let id = null, y0 = 0; world.addEventListener("pointerdown", e => { if (!onStep) return; id = e.pointerId; y0 = e.clientY; try { world.setPointerCapture(id); } catch { } drag(0, true); }); world.addEventListener("pointermove", e => { if (e.pointerId === id && onStep) drag(y0 - e.clientY); }); for (const n of ["pointerup", "pointercancel"]) world.addEventListener(n, () => { id = null; }); }

/* ==================== for the parents ==================== */
function parents() {
  const iso = n => /^\d/.test(n) ? "\u2066" + n + "\u2069" : n, box = $("#parents"); $("#skills").innerHTML = Object.entries(K).map(([k, s]) => { const st = S.skills[k], L = S.log.filter(x => x.k === k), ok = L.filter(x => x.v.length === 1).length, opts = v => Tasks.LEVELS[k].map((n, i) => `<option value="${i + 1}" ${v === i + 1 ? "selected" : ""}>${iso(n)}</option>`).join("");
    return `<div class="sk"><label class="sw"><input type="checkbox" id="on-${k}" ${st.on ? "checked" : ""}>${s.name}</label><label>עכשיו<select id="lv-${k}">${opts(st.lv)}</select></label><label>הכי קשה שמותר<select id="cap-${k}">${opts(st.cap)}</select></label>
      <p>${L.length ? `${L.length === 1 ? "משימה אחת" : L.length + " משימות"}, ${Math.round(100 * ok / L.length)}% בניסיון ראשון` : "עוד לא שיחק בזה"}</p></div>`; }).join("");
  const bad = S.log.filter(x => x.v.length > 1).slice(-12).reverse(); $("#bad").innerHTML = bad.length ? bad.map(x => `<li><bdi>${x.q}</bdi><span>חפר ב־<bdi>${x.v.slice(0, x.a == null || x.v[x.v.length - 1] === x.a ? -1 : undefined).join(", ")}</bdi></span></li>`).join("") : "<li>עוד אין טעויות.</li>";
  $("#kept").textContent = window.ORI_HOME ? "הרישום נשמר במכשיר, וכשאפשר גם בחשבון שלך. איפה ומתי נשמר לאחרונה כתוב בפינת ההורים במסך הבית." : "הכול נשמר רק במכשיר הזה."; $("#sound").checked = S.sound; $("#full").hidden = !document.documentElement.requestFullscreen; $("#reset").hidden = !!window.ORI_HOME; $("#reset").textContent = "איפוס המכרה"; delete $("#reset").dataset.sure; box.showModal();
}
{ // a long press, so that Ori does not get there by accident
  const b = $("#grown"), tip = $("#tip"); let timer, hide, by = false; const stop = () => clearTimeout(timer);
  b.addEventListener("pointerdown", () => { by = true; stop(); timer = setTimeout(() => { tip.hidden = true; parents(); }, 2000); clearTimeout(hide); tip.hidden = false; hide = setTimeout(() => { tip.hidden = true; }, 2600); }); for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, stop);
  b.addEventListener("click", () => { if (!by) parents(); by = false; }); b.addEventListener("contextmenu", e => e.preventDefault());
}
$("#parents").addEventListener("change", e => { const [a, k] = e.target.id.split("-"); if (e.target.id === "sound") S.sound = e.target.checked; else { const st = S.skills[k]; if (a === "on") st.on = e.target.checked; else { st[a] = +e.target.value; st.hist = []; if (st.lv > st.cap) { a === "lv" ? st.cap = st.lv : st.lv = st.cap; } $("#lv-" + k).value = st.lv; $("#cap-" + k).value = st.cap; } } save(); });
$("#close").onclick = () => $("#parents").close(); $("#parents").addEventListener("close", home); $("#full").onclick = () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => { }); } catch { } };
$("#reset").onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "בטוח? הכול יימחק"; return; } S = fresh(); save(); $("#parents").close(); };

home();
if ("serviceWorker" in navigator && isSecureContext && $("link[rel=manifest]")) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
}
