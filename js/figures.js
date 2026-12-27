// Ori, Charlie, the elevator and the items as lists of boxes for vox.js. 1 unit = 1 block, everyone faces +x, feet at z = 0.
const Figures = (() => {
  "use strict";
  const M = VOX.M, PX = 1 / 16, rad = a => a * Math.PI / 180, qy = a => M.quat([0, 1, 0], rad(a)), qz = a => M.quat([0, 0, 1], rad(a));
  const C = { skin: "#EDBE94", hair: "#33263A", top: "#E8732C", top2: "#F6A45A", pants: "#3D5A8C", shoe: "#F4EAD6", pack: "#2FA39A", pack2: "#57C4BA", eye: "#2A2233" };
  // a pen that adds boxes given in pixels; limb(pivot, angle) turns what follows
  function pen(pos, yaw, k) {
    const out = [], Y = qz(yaw); let piv = null, q = null;
    const add = (x, y, z, w, d, h, c, o = {}) => { let p = [x + w / 2, y + d / 2, z + h / 2], r = Y; if (q) { const t = M.qrot(q, [p[0] - piv[0], p[1] - piv[1], p[2] - piv[2]]); p = [t[0] + piv[0], t[1] + piv[1], t[2] + piv[2]]; r = M.qmul(Y, q); } if (o.q) r = M.qmul(r, o.q); const g = M.qrot(Y, p.map(v => v * PX * k)); out.push({ p: [g[0] + pos[0], g[1] + pos[1], g[2] + pos[2]], s: [w * PX * k, d * PX * k, h * PX * k], c, q: r, px: 1 / k, ...o.x }); };
    return { out, add, limb(p, a) { piv = p; q = a ? qy(a) : null; }, spin(p, qq) { piv = p; q = qq; } };
  }
  function item(P, name, x, y, z, turn, size = 16, th = 1.4) { // a pixel item held at a grip point, in the pen's present limb
    const u = size / 32, qq = qy(turn); for (const [a, b, w, h, c] of Icons[name]) { const v = M.qrot(qq, [(a + w / 2 - 7) * u, 0, (25 - b - h / 2) * u]); P.add(x + v[0] - w * u / 2, y - th / 2, z + v[2] - h * u / 2, w * u * 1.02, th, h * u * 1.02, c, { q: qq, x: { px: .001 } }); }
  }
  function ori(pos, yaw, o = {}) {
    const P = pen(pos, yaw, o.k || .95), A = P.add; const walk = o.walk || 0;
    for (const [y, a] of [[-4, walk], [0, -walk]]) { P.limb([0, y + 2, 12], a); A(-2, y, 3, 4, 4, 9, C.pants); A(-2.1, y - .05, 0, 4.4, 4.1, 3, C.shoe); }
    P.limb([0, 0, 12], 0); A(-2, -4, 12, 4, 8, 12, C.top); A(1.95, -2, 15, .2, 4, 3, C.top2); for (const y of [-3, 2]) A(1.95, y, 19, .22, 1, 5, C.pack); A(-5, -3, 13, 3, 6, 9, C.pack); A(-5.15, -2, 15, .2, 4, 3, C.pack2);
    P.limb([0, -6, 22], o.armL || 0); A(-2, -8, 16, 4, 4, 8, C.top); A(-1.9, -7.9, 12, 3.8, 3.8, 4, C.skin);
    P.limb([0, 6, 22], o.armR || 0); A(-2, 4, 16, 4, 4, 8, C.top); A(-1.9, 4.1, 12, 3.8, 3.8, 4, C.skin); if (o.item) item(P, o.item, 0, 6, 13, 62, 20);
    P.spin([0, 0, 24], M.qmul(qz(o.look || 0), qy(o.nod || 0))); A(-4, -4, 24, 8, 8, 8, C.skin); A(-4.5, -4.5, 30, 9, 9, 2.6, C.hair); A(-4.6, -4.6, 25.5, 3, 9.2, 5, C.hair); A(-3, -3, 32.6, 3, 3, 1.2, C.hair); A(0, .5, 32.6, 3.4, 3, 1, C.hair); A(-3.4, 1.6, 32.6, 2.4, 2.4, 1.6, C.hair); A(-1.6, -4.3, 27.5, 2, .4, 3, C.hair); A(-1.6, 3.9, 27.5, 2, .4, 3, C.hair); A(3.8, -4, 29.6, .5, 2, 1, C.hair); A(3.8, 1, 29.6, .5, 3, 1, C.hair);
    if (o.blink) for (const y of [-3, 1]) A(3.95, y, 26.9, .15, 2, .5, C.eye); else for (const s of [-1, 1]) { A(3.95, s > 0 ? 2 : -3, 26, .15, 1, 2, "#FFFFFF"); A(3.95, s > 0 ? 1 : -2, 26, .16, 1, 2, C.eye); }
    o.happy ? (A(3.95, -2, 24.8, .15, 4, 1, "#7A2B28"), A(3.95, -1, 24.3, .15, 2, .6, "#DC7A72")) : A(3.95, -1, 24.5, .15, 2, .9, "#A8483A"); return P.out;
  }
  function charlie(pos, yaw, o = {}) {
    const P = pen(pos, yaw, o.k || .95), A = P.add, W = "#EFE9DF", W2 = "#DCD3C6", D = "#C9BFB0", r = o.run || 0;
    for (const [x, y, a] of [[-6, -2.5, r], [-6, .5, -r], [3, -2.5, -r], [3, .5, r]]) { P.limb([x + 1, y + 1, 8], a); A(x, y, 0, 2, 2, 8, W2); }
    P.limb([0, 0, 0], 0); A(-7, -3, 7, 9, 6, 6, W); A(1, -4, 6.5, 5, 8, 7, "#F6F1E8"); A(5.2, -3.4, 8, 1.6, 6.8, 4.6, "#D8323C"); A(6.7, -.5, 9.6, .3, 1, 1, "#FFD45A");
    P.spin([-7, 0, 12], M.qmul(qz(o.tail || 0), qy(o.happy ? 50 : 25))); A(-9, -1, 10.5, 2, 2, 5, W2);
    P.spin([7, 0, 12], M.qmul(qz(o.look || 0), M.quat([1, 0, 0], rad(o.tilt || 0)))); A(6, -3, 8.5, 4, 6, 6, W); A(10, -1.5, 8.5, 3, 3, 3, W2); A(12.9, -.5, 10.6, .3, 1, 1, "#241C2E"); for (const y of [-3, 1]) A(7, y, 14.5, 1, 2, 2, "#C9A79A"); for (const y of [-2, 1]) A(9.95, y, 11.5, .15, 1, 1, "#241C2E"); if (o.happy) A(12, -.5, 7, 1, 1, 1.6, "#E86A7A"); return P.out;
  }
  // the elevator: floor at z = 0, 3.6 wide, 2.3 deep, 2.9 high; centre of the floor at x = 0, y = 1.5
  function cage() {
    const b = [], add = (p, s, o) => b.push({ p, s, ...o }), iron = { tile: "iron_dark", px: 1 }, wood = { tile: "plank", px: 1 }, dark = { tile: "dark_plank", px: 1 };
    add([0, 1.5, -.12], [3.56, 2.3, .24], wood); add([0, .36, -.12], [3.6, .08, .3], { tile: "gold", px: 1 });
    for (const x of [-1.7, 1.7]) for (const y of [.5, 2.5]) add([x, y, 1.3], [.18, .18, 2.6], iron);
    for (let x = -1.3; x < 1.4; x += .43) add([x, 2.52, 1.3], [.08, .08, 2.6], iron); for (const z of [.55, 1.75]) add([0, 2.5, z], [3.4, .1, .1], iron);
    add([0, 1.5, 2.68], [3.66, 2.4, .2], dark); add([0, 1.5, 2.86], [2.4, 1.6, .16], dark); add([0, .32, 2.66], [3.7, .08, .24], { tile: "gold", px: 1 }); add([0, 1.5, 3.05], [.5, .5, .24], iron);
    add([-.25, 1.1, 2.42], [.08, .08, .36], iron); add([-.25, 1.1, 2.12], [.34, .34, .36], { block: "lantern", e: 1.5 }); add([-.25, 1.1, 2.34], [.42, .42, .08], iron); add([-.25, 1.1, 1.92], [.42, .42, .06], iron);
    // the gold hand that shows the floor on the number wall
    for (let i = 0; i < 4; i++) add([-1.72 - i * .1, .16, .5], [.12, .3, .62 - i * .17], { c: "#FFC93F", e: .35 }); return b;
  }
  const chain = (from, to) => { const b = []; for (let z = from, i = 0; z < to; z += .3, i++) b.push({ p: [0, 1.5, z + .16], s: i % 2 ? [.07, .2, .34] : [.2, .07, .34], c: "#8D93A3" }); return b; };
  const gem = (p, s, spin) => [{ p, s: [s, s, s], q: M.qmul(M.quat([0, 0, 1], spin), M.quat([1, 1, 0], .9)), c: "#4FE6E6", e: .45, px: .001 }];
  const torch = (p, k = 1) => [{ p: [p[0], p[1], p[2] + .2 * k], s: [.12 * k, .12 * k, .42 * k], c: "#7A4E2B" }, { p: [p[0], p[1], p[2] + .46 * k], s: [.16 * k, .16 * k, .16 * k], c: "#FFD75A", e: 1.6 }];
  const thing = (name, p, size, spin) => { const u = size / 32, q = M.quat([0, 0, 1], spin); return Icons[name].map(([a, b, w, h, c]) => { const v = M.qrot(q, [(a + w / 2 - 16) * u, 0, (16 - b - h / 2) * u]); return { p: [p[0] + v[0], p[1] + v[1], p[2] + v[2]], s: [w * u, u * 2.4, h * u], c, q, px: .001, e: .25 }; }); };
  return { ori, charlie, cage, chain, gem, torch, thing };
})();
