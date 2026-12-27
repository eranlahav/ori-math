// Plays the game without a browser: node test/dom.js <node_modules folder with jsdom> [folder of the game]
// It checks words, buttons and what is saved. It does not see the layout or the picture.
const [MOD, DIR] = process.argv.slice(2), fs = require("fs"), path = require("path"), A = require("assert"), vm = require("vm"), { JSDOM } = require(path.resolve(MOD, "jsdom"));
const ROOT = path.resolve(DIR || path.join(__dirname, "..")), W = ms => new Promise(r => setTimeout(r, ms));
async function open(saved) {
  const errors = [], html = fs.readFileSync(ROOT + "/index.html", "utf8"), dom = new JSDOM(html.replace(/<script[^>]*src[^>]*><\/script>/g, ""), { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true }), w = dom.window;
  w.addEventListener("error", e => errors.push(e.message)); w.ResizeObserver = class { observe() { } }; w.matchMedia = () => ({ matches: true, addEventListener() { } }); w.HTMLCanvasElement.prototype.getContext = () => null; w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event("close")); };
  if (saved) w.localStorage["ori.lift.v1"] = JSON.stringify(saved); for (const m of html.matchAll(/<script(?: src="([^"]+)")?>(.*?)<\/script>/g)) new vm.Script(m[1] ? fs.readFileSync(path.join(ROOT, m[1]), "utf8") : m[2]).runInContext(dom.getInternalVMContext());
  const $ = q => w.document.querySelector(q), g = { w, $, errors, act: () => $("#act").click(), store: () => JSON.parse(w.localStorage["ori.lift.v1"]), note: () => $(".note").textContent,
    until: async (f, n) => { for (let i = 0; i < 1500; i++) { if (f()) return; await W(10); } throw Error("stuck: " + n + " " + JSON.stringify(w.__task)); }, ready: () => g.until(() => w.document.body.dataset.screen === "play" && !$("#arrows.off:not([hidden])") && !$(".pad.off") && !$(".note.good"), "ready"),
    answer: v => { if (w.__task.input === "keys") for (const d of String(v)) [...w.document.querySelectorAll(".pad button")].find(b => b.textContent === d).click(); else for (let i = 0; i < 12 && +$("#world").dataset.at !== v; i++) $(v > +$("#world").dataset.at ? ".l.up" : ".r.down").click(); g.act(); } };
  return g;
}
const skills = (T, on) => Object.fromEntries(Object.keys(T).map(k => [k, { lv: 1, hist: [], on: on.includes(k), cap: T[k].max }])), K = require(ROOT + "/js/tasks.js").SKILLS;
async function round(on, misses) {
  const T = require(ROOT + "/js/tasks.js"), g = await open({ ver: 3, floors: {}, skills: skills(K, on), log: [], trips: 1 }), { w, $ } = g; g.act();
  for (let i = 0; i < 6; i++) {
    await g.ready(); const t = w.__task, bad = t.input === "keys" ? (t.target > 50 ? t.target - 9 : t.target + 9) : t.from;
    for (let m = 1; m <= misses; m++) { g.answer(bad === t.from && t.input === "keys" ? bad + 1 : bad); await W(30); if (m < 3) { await g.ready(); if (m === 2) A.equal(g.note(), T.hint(t).join(" ")); } }
    if (misses < 3) g.answer(t.target); else if (t.input === "drag") { await g.until(() => /מַתְחִילִים/.test(g.note()), "the way"); A.equal(g.note(), `מַתְחִילִים כָּאן: ${T.mark(t)}`); A([...w.document.querySelectorAll(".num")].some(e => e.textContent === String(T.mark(t)))); }
    await g.until(() => $(".note.good"), "found"); g.act();
  }
  await g.until(() => w.document.body.dataset.screen === "end", "end"); const s = g.store(), n = Object.keys(s.floors).length, gems = Object.values(s.floors).filter(x => x === 2).length, line = $(".got").textContent; A.equal(s.log.length, 6);
  A.equal(line, misses ? `הֵאַרְתָּ ${n === 1 ? "קוֹמָה אַחַת" : n + " קוֹמוֹת"}` : `מָצָאתָ עוֹד ${gems === 1 ? "יַהֲלוֹם אֶחָד" : gems + " יַהֲלוֹמִים"}`); await W(700); $("#home").click(); if (!misses) A($(".got").textContent.includes(String(gems)) || gems === 1); A.deepEqual(g.errors, []); w.close();
}
async function parents() {
  const g = await open(), { w, $ } = g, ev = n => $("#grown").dispatchEvent(new w.Event(n)); ev("pointerdown"); await W(1200); ev("pointerup"); await W(1200); A(!$("#parents").open, "opened too soon"); ev("pointerdown"); await W(2100); A($("#parents").open, "did not open"); ev("pointerup"); A.equal($("#reset").hidden, !!w.ORI_HOME); A.equal(/בחשבון/.test($("#kept").textContent), !!w.ORI_HOME); $("#close").click(); A(!$("#parents").open); A.equal(w.document.body.dataset.screen, "home"); A.deepEqual(g.errors, []); w.close();
}
Promise.all([round(["place"], 0), round(["place"], 2), round(["place"], 3), round(["add", "sub"], 3), round(["jump"], 2), round(["near", "seg"], 3), round(["place", "jump", "add", "sub"], 0), parents()]).then(() => { console.log("ok", ROOT); process.exit(0); }, e => { console.log("FAIL", e.message); process.exit(1); });
