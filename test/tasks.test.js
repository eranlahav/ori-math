// node test/tasks.test.js
const T = require("../js/tasks.js"), A = require("assert");
for (const k in T.SKILLS) for (let lv = 1; lv <= T.SKILLS[k].max; lv++) for (let i = 0; i < 4000; i++) {
  const t = T.make(k, lv, i % 2 ? [7, 42, 63, 99, 1, 100] : []), w = JSON.stringify(t);
  A(Number.isInteger(t.target) && t.target >= 1 && t.target <= 100, w); A(T.right(t, t.target), w); A(!/undefined|NaN/.test(w + T.hint(t)), w);
  A.equal(T.LEVELS[k].length, T.SKILLS[k].max);
  if (t.input === "drag") { A(t.view >= 1 && t.view + T.WINDOW - 1 <= 100, w); A(t.target >= t.view && t.target <= t.view + T.WINDOW - 1, w); A(!T.right(t, t.from), w); A([...Array(T.WINDOW)].some((_, j) => (t.view + j) % 10 === 0), "no ten on the screen " + w); }
  else { A(t.from >= 1 && t.from <= 100 && t.from !== t.target, w); A.equal(t.steps.reduce((a, b) => a + b, t.from), t.target, w); }
  const shown = [...Array(100)].map((_, j) => j + 1).filter(n => T.written(t, n)); A([10, 50, 100].every(n => shown.includes(n)), "tens are always written " + w);
  if (k === "place") { A(!shown.includes(t.target), "the answer is written " + w); const n = [...Array(T.WINDOW)].filter((_, j) => shown.includes(t.view + j)).length; A(lv === 1 ? n === 4 : lv === 2 ? n >= 2 && n <= 3 : n >= 1 && n <= 2, w + n); }
  if (t.input === "drag") { const m = T.mark(t); A(shown.includes(m) && m >= t.view && m < t.view + T.WINDOW && m !== t.target, "the way starts at a number he sees " + w); if (k === "place") A(T.hint(t).join(" ").includes(String(m)), "the hint names it " + w); }
  if (t.input === "keys") A(shown.includes(t.skill === "jump" ? t.seq[t.hole ? 0 : 1] : t.from), w);
  if (k === "seg") for (let n = t.lo + 1; n < t.hi; n++) A(n >= t.view && n <= t.view + T.WINDOW - 1, "segment off the screen " + w);
  if (k === "near") A.equal(Math.abs(t.ref - t.target), 1); if (k === "near" && lv === 1) A.equal(Math.floor(t.ref / 10), Math.floor(t.target / 10), w);
  if (k === "jump") { t.seq.forEach((n, j) => { A(n >= 1 && n <= 100, w); if (j) A.equal(n - t.seq[j - 1], t.step); }); if (lv < 3) A(t.step > 0); }
  if (k === "add" || k === "sub") { const b = Math.abs(t.by), up = t.by > 0; A.equal(t.from + t.by, t.target);
    const cross = up ? t.from % 10 + b % 10 > 10 : t.from % 10 < b % 10; A.equal(cross, lv === 2 || lv === 5, w); if (lv < 3) A(b < 10); if (lv === 3) A.equal(b % 10, 0); }
}
A.deepEqual(T.steps(47, 6), [3, 3]); A.deepEqual(T.steps(81, -7), [-1, -6]); A.deepEqual(T.steps(38, 25), [20, 2, 3]); A.deepEqual(T.steps(43, 5), [5]); A.deepEqual(T.steps(63, -25), [-20, -3, -2]); A.deepEqual(T.steps(34, 20), [20]);
let s = { lv: 1, hist: [] }; for (let i = 0; i < 4; i++) s = T.adapt(s, true, 5); A.equal(s.lv, 2); for (let i = 0; i < 4; i++) s = T.adapt(s, false, 5); A.equal(s.lv, 1);
s = { lv: 2, hist: [] }; for (let i = 0; i < 9; i++) s = T.adapt(s, true, 2); A.equal(s.lv, 2, "never above the parent's cap");
A.deepEqual(Object.keys(T.SKILLS).filter(k => !T.SKILLS[k].off), ["place", "jump", "add", "sub"]);
for (let i = 0; i < 2000; i++) { const base = T.trip(["place", "jump", "add", "sub"]); A.equal(base.filter(k => T.SKILLS[k].group === "op").length, 3); A.equal(new Set(base).size, 4); const all = Object.keys(T.SKILLS), r = T.trip(all); A.equal(r.length, 6); A.equal(r.filter(k => T.SKILLS[k].group === "op").length, 2); r.forEach((k, j) => j && A.notEqual(k, r[j - 1])); A.deepEqual([...new Set(T.trip(["add"]))], ["add"]); }
A.equal(T.le(23), "לְ־23"); A.equal(T.le(56), "לַ־56"); A.equal(T.le(30), "לִ־30"); A.equal(T.le(5), "לְ־5"); A.equal(T.le(3), "לְ־3"); A.equal(T.le(17), "לִ־17"); A.equal(T.le(15), "לַ־15");
console.log("ok");
