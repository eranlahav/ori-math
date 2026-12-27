// What Ori is asked in the mine: making tasks, setting the level, picking the tasks of one trip.
// No drawing here, so it can be tested with node (test/tasks.test.js).
(function (root) {
  "use strict";
  const MAX = 100, WINDOW = 12;                       // floors 1..100, 12 floors on the screen
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[rnd(0, a.length - 1)];

  /* ---------- Hebrew: the vowel of the prefix depends on the number's name ---------- */
  const lead = n => n === 100 ? 100 : n < 20 ? n : Math.floor(n / 10) * 10;
  function le(n) { const k = lead(n); return ([2, 3, 8, 12, 13, 18, 19, 30, 80].includes(k) ? "לִ" : [5, 15, 50].includes(k) ? "לַ" : "לְ") + "־" + n; }

  /* ---------- the skills, from the workbook chapter on the sequence of numbers, and adding and subtracting ---------- */
  // off: not in a trip until a parent turns it on (the questions in words are too hard for now).
  // drag: Ori moves the elevator himself and digs. keys: he works out the floor and types it.
  const SKILLS = {
    place: { name: "למצוא מספר על הישר", max: 3, input: "drag", group: "seq" },
    near: { name: "קודם ועוקב", max: 3, input: "drag", group: "seq", off: true },
    seg: { name: "שייך לקטע", max: 2, input: "drag", group: "seq", off: true },
    jump: { name: "קפיצות שוות", max: 4, input: "keys", group: "seq" },
    add: { name: "חיבור", max: 5, input: "keys", group: "op" },
    sub: { name: "חיסור", max: 5, input: "keys", group: "op" },
  };
  const LEVELS = {
    place: ["חמישיות, עשרות ועוד מספר", "חמישיות ועשרות", "רק עשרות"],
    near: ["בתוך העשרת", "גם מעבר עשרת", "גם בשאלה הפוכה"],
    seg: ["בין שתי עשרות", "קטע שחוצה עשרת"],
    jump: ["של 10 ושל 1", "גם של 5", "גם אחורה", "אחורה, עם מספר חסר בדרך"],
    add: ["43 + 5", "47 + 6", "34 + 20", "34 + 23", "38 + 25"],
    sub: ["48 − 5", "53 − 6", "54 − 20", "57 − 23", "63 − 25"],
  };

  /* ---------- making one task ---------- */
  function opNumbers(skill, lv) {
    for (;;) {
      let a = rnd(11, 89), b;
      if (lv === 1) { b = rnd(2, 8); }
      else if (lv === 2) { b = rnd(3, 9); }
      else if (lv === 3) { b = 10 * rnd(1, 5); }
      else { b = rnd(11, 48); if (b % 10 === 0) continue; }
      const ones = a % 10, bo = b % 10, cross = skill === "add" ? ones + bo > 10 : ones - bo < 0;
      const c = skill === "add" ? a + b : a - b;
      if (c < 1 || c > MAX) continue;
      if (lv === 1 && (cross || c % 10 === 0 || ones === 0)) continue;
      if (lv === 2 && (!cross || ones === 0)) continue;
      if (lv === 4 && (cross || ones === 0 || c % 10 === 0)) continue;
      if (lv === 5 && (!cross || ones === 0)) continue;
      return [a, b, c];
    }
  }
  // the way a good explanation goes: to the ten first, then the rest; tens before ones
  function steps(a, d) {
    const s = Math.sign(d); let left = Math.abs(d), at = a; const out = [];
    const tens = Math.floor(left / 10) * 10; if (tens) { out.push(s * tens); at += s * tens; left -= tens; }
    if (left) { const toTen = s > 0 ? (10 - at % 10) % 10 : at % 10; if (toTen && toTen < left) { out.push(s * toTen, s * (left - toTen)); } else out.push(s * left); }
    return out;
  }
  function make(skill, lv, wanted = []) {
    const t = { skill, lv, input: SKILLS[skill].input };
    const want = f => { const w = wanted.filter(f); return w.length && Math.random() < .75 ? pick(w) : null; };
    if (skill === "place") {
      const ok = n => n >= 4 && n % 10 !== 0 && (lv < 2 || n % 5 !== 0);
      let n = want(ok); while (n == null || !ok(n)) n = rnd(4, 99);
      t.target = n; t.sign = String(n); t.icon = "diamond.svg"; t.ltr = true; t.q = String(n);
    } else if (skill === "near") {
      const back = Math.random() < .5, cross = lv >= 2 && Math.random() < .6;
      // ref is the number on the sign, target is its neighbour
      let ref; do { ref = rnd(12, 98); } while (cross ? (back ? ref % 10 !== 0 : ref % 10 !== 9) : (ref % 10 === 0 || (back ? ref % 10 === 1 : ref % 10 === 9)));
      t.target = back ? ref - 1 : ref + 1;
      if (lv === 3 && Math.random() < .5) { // the workbook's reverse question: whose predecessor is 59?
        t.sign = back ? `הַמִּסְפָּר שֶׁהָעוֹקֵב לוֹ הוּא ${ref}` : `הַמִּסְפָּר שֶׁהַקּוֹדֵם לוֹ הוּא ${ref}`;
      } else { t.sign = back ? `הַמִּסְפָּר הַקּוֹדֵם ${le(ref)}` : `הַמִּסְפָּר הָעוֹקֵב ${le(ref)}`; }
      t.ref = ref; t.q = (back ? "לפני " : "אחרי ") + ref;
    } else if (skill === "seg") {
      const lo = lv === 1 ? 10 * rnd(1, 8) : 10 * rnd(1, 8) + 5, hi = lo + 10;
      t.lo = lo; t.hi = hi; t.target = lo + 5; t.sign = `קוֹמָה בֵּין ${lo} ${le(hi)}`; t.q = `בין ${lo} ל־${hi}`;
    } else if (skill === "jump") {
      const size = lv === 1 ? pick([1, 10]) : lv === 2 ? pick([5, 5, 1, 10]) : pick([1, 5, 10]), dir = lv >= 3 && Math.random() < .7 ? -1 : 1, st = size * dir;
      let a; do { a = size === 1 ? rnd(4, 96) : size === 5 ? 5 * rnd(1, 19) : lv === 1 ? 10 * rnd(1, 9) : rnd(3, 97); } while (a + 3 * st < 1 || a + 3 * st > MAX || (size === 1 && Math.floor(a / 10) === Math.floor((a + 3 * st) / 10)));
      const seq = [0, 1, 2, 3].map(i => a + i * st), hole = lv === 4 ? pick([1, 2, 3]) : 3;
      t.seq = seq; t.hole = hole; t.step = st; t.target = seq[hole]; t.from = hole ? seq[hole - 1] : seq[1];
      t.sign = seq.map((n, i) => i === hole ? "?" : n).join(" , "); t.ltr = true; t.q = seq.map((n, i) => i === hole ? "?" : n).join(", ");
      t.steps = [st];
    } else {
      const [a, b, c] = opNumbers(skill, lv), plus = skill === "add";
      t.from = a; t.by = plus ? b : -b; t.target = c; t.eq = `${a} ${plus ? "+" : "−"} ${b}`; t.q = t.eq;
      t.sign = `${t.eq} = ?`; t.ltr = true; t.icon = plus ? "up" : "down";
      t.steps = steps(a, t.by);
    }
    if (t.input === "drag") {                        // the part of the mine on the screen, and where the elevator waits
      const mid = t.target, lo = Math.max(1, Math.min(MAX - WINDOW + 1, mid - rnd(skill === "seg" ? 6 : 2, skill === "seg" ? 6 : WINDOW - 3)));
      t.view = lo; let s; do { s = rnd(lo, lo + WINDOW - 1); } while (right(t, s) || Math.abs(s - t.target) < 2); t.from = s;
    }
    if (skill === "place" && lv === 1) {             // on the first level four floors of the twelve are written, never the one he looks for or its neighbours
      t.show = []; const seen = k => k !== t.target && k % 5 === 0 || t.show.includes(k), all = [...Array(WINDOW)].map((_, i) => t.view + i);
      while (all.filter(seen).length < 4) { const w = all.filter(k => !seen(k) && Math.abs(k - t.target) > 1), far = w.filter(k => !seen(k - 1) && !seen(k + 1)); t.show.push(pick(far.length ? far : w)); }
    }
    return t;
  }
  // which numbers are written on the wall: the tens always, fives until the hardest level, and what the question itself says. All the rest he works out.
  function written(t, k) {
    if (k % 10 === 0 || k === t.ref || (t.seq && t.seq.includes(k) && k !== t.target)) return true;
    if (t.input === "keys") return k === t.from || k % 5 === 0;
    if (k === t.target) return false;
    return t.show?.includes(k) || k % 5 === 0 && !(t.skill === "place" && t.lv === 3);
  }
  const right = (t, n) => t.skill === "seg" ? n > t.lo && n < t.hi : n === t.target;

  // the written number that is nearest to the floor he looks for, among those on the screen; of two, the ten
  function mark(t) {
    const all = [...Array(WINDOW)].map((_, i) => t.view + i).filter(k => k !== t.target && written(t, k)), far = k => Math.abs(k - t.target);
    return all.sort((a, b) => far(a) - far(b) || a % 10 - b % 10)[0];
  }
  // one short hint, in lines, after the second miss
  function hint(t) {
    if (t.skill === "seg") return [`יוֹתֵר מִ־${t.lo}`, `פָּחוֹת מִ־${t.hi}`];
    if (t.skill === "jump") return [`${Math.abs(t.step)} בְּכָל קְפִיצָה`];
    if (t.steps) { const mid = t.from + t.steps[0]; return t.steps.length > 1 ? [`קֹדֶם עַד ${mid}`] : [`${Math.abs(t.steps[0])} ${t.steps[0] > 0 ? "לְמַעְלָה" : "לְמַטָּה"}`]; }
    if (t.skill === "near") return [t.target < t.ref ? "אֶחָד לְמַטָּה" : "אֶחָד לְמַעְלָה"];
    const m = mark(t), d = t.target - m; return [d > 0 ? `${d} מֵעַל ${m}` : `${-d} מִתַּחַת ${le(m)}`];
  }

  /* ---------- the level moves with him ---------- */
  // hist: 1 = right on the first try, 0 = not; only of the present level
  function adapt(st, first, cap) {
    const hist = [...st.hist, first ? 1 : 0].slice(-6), n = hist.length, sum = k => hist.slice(-k).reduce((a, b) => a + b, 0);
    if (n >= 4 && sum(5) >= 4 && st.lv < cap) return { lv: st.lv + 1, hist: [] };
    if (n >= 4 && sum(4) <= 1 && st.lv > 1) return { lv: st.lv - 1, hist: [] };
    return { lv: Math.min(st.lv, cap), hist };
  }

  // six tasks: half of them adding and subtracting (a third when more than two sequence skills are on), and never the same skill twice in a row when there is a choice
  function trip(on, n = 6) {
    const seq = on.filter(k => SKILLS[k].group === "seq"), op = on.filter(k => SKILLS[k].group === "op");
    const out = []; for (let i = 0; i < n; i++) { const from = seq.length && op.length ? (i % (seq.length > 2 ? 3 : 2) === (seq.length > 2 ? 2 : 1) ? op : seq) : on; const last = out.filter(k => from.includes(k)).slice(-Math.min(2, from.length - 1 || 1)), ch = from.filter(k => !last.includes(k)); out.push(pick(ch.length ? ch : from)); }
    return out;
  }
  const api = { MAX, WINDOW, SKILLS, LEVELS, make, right, written, mark, hint, adapt, trip, steps, le };
  if (typeof module !== "undefined") module.exports = api; else root.Tasks = api;
})(typeof window !== "undefined" ? window : globalThis);
