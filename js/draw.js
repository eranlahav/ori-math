// Small SVG helpers. Every screen is drawn in a 1200x800 box that scales to the tablet.
const Draw = (() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) at[k] != null && e.setAttribute(k, at[k]); kids.flat().forEach(k => k != null && e.append(k)); return e; };
  const G = (at, ...k) => el("g", at, ...k), R = (x, y, w, h, fill, o = {}) => el("rect", { x, y, width: w, height: h, fill, ...o });
  const T = (x, y, s, o = {}) => el("text", { x, y, "text-anchor": o.anchor || "middle", "font-size": o.size || 40, "font-weight": o.w || 800, fill: o.fill || "#2A2233", direction: o.ltr ? "ltr" : "rtl", style: "pointer-events:none" }, s);
  const IMG = (n, x, y, h, o = {}) => el("image", { href: "img/" + n, x, y, height: h, ...o, style: "pointer-events:none;image-rendering:" + (n.endsWith("svg") ? "pixelated" : "auto") });
  // the look of the signs and the buttons: block textures and square, bevelled edges. Change them here to change every screen.
  const LOOK = { gold: ["#FFC93F", "#FFEB9C", "#B9791A", "#3A2608"], stone: ["stone", "#C3C8D4", "#454957", "#FFFFFF"], cream: ["#F6EBD0", "#FFFFFF", "#B7A684", "#2A2233"], green: ["#46B355", "#9BE58F", "#22702F", "#FFFFFF"], edge: "#1C1420" };
  function tiles(svg, names) { // block textures as SVG fills: url(#t-stone)
    const d = el("defs"); for (const n of names) d.append(el("pattern", { id: "t-" + n, width: 48, height: 48, patternUnits: "userSpaceOnUse" }, el("image", { href: VOX.tileURI(n), width: 48, height: 48, style: "image-rendering:pixelated" }))); svg.append(d);
  }
  const fill = c => c[0] === "#" ? c : `url(#t-${c})`;
  const board = (x, y, w, h, o = {}) => [...(o.hang ? [x + 40, x + w - 52].map(a => R(a, -300, 12, 300 + y, "#5b6170")) : []), R(x - 4, y - 4, w + 8, h + 12, LOOK.edge), R(x, y, w, h, fill("dark_plank")), R(x + 12, y + 12, w - 24, h - 24, "#B7A684"), R(x + 12, y + 16, w - 24, h - 28, "#FBF3DF")];
  const slot = (x, y, s, o = {}) => [R(x, y, s, s, "#1C1420"), R(x + 3, y + 3, s - 6, s - 6, o.on ? "#A5A9B6" : "#55525F"), R(x + 3, y + 3, s - 6, 4, "#0005"), R(x + 3, y + 3, 4, s - 6, "#0005")];
  function button(x, y, w, h, t, fn, o = {}) {
    const [c, hi, lo, ink] = LOOK[o.c || "gold"], e = 5, g = G({ role: "button", tabindex: 0, "aria-label": o.label || t, class: "btn" + (o.cls ? " " + o.cls : "") }, R(x - 4, y - 4, w + 8, h + 14, LOOK.edge), R(x, y + 6, w, h, lo), R(x, y, w, h, fill(c)), R(x, y, w, e, hi), R(x, y, e, h, hi), R(x, y + h - e, w, e, lo), R(x + w - e, y, e, h, lo));
    if (o.icon) g.append(IMG(o.icon, x + (t ? w - h + 4 : w / 2 - h / 2 + 10), y + 12, h - 24));
    if (t) { const a = [x + w / 2 - (o.icon ? h / 2 - 14 : 0), y + h / 2 + (o.size || 42) * .35, t]; if (ink === "#FFFFFF") g.append(T(a[0], a[1] + 3, t, { fill: "#1C1420", size: o.size || 42 })); g.append(T(...a, { fill: ink, size: o.size || 42 })); }
    g.addEventListener("click", fn); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
    return g;
  }
  const sleep = ms => new Promise(r => setTimeout(r, calm ? ms / 3 : ms));
  const tween = (ms, f) => calm ? (f(1), Promise.resolve()) : new Promise(r => { const t0 = performance.now(); const k = n => { const p = Math.max(0, Math.min(1, (n - t0) / ms)); f(p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2); p < 1 ? requestAnimationFrame(k) : r(); }; requestAnimationFrame(k); });
  function drag(svg, g, move) {
    let on = null; g.style.touchAction = "none"; const pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
    g.addEventListener("pointerdown", e => { on = e.pointerId; try { g.setPointerCapture(on); } catch { } e.preventDefault(); move(...pt(e), true); });
    g.addEventListener("touchstart", e => e.preventDefault(), { passive: false });   // touch-action on a <g> is not enough in Chrome: the page would take the drag
    g.addEventListener("pointermove", e => on === e.pointerId && move(...pt(e), false)); for (const n of ["pointerup", "pointercancel"]) g.addEventListener(n, e => { if (on === e.pointerId) on = null; });
  }
  async function party(svg, x, y) {
    const g = G({}); svg.append(g); const a = [...Array(20)].map((_, i) => { const c = R(x, y, 14, 14, ["#F2A541", "#56D6E2", "#4BD26A", "#FFF2C4"][i % 4]); g.append(c); return [c, Math.cos(i * .63) * (80 + (i * 37) % 130), Math.sin(i * .63) * (80 + (i * 53) % 110) - 60]; });
    await tween(900, p => a.forEach(([c, dx, dy]) => { c.setAttribute("x", x + dx * p); c.setAttribute("y", y + dy * p + 120 * p * p); c.setAttribute("opacity", 1 - p * p); })); g.remove();
  }
  return { el, G, R, T, IMG, LOOK, tiles, board, slot, button, sleep, tween, drag, party };
})();
