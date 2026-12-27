// Small SVG helpers. Every screen is drawn in a 1200x800 box that scales to the tablet.
const Draw = (() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) at[k] != null && e.setAttribute(k, at[k]); kids.flat().forEach(k => k != null && e.append(k)); return e; };
  const G = (at, ...k) => el("g", at, ...k), R = (x, y, w, h, fill, o = {}) => el("rect", { x, y, width: w, height: h, fill, ...o });
  const T = (x, y, s, o = {}) => el("text", { x, y, "text-anchor": o.anchor || "middle", "font-size": o.size || 40, "font-weight": o.w || 800, fill: o.fill || "#2A2233", direction: o.ltr ? "ltr" : "rtl", style: "pointer-events:none" }, s);
  const IMG = (n, x, y, h, o = {}) => el("image", { href: "img/" + n, x, y, height: h, ...o, style: "pointer-events:none;image-rendering:" + (n.endsWith("svg") ? "pixelated" : "auto") });
  const mix = (c, k) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");
  function button(x, y, w, h, t, fn, o = {}) {
    const c = o.c || "#36A54F", g = G({ role: "button", tabindex: 0, "aria-label": o.label || t, class: "btn" }, R(x, y + 9, w, h, mix(c, .55), { rx: 18 }), R(x, y, w, h, c, { rx: 18 }), R(x + 14, y + 5, w - 28, 4, "#fff", { rx: 2, opacity: .4 }));
    if (o.icon) g.append(IMG(o.icon, x + (t ? w - h + 8 : w / 2 - h / 2 + 10), y + 10, h - 20));
    if (t) g.append(T(x + w / 2 - (o.icon ? h / 2 - 14 : 0), y + h / 2 + (o.size || 42) * .35, t, { fill: o.ink || "#fff", size: o.size || 42 }));
    g.addEventListener("click", fn); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
    return g;
  }
  const sleep = ms => new Promise(r => setTimeout(r, calm ? ms / 3 : ms));
  const tween = (ms, f) => calm ? (f(1), Promise.resolve()) : new Promise(r => { const t0 = performance.now(); const k = n => { const p = Math.max(0, Math.min(1, (n - t0) / ms)); f(p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2); p < 1 ? requestAnimationFrame(k) : r(); }; requestAnimationFrame(k); });
  function drag(svg, g, move) {
    let on = null; g.style.touchAction = "none"; const pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
    g.addEventListener("pointerdown", e => { on = e.pointerId; try { g.setPointerCapture(on); } catch { } e.preventDefault(); move(...pt(e), true); });
    g.addEventListener("pointermove", e => on === e.pointerId && move(...pt(e), false)); for (const n of ["pointerup", "pointercancel"]) g.addEventListener(n, e => { if (on === e.pointerId) on = null; });
  }
  async function party(svg, x, y) {
    const g = G({}); svg.append(g); const a = [...Array(20)].map((_, i) => { const c = R(x, y, 14, 14, ["#F2A541", "#56D6E2", "#4BD26A", "#FFF2C4"][i % 4]); g.append(c); return [c, Math.cos(i * .63) * (80 + (i * 37) % 130), Math.sin(i * .63) * (80 + (i * 53) % 110) - 60]; });
    await tween(900, p => a.forEach(([c, dx, dy]) => { c.setAttribute("x", x + dx * p); c.setAttribute("y", y + dy * p + 120 * p * p); c.setAttribute("opacity", 1 - p * p); })); g.remove();
  }
  return { el, G, R, T, IMG, mix, button, sleep, tween, drag, party };
})();
