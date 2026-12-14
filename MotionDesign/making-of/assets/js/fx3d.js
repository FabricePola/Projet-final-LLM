/* fx3d.js — Three.js toolkit for the documentary.
 * One shared WebGL renderer for the whole film (avoids running out of WebGL contexts):
 * every 3D view draws into it, then copies the frame into its own 2D <canvas>.
 * Every builder returns { scene, camera, update(t) } and update(t) is a pure function of t.
 */
(function () {
  if (window.FX) return;
  const W = 1920,
    H = 1080;
  let R = null,
    blocked = false; // Chrome refused a new context: stop trying, keep the last frames
  // The context can be lost (or never created) in a render worker under memory pressure.
  // Every draw checks it: a lost context is dropped, a new one is created, views rebuild.
  const lostCtx = () => !!(R && R.getContext() && R.getContext().isContextLost());
  function dropRenderer() {
    try {
      R.dispose();
    } catch (e) {}
    R = null;
    for (const v of LIVE.splice(0)) v.lost();
  }
  function renderer() {
    if (lostCtx()) {
      console.warn("[fx3d] WebGL context lost, recreating");
      dropRenderer();
    }
    if (!R && !blocked) {
      try {
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        c.addEventListener("webglcontextlost", (e) => e.preventDefault());
        R = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
        R.setPixelRatio(1);
        R.setSize(W, H, false);
        R.outputColorSpace = THREE.SRGBColorSpace;
        R.toneMapping = THREE.ACESFilmicToneMapping;
        R.toneMappingExposure = 1.05;
      } catch (e) {
        console.error("[fx3d] WebGL renderer creation failed", e);
        R = null;
        blocked = true;
      }
    }
    return R;
  }

  // ---------- math ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = {
    io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: (k) => 1 - Math.pow(1 - k, 3),
    in: (k) => k * k * k,
    sine: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
    back: (k) => {
      const c1 = 1.4,
        c3 = c1 + 1;
      return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
    },
  };
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // keyframes [[t, value], ...] value number or array
  function keys(k, t, fn = ease.io) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 0; i < k.length - 1; i++) {
      const [t0, v0] = k[i],
        [t1, v1] = k[i + 1];
      if (t <= t1) {
        const e = fn((t - t0) / (t1 - t0));
        return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], e)) : lerp(v0, v1, e);
      }
    }
    return k[k.length - 1][1];
  }

  // ---------- textures ----------
  const texCache = {};
  function glowTex(color = "#ffffff") {
    if (texCache["g" + color]) return texCache["g" + color];
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d", { willReadFrequently: true });
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color);
    gr.addColorStop(0.25, color);
    gr.addColorStop(0.6, "rgba(255,255,255,0.12)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return (texCache["g" + color] = t);
  }
  function dotTex() {
    if (texCache.dot) return texCache.dot;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d", { willReadFrequently: true });
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,255,255,0.85)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    return (texCache.dot = t);
  }
  // text sprite: world height h
  function textSprite(text, opt = {}) {
    const size = opt.px || 64,
      weight = opt.weight || 600,
      font = opt.font || "Montserrat";
    const c = document.createElement("canvas");
    const g = c.getContext("2d", { willReadFrequently: true });
    g.font = `${weight} ${size}px ${font}, Inter, sans-serif`;
    const lines = String(text).split("\n");
    const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + size;
    const h = Math.ceil(size * 1.3 * lines.length + size * 0.4);
    c.width = w;
    c.height = h;
    g.font = `${weight} ${size}px ${font}, Inter, sans-serif`;
    g.textBaseline = "middle";
    g.textAlign = opt.align === "left" ? "left" : "center";
    if (opt.bg) {
      g.fillStyle = opt.bg;
      const r = size * 0.35;
      g.beginPath();
      g.roundRect(2, 2, w - 4, h - 4, r);
      g.fill();
      if (opt.stroke) {
        g.strokeStyle = opt.stroke;
        g.lineWidth = 3;
        g.stroke();
      }
    }
    g.fillStyle = opt.color || "#ffffff";
    lines.forEach((l, i) => g.fillText(l, opt.align === "left" ? size / 2 : w / 2, size * 0.2 + size * 1.3 * (i + 0.5)));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: opt.depthTest ?? false, toneMapped: false });
    const s = new THREE.Sprite(m);
    const hh = opt.h || 0.1;
    s.scale.set((hh * w) / h, hh, 1);
    s.renderOrder = 10;
    return s;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d", { willReadFrequently: true }), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    // big sources: free the 2D canvas once the GPU has its copy (a lost context rebuilds the view)
    if (w * h > 1 << 20)
      t.onUpdate = () => {
        c.width = c.height = 1;
      };
    return t;
  }

  // ---------- view: binds a builder to a 2D canvas ----------
  const IMG = {};
  function preload(src) {
    if (!IMG[src]) {
      const im = new Image();
      const ready = new Promise((r) => {
        im.onload = () => r();
        im.onerror = () => r();
      });
      im.src = src;
      IMG[src] = { im, ready };
      window.__hf = window.__hf || {};
      window.__hf.buildReady = window.__hf.buildReady || {};
      window.__hf.buildReady["img:" + src] = ready;
    }
    return IMG[src];
  }
  // built: an object, or a function returning one (or null while its inputs are not ready)
  // GPU memory: keep at most two built 3D views alive, dispose the least recently drawn
  const LIVE = [];
  function disposeScene(scene) {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) {
        for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
        m.dispose();
      }
    });
  }
  function view(canvas, b) {
    const ctx = canvas.getContext("2d");
    let last = null;
    const factory = typeof b === "function" ? b : () => b;
    let built = null;
    const self = {
      id: canvas.id,
      free() {
        if (built) disposeScene(built.scene);
        built = null;
        last = null;
      },
      // GPU resources are gone with the context: forget the build, it is made again
      lost() {
        built = null;
        last = null;
      },
      // redraw only if this view is already built; never builds, never reorders LIVE
      drawIfBuilt(t) {
        if (!built || !R || lostCtx() || t === last) return;
        built.update(t);
        try {
          R.setClearColor(0x000000, 0);
          R.render(built.scene, built.camera);
        } catch (e) {
          return;
        }
        if (lostCtx()) return;
        last = t;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(R.domElement, 0, 0);
      },
      draw(t) {
        // make sure a live context exists before building (a rebuild empties LIVE)
        let r = renderer();
        const i = LIVE.indexOf(self);
        if (i !== 0) {
          if (i > 0) LIVE.splice(i, 1);
          LIVE.unshift(self);
          while (LIVE.length > 2) LIVE.pop().free();
        }
        if (!r) return;
        if (!built) {
          built = factory();
          if (!built) return;
          last = null;
        }
        if (t === last) return;
        built.update(t);
        // up to two attempts: a context lost during the draw is recreated once
        for (let k = 0; k < 2; k++) {
          try {
            r.setClearColor(0x000000, 0);
            r.render(built.scene, built.camera);
          } catch (e) {
            console.error("[fx3d] render failed", e);
          }
          if (!lostCtx()) break;
          console.warn("[fx3d] context lost while drawing, retrying");
          dropRenderer();
          r = renderer();
          if (!r) return;
          LIVE.unshift(self);
          built = factory();
          if (!built) return;
          built.update(t);
        }
        if (lostCtx()) return; // keep the previous frame rather than an empty one
        last = t;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(r.domElement, 0, 0);
      },
    };
    return self;
  }
  function stage(fov = 40) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fov, W / H, 0.01, 200);
    return { scene, camera };
  }
  function lights(scene, warm = 0xffd2a0, cool = 0x7fb2ff, amb = 0.35) {
    scene.add(new THREE.AmbientLight(0xffffff, amb));
    const k = new THREE.DirectionalLight(warm, 2.2);
    k.position.set(-4, 5, 6);
    scene.add(k);
    const r = new THREE.DirectionalLight(cool, 1.6);
    r.position.set(5, 2, -6);
    scene.add(r);
  }
  // project a world point to canvas pixels (for HTML labels)
  function project(built, v3) {
    const p = v3.clone().project(built.camera);
    return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z };
  }

  // ---------- world data ----------
  let WORLD = null;
  function world() {
    if (!WORLD && window.__WORLD_TOPO && window.topojson) {
      WORLD = topojson.feature(window.__WORLD_TOPO, window.__WORLD_TOPO.objects.countries);
    }
    return WORLD;
  }
  function drawGeo(g, feature, proj) {
    const polys = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    for (const poly of polys)
      for (const ring of poly) {
        let prev = null;
        ring.forEach(([lo, la], i) => {
          const [x, y] = proj(lo, la);
          // break lines that wrap around the antimeridian
          if (i === 0 || (prev && Math.abs(x - prev) > g.canvas.width / 2)) g.moveTo(x, y);
          else g.lineTo(x, y);
          prev = x;
        });
        g.closePath();
      }
  }
  function latLon(lat, lon, r = 1) {
    const p = (lat * Math.PI) / 180,
      l = (lon * Math.PI) / 180;
    return new THREE.Vector3(r * Math.cos(p) * Math.cos(l), r * Math.sin(p), -r * Math.cos(p) * Math.sin(l));
  }
  const CITIES = {
    yaounde: [3.848, 11.502],
    douala: [4.051, 9.768],
    maurice: [-20.24, 57.49],
    quebec: [46.813, -71.208],
  };
  // a city is a key of CITIES (FX.CITIES.paris = [48.857, 2.352] adds one) or a [lat, lon] pair
  const city = (c) => {
    const ll = Array.isArray(c) ? c : CITIES[c];
    if (!ll) throw new Error("FX: unknown city " + c + " (add it to FX.CITIES or pass [lat, lon])");
    return ll;
  };

  // ---------- GLOBE ----------
  // opt: { pal:{ocean,land,border,hi}, highlight:[ids], cam:[[t,[lat,lon,dist]]], arcs:[{from,to,t0,t1,color}], pins:[{city,t,label}] }
  function globe(opt) {
    const { scene, camera } = stage(32);
    const pal = Object.assign({ ocean: "#0b1a30", land: "#2c4466", border: "#4f6d96", hi: "#e8a951", grid: "rgba(255,255,255,0.05)" }, opt.pal || {});
    const wf = world();
    const tex = canvasTex(4096, 2048, (g, w, h) => {
      g.fillStyle = pal.ocean;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = pal.grid;
      g.lineWidth = 2;
      for (let lo = -180; lo <= 180; lo += 15) {
        g.beginPath();
        g.moveTo(((lo + 180) / 360) * w, 0);
        g.lineTo(((lo + 180) / 360) * w, h);
        g.stroke();
      }
      for (let la = -75; la <= 75; la += 15) {
        g.beginPath();
        g.moveTo(0, ((90 - la) / 180) * h);
        g.lineTo(w, ((90 - la) / 180) * h);
        g.stroke();
      }
      const proj = (lo, la) => [((lo + 180) / 360) * w, ((90 - la) / 180) * h];
      if (wf)
        for (const f of wf.features) {
          const hi = (opt.highlight || []).includes(f.id);
          g.beginPath();
          drawGeo(g, f, proj);
          g.fillStyle = hi ? pal.hi : pal.land;
          g.fill("evenodd");
          g.strokeStyle = hi ? "rgba(255,240,210,0.9)" : pal.border;
          g.lineWidth = hi ? 3 : 1.4;
          g.stroke();
        }
    });
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1, 160, 120),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0 }),
    );
    scene.add(earth);
    // thin atmosphere rim (fresnel)
    const atm = new THREE.Mesh(
      new THREE.SphereGeometry(1.025, 96, 72),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { c: { value: new THREE.Color(opt.rim || "#7fb2ff") } },
        vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
        fragmentShader: "uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(c, clamp(f*0.55,0.0,0.6)); }",
      }),
    );
    scene.add(atm);
    lights(scene, 0xfff0dc, 0x9cc4ff, 0.55);

    const arcs = (opt.arcs || []).map((a) => {
      const A = latLon(...city(a.from)),
        B = latLon(...city(a.to));
      const ang = A.angleTo(B);
      const hgt = a.h ?? Math.min(0.35, 0.08 + ang * 0.18);
      const pts = [];
      for (let i = 0; i <= 160; i++) {
        const s = i / 160;
        const v = new THREE.Vector3().copy(A).lerp(B, s).normalize();
        // proper slerp
        const sinA = Math.sin(ang);
        if (sinA > 1e-4) v.copy(A).multiplyScalar(Math.sin((1 - s) * ang) / sinA).add(B.clone().multiplyScalar(Math.sin(s * ang) / sinA));
        v.multiplyScalar(1.002 + hgt * Math.sin(Math.PI * s));
        pts.push(v);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 240, a.w || 0.0042, 8, false);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: a.color || "#ffd28a", transparent: true, opacity: 0.95 }));
      scene.add(mesh);
      const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("#fff3d6"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      head.scale.set(0.06, 0.06, 1);
      scene.add(head);
      return { a, mesh, geo, curve, head, total: geo.index.count };
    });
    const pins = (opt.pins || []).map((p) => {
      const pos = latLon(...city(p.city), 1.003);
      const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(p.color || "#ffe2b0"), transparent: true, depthWrite: false }));
      dot.position.copy(pos);
      scene.add(dot);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1, 64),
        new THREE.MeshBasicMaterial({ color: p.color || "#ffe2b0", transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.position.copy(pos);
      ring.lookAt(pos.clone().multiplyScalar(2));
      scene.add(ring);
      let label = null;
      if (p.label) {
        label = textSprite(p.label, { px: 72, h: p.lh || 0.05, color: "#ffffff", bg: "rgba(8,14,26,0.72)" });
        label.center.set(0, 0.5);
        label.position.copy(latLon(...city(p.city), 1.02));
        scene.add(label);
      }
      return { p, dot, ring, label, pos };
    });

    return {
      scene,
      camera,
      pins,
      update(t) {
        const [la, lo, d] = keys(opt.cam, t, ease.io);
        const off = opt.camOffset || [0, 0];
        camera.position.copy(latLon(la, lo, d));
        const tgt = latLon(la + off[0], lo + off[1], Math.max(0, 1 - (d - 1) * 0)).multiplyScalar(opt.lookIn ?? 0.0);
        camera.up.set(0, 1, 0);
        camera.lookAt(tgt);
        // pins scale with distance so they read the same size
        const s = (d - 1) * 0.045 + 0.004;
        for (const P of pins) {
          const k = ease.back(seg(t, P.p.t, P.p.t + 0.6));
          P.dot.scale.set(s * k, s * k, 1);
          const ph = ((t - P.p.t) % 1.6) / 1.6;
          const rk = t < P.p.t ? 0 : ph;
          const rs = s * (0.6 + rk * 2.2);
          P.ring.scale.set(rs, rs, rs);
          P.ring.material.opacity = t < P.p.t ? 0 : (1 - rk) * 0.8;
          if (P.label) {
            const lk = ease.out(seg(t, P.p.t + 0.25, P.p.t + 0.85));
            P.label.material.opacity = lk;
            const lh = (P.p.lh || 0.05) * ((d - 1) / (opt.labelRef || 1.4));
            P.label.scale.set((P.label.scale.x / P.label.scale.y) * lh, lh, 1);
            P.label.position.copy(P.pos.clone().multiplyScalar(1 + lh * 0.25)).add(new THREE.Vector3(0, 0, 0));
            P.label.center.set(-0.12, 0.5);
          }
        }
        for (const A of arcs) {
          const k = ease.io(seg(t, A.a.t0, A.a.t1));
          const n = Math.floor((A.total * k) / 48) * 48;
          A.geo.setDrawRange(0, n);
          A.mesh.visible = n > 0;
          const pt = A.curve.getPoint(clamp(k, 0, 1));
          A.head.position.copy(pt);
          const hs = (k > 0 && k < 1 ? 1 : 0) * ((d - 1) * 0.06 + 0.01);
          A.head.scale.set(hs, hs, 1);
        }
        earth.rotation.y = 0;
      },
    };
  }

  // ---------- flat 3D map (regional) ----------
  // opt: {bbox:[lonMin,latMin,lonMax,latMax], pal, highlight, cities:[{city,label,t}], route:{from,to,t0,t1}, cam:[[t,[x,y,z,tx,ty,tz]]]}
  function regionMap(opt) {
    const { scene, camera } = stage(35);
    const [x0, y0, x1, y1] = opt.bbox;
    const aspect = (x1 - x0) / (y1 - y0);
    const PW = 4 * aspect,
      PH = 4;
    const pal = Object.assign({ sea: "#11202e", land: "#3a2c20", border: "#8a6a48", hi: "#c98b3e" }, opt.pal || {});
    const wf = world();
    const TW = 3072,
      TH = Math.round(3072 / aspect);
    const toPx = (lo, la) => [((lo - x0) / (x1 - x0)) * TW, ((y1 - la) / (y1 - y0)) * TH];
    const tex = canvasTex(TW, TH, (g, w, h) => {
      g.fillStyle = pal.sea;
      g.fillRect(0, 0, w, h);
      if (wf)
        for (const f of wf.features) {
          const hi = (opt.highlight || []).includes(f.id);
          g.beginPath();
          drawGeo(g, f, toPx);
          g.fillStyle = hi ? pal.hi : pal.land;
          g.fill("evenodd");
          g.strokeStyle = hi ? "rgba(255,236,200,0.95)" : pal.border;
          g.lineWidth = hi ? 6 : 3;
          g.stroke();
        }
      // subtle relief noise
      const r = rng(7);
      g.globalAlpha = 0.05;
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() > 0.5 ? "#ffffff" : "#000000";
        g.fillRect(r() * w, r() * h, 3, 3);
      }
      g.globalAlpha = 1;
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    plane.rotation.x = -Math.PI / 2;
    scene.add(plane);
    lights(scene, 0xffd9a8, 0x8fb8ff, 0.7);
    const toW = (lo, la) => new THREE.Vector3(((lo - x0) / (x1 - x0) - 0.5) * PW, 0.002, -((la - y0) / (y1 - y0) - 0.5) * PH);
    const cities = (opt.cities || []).map((c) => {
      const pos = toW(city(c.city)[1], city(c.city)[0]);
      const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("#fff0d0"), transparent: true, depthWrite: false }));
      dot.position.copy(pos).add(new THREE.Vector3(0, 0.02, 0));
      scene.add(dot);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: "#ffe2b0", transparent: true, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(pos).add(new THREE.Vector3(0, 0.004, 0));
      scene.add(ring);
      const label = textSprite(c.label, { px: 80, h: 0.11, bg: "rgba(10,10,12,0.7)" });
      label.center.set(c.side === "left" ? 1.08 : -0.08, 0.5);
      label.position.copy(pos).add(new THREE.Vector3(0, 0.05, 0));
      scene.add(label);
      return { c, dot, ring, label, pos };
    });
    let route = null;
    if (opt.route) {
      const A = toW(city(opt.route.from)[1], city(opt.route.from)[0]);
      const B = toW(city(opt.route.to)[1], city(opt.route.to)[0]);
      const mid = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, A.distanceTo(B) * 0.35, 0));
      const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
      const geo = new THREE.TubeGeometry(curve, 160, 0.008, 8, false);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#ffd28a" }));
      scene.add(mesh);
      const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("#fff3d6"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene.add(head);
      route = { geo, mesh, curve, head, total: geo.index.count };
    }
    return {
      scene,
      camera,
      update(t) {
        const c = keys(opt.cam, t, ease.sine);
        camera.position.set(c[0], c[1], c[2]);
        camera.lookAt(c[3], c[4], c[5]);
        for (const C of cities) {
          const k = ease.back(seg(t, C.c.t, C.c.t + 0.5));
          C.dot.scale.set(0.09 * k, 0.09 * k, 1);
          const ph = t < C.c.t ? 0 : ((t - C.c.t) % 1.5) / 1.5;
          const rs = 0.03 + ph * 0.14;
          C.ring.scale.set(rs, rs, rs);
          C.ring.material.opacity = t < C.c.t ? 0 : (1 - ph) * 0.8;
          C.label.material.opacity = ease.out(seg(t, C.c.t + 0.2, C.c.t + 0.8));
        }
        if (route) {
          const k = ease.io(seg(t, opt.route.t0, opt.route.t1));
          route.geo.setDrawRange(0, Math.floor((route.total * k) / 48) * 48);
          route.head.position.copy(route.curve.getPoint(k));
          const hs = k > 0 && k < 1 ? 0.14 : 0;
          route.head.scale.set(hs, hs, 1);
        }
      },
    };
  }

  // ---------- reusable: a node with glow + label ----------
  function makeNode(scene, o) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      o.box ? new THREE.BoxGeometry(o.box[0], o.box[1], o.box[2]) : new THREE.SphereGeometry(o.r || 0.12, 32, 24),
      new THREE.MeshStandardMaterial({ color: o.color || "#4c8df6", emissive: o.emissive || o.color || "#4c8df6", emissiveIntensity: o.ei ?? 0.35, roughness: 0.45, metalness: 0.1, transparent: true }),
    );
    g.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(o.glow || o.color || "#4c8df6"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o.haloOp ?? 0.55 }));
    const hs = (o.r || 0.12) * (o.haloScale || 5);
    halo.scale.set(hs, hs, 1);
    g.add(halo);
    let label = null;
    if (o.label) {
      label = textSprite(o.label, { px: 64, h: o.lh || 0.13, color: "#ffffff", bg: o.lbg ?? "rgba(6,12,24,0.72)", font: "Montserrat" });
      label.position.set(0, -(o.r || 0.12) - (o.lh || 0.13) * 0.8 - (o.box ? o.box[1] / 2 : 0), 0);
      if (o.labelAbove) label.position.y = (o.r || 0.12) + (o.lh || 0.13) * 0.9 + (o.box ? o.box[1] / 2 : 0);
      g.add(label);
    }
    g.position.set(...(o.pos || [0, 0, 0]));
    scene.add(g);
    return { g, core, halo, label, o };
  }
  function setNode(n, k) {
    // k: 0..1 appearance
    const s = Math.max(0.0001, ease.back(clamp(k)));
    n.g.scale.set(s, s, s);
    n.core.material.opacity = clamp(k * 1.5);
    n.halo.material.opacity = (n.o.haloOp ?? 0.55) * clamp(k);
    if (n.label) n.label.material.opacity = clamp((k - 0.4) / 0.6);
  }
  function makeEdge(scene, a, b, color = "#7fb2ff", op = 0.5, bend = 0) {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b);
    const M = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, bend, 0));
    const curve = new THREE.QuadraticBezierCurve3(A, M, B);
    const pts = curve.getPoints(64);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }));
    scene.add(line);
    return { line, geo, curve, op, n: pts.length };
  }
  function setEdge(e, k) {
    const n = Math.floor(e.n * clamp(k));
    e.geo.setDrawRange(0, n);
    e.line.visible = n > 1;
  }
  function pulse(scene, color = "#ffffff", size = 0.12) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(size, size, 1);
    scene.add(s);
    return s;
  }
  function bgPlane(scene, top, bottom, z = -12, size = 60) {
    const tex = canvasTex(16, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, top);
      gr.addColorStop(1, bottom);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.8, size), new THREE.MeshBasicMaterial({ map: tex, depthWrite: false }));
    m.position.z = z;
    scene.add(m);
    return m;
  }
  // a grid floor that reads as a credible engineering space
  function floorGrid(scene, color = "#4c8df6", op = 0.18, y = -1.2) {
    const g = new THREE.GridHelper(40, 80, color, color);
    g.material.transparent = true;
    g.material.opacity = op;
    g.position.y = y;
    scene.add(g);
    return g;
  }
  // rounded "screen panel" built from a canvas drawing
  function panel(scene, w, h, draw, o = {}) {
    const tex = canvasTex(Math.round(w * 600), Math.round(h * 600), draw);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: o.depthWrite ?? true, toneMapped: false }),
    );
    m.position.set(...(o.pos || [0, 0, 0]));
    scene.add(m);
    return m;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
  }

  // soft, dimmed photographic backdrop from a still (src must be FX.preload-ed)
  function backdrop(scene, src, o = {}) {
    const im = IMG[src] && IMG[src].im;
    const tex = canvasTex(o.res || 240, Math.round((o.res || 240) * 9 / 16), (g, w, h) => {
      if (im && im.naturalWidth) g.drawImage(im, 0, 0, w, h);
      g.fillStyle = o.dim || 'rgba(0,0,0,0.55)';
      g.fillRect(0, 0, w, h);
    });
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const z = o.z ?? -8, size = o.h ?? 12;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 16 / 9, size), new THREE.MeshBasicMaterial({ map: tex, depthWrite: false, toneMapped: false }));
    m.position.set(o.x || 0, o.y || 0, z);
    scene.add(m);
    return m;
  }
  const ready = (src) => !!(IMG[src] && IMG[src].im.complete && IMG[src].im.naturalWidth);

  // ---------- particles converging to text (final reveal) ----------
  function particleText(opt) {
    const { scene, camera } = stage(35);
    camera.position.set(0, 0, 9);
    camera.lookAt(0, 0, 0);
    // sample the word
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 400;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff";
    g.font = `800 ${opt.px || 250}px Montserrat, Inter, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (opt.letterSpacing) g.letterSpacing = opt.letterSpacing;
    g.fillText(opt.text, 800, 205);
    const data = g.getImageData(0, 0, 1600, 400).data;
    const targets = [];
    const step = opt.step || 5;
    for (let y = 0; y < 400; y += step)
      for (let x = 0; x < 1600; x += step) if (data[(y * 1600 + x) * 4 + 3] > 128) targets.push([((x - 800) / 1600) * (opt.width || 8.6), ((205 - y) / 1600) * (opt.width || 8.6) + (opt.y || 0), 0]);
    const r = rng(42);
    const N = targets.length + (opt.extra || 2600);
    const pos = new Float32Array(N * 3),
      col = new Float32Array(N * 3);
    const start = [],
      end = [],
      delay = [],
      swirl = [];
    const cA = new THREE.Color(opt.colorA || "#7fb2ff"),
      cB = new THREE.Color(opt.colorB || "#e9c46a");
    for (let i = 0; i < N; i++) {
      const th = r() * Math.PI * 2,
        ph = Math.acos(2 * r() - 1),
        rad = 6 + r() * 9;
      start.push([rad * Math.sin(ph) * Math.cos(th) * 1.6, rad * Math.sin(ph) * Math.sin(th) * 0.9, rad * Math.cos(ph) - 4]);
      if (i < targets.length) end.push(targets[i]);
      else {
        const a = r() * Math.PI * 2,
          rr2 = 3.2 + r() * 7;
        end.push([Math.cos(a) * rr2 * 1.5, Math.sin(a) * rr2 * 0.75, -2 - r() * 6]);
      }
      delay.push(r() * 0.35);
      swirl.push(r() * Math.PI * 2);
      const cc = i < targets.length ? cA.clone().lerp(new THREE.Color("#ffffff"), r() * 0.35) : cA.clone().lerp(cB, r() * 0.25).multiplyScalar(0.55);
      col.set([cc.r, cc.g, cc.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: opt.size || 0.05, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    const nT = targets.length;
    return {
      scene,
      camera,
      update(t) {
        // opt.t0 start converge, opt.t1 fully formed, opt.fade (start,end) global fade
        const span = opt.t1 - opt.t0;
        for (let i = 0; i < N; i++) {
          const k = ease.io(clamp((t - opt.t0 - delay[i] * span) / (span * 0.65)));
          const s = start[i],
            e = end[i];
          const sw = (1 - k) * 1.2;
          const a = swirl[i] + t * 0.25;
          const breathe = i < nT ? Math.sin(t * 1.3 + swirl[i]) * 0.006 * k : Math.sin(t * 0.4 + swirl[i]) * 0.15;
          pos[i * 3] = lerp(s[0], e[0], k) + Math.cos(a) * sw + (i < nT ? 0 : breathe);
          pos[i * 3 + 1] = lerp(s[1], e[1], k) + Math.sin(a) * sw + breathe;
          pos[i * 3 + 2] = lerp(s[2], e[2], k);
        }
        geo.attributes.position.needsUpdate = true;
        const f = opt.fade ? 1 - seg(t, opt.fade[0], opt.fade[1]) : 1;
        mat.opacity = f * clamp((t - opt.t0 + 0.6) / 0.8);
        camera.position.z = 9 - 0.6 * ease.sine(seg(t, opt.t0, opt.t1 + 6));
      },
    };
  }

  // ---------- particles converging to a screen layout (logo + name) ----------
  // opt.paint(g) draws the final layout on a 1920x1080 canvas, exactly as the HTML shows it;
  // opt.keep(r,g,b,a,x,y) selects the pixels to sample. Each particle takes its pixel's colour.
  // The camera ends at z = zEnd and holds there, so every particle lands on its screen pixel.
  function particleLayout(opt) {
    const { scene, camera } = stage(35);
    const zEnd = opt.zEnd || 9,
      zStart = opt.zStart || 9.8;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true });
    opt.paint(g);
    const data = g.getImageData(0, 0, W, H).data;
    const upp = (2 * zEnd * Math.tan((35 * Math.PI) / 360)) / H; // world units per pixel at z = 0
    const targets = [],
      tcol = [];
    const step = opt.step || 4;
    for (let y = 0; y < H; y += step)
      for (let x = 0; x < W; x += step) {
        const o = (y * W + x) * 4;
        if (opt.keep(data[o], data[o + 1], data[o + 2], data[o + 3], x, y)) {
          targets.push([(x - W / 2) * upp, (H / 2 - y) * upp, 0]);
          tcol.push([data[o] / 255, data[o + 1] / 255, data[o + 2] / 255]);
        }
      }
    const r = rng(42);
    const N = targets.length + (opt.extra || 2600);
    const pos = new Float32Array(N * 3),
      col = new Float32Array(N * 3);
    const start = [],
      end = [],
      delay = [],
      swirl = [];
    const cA = new THREE.Color(opt.colorA || "#7fb2ff"),
      cB = new THREE.Color(opt.colorB || "#e9c46a"),
      white = new THREE.Color("#ffffff");
    for (let i = 0; i < N; i++) {
      const th = r() * Math.PI * 2,
        ph = Math.acos(2 * r() - 1),
        rad = 6 + r() * 9;
      start.push([rad * Math.sin(ph) * Math.cos(th) * 1.6, rad * Math.sin(ph) * Math.sin(th) * 0.9, rad * Math.cos(ph) - 4]);
      delay.push(r() * 0.35);
      swirl.push(r() * Math.PI * 2);
      let cc;
      if (i < targets.length) {
        end.push(targets[i]);
        cc = new THREE.Color().setRGB(tcol[i][0], tcol[i][1], tcol[i][2], THREE.SRGBColorSpace).lerp(white, r() * 0.25);
      } else {
        const a = r() * Math.PI * 2,
          rr2 = 3.2 + r() * 7;
        end.push([Math.cos(a) * rr2 * 1.5, Math.sin(a) * rr2 * 0.75, -2 - r() * 6]);
        cc = cA.clone().lerp(cB, r() * 0.25).multiplyScalar(0.55);
      }
      col.set([cc.r, cc.g, cc.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: opt.size || 0.045, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
    scene.add(new THREE.Points(geo, mat));
    const nT = targets.length;
    return {
      scene,
      camera,
      update(t) {
        const span = opt.t1 - opt.t0;
        for (let i = 0; i < N; i++) {
          const k = ease.io(clamp((t - opt.t0 - delay[i] * span) / (span * 0.65)));
          const s = start[i],
            e = end[i];
          const sw = (1 - k) * 1.2;
          const a = swirl[i] + t * 0.25;
          const breathe = i < nT ? Math.sin(t * 1.3 + swirl[i]) * 0.004 * k : Math.sin(t * 0.4 + swirl[i]) * 0.15;
          pos[i * 3] = lerp(s[0], e[0], k) + Math.cos(a) * sw + (i < nT ? 0 : breathe);
          pos[i * 3 + 1] = lerp(s[1], e[1], k) + Math.sin(a) * sw + breathe;
          pos[i * 3 + 2] = lerp(s[2], e[2], k);
        }
        geo.attributes.position.needsUpdate = true;
        const f = opt.fade ? 1 - seg(t, opt.fade[0], opt.fade[1]) : 1;
        mat.opacity = f * clamp((t - opt.t0 + 0.6) / 0.8);
        camera.position.set(0, 0, lerp(zStart, zEnd, ease.sine(seg(t, opt.t0 - 1.5, opt.t1))));
        camera.lookAt(0, 0, 0);
      },
    };
  }

  window.FX = { W, H, renderer, particleLayout, view, preload, backdrop, ready, stage, lights, project, clamp, lerp, seg, ease, rng, keys, glowTex, dotTex, textSprite, canvasTex, panel, rr, globe, regionMap, makeNode, setNode, makeEdge, setEdge, pulse, bgPlane, floorGrid, particleText, latLon, CITIES };
})();
