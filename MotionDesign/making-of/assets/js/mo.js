/* mo.js — helpers du making-of, en plus de doc.js (kit « documentaire biographique 3D »).
   - MO.screen(el, quad)   : pose un calque W×H dans l'écran d'un plan généré (perspective exacte).
                            Les coins viennent de assets/shots/screens.json (mesurés par
                            scripts/key-screens.py). Transformation fixe, jamais animée par GSAP.
   - MO.chip(tl, el, t)    : une pastille d'outil (logo + nom) qui entre puis flotte doucement.
   - MO.card(tl, el, t)    : une carte d'information qui entre (power3.out) et peut sortir.
   - MO.out(tl, els, t)    : sortie power2.in 0,4 s (avant le fondu vers la scène suivante). */
(function () {
  if (window.MO) return;

  // Coins des écrans (px, image 1920×1080) : tl, tr, br, bl — copie de assets/shots/screens.json
  const SCREENS = {
    oA: [
      [[1042.9, 348.6], [1384.3, 328.6], [1384.3, 590.0], [1040.0, 581.4]],
      [[1401, 322], [1766, 290], [1766, 607], [1401, 595]],
    ],
    oB: [[[954.3, 197.1], [1602.9, 111.4], [1607.1, 592.9], [954.3, 595.7]]],
    oC: [[[1062.9, 405.7], [1584.3, 397.1], [1587.1, 675.7], [1062.9, 678.6]]],
    oD: [[[1108.6, 228.6], [1770.0, 145.7], [1772.9, 610.0], [1108.6, 607.1]]],
    // plans parlants (assets/presenter/m*.mp4, personnage face caméra, caméra fixe) : coins relevés sur l'image médiane
    m1: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
    // V4 (bureau sans moniteurs) : panneau photo de m1, à plat, 16:10, devant le mur de lattes ; m2 en repart
    m1p: [[[1030, 300], [1450, 300], [1450, 562.5], [1030, 562.5]]],
    m2: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
    m3: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
    m4: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
    m5: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
    m6a: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
    m7: [[[1042, 354], [1392, 327.1], [1392, 592.5], [1044, 579]], [[1412, 325.6], [1771, 298], [1767, 607], [1412, 593.3]]],
  };

  // élargit un quadrilatère de `m` px autour de son centre (le détourage du plan recouvre le bord)
  function grow(q, m) {
    const cx = q.reduce((s, p) => s + p[0], 0) / 4,
      cy = q.reduce((s, p) => s + p[1], 0) / 4;
    return q.map(([x, y]) => {
      const dx = x - cx,
        dy = y - cy,
        L = Math.hypot(dx, dy);
      return [x + (dx / L) * m, y + (dy / L) * m];
    });
  }

  // matrice projective qui envoie le rectangle (0,0)-(w,h) sur le quadrilatère q (tl,tr,br,bl)
  function quadMatrix(w, h, q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2,
      dx2 = x3 - x2,
      dy1 = y1 - y2,
      dy2 = y3 - y2,
      sx = x0 - x1 + x2 - x3,
      sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / den,
      k = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1,
      b = x3 - x0 + k * x3,
      d = y1 - y0 + g * y1,
      e = y3 - y0 + k * y3;
    const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
    return "matrix3d(" + m.map((v) => +v.toFixed(9)).join(",") + ")";
  }

  // el : calque position:absolute; left:0; top:0; width:W; height:H
  function screen(el, shot, index = 0, margin = 3) {
    const w = el.offsetWidth || parseFloat(getComputedStyle(el).width),
      h = el.offsetHeight || parseFloat(getComputedStyle(el).height);
    el.style.transformOrigin = "0 0";
    el.style.transform = quadMatrix(w, h, grow(SCREENS[shot][index], margin));
  }

  // centre et largeur apparente d'un écran (pour les poussées de caméra)
  function screenBox(shot, index = 0) {
    const q = SCREENS[shot][index];
    const xs = q.map((p) => p[0]),
      ys = q.map((p) => p[1]);
    return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }

  // pastille d'outil : entre (0,7 s) puis flotte (±6 px) jusqu'à `until`, sort en 0,4 s à `out`
  function chip(tl, el, t, o = {}) {
    tl.fromTo(el, { opacity: 0, y: 22, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "power3.out" }, t);
    const until = o.out ?? t + 6;
    const span = until - (t + 0.7);
    if (span > 1 && o.float !== false) {
      const inner = el.querySelector(".chip-in") || el;
      const n = Math.max(1, Math.round(span / 2.4));
      tl.fromTo(inner, { y: 0 }, { y: -6, duration: span / (2 * n), ease: "sine.inOut", yoyo: true, repeat: 2 * n - 1 }, t + 0.7);
    }
    if (o.out != null) tl.to(el, { opacity: 0, duration: 0.4, ease: "power2.in" }, o.out);
  }

  function card(tl, el, t, o = {}) {
    tl.fromTo(el, { opacity: 0, y: o.y ?? 24, x: o.x ?? 0 }, { opacity: 1, y: 0, x: 0, duration: o.d ?? 0.7, ease: "power3.out" }, t);
    if (o.out != null) tl.to(el, { opacity: 0, duration: 0.4, ease: "power2.in" }, o.out);
  }

  function out(tl, els, t) {
    tl.to(els, { opacity: 0, duration: 0.4, ease: "power2.in" }, t);
  }

  window.MO = { SCREENS, screen, screenBox, quadMatrix, chip, card, out };
})();
