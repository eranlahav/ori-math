// Plays the game in a real browser: node test/play.js <module folder with playwright-core and @sparticuz/chromium> <out folder> [part]
// Parts can run side by side: trip, place, near, seg, jump, add, sub, finger, phone, weak. With no part, all of them run.
const [MOD, OUT, PART] = process.argv.slice(2), http = require("http"), fs = require("fs"), path = require("path");
const need = require("module").createRequire(path.resolve(MOD, "x.js")), { chromium } = need("playwright-core"), m = need("@sparticuz/chromium"), chr = m.default || m;
const ROOT = path.join(__dirname, ".."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const srv = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/ori-math/, "").replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { "content-type": TYPES[path.extname(f)] || "text/plain" }); a.end(fs.readFileSync(f)); });
const fail = m => { console.log("FAIL", m); process.exitCode = 1; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/ori-math/`;
  const b = await chromium.launch({ executablePath: await chr.executablePath(), args: chr.args, headless: true });
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 854 }, hasTouch: true, ...o }), p = await c.newPage(); p.setDefaultTimeout(15000); if (o.no3d) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === "webgl2" ? null : g.call(this, t, ...a); }; }); p.on("pageerror", e => fail(e.message)); p.on("response", r => r.status() > 399 && fail(r.status() + " " + r.url())); await p.goto(url + (o.q || "?q=.2")); await p.waitForTimeout(500); return p; };
  const btn = (p, t) => p.locator(`#stage [role=button][aria-label="${t}"]`), shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const task = p => p.evaluate(() => ({ ...__task }));
  const idle = p => p.waitForFunction(() => !document.querySelector("#stage").classList.contains("busy"), null, { timeout: 20000 });
  const go = async p => { await btn(p, "יוֹרְדִים!").tap({ force: true }); await p.waitForFunction(() => document.body.dataset.screen === "play", null, { timeout: 20000 }); await idle(p); };
  // one task: wrong = how many wrong digs first
  async function solve(p, wrong, name) {
    await idle(p); const t = await task(p), bad = v => { let w = v; do { w = w >= 100 ? 50 : w + (t.skill === "seg" ? 9 : 1); } while (w === t.from); return w; };
    if (t.input === "keys") {
      const type = async v => { for (const d of String(v)) await btn(p, d).tap(); await btn(p, "סַע לַקּוֹמָה").tap(); };
      for (let i = 0; i < wrong; i++) { await type(bad(t.target)); await p.locator("#stage .tell").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(150); if (i === 0 && name) await shot(p, name + "-wrong"); if (i < 2) await idle(p); }
      if (wrong < 3) await type(t.target);
    } else {
      let at = t.from; const to = async v => { while (at !== v) { await btn(p, v > at ? "קוֹמָה לְמַעְלָה" : "קוֹמָה לְמַטָּה").tap(); at += Math.sign(v - at); } };
      const miss = t.from;                                  // where the elevator starts is never right
      for (let i = 0; i < wrong; i++) { await to(miss); await btn(p, "חֲפֹר").tap(); await p.locator("#stage .tell").first().waitFor({ timeout: 20000 }); await p.waitForTimeout(150); if (i === 0 && name) await shot(p, name + "-wrong"); if (i < 2) await idle(p); }
      if (wrong < 3) { await to(t.target); await btn(p, "חֲפֹר").tap(); }
    }
    await btn(p, "הָלְאָה").waitFor({ timeout: 40000 }); if (name) await shot(p, name); await btn(p, "הָלְאָה").tap(); return t;
  }
  const only = (p, k, lv) => p.evaluate(([k, lv]) => { const s = JSON.parse(localStorage["ori.lift.v1"] || "null") || { floors: {}, skills: {}, log: [], voice: true, trips: 0 }; s.ver = 2; for (const q of ["place", "near", "seg", "jump", "add", "sub"]) s.skills[q] = { lv: q === k ? lv : 1, hist: [], on: q === k, cap: 5 > lv && ["add", "sub"].includes(k) ? 5 : Tasks.SKILLS[q].max }; localStorage["ori.lift.v1"] = JSON.stringify(s); }, [k, lv]).then(() => p.reload()).then(() => p.waitForTimeout(300));
  const part = (name, f) => !PART || PART === name ? f() : null;
  await Promise.all([
    part("trip", async () => { const p = await page(); await shot(p, "home0"); await go(p); for (let i = 0; i < 6; i++) { await p.waitForTimeout(100); await solve(p, 0, "trip" + i); } await btn(p, "עוֹד יְרִידָה").waitFor({ timeout: 20000 }); await p.waitForTimeout(2600); await shot(p, "end"); await btn(p, "הַבַּיְתָה").tap(); await p.waitForTimeout(200); await shot(p, "home1"); await p.reload(); await p.waitForTimeout(300);
      const s = await p.evaluate(() => JSON.parse(localStorage["ori.lift.v1"])); if (s.log.length !== 6 || !Object.keys(s.floors).length) fail("not saved " + JSON.stringify(s)); await btn(p, "לְהוֹרִים").tap(); await p.waitForTimeout(200); await shot(p, "parents");
      // offline: the page and every file come from the store
      await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1200); await p.context().setOffline(true); await p.reload(); await p.waitForTimeout(500); if (!await btn(p, "יוֹרְדִים!").count()) fail("offline"); await go(p); await shot(p, "offline"); if (await p.evaluate(() => [...document.fonts].filter(f => f.status === "error").length)) fail("offline fonts"); }),
    ...[["place", 2], ["near", 3], ["seg", 2], ["jump", 4], ["add", 5], ["sub", 2]].map(([k, lv]) => part(k, async () => { const p = await page(); await only(p, k, lv); await go(p); await shot(p, k + "-start"); await solve(p, 2, k + "2"); await p.waitForTimeout(150); await solve(p, 3, k + "3");
      const l = await p.evaluate(() => JSON.parse(localStorage["ori.lift.v1"]).log); if (l[0].v.length !== 3 || l[1].v.length !== 3) fail(k + " log " + JSON.stringify(l)); })),
    // the elevator by a real touch (a mouse does not show when the page takes the drag), and leaving in the middle of a ride
    part("finger", async () => {
      const p = await page(); await only(p, "place", 1); await go(p); const t = await task(p), c = await p.locator("[role=slider]").boundingBox(), k = Math.min(854 / 800, 1280 / 1200), x = c.x + c.width / 2, y = c.y + c.height / 2, d = -(t.target - t.from) * 50 * k;
      await p.evaluate(() => { window.L = []; for (const e of ["pointerdown", "pointercancel", "pointerup"]) addEventListener(e, () => L.push(e), true); }); await shot(p, "finger-start"); const cdp = await p.context().newCDPSession(p), touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y == null ? [] : [{ x, y }] });
      await touch("touchStart", y); for (let i = 1; i <= 12; i++) await touch("touchMove", y + d * i / 12); await touch("touchEnd"); const L = await p.evaluate(() => L); if (L.join() !== "pointerdown,pointerup") fail("touch " + L);
      const at = await p.locator("[role=slider]").getAttribute("aria-valuenow"); if (+at !== t.target) fail("drag stopped at " + at + " " + JSON.stringify(t)); await btn(p, "חֲפֹר").tap(); await btn(p, "הָלְאָה").waitFor({ timeout: 20000 }); const f = await p.evaluate(() => JSON.parse(localStorage["ori.lift.v1"]).floors); if (f[t.target] !== 2) fail("drag missed " + JSON.stringify([t, f]));
      await only(p, "add", 5); await go(p); await btn(p, "9").tap(); await btn(p, "סַע לַקּוֹמָה").tap(); await p.waitForTimeout(200); await btn(p, "הַבַּיְתָה").tap(); await p.waitForTimeout(3000); if (await p.evaluate(() => document.body.dataset.screen) !== "home") fail("left ride came back"); }),
    part("phone", async () => { const p = await page({ viewport: { width: 390, height: 780 } }); await shot(p, "phone"); await btn(p, "לְהוֹרִים").tap(); await p.waitForTimeout(300); await shot(p, "phone-parents");
      // what the first version kept: the floors stay, the questions in words go off
      await p.evaluate(() => { localStorage["ori.lift.v1"] = JSON.stringify({ floors: { 42: 2, 7: 1 }, skills: { place: { lv: 2, hist: [1], on: true, cap: 2 }, near: { lv: 1, hist: [], on: true, cap: 3 } }, log: [], voice: true, trips: 1 }); }); await p.reload(); await p.waitForTimeout(400); await btn(p, "לְהוֹרִים").tap(); const s = await p.evaluate(() => ({ near: document.querySelector("#on-near").checked, seg: document.querySelector("#on-seg").checked, add: document.querySelector("#on-add").checked, cap: +document.querySelector("#cap-place").value })); if (s.near || s.seg || !s.add || s.cap !== 4) fail("old save " + JSON.stringify(s)); }),
    // a device that loses the 3D picture, and one that has none: the game goes on
    part("weak", async () => { const p = await page(); await go(p); await p.evaluate(() => { const g = document.querySelector("#world").getContext("webgl2").getExtension("WEBGL_lose_context"); g.loseContext(); setTimeout(() => g.restoreContext(), 300); }); await p.waitForTimeout(1500); if (!await p.evaluate(() => Mine.solid)) fail("3D did not come back"); if (await p.evaluate(() => !Mine.S.marks.size)) fail("numbers lost"); await solve(p, 0, "restored");
      const f = await page({ no3d: true }); await shot(f, "flat-home"); await go(f); await solve(f, 1, "flat"); if (await f.evaluate(() => Mine.solid)) fail("expected no 3D"); }),
  ]);
  await b.close(); srv.close(); console.log("done");
})();
