/* doc.js — GSAP helpers shared by every scene. All tweens are placed at absolute seconds. */
(function () {
  if (window.DOC) return;
  const q = (root, sel) => root.querySelector(sel);

  // A generated shot: <div class="shotwrap" id="X-w"><video id="X" class="clip" ...></div>
  // fades the video in/out (opacity on the clip) and pushes the untimed wrapper.
  function shot(tl, root, id, start, dur, o = {}) {
    const v = q(root, "#" + id),
      w = q(root, "#" + id + "-w");
    const fi = o.fadeIn ?? 0.5,
      fo = o.fadeOut ?? 0;
    if (fi > 0) tl.fromTo(v, { opacity: 0 }, { opacity: 1, duration: fi, ease: "none" }, start);
    else tl.set(v, { opacity: 1 }, start);
    if (fo > 0) tl.to(v, { opacity: 0, duration: fo, ease: "none" }, start + dur - fo);
    const s0 = o.scale?.[0] ?? 1.0,
      s1 = o.scale?.[1] ?? 1.06;
    const x0 = o.x?.[0] ?? 0,
      x1 = o.x?.[1] ?? 0;
    const y0 = o.y?.[0] ?? 0,
      y1 = o.y?.[1] ?? 0;
    tl.fromTo(w, { scale: s0, xPercent: x0, yPercent: y0 }, { scale: s1, xPercent: x1, yPercent: y1, duration: dur, ease: "sine.inOut" }, start);
  }

  // Information block: .info with .info-bar and .reveal children
  function info(tl, root, sel, start, hold) {
    const el = q(root, sel);
    const bar = el.querySelector(".info-bar");
    const lines = el.querySelectorAll(".reveal");
    tl.fromTo(el, { opacity: 1 }, { opacity: 1, duration: 0.01 }, start);
    tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, start);
    lines.forEach((l, i) => {
      const at = l.dataset.at ? +l.dataset.at : start + 0.12 * i;
      tl.fromTo(l, { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.6, ease: "power3.out" }, at);
    });
    if (hold) {
      tl.to(lines, { opacity: 0, duration: 0.4, ease: "power2.in", stagger: 0.04 }, start + hold);
      tl.to(bar, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.4, ease: "power2.in" }, start + hold + 0.1);
    }
  }

  function act(tl, root, sel, start, hold = 3.2) {
    const el = q(root, sel);
    const num = el.querySelector(".act-num"),
      title = el.querySelector(".act-title"),
      rule = el.querySelector(".act-rule");
    tl.fromTo(num, { opacity: 0, letterSpacing: "0.6em" }, { opacity: 1, letterSpacing: "0.32em", duration: 0.9, ease: "power3.out" }, start);
    tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.out" }, start + 0.15);
    tl.fromTo(title, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, start + 0.25);
    tl.to([num, title], { opacity: 0, duration: 0.5, ease: "power2.in" }, start + hold);
    tl.to(rule, { scaleX: 0, duration: 0.5, ease: "power2.in" }, start + hold);
  }

  // fade an element in (and optionally out)
  function show(tl, root, sel, start, o = {}) {
    const el = typeof sel === "string" ? q(root, sel) : sel;
    tl.fromTo(el, { opacity: 0, y: o.y ?? 20 }, { opacity: 1, y: 0, duration: o.d ?? 0.6, ease: "power3.out" }, start);
    if (o.out) tl.to(el, { opacity: 0, duration: 0.4, ease: "power2.in" }, o.out);
  }

  // count a number into an element
  function count(tl, root, sel, from, to, start, dur, fmt = (v) => Math.round(v).toString()) {
    const el = q(root, sel);
    const p = { v: from };
    el.textContent = fmt(from);
    tl.fromTo(p, { v: from }, { v: to, duration: dur, ease: "power2.out", onUpdate: () => (el.textContent = fmt(p.v)) }, start);
  }

  // drive a 3D view (FX.view) over [start, start+dur) on scene-local time.
  // GSAP also fires onUpdate when a seek jumps over the tween (to its start or end values);
  // drawing then would build GPU-heavy scenes that are not on screen and exhaust WebGL memory,
  // so the view is drawn only while the scene playhead is inside the window.
  function drive(tl, view, start, dur) {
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
          // a seek outside the window clamps the tween to an edge (t = 0 or t = dur), which is
          // also where a scene that is not playing sits: on an edge, only redraw a view that
          // already exists, never build one
          if (p.t > eps && p.t < dur - eps) view.draw(p.t);
          else view.drawIfBuilt(p.t);
        },
      },
      start,
    );
  }

  const frNum = (v) => Math.round(v).toLocaleString("fr-FR").replace(/ | /g, " ");

  window.DOC = { shot, info, act, show, count, drive, frNum };
})();
