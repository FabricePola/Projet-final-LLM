/* cine.js — moteur des plans « Cameroun : un continent dans un pays ».
   Tout est fonction du temps de la timeline (aucun hasard non initialisé, aucune horloge).

   CINE.shot(tl, id, start, dur, o)   plan en couches : caméra (point focal borné), parallaxe du
                                       premier plan détouré, atmosphère dessinée sur canvas,
                                       fondu, iris ou coupe.
   CINE.carte(tl, id, start, dur, o)  transition carte animée du Cameroun (Natural Earth 1:50m,
                                       lieux vérifiés) : vue d'ensemble → tracé de la route →
                                       épingle → plongée vers la destination.
   Les images ne sont jamais déformées : seulement mises à l'échelle et déplacées en bloc.

   DOM d'un plan (généré par scripts/build.mjs) :
     .shot.clip#id > .vis#id-v (opacité, iris) > .rot#id-r (orbite)
        > .cam#id-c (caméra : translate + scale) > img.bg, canvas.atmo#id-b (espace image),
                                                   .par#id-p > img.fg (premier plan)
        > canvas.atmo#id-f (espace écran), .vig                                            */
(function () {
  if (window.CINE) return;
  const W = 1920, H = 1080;
  const dpr = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const EASE = {
    lin: (u) => u,
    sine: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
    out: (u) => 1 - Math.pow(1 - u, 3),
    in: (u) => u * u * u,
    inout: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
    expoIn: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * u - 10)),
  };
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(4)})`;

  /* ------------------------------------------------------------------ caméra */
  // cadre borné : l'image (1920×1080 à l'échelle s) couvre toujours l'écran
  function frame(s, fx, fy) {
    s = Math.max(1, s);
    return { s, tx: clamp(W / 2 - fx * W * s, W - W * s, 0), ty: clamp(H / 2 - fy * H * s, H - H * s, 0) };
  }
  // clés : [u, s, fx, fy, rotDeg?] ; interpolation par segment (échelle en logarithme)
  function camAt(keys, u, ease) {
    if (u <= keys[0][0]) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (u <= b[0]) {
        const e = ease((u - a[0]) / Math.max(1e-6, b[0] - a[0]));
        return [u, Math.exp(lerp(Math.log(a[1]), Math.log(b[1]), e)), lerp(a[2], b[2], e), lerp(a[3], b[3], e), lerp(a[4] || 0, b[4] || 0, e)];
      }
    }
    return keys[keys.length - 1];
  }

  /* ------------------------------------------------------------------ atmosphère */
  // chaque effet : coordonnées en fractions de l'image ; P() les porte dans l'espace du canvas
  function makeFx(sp, seed) {
    const R = rng(seed);
    const col = sp.color || [255, 255, 255];
    const a = sp.a ?? 0.5;
    switch (sp.type) {
      case "glow":
      case "rays": {
        const n = sp.n || 9;
        const shafts = Array.from({ length: n }, (_, i) => ({
          ang: (sp.dir ?? Math.PI / 2) + (sp.spread ?? Math.PI) * ((i + 0.5) / n - 0.5) + (R() - 0.5) * 0.2,
          w: 0.025 + R() * 0.05,
          ph: R() * 6.28,
          sp: 0.4 + R() * 0.7,
          len: 0.8 + R() * 0.6,
        }));
        return (g, t, P) => {
          const [X, Y, k] = P(sp.x, sp.y);
          const r0 = (sp.r || 0.35) * W * k;
          const pulse = 1 + 0.06 * Math.sin(t * 1.3);
          g.globalCompositeOperation = "lighter";
          const gr = g.createRadialGradient(X, Y, 0, X, Y, r0 * pulse);
          gr.addColorStop(0, rgba(col, a * 0.9));
          gr.addColorStop(0.18, rgba(col, a * 0.42));
          gr.addColorStop(0.55, rgba(col, a * 0.1));
          gr.addColorStop(1, rgba(col, 0));
          g.fillStyle = gr;
          g.fillRect(X - r0 * 1.1, Y - r0 * 1.1, r0 * 2.2, r0 * 2.2);
          if (sp.type === "rays") {
            const L = r0 * 3.2;
            for (const s of shafts) {
              const an = s.ang + 0.04 * Math.sin(t * 0.25 + s.ph);
              const al = a * 0.16 * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
              const gg = g.createRadialGradient(X, Y, r0 * 0.08, X, Y, L * s.len);
              gg.addColorStop(0, rgba(col, al));
              gg.addColorStop(1, rgba(col, 0));
              g.fillStyle = gg;
              g.beginPath();
              g.moveTo(X, Y);
              g.lineTo(X + Math.cos(an - s.w) * L * s.len, Y + Math.sin(an - s.w) * L * s.len);
              g.lineTo(X + Math.cos(an + s.w) * L * s.len, Y + Math.sin(an + s.w) * L * s.len);
              g.closePath();
              g.fill();
            }
          }
          g.globalCompositeOperation = "source-over";
        };
      }
      case "mist":
      case "clouds": {
        const n = sp.n || 7;
        const big = sp.type === "clouds";
        const blobs = Array.from({ length: n }, () => ({
          x: -0.25 + R() * 1.5,
          y: lerp(sp.y0 ?? 0.5, sp.y1 ?? 0.8, R()),
          r: (big ? 0.16 : 0.12) + R() * (big ? 0.22 : 0.18),
          sq: (big ? 0.42 : 0.26) + R() * 0.16,
          v: (sp.v ?? 0.012) * (0.6 + R() * 0.8),
          al: 0.55 + R() * 0.45,
        }));
        return (g, t, P) => {
          for (const b of blobs) {
            let x = b.x + b.v * t;
            x = ((((x + 0.45) % 1.9) + 1.9) % 1.9) - 0.45;
            const [X, Y, k] = P(x, b.y);
            const r = b.r * W * k;
            g.save();
            g.translate(X, Y);
            g.scale(1, b.sq);
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
            gr.addColorStop(0, rgba(col, a * b.al));
            gr.addColorStop(0.5, rgba(col, a * b.al * 0.45));
            gr.addColorStop(1, rgba(col, 0));
            g.fillStyle = gr;
            g.fillRect(-r, -r, 2 * r, 2 * r);
            g.restore();
          }
        };
      }
      case "dust": {
        const n = sp.n || 60;
        const ps = Array.from({ length: n }, () => ({
          x: lerp(sp.x0 ?? 0, sp.x1 ?? 1, R()),
          y: lerp(sp.y0 ?? 0, sp.y1 ?? 1, R()),
          vx: (R() - 0.5) * 0.006,
          vy: -0.002 - R() * 0.006,
          s: 0.8 + R() * 1.8,
          ph: R() * 6.28,
          w: 0.8 + R() * 1.6,
        }));
        return (g, t, P) => {
          g.globalCompositeOperation = "lighter";
          for (const p of ps) {
            const x = p.x + p.vx * t + 0.004 * Math.sin(t * 0.7 + p.ph);
            const y = p.y + p.vy * t;
            const [X, Y, k] = P(x, y);
            const al = a * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * p.w + p.ph), 2));
            const r = p.s * Math.max(1, k * 0.8);
            const gr = g.createRadialGradient(X, Y, 0, X, Y, r * 2.2);
            gr.addColorStop(0, rgba(col, al));
            gr.addColorStop(1, rgba(col, 0));
            g.fillStyle = gr;
            g.fillRect(X - r * 2.2, Y - r * 2.2, r * 4.4, r * 4.4);
          }
          g.globalCompositeOperation = "source-over";
        };
      }
      case "birds": {
        const n = sp.n || 5;
        const t0 = sp.t0 ?? 0, t1 = sp.t1 ?? 4;
        const bs = Array.from({ length: n }, (_, i) => ({
          dx: (R() - 0.5) * 0.09 - i * 0.012,
          dy: (R() - 0.5) * 0.05,
          ph: R() * 6.28,
          f: 7 + R() * 3,
          sz: 0.75 + R() * 0.5,
          gl: R() < 0.35,
        }));
        const c = sp.color || [22, 18, 24];
        return (g, t, P) => {
          const u = (t - t0) / (t1 - t0);
          if (u < -0.2 || u > 1.2) return;
          const cx = lerp(sp.from[0], sp.to[0], u), cy = lerp(sp.from[1], sp.to[1], u);
          g.strokeStyle = rgba(c, a);
          g.lineCap = "round";
          g.lineJoin = "round";
          for (const b of bs) {
            const [X, Y, k] = P(cx + b.dx, cy + b.dy + 0.006 * Math.sin(t * 1.1 + b.ph));
            const w = (sp.size || 0.007) * W * k * b.sz;
            const fl = b.gl && Math.sin(t * 0.9 + b.ph) > 0.2 ? 0.15 : Math.sin(t * b.f + b.ph);
            g.lineWidth = Math.max(1.1, w * 0.17);
            g.beginPath();
            g.moveTo(X - w, Y - w * 0.45 * fl);
            g.quadraticCurveTo(X - w * 0.45, Y - w * 0.32 - w * 0.2 * fl, X, Y);
            g.quadraticCurveTo(X + w * 0.45, Y - w * 0.32 - w * 0.2 * fl, X + w, Y - w * 0.45 * fl);
            g.stroke();
          }
        };
      }
      case "smoke": {
        const n = sp.n || 14;
        const L = sp.life || 3.2;
        const ps = Array.from({ length: n }, (_, i) => ({ ph: (i / n) * L, dx: (R() - 0.5) * 0.02, w: R() * 6.28, r: 0.7 + R() * 0.6 }));
        return (g, t, P) => {
          for (const p of ps) {
            const age = (((t + p.ph) % L) + L) % L;
            const v = age / L;
            const x = sp.x + p.dx + (sp.drift ?? 0.02) * v + 0.008 * Math.sin(t * 1.2 + p.w);
            const y = sp.y - (sp.rise ?? 0.22) * v;
            const [X, Y, k] = P(x, y);
            const r = lerp(0.012, sp.r1 ?? 0.06, v) * W * k * p.r;
            const al = a * Math.sin(Math.PI * Math.min(1, v * 1.15)) * 0.6;
            const gr = g.createRadialGradient(X, Y, 0, X, Y, r);
            gr.addColorStop(0, rgba(col, al));
            gr.addColorStop(1, rgba(col, 0));
            g.fillStyle = gr;
            g.fillRect(X - r, Y - r, 2 * r, 2 * r);
          }
        };
      }
      case "falls": {
        const n = sp.n || 60;
        const ss = Array.from({ length: n }, () => ({ x: R(), ph: R(), v: 0.55 + R() * 0.6, l: 0.05 + R() * 0.12, w: 0.6 + R() * 1.6, al: 0.4 + R() * 0.6 }));
        return (g, t, P) => {
          g.lineCap = "round";
          for (const s of ss) {
            const yy = (((s.ph + s.v * t) % 1) + 1) % 1;
            const x = lerp(sp.x0, sp.x1, s.x) + (sp.lean ?? 0) * yy;
            const ya = lerp(sp.y0, sp.y1, yy), yb = Math.min(sp.y1, ya + s.l * (sp.y1 - sp.y0));
            const [X1, Y1, k] = P(x, ya), [X2, Y2] = P(x + (sp.lean ?? 0) * s.l, yb);
            const gr = g.createLinearGradient(X1, Y1, X2, Y2);
            gr.addColorStop(0, rgba(col, 0));
            gr.addColorStop(1, rgba(col, a * s.al));
            g.strokeStyle = gr;
            g.lineWidth = s.w * Math.max(1, k * 0.7);
            g.beginPath();
            g.moveTo(X1, Y1);
            g.lineTo(X2, Y2);
            g.stroke();
          }
        };
      }
      case "spray": {
        const n = sp.n || 10;
        const L = 2.4;
        const ps = Array.from({ length: n }, (_, i) => ({ ph: (i / n) * L, dx: (R() - 0.5) * (sp.w ?? 0.1), r: 0.7 + R() * 0.6 }));
        return (g, t, P) => {
          for (const p of ps) {
            const age = (((t + p.ph) % L) + L) % L;
            const v = age / L;
            const [X, Y, k] = P(sp.x + p.dx * (0.6 + v), sp.y - (sp.rise ?? 0.06) * v);
            const r = lerp(0.02, sp.r1 ?? 0.08, v) * W * k * p.r;
            const al = a * Math.sin(Math.PI * v) * 0.7;
            const gr = g.createRadialGradient(X, Y, 0, X, Y, r);
            gr.addColorStop(0, rgba(col, al));
            gr.addColorStop(1, rgba(col, 0));
            g.fillStyle = gr;
            g.fillRect(X - r, Y - r, 2 * r, 2 * r);
          }
        };
      }
      case "glints": {
        const n = sp.n || 40;
        const ps = Array.from({ length: n }, () => ({ x: R(), y: R(), w: 1.5 + R() * 2.5, ph: R() * 6.28, s: 0.6 + R() * 1.2 }));
        return (g, t, P) => {
          g.globalCompositeOperation = "lighter";
          for (const p of ps) {
            const it = Math.pow(Math.max(0, Math.sin(t * p.w + p.ph)), 10);
            if (it < 0.02) continue;
            const [X, Y, k] = P(lerp(sp.x0, sp.x1, (p.x + t * 0.004) % 1), lerp(sp.y0, sp.y1, p.y));
            const r = p.s * 5 * Math.max(1, k * 0.8);
            g.fillStyle = rgba(col, a * it);
            g.fillRect(X - r, Y - 0.6, 2 * r, 1.2);
            g.fillRect(X - 0.6, Y - r * 0.6, 1.2, r * 1.2);
            const gr = g.createRadialGradient(X, Y, 0, X, Y, r * 0.9);
            gr.addColorStop(0, rgba(col, a * it * 0.8));
            gr.addColorStop(1, rgba(col, 0));
            g.fillStyle = gr;
            g.fillRect(X - r, Y - r, 2 * r, 2 * r);
          }
          g.globalCompositeOperation = "source-over";
        };
      }
      case "tint": {
        // lumière d'ambiance qui évolue sur la durée du plan (lever du soleil, crépuscule)
        return (g, t, P, dur) => {
          const u = clamp(t / (dur || 1), 0, 1);
          const al = lerp(sp.a0 ?? 0.3, sp.a1 ?? 0, EASE.sine(u));
          if (al <= 0.001) return;
          g.globalCompositeOperation = sp.mode || "source-over";
          g.fillStyle = rgba(col, al);
          g.fillRect(0, 0, W, H);
          g.globalCompositeOperation = "source-over";
        };
      }
    }
    return () => {};
  }

  function atmo(cv, specs, seed, space) {
    if (!cv || !specs.length) return null;
    const fxs = specs.map((sp, i) => makeFx(sp, seed + i * 7919));
    const g = cv.getContext("2d");
    return {
      draw(t, f, dur) {
        const d = dpr();
        if (cv.width !== Math.round(W * d)) {
          cv.width = Math.round(W * d);
          cv.height = Math.round(H * d);
        }
        g.setTransform(d, 0, 0, d, 0, 0);
        g.clearRect(0, 0, W, H);
        // espace image (canvas dans .cam) : P = identité ; espace écran : P suit la caméra
        const P = space === "image" ? (x, y) => [x * W, y * H, 1] : (x, y) => [x * W * f.s + f.tx, y * H * f.s + f.ty, f.s];
        for (const fx of fxs) fx(g, t, P, dur);
      },
      free() {
        if (cv.width > 2) {
          cv.width = 2;
          cv.height = 2;
        }
      },
    };
  }

  /* ------------------------------------------------------------------ plan */
  function shot(tl, id, start, dur, o = {}) {
    const $ = (s) => document.getElementById(id + s);
    const vis = $("-v"), rot = $("-r"), cam = $("-c"), par = $("-p");
    const keys = o.cam || [[0, 1.0, 0.5, 0.5], [1, 1.06, 0.5, 0.5]];
    const ease = EASE[o.ease || "sine"];
    const seed = hash(id);
    const specs = o.atmo || [];
    const back = atmo($("-b"), specs.filter((s) => (s.layer || "back") === "back"), seed, "image");
    const front = atmo($("-f"), specs.filter((s) => s.layer === "front"), seed + 101, "screen");
    // parallaxe : bords de l'image touchés par le détourage → origine et sens bornés
    let pz = null;
    if (par) {
      const b = (par.dataset.box || "0,0,0,0").split(",").map(Number); // pixels 4K
      const an = (par.dataset.anchor || "0,0").split(",").map(Number);
      const L = b[0] <= 8, Rr = b[0] + b[2] >= 3832, T = b[1] <= 8, B = b[1] + b[3] >= 2152;
      const ox = L && Rr ? W / 2 : L ? 0 : Rr ? W : an[0] / 2;
      const oy = T && B ? H / 2 : B ? H : T ? 0 : an[1] / 2;
      par.style.transformOrigin = `${ox}px ${oy}px`;
      pz = { L, R: Rr, T, B, kp: o.par ?? 0.2, kz: o.parZ ?? 0.32, dr: o.drift || [0, 0, 0], max: o.parMax ?? 12 };
    }
    const k0 = keys[0];
    function apply(t) {
      const u = clamp(t / dur, 0, 1);
      const c = camAt(keys, u, ease);
      const f = frame(c[1], c[2], c[3]);
      cam.style.transform = `translate(${f.tx.toFixed(3)}px, ${f.ty.toFixed(3)}px) scale(${f.s.toFixed(5)})`;
      if (o.orbit || c[4]) {
        const th = (c[4] * Math.PI) / 180;
        const k = Math.cos(Math.abs(th)) + (W / H) * Math.sin(Math.abs(th));
        rot.style.transform = `rotate(${c[4].toFixed(4)}deg) scale(${k.toFixed(5)})`;
      }
      if (pz) {
        let dx = (k0[2] - c[2]) * W * pz.kp + pz.dr[0] * W * u;
        let dy = (k0[3] - c[3]) * H * pz.kp + pz.dr[1] * H * u;
        let ps = 1 + pz.kz * (c[1] / k0[1] - 1) + pz.dr[2] * u;
        // plafond : le premier plan ne glisse jamais de plus de pz.max px (espace image) ni ne
        // change d'échelle de plus de 3 % par rapport au fond, pour ne pas découvrir le fond comblé
        dx = clamp(dx, -pz.max, pz.max);
        dy = clamp(dy, -pz.max, pz.max);
        ps = clamp(ps, 0.975, 1.03);
        if (pz.L && pz.R) dx = 0; else if (pz.L) dx = Math.min(dx, 0); else if (pz.R) dx = Math.max(dx, 0);
        if (pz.T && pz.B) dy = 0; else if (pz.B) dy = Math.max(dy, 0); else if (pz.T) dy = Math.min(dy, 0);
        if ((pz.L && pz.R) || (pz.T && pz.B)) ps = Math.max(1, ps);
        par.style.transform = `translate(${dx.toFixed(3)}px, ${dy.toFixed(3)}px) scale(${ps.toFixed(5)})`;
      }
      return f;
    }
    // la caméra et l'atmosphère suivent la tête de lecture ; on ne garde un canvas alloué que
    // pendant que le plan est à l'écran (fin de fenêtre → libéré)
    const p = { t: 0 };
    const eps = 1e-4;
    const run = () => {
      const f = apply(p.t);
      if (p.t >= dur - eps) {
        back && back.free();
        front && front.free();
        return;
      }
      back && back.draw(p.t, f, dur);
      front && front.draw(p.t, f, dur);
    };
    tl.fromTo(p, { t: 0 }, { t: dur, duration: dur, ease: "none", immediateRender: false, onUpdate: run }, start);
    apply(0);
    // apparition
    if (o.iris) {
      const ix = o.irisAt ? o.irisAt[0] : 50, iy = o.irisAt ? o.irisAt[1] : 50;
      tl.fromTo(vis, { clipPath: `circle(0% at ${ix}% ${iy}%)` }, { clipPath: `circle(76% at ${ix}% ${iy}%)`, duration: o.iris, ease: "power2.in" }, start);
      tl.set(vis, { clipPath: "none" }, start + o.iris);
    } else if (o.fadeIn) {
      tl.fromTo(vis, { opacity: 0 }, { opacity: 1, duration: o.fadeIn, ease: "none" }, start);
    } else {
      tl.set(vis, { opacity: 1 }, start);
    }
    if (o.fadeOut) tl.to(vis, { opacity: 0, duration: o.fadeOut, ease: "none" }, start + dur - o.fadeOut);
  }

  /* ------------------------------------------------------------------ carte */
  const CW = 2240, CH = 1380; // canvas de la carte (inclinée), centre (1120, 690) = centre écran
  const LAT0 = 7.0, KX = Math.cos((LAT0 * Math.PI) / 180);
  const BASE = 70; // pixels par degré à la vue d'ensemble
  const OV = { lon: 12.5, lat: 7.35 };
  let fontsAsked = false;
  function askFonts() {
    if (fontsAsked || !document.fonts) return;
    fontsAsked = true;
    window.__hf = window.__hf || {};
    window.__hf.buildReady = window.__hf.buildReady || {};
    window.__hf.buildReady["font:carte"] = Promise.all([
      document.fonts.load('700 34px "Montserrat"'),
      document.fonts.load('600 20px "Inter"'),
      document.fonts.load('400 20px "Inter"'),
      document.fonts.load('italic 400 24px "Inter"'),
    ]).catch(() => {});
  }
  function lieu(id) {
    return window.__CARTE.lieux.find((l) => l.id === id);
  }
  function carte(tl, id, start, dur, o) {
    askFonts();
    const cv = document.getElementById(id + "-cv");
    const inner = document.getElementById(id + "-i");
    const g = cv.getContext("2d");
    const D = window.__CARTE;
    const A = lieu(o.from), B = lieu(o.to);
    const prev = (o.visited || []).map(lieu);
    const route = [...prev, A].filter((v, i, arr) => arr.indexOf(v) === i);
    const legs = [];
    for (let i = 1; i < route.length; i++) legs.push([route[i - 1], route[i]]);
    const short = { rhumsiki: "Rhumsiki", waza: "Waza", foumban: "Foumban", ekom: "Ekom-Nkam", fako: "Mont Cameroun", kribi: "Kribi" };

    function cam(u) {
      // u 0→0.5 : de la vue d'ensemble vers la destination ; 0.5→1 : plongée (zoom)
      const c0 = { lon: lerp(OV.lon, A.lon, 0.35), lat: lerp(OV.lat, A.lat, 0.35), z: 1.12 };
      const c1 = { lon: B.lon, lat: B.lat, z: 1.75 };
      if (u < 0.5) {
        const e = EASE.inout(u / 0.5);
        return { lon: lerp(c0.lon, c1.lon, e), lat: lerp(c0.lat, c1.lat, e), z: Math.exp(lerp(Math.log(c0.z), Math.log(c1.z), e)) };
      }
      const e = EASE.in((u - 0.5) / 0.5);
      return { lon: c1.lon, lat: c1.lat, z: Math.exp(lerp(Math.log(c1.z), Math.log(o.zEnd || 6.5), e)) };
    }
    function bez(a, b) {
      // arc de route : courbe quadratique décalée perpendiculairement (sens constant)
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      const off = 0.22 * l;
      const c = [mx - (dy / l) * off, my + (dx / l) * off];
      return (s) => [(1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * c[0] + s * s * b[0], (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * c[1] + s * s * b[1]];
    }
    function strokeArc(fn, s0, s1, steps) {
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const [x, y] = fn(lerp(s0, s1, i / steps));
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
    function pin(x, y, r, alpha) {
      g.globalAlpha = alpha;
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x, y, r + 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ce1126";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }

    function draw(t) {
      const u = clamp(t / dur, 0, 1);
      const d = dpr();
      if (cv.width !== Math.round(CW * d)) {
        cv.width = Math.round(CW * d);
        cv.height = Math.round(CH * d);
      }
      g.setTransform(d, 0, 0, d, 0, 0);
      const c = cam(u);
      const k = BASE * c.z;
      const X = (lon) => CW / 2 + (lon - c.lon) * KX * k;
      const Y = (lat) => CH / 2 - (lat - c.lat) * k;
      // océan
      const og = g.createRadialGradient(CW / 2, CH / 2, 0, CW / 2, CH / 2, CW * 0.7);
      og.addColorStop(0, "#0f2645");
      og.addColorStop(1, "#06101f");
      g.fillStyle = og;
      g.fillRect(0, 0, CW, CH);
      // graticule (méridiens et parallèles tous les 2°)
      g.lineWidth = 1;
      for (let lo = -2; lo <= 30; lo += 2) {
        g.strokeStyle = lo % 10 === 0 ? "rgba(127,178,255,0.10)" : "rgba(127,178,255,0.05)";
        g.beginPath();
        g.moveTo(X(lo), 0);
        g.lineTo(X(lo), CH);
        g.stroke();
      }
      for (let la = -8; la <= 24; la += 2) {
        g.strokeStyle = la === 0 ? "rgba(127,178,255,0.12)" : "rgba(127,178,255,0.05)";
        g.beginPath();
        g.moveTo(0, Y(la));
        g.lineTo(CW, Y(la));
        g.stroke();
      }
      const path = (p) => {
        g.beginPath();
        for (const ring of p.rings) {
          ring.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la))));
          g.closePath();
        }
      };
      // pays voisins
      for (const p of D.pays) {
        if (p.cameroun) continue;
        path(p);
        g.fillStyle = "#122036";
        g.fill("evenodd");
        g.strokeStyle = "rgba(120,160,210,0.32)";
        g.lineWidth = 1.2;
        g.stroke();
      }
      // Cameroun : halo puis remplissage et contour
      const cm = D.pays.find((p) => p.cameroun);
      g.save();
      path(cm);
      g.shadowColor = "rgba(110,170,255,0.55)";
      g.shadowBlur = 34;
      g.fillStyle = "#2f5683";
      g.fill("evenodd");
      g.restore();
      path(cm);
      const lg = g.createLinearGradient(0, Y(13), 0, Y(1.6));
      lg.addColorStop(0, "#4170a3");
      lg.addColorStop(1, "#2e5480");
      g.fillStyle = lg;
      g.fill("evenodd");
      g.strokeStyle = "#a9c8ec";
      g.lineWidth = 2.4;
      g.stroke();
      // étiquettes des pays (contrôlées dans leur territoire par prepare-map.mjs)
      const la = clamp(1.6 - c.z * 0.45, 0, 1);
      if (la > 0.01) {
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = '600 21px "Inter", sans-serif';
        g.letterSpacing = "0.22em";
        for (const p of D.pays) {
          if (!p.label || p.cameroun) continue;
          g.fillStyle = `rgba(200,220,245,${(0.36 * la).toFixed(3)})`;
          g.fillText(p.nom, X(p.label[0]), Y(p.label[1]));
        }
        g.font = 'italic 400 24px "Inter", sans-serif';
        g.letterSpacing = "0.12em";
        g.fillStyle = `rgba(150,190,240,${(0.42 * la).toFixed(3)})`;
        g.fillText(D.ocean.nom, X(D.ocean.label[0]), Y(D.ocean.label[1]));
        g.font = '700 26px "Montserrat", sans-serif';
        g.letterSpacing = "0.42em";
        g.fillStyle = `rgba(255,255,255,${(0.3 * la).toFixed(3)})`;
        g.fillText("CAMEROUN", X(cm.label[0]), Y(cm.label[1]));
        g.letterSpacing = "0px";
      }
      // route déjà parcourue
      g.lineCap = "round";
      g.strokeStyle = "rgba(252,209,22,0.55)";
      g.lineWidth = 3;
      for (const [a, b] of legs) strokeArc(bez([X(a.lon), Y(a.lat)], [X(b.lon), Y(b.lat)]), 0, 1, 40);
      // tronçon courant, tracé avec une tête lumineuse
      const pr = EASE.inout(clamp((u - 0.04) / 0.38, 0, 1));
      const fn = bez([X(A.lon), Y(A.lat)], [X(B.lon), Y(B.lat)]);
      if (pr > 0) {
        g.save();
        g.shadowColor = "rgba(252,209,22,0.9)";
        g.shadowBlur = 14;
        g.strokeStyle = "#fcd116";
        g.lineWidth = 4.5;
        strokeArc(fn, 0, pr, 60);
        g.restore();
        if (pr < 1) {
          const [hx, hy] = fn(pr);
          const hg = g.createRadialGradient(hx, hy, 0, hx, hy, 26);
          hg.addColorStop(0, "rgba(255,244,190,1)");
          hg.addColorStop(0.3, "rgba(252,209,22,0.7)");
          hg.addColorStop(1, "rgba(252,209,22,0)");
          g.fillStyle = hg;
          g.fillRect(hx - 26, hy - 26, 52, 52);
        }
      }
      // épingles des étapes déjà vues
      g.textAlign = "left";
      g.textBaseline = "middle";
      for (const l of route) {
        const x = X(l.lon), y = Y(l.lat);
        pin(x, y, l === A ? 7 : 6, l === A ? 0.95 : 0.7);
        g.font = '600 20px "Inter", sans-serif';
        g.fillStyle = l === A ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.6)";
        g.fillText(short[l.id] || l.nom, x + 16, y);
      }
      // épingle de destination : apparition, anneaux pulsants, étiquette
      if (u >= 0.42) {
        const v = clamp((u - 0.42) / 0.1, 0, 1);
        const pop = 1 + 0.35 * Math.sin(Math.PI * v) * (1 - v);
        const x = X(B.lon), y = Y(B.lat);
        for (let i = 0; i < 2; i++) {
          const ph = ((t - (0.42 * dur) + i * 0.32) / 0.64) % 1;
          if (ph < 0) continue;
          g.strokeStyle = `rgba(232,52,63,${(0.75 * (1 - ph)).toFixed(3)})`;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(x, y, 12 + ph * 46, 0, Math.PI * 2);
          g.stroke();
        }
        pin(x, y, 10 * v * pop, 1);
        const lv = EASE.out(clamp((u - 0.43) / 0.12, 0, 1));
        if (lv > 0) {
          g.globalAlpha = lv;
          const lx = x + 30 + (1 - lv) * 18, ly = y;
          g.font = '700 34px "Montserrat", sans-serif';
          g.letterSpacing = "0.04em";
          const nm = (o.label || B.nom).toUpperCase();
          const w1 = g.measureText(nm).width;
          g.font = '400 22px "Inter", sans-serif';
          g.letterSpacing = "0px";
          const w2 = g.measureText(o.region || B.region).width;
          const bw = Math.max(w1, w2) + 44, bh = 86;
          g.fillStyle = "rgba(5,11,22,0.82)";
          g.beginPath();
          g.roundRect(lx, ly - bh / 2, bw, bh, 8);
          g.fill();
          ["#2fbf71", "#ce1126", "#fcd116"].forEach((cc, i) => {
            g.fillStyle = cc;
            g.fillRect(lx, ly - bh / 2 + (bh / 3) * i, 5, bh / 3 + 0.5);
          });
          g.fillStyle = "#ffffff";
          g.font = '700 34px "Montserrat", sans-serif';
          g.letterSpacing = "0.04em";
          g.fillText(nm, lx + 22, ly - 14);
          g.font = '400 22px "Inter", sans-serif';
          g.letterSpacing = "0px";
          g.fillStyle = "rgba(255,255,255,0.8)";
          g.fillText(o.region || B.region, lx + 22, ly + 22);
          g.globalAlpha = 1;
        }
      }
    }
    const p = { t: 0 };
    const eps = 1e-4;
    tl.fromTo(
      p,
      { t: 0 },
      {
        t: dur,
        duration: dur,
        ease: "none",
        immediateRender: false,
        onUpdate: () => {
          if (p.t >= dur - eps) {
            if (cv.width > 2) cv.width = cv.height = 2;
            return;
          }
          draw(p.t);
        },
      },
      start,
    );
    tl.fromTo(inner, { opacity: 0 }, { opacity: 1, duration: o.fadeIn ?? 0.16, ease: "none" }, start);
  }

  window.CINE = { shot, carte, frame, rng, hash, EASE };
})();
