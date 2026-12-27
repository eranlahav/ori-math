// Plays the game in a real browser: node test/play.js <module folder with playwright-core and @sparticuz/chromium> <out folder>
const [MOD, OUT] = process.argv.slice(2), http = require("http"), fs = require("fs"), path = require("path");
const need = require("module").createRequire(path.resolve(MOD, "x.js")), { chromium } = need("playwright-core"), m = need("@sparticuz/chromium"), chr = m.default || m;
const ROOT = path.join(__dirname, ".."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const srv = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/ori-math/, "").replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { "content-type": TYPES[path.extname(f)] || "text/plain" }); a.end(fs.readFileSync(f)); });
const fail = m => { console.log("FAIL", m); process.exitCode = 1; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/ori-math/`;
  const b = await chromium.launch({ executablePath: await chr.executablePath(), args: chr.args, headless: true });
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 854 }, hasTouch: true, ...o }), p = await c.newPage(); p.on("pageerror", e => fail(e.message)); p.on("response", r => r.status() > 399 && fail(r.status() + " " + r.url())); await p.goto(url); await p.waitForTimeout(400); return p; };
  const btn = (p, t) => p.locator(`#stage [role=button][aria-label="${t}"]`), shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const task = p => p.evaluate(() => ({ ...__task })), now = p => p.locator("[role=slider]").evaluate(e => 0);
  const idle = p => p.waitForFunction(() => !document.querySelector("#stage").classList.contains("busy"), null, { timeout: 9000 });
  // one task: wrong = how many wrong digs first
  async function solve(p, wrong, name) {
    const t = await task(p), bad = v => { let w = v; do { w = w >= 100 ? 50 : w + (t.skill === "seg" ? 9 : 1); } while (w === t.from); return w; };
    if (t.input === "keys") {
      const type = async v => { for (const d of String(v)) await btn(p, d).tap(); await btn(p, "סַע לַקּוֹמָה").tap(); };
      for (let i = 0; i < wrong; i++) { await type(bad(t.target)); await p.waitForTimeout(1700); if (i === 0 && name) await shot(p, name + "-wrong"); if (i < 2) await idle(p); }
      if (wrong < 3) await type(t.target);
    } else {
      let at = t.from; const to = async v => { while (at !== v) { await btn(p, v > at ? "קוֹמָה לְמַעְלָה" : "קוֹמָה לְמַטָּה").tap(); at += Math.sign(v - at); } };
      const miss = t.from;                                  // where the elevator starts is never right
      for (let i = 0; i < wrong; i++) { await to(miss); await btn(p, "חֲפֹר").tap(); await p.waitForTimeout(500); if (i === 0 && name) await shot(p, name + "-wrong"); if (i < 2) await idle(p); }
      if (wrong < 3) { await to(t.target); await btn(p, "חֲפֹר").tap(); }
    }
    await btn(p, "הָלְאָה").waitFor({ timeout: 25000 }); if (name) await shot(p, name); await btn(p, "הָלְאָה").tap(); return t;
  }
  const only = (p, k, lv) => p.evaluate(([k, lv]) => { const s = JSON.parse(localStorage["ori.lift.v1"] || "null") || { floors: {}, skills: {}, log: [], voice: true, trips: 0 }; for (const q of ["place", "near", "seg", "jump", "add", "sub"]) s.skills[q] = { lv: q === k ? lv : 1, hist: [], on: q === k, cap: 5 > lv && ["add", "sub"].includes(k) ? 5 : Tasks.SKILLS[q].max }; localStorage["ori.lift.v1"] = JSON.stringify(s); }, [k, lv]).then(() => p.reload()).then(() => p.waitForTimeout(300));
  await Promise.all([
    (async () => { const p = await page(); await shot(p, "home0"); await btn(p, "יוֹרְדִים!").tap(); for (let i = 0; i < 6; i++) { await p.waitForTimeout(100); await solve(p, 0, "trip" + i); } await p.waitForTimeout(500); await shot(p, "end"); await btn(p, "הַבַּיְתָה").tap(); await p.waitForTimeout(200); await shot(p, "home1"); await p.reload(); await p.waitForTimeout(300);
      const s = await p.evaluate(() => JSON.parse(localStorage["ori.lift.v1"])); if (s.log.length !== 6 || !Object.keys(s.floors).length) fail("not saved " + JSON.stringify(s)); await btn(p, "לְהוֹרִים").tap(); await p.waitForTimeout(200); await shot(p, "parents");
      // offline: the page and every file come from the store
      await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(600); await p.context().setOffline(true); await p.reload(); await p.waitForTimeout(500); if (!await btn(p, "יוֹרְדִים!").count()) fail("offline"); await btn(p, "יוֹרְדִים!").tap(); await p.waitForTimeout(500); await shot(p, "offline"); if (await p.evaluate(() => [...document.fonts].filter(f => f.status === "error").length)) fail("offline fonts"); })(),
    ...[["place", 2], ["near", 3], ["seg", 2], ["jump", 4], ["add", 5], ["sub", 2]].map(async ([k, lv]) => { const p = await page(); await only(p, k, lv); await btn(p, "יוֹרְדִים!").tap(); await p.waitForTimeout(200); await shot(p, k + "-start"); await solve(p, 2, k + "2"); await p.waitForTimeout(150); await solve(p, 3, k + "3");
      const l = await p.evaluate(() => JSON.parse(localStorage["ori.lift.v1"]).log); if (l[0].v.length !== 3 || l[1].v.length !== 3) fail(k + " log " + JSON.stringify(l)); }),
    // the elevator by finger, and leaving in the middle of a ride
    (async () => { const p = await page(); await only(p, "place", 1); await btn(p, "יוֹרְדִים!").tap(); await p.waitForTimeout(200); const t = await task(p), c = await p.locator("[role=slider]").boundingBox(), k = 854 / 800 > 1280 / 1200 ? 1280 / 1200 : 854 / 800; await p.mouse.move(c.x + 90, c.y + 60); await p.mouse.down(); await p.mouse.move(c.x + 90, c.y + 60 - (t.target - t.from) * 47 * k / 2, { steps: 4 }); await p.mouse.move(c.x + 90, c.y + 60 - (t.target - t.from) * 47 * k, { steps: 4 }); await p.mouse.up(); await btn(p, "חֲפֹר").tap(); await p.waitForTimeout(300); const f = await p.evaluate(() => JSON.parse(localStorage["ori.lift.v1"]).floors); if (f[t.target] !== 2) fail("drag missed " + JSON.stringify([t, f]));
      await only(p, "add", 5); await btn(p, "יוֹרְדִים!").tap(); await p.waitForTimeout(150); await btn(p, "9").tap(); await btn(p, "סַע לַקּוֹמָה").tap(); await p.waitForTimeout(200); await btn(p, "הַבַּיְתָה").tap(); await p.waitForTimeout(3000); if (await p.evaluate(() => document.body.dataset.screen) !== "home") fail("left ride came back"); })(),
    (async () => { const p = await page({ viewport: { width: 390, height: 780 } }); await shot(p, "phone"); await btn(p, "לְהוֹרִים").tap(); await p.waitForTimeout(200); await shot(p, "phone-parents"); })(),
  ]);
  await b.close(); srv.close(); console.log("done");
})();
