// Génère compositions/*.html et index.html à partir de plan.mjs. À relancer seulement si le plan change.
import { writeFileSync, readFileSync, readdirSync, unlinkSync } from "node:fs";
import { SHOTS, TOTAL, T, VOICE, FPS } from "./plan.mjs";
import { DEMO, TYPED } from "./demo.mjs";
const D = Object.fromEntries(SHOTS.map((s) => [s.id, s.dur]));
const r = (x) => +x.toFixed(4);

// --- Perspective : place un rectangle w×h sur quatre coins de l'image
function matrix(w, h, [a, b, c, d]) { // TL TR BR BL
  const src = [[0, 0], [w, 0], [w, h], [0, h]], dst = [a, b, c, d], M = [], B = [];
  src.forEach(([x, y], i) => { const [X, Y] = dst[i]; M.push([x, y, 1, 0, 0, 0, -x * X, -y * X], [0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(X, Y); });
  for (let i = 0; i < 8; i++) { let p = i; for (let j = i; j < 8; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; [B[i], B[p]] = [B[p], B[i]];
    for (let j = 0; j < 8; j++) if (j !== i) { const k = M[j][i] / M[i][i]; for (let q = i; q < 8; q++) M[j][q] -= k * M[i][q]; B[j] -= k * B[i]; } }
  const H = B.map((v, i) => v / M[i][i]); const f = (n) => +n.toPrecision(9);
  return `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1].map(f).join(",")})`;
}
const Q = {
  cousin: [[1486.5, 368.3], [1677.3, 355.3], [1635.7, 685.8], [1453.3, 643.5]],
  ecran: [[533.3, 161], [1384.7, 161], [1400.4, 782.8], [518.3, 782.8]],
  cliente: [[870, 721], [1121.5, 721], [1126.2, 887], [870, 889.8]],
  laptop: [[427, 210], [1500, 210], [1517, 936], [410, 936]],
  ministere: [[459, 191], [1456, 193], [1454, 771.5], [461, 771.5]],
};

const scene = (id, css, body, js) => writeFileSync(`compositions/${id}.html`, `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; background: #000; }
${css.trim().split("\n").map((l) => "    " + l.trim()).join("\n")}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
${body.trim()}
  </div>
  <script>
    (() => {
      const tl = gsap.timeline({ paused: true });
${js.trim().split("\n").map((l) => "      " + l).join("\n")}
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`);
const CAM = `.cam { position: absolute; inset: 0; transform-origin: 0 0; }
.cam > img, .cam > video { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }`;
// Caméra : cadre (cx, cy, zoom) en pixels de la plaque
const camTo = ([cx, cy, z]) => `{ x: ${r(960 - cx * z)}, y: ${r(540 - cy * z)}, scale: ${z} }`;
const cam = (id, a, b, t, d, ease = "sine.inOut") => `tl.fromTo("#${id}-cam", ${camTo(a)}, { ...${camTo(b)}, duration: ${r(d)}, ease: "${ease}" }, ${r(t)});`;
const plate = (id, n, inner) => `    <div class="cam" id="${id}-cam" data-layout-allow-overflow><img id="${id}-plaque" src="assets/plates/${n}.png" alt="" />\n${inner}\n    </div>`;
const footage = (id, inner) => `    <div class="cam" id="${id}-cam" data-layout-allow-overflow><video id="${id}-video" class="clip" data-start="0" data-duration="${r(D[id])}" data-track-index="0" src="assets/film/${id}.mp4" muted playsinline></video>\n${inner}\n    </div>`;

// --- Chez le cousin : Turbo Pascal
const PW = 856, PH = 620;
const TPCSS = (p) => `.${p}tp { position: absolute; left: 0; top: 0; width: ${PW}px; height: ${PH}px; transform-origin: 0 0; background: #0a1480; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 29px; line-height: 43px; color: #ffe95c; white-space: pre; overflow: hidden; }
.${p}tp .menu { position: absolute; left: 0; top: 0; width: 100%; height: 44px; background: #c4c4c4; color: #101010; padding-left: 18px; font-size: 26px; line-height: 44px; }
.${p}tp .menu i { font-style: normal; padding: 0 9px; display: inline-block; height: 44px; }
.${p}tp .nom { position: absolute; left: 0; top: 48px; width: 100%; text-align: center; color: #fff; font-size: 24px; line-height: 34px; }
.${p}tp .code { position: absolute; left: 22px; top: 88px; }
.${p}tp b { color: #fff; font-weight: 700; } .${p}tp u { color: #7fe3ff; text-decoration: none; }
.${p}tp .sortie { position: absolute; inset: 0; background: #060606; color: #d6d6d6; padding: 56px 46px; font-size: 44px; line-height: 92px; }
.${p}tp .reste { color: #fff; font-weight: 700; }
.${p}tp .verre { position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,240,210,.10), rgba(255,240,210,0) 34%), radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(0,0,0,.34)); }`;
const codeHead = `<b>program</b> Inventaire;
<b>var</b>
  stock, sortie: integer;
<b>begin</b>
  write(<u>'Cartons en stock : '</u>);
  readln(stock);
  write(<u>'Cartons sortis   : '</u>);
  readln(sortie);
  writeln(<u>'Il en reste : '</u>, `;
const TP = (p, o = {}) => `      <div class="${p}tp" id="${p}ecran"${p === "ec-" ? "" : " data-layout-ignore"} style="transform:${o.m}">
        <div class="menu"> File  Edit <i id="${p}run">Run</i> Compile  Debug</div><div class="nom">INVENTAIRE.PAS</div>
        <div class="code" id="${p}code"${o.noCode ? ' style="display:none"' : ""}>${codeHead}${o.typed ?? TYPED}
  readln;
<b>end</b>.</div>${o.out ?? ""}
        <div class="verre"></div>
      </div>`;
{ // gros plan sur l'écran
  const p = "ec-";
  scene("ecran", CAM + "\n" + TPCSS(p) + `
#ec-curseur { color: #fff; } .ec-tp .saisie { color: #ffd34d; } .ec-tp .cur { display: inline-block; width: 24px; height: 8px; background: #fff; vertical-align: -4px; }`,
    plate("ecran", "ecran", TP(p, { m: matrix(PW, PH, Q.ecran),
      typed: [...TYPED].map((c, i) => `<span id="ec-c${i}" class="frappe">${c}</span>`).join(""),
      out: `
        <div class="sortie" id="ec-sortie"><div>Cartons en stock : <span class="saisie"><span id="ec-a0">4</span><span id="ec-a1">0</span></span><span class="cur" id="ec-cur1"></span></div><div id="ec-l2">Cartons sortis   : <span class="saisie"><span id="ec-b0">1</span><span id="ec-b1">5</span></span><span class="cur" id="ec-cur2"></span></div><div class="reste" id="ec-l3">Il en reste : <span id="ec-25">25</span></div></div>` })),
    `const D = ${JSON.stringify({ ...DEMO, keys: undefined, typed: DEMO.typed.map((k) => k.t) })};
const show = (s, t) => tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.001 }, t);
const hide = (s, t) => tl.fromTo(s, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, t);
D.typed.forEach((t, i) => show("#ec-c" + i, t));
tl.fromTo("#ec-run", { backgroundColor: "rgba(20,140,60,0)" }, { backgroundColor: "rgba(20,140,60,1)", duration: 0.05 }, D.run - 0.35);
show("#ec-sortie", D.run); hide("#ec-code", D.run);
for (const [c, t] of [["#ec-cur1", D.a], ["#ec-cur2", D.b]]) tl.set(c, { x: "-1.2em" }, 0).set(c, { x: "-0.6em" }, t[0]).set(c, { x: 0 }, t[1]);
show("#ec-a0", D.a[0]); show("#ec-a1", D.a[1]); hide("#ec-cur1", D.aEnter);
show("#ec-l2", D.aEnter + 0.04); show("#ec-b0", D.b[0]); show("#ec-b1", D.b[1]); hide("#ec-cur2", D.bEnter);
show("#ec-l3", D.result);
tl.fromTo("#ec-25", { color: "#ffffff" }, { color: "#E8A951", duration: 0.5, ease: "power2.out" }, D.result + 0.5);
${cam("ecran", [960, 486, 1.22], [960, 478, 1.36], 0, DEMO.run)}
tl.fromTo("#ecran-cam", ${camTo([960, 478, 1.36])}, { ...${camTo([905, 408, 1.62])}, duration: 5.4, ease: "sine.inOut", immediateRender: false }, ${r(DEMO.run + 0.15)});`);
}
const outFinal = `
        <div class="sortie"><div>Cartons en stock : 40</div><div>Cartons sortis   : 15</div><div class="reste">Il en reste : <span style="color:#E8A951">25</span></div></div>`;
scene("cousin-a", CAM + "\n" + TPCSS("ca-"), footage("cousin-a", TP("ca-", { m: matrix(PW, PH, Q.cousin), typed: " " })), cam("cousin-a", [960, 540, 1.001], [990, 530, 1.05], 0, D["cousin-a"]));
scene("cousin-b", CAM + "\n" + TPCSS("cb-"), footage("cousin-b", TP("cb-", { m: matrix(PW, PH, Q.cousin), out: outFinal, noCode: 1 })), cam("cousin-b", [1010, 520, 1.08], [1030, 515, 1.12], 0, D["cousin-b"]));

// --- MATRIIX sur le laptop
const MW = 1080, MH = 728;
const MXCSS = (p) => `.${p}mx { position: absolute; left: 0; top: 0; width: ${MW}px; height: ${MH}px; transform-origin: 0 0; background: #eef1f5; font-family: Inter, sans-serif; color: #1c2736; font-size: 28px; overflow: hidden; }
.${p}mx .barre { position: absolute; left: 0; top: 0; right: 0; height: 58px; background: #1f5fa8; color: #fff; font-weight: 700; line-height: 58px; padding-left: 24px; font-size: 28px; }
.${p}mx .cote { position: absolute; left: 0; top: 58px; bottom: 0; width: 212px; background: #dbe2eb; padding-top: 18px; }
.${p}mx .cote div { height: 62px; line-height: 62px; padding-left: 24px; }
.${p}mx .cote .on { background: #fff; font-weight: 700; color: #1f5fa8; }
.${p}mx .page { position: absolute; left: 212px; top: 58px; right: 0; bottom: 0; background: #fff; padding: 20px 32px; }
.${p}mx h3 { font-size: 34px; font-weight: 700; margin-bottom: 12px; }
.${p}mx .rang { display: grid; grid-template-columns: 1fr 138px 138px 138px; height: 56px; line-height: 56px; border-bottom: 2px solid #e3e8ee; padding: 0 14px; }
.${p}mx .rang span + span { text-align: right; } .${p}mx .tete { color: #52616f; font-weight: 700; font-size: 26px; border-bottom-color: #aeb9c6; }
.${p}mx .reste { font-weight: 700; }
.${p}mx .cout { margin-top: 20px; } .${p}mx .cout .lig { display: flex; justify-content: space-between; height: 46px; line-height: 46px; padding: 0 14px; }
.${p}mx .cout .tot { font-weight: 700; background: #eef3fa; height: 54px; line-height: 54px; }
.${p}mx .note { position: absolute; right: 32px; bottom: 10px; font-size: 26px; color: #52616f; }
.${p}mx .tuile { height: 130px; line-height: 130px; margin-top: 18px; padding-left: 36px; font-size: 40px; font-weight: 700; background: #e7eef7; border-left: 10px solid #1f5fa8; }
.${p}mx .sur { position: relative; } .${p}mx .fond { position: absolute; inset: 0; background: #ffe0a6; } .${p}mx .sur > span { position: relative; }
.${p}mx .verre { position: absolute; inset: 0; background: linear-gradient(118deg, rgba(255,255,255,.16), rgba(255,255,255,0) 30%); box-shadow: inset 0 0 60px rgba(40,50,70,.16); }`;
const rows = [["Étiquettes", 500, 180, 320], ["Ruban adhésif", 60, 22, 38], ["Caisses en bois", 24, 9, 15]];
const MX = (p, m, full = true) => `      <div class="${p}mx"${/^c/.test(p) ? " data-layout-ignore" : ""} style="transform:${m}">
        <div class="barre">MATRIIX</div>
        <div class="cote"><div>Saisie</div><div>Stock</div><div>Fabrication</div><div class="${full ? "on" : ""}" id="${p}menu">Rapport</div></div>
        <div class="page" id="${p}page"><h3>Rapport de l'atelier</h3>
          <div class="rang tete"><span>Article</span><span>Entrées</span><span>Sorties</span><span>Reste</span></div>
          <div class="rang sur" id="${p}r0"><i class="fond" id="${p}fond"></i><span>Cartons</span><span>40</span><span>15</span><span class="reste">25</span></div>
${rows.map((x, i) => `          <div class="rang" id="${p}r${i + 1}"><span>${x[0]}</span><span>${x[1]}</span><span>${x[2]}</span><span class="reste">${x[3]}</span></div>`).join("\n")}
          <div class="cout" id="${p}cout"><h3>Coût de fabrication</h3><div class="lig"><span>Matières</span><span>96 000 FCFA</span></div><div class="lig"><span>Main-d'œuvre</span><span>42 000 FCFA</span></div><div class="lig tot sur"><i class="fond" id="${p}fond2"></i><span>Total</span><span>138 000 FCFA</span></div></div>
          <div class="note">Données d'illustration</div>
        </div>${full ? "" : `
        <div class="page" id="${p}accueil"><h3>Modules installés</h3>${["Saisie", "Stock", "Fabrication"].map((m) => `<div class="tuile">${m}</div>`).join("")}</div>`}
        <div class="verre"></div>
      </div>`;
const lap = matrix(MW, MH, Q.laptop), cli = matrix(MW, MH, Q.cliente);
{ // installation
  const p = "in-", mods = ["Saisie", "Stock", "Fabrication"];
  scene("installe", CAM + "\n" + MXCSS(p) + `
.in-mx .boite { position: absolute; left: 130px; top: 118px; width: 820px; height: 500px; background: #fff; border: 2px solid #b9c4d1; box-shadow: 0 18px 50px rgba(30,45,70,.22); padding: 38px 48px; }
.in-mx .boite h3 { font-size: 42px; margin-bottom: 26px; } .in-mx .mod { display: flex; align-items: center; height: 70px; font-size: 36px; }
.in-mx .case { position: relative; width: 38px; height: 38px; border: 3px solid #8795a6; margin-right: 24px; border-radius: 4px; }
.in-mx .case svg { position: absolute; left: -3px; top: -3px; width: 38px; height: 38px; background: #2a8a55; border-radius: 4px; }
.in-mx .piste { margin-top: 30px; height: 26px; background: #dfe5ec; overflow: hidden; } .in-mx .jauge { height: 100%; background: #1f5fa8; transform-origin: 0 50%; }
.in-mx .fini { position: absolute; left: 48px; bottom: 34px; font-size: 30px; font-weight: 700; color: #1d6b40; }`,
    plate("installe", "laptop", `      <div class="${p}mx" style="transform:${lap}"><div class="barre">Installation de MATRIIX</div>
        <div class="boite"><h3>Modules</h3>${mods.map((m, i) => `<div class="mod"><div class="case"><svg id="in-v${i}" viewBox="0 0 38 38"><path d="M9 20l7 7 13-16" fill="none" stroke="#fff" stroke-width="5"/></svg></div>${m}</div>`).join("")}
          <div class="piste"><div class="jauge" id="in-jauge"></div></div><div class="fini" id="in-fini">Installation terminée</div></div>
        <div class="verre"></div></div>`),
    `[0.7, 2.05, 2.95].forEach((t, i) => tl.fromTo("#in-v" + i, { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.22, ease: "power3.out" }, t));
tl.fromTo("#in-jauge", { scaleX: 0.04 }, { scaleX: 1, duration: 3.6, ease: "none" }, 0.3);
tl.fromTo("#in-fini", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 4.0);
${cam("installe", [962, 560, 1.1], [962, 560, 1.22], 0, D.installe)}`);
}
scene("cliente-a", CAM + "\n" + MXCSS("cl-"), footage("cliente-a", MX("cl-", cli, false)) , `tl.fromTo("#cl-fond, #cl-fond2", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
${cam("cliente-a", [960, 540, 1.001], [985, 580, 1.11], 0, D["cliente-a"])}`);
{
  const p = "ra-", d = D.rapport;
  scene("rapport", CAM + "\n" + MXCSS(p) + `
#ra-souris { position: absolute; left: 0; top: 0; width: 44px; height: 60px; }`,
    plate("rapport", "laptop", MX(p, lap, false) + `\n      <svg id="ra-souris" viewBox="0 0 22 30"><path d="M1 1v22l6-5 4 10 4-2-4-9h8z" fill="#fff" stroke="#111" stroke-width="1.6"/></svg>`),
    `tl.fromTo("#ra-souris", { x: 900, y: 760 }, { x: 492, y: 474, duration: 0.75, ease: "power2.inOut" }, 0.1);
tl.fromTo("#ra-menu", { backgroundColor: "rgba(255,255,255,0)", color: "#1c2736" }, { backgroundColor: "rgba(255,255,255,1)", color: "#1f5fa8", duration: 0.05 }, 0.95);
tl.fromTo("#ra-accueil", { opacity: 1 }, { opacity: 0, duration: 0.001 }, 1.05);
tl.fromTo("#ra-page", { opacity: 0 }, { opacity: 1, duration: 0.001 }, 1.05);
["#ra-r0", "#ra-r1", "#ra-r2", "#ra-r3"].forEach((s, i) => tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.12 }, 1.15 + i * 0.1));
tl.fromTo("#ra-cout", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 1.6);
tl.fromTo("#ra-fond", { scaleX: 0, transformOrigin: "0 50%" }, { scaleX: 1, duration: 0.5, ease: "power3.out" }, 2.05);
tl.fromTo("#ra-fond2", { scaleX: 0, transformOrigin: "0 50%" }, { scaleX: 1, duration: 0.5, ease: "power3.out" }, 3.5);
tl.fromTo("#ra-souris", { opacity: 1 }, { opacity: 0, duration: 0.3 }, 1.9);
${cam("rapport", [962, 572, 1.1], [1010, 560, 1.28], 0, d)}`);
}
scene("cliente-b", CAM + "\n" + MXCSS("cm-"), footage("cliente-b", MX("cm-", cli)), cam("cliente-b", [985, 590, 1.14], [990, 620, 1.22], 0, D["cliente-b"]));
scene("rapport-b", CAM + "\n" + MXCSS("rb-"), plate("rapport-b", "laptop", MX("rb-", lap)), `tl.fromTo("#rb-fond2", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
${cam("rapport-b", [1060, 470, 1.4], [1110, 440, 1.66], 0, D["rapport-b"])}`);

// --- Carnet
const CAR = [["q", "En informatique, on crée quoi ?", 383, 53], ["r1", "Elle sait ce qu'il lui reste en stock.", 541, 49], ["r2", "10 secondes d'attente, devenues 2.", 663, 49]];
const carnet = (n, lines, writeIdx, at, dur, A, B, extra = "") => {
  const id = `carnet-${n}`, p = `k${n}-`;
  scene(id, CAM + `
@font-face { font-family: "Main"; src: local("Segoe Print"), local("SegoePrint"); }
.${p}l { position: absolute; left: 802px; white-space: nowrap; font-family: "Main", cursive; color: #1f356f; mix-blend-mode: multiply; line-height: 1; opacity: .93; }
.${p}trait { position: absolute; left: 796px; top: 552px; width: 800px; height: 26px; overflow: visible; mix-blend-mode: multiply; }`,
    plate(id, "carnet", CAR.slice(0, lines).map(([k, t, y, fs]) => `      <div class="${p}l" id="${p}${k}" style="top:${y - fs}px;font-size:${fs}px">${t}</div>`).join("\n") + (extra ? `\n      <svg class="${p}trait" viewBox="0 0 840 26"><path id="${p}trait" pathLength="1" d="M4 14C150 6 330 20 520 11S760 8 834 14" fill="none" stroke="#c9832b" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 2"/></svg>` : "")),
    `${writeIdx >= 0 ? `tl.fromTo("#${p}${CAR[writeIdx][0]}", { clipPath: "inset(-30% 100% -40% -2%)" }, { clipPath: "inset(-30% -2% -40% -2%)", duration: ${dur}, ease: "none" }, ${at});` : ""}
${extra}${cam(id, A, B, 0, D[id])}`);
};
carnet(1, 1, 0, 0.25, 2.0, [1180, 430, 1.4], [1200, 400, 1.52]);
carnet(2, 2, 1, 0.25, 1.75, [1200, 440, 1.4], [1210, 460, 1.5]);
carnet(3, 3, 2, 0.4, 1.8, [1205, 500, 1.4], [1210, 520, 1.48]);
carnet(4, 3, -1, 0, 0, [1190, 520, 1.3], [1210, 505, 1.46], `tl.fromTo("#k4-trait", { strokeDashoffset: 1.03 }, { strokeDashoffset: 0, autoRound: false, duration: 0.8, ease: "power1.inOut" }, ${r(VOICE.n18c + 4.1 - T["carnet-4"])});\n`);

// --- Ministère : l'attente en temps réel
{
  const b1 = 0.6, b2 = r(VOICE.n12c + 0.1 - T.ministere);
  scene("ministere", CAM + `
.mi-ec { position: absolute; left: 0; top: 0; width: 1000px; height: 580px; transform-origin: 0 0; background: #0f1a2b; color: #fff; font-family: Inter, sans-serif; overflow: hidden; }
.mi-ec .titre { position: absolute; left: 50px; top: 36px; font-family: Montserrat, sans-serif; font-weight: 700; font-size: 36px; }
.mi-ec .lig { position: absolute; left: 50px; width: 900px; } .mi-ec .lig .nom { font-size: 32px; color: #c6d3e4; } .mi-ec .lig .temps { position: absolute; right: 0; top: -10px; font-family: Montserrat, sans-serif; font-weight: 700; font-size: 46px; font-variant-numeric: tabular-nums; }
.mi-ec .piste { margin-top: 16px; height: 34px; background: #223149; overflow: hidden; } .mi-ec .jauge { height: 100%; transform-origin: 0 50%; }
.mi-ec .res { position: absolute; top: 400px; } .mi-ec .res b { display: block; font-family: Montserrat, sans-serif; font-weight: 900; font-size: 92px; line-height: 1; } .mi-ec .res span { font-size: 28px; color: #c6d3e4; display: block; margin-top: 8px; }`,
    plate("ministere", "ministere", `      <div class="mi-ec" style="transform:${matrix(1000, 580, Q.ministere)}">
        <div class="titre">Suivi financier : une opération</div>
        <div class="lig" style="top:122px"><span class="nom">Avant</span><span class="temps" id="mi-t1">0,0 s</span><div class="piste"><div class="jauge" id="mi-j1" style="background:#9aa9bd"></div></div></div>
        <div class="lig" id="mi-l2" style="top:254px"><span class="nom">Après son intervention</span><span class="temps" id="mi-t2">0,0 s</span><div class="piste" style="width:20%"><div class="jauge" id="mi-j2" style="background:#5B8FD9"></div></div></div>
        <div class="res" id="mi-r1" style="left:50px"><b>−80 %</b><span>de temps d'exécution</span></div>
        <div class="res" id="mi-r2" style="left:520px"><b>−10 %</b><span>de bugs en production</span></div>
      </div>`),
    `const fmt = (v) => v.toFixed(1).replace(".", ",") + " s";
const c1 = { v: 0 }, c2 = { v: 0 };
tl.fromTo("#mi-j1", { scaleX: 0 }, { scaleX: 1, duration: 10, ease: "none" }, ${b1});
tl.fromTo(c1, { v: 0 }, { v: 10, duration: 10, ease: "none", onUpdate: () => { document.querySelector("#mi-t1").textContent = fmt(c1.v); } }, ${b1});
tl.fromTo("#mi-l2", { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${r(b2 - 0.25)});
tl.fromTo("#mi-j2", { scaleX: 0 }, { scaleX: 1, duration: 2, ease: "none" }, ${b2});
tl.fromTo(c2, { v: 0 }, { v: 2, duration: 2, ease: "none", onUpdate: () => { document.querySelector("#mi-t2").textContent = fmt(c2.v); } }, ${b2});
tl.fromTo("#mi-r1", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, ${r(b2 + 2.35)});
tl.fromTo("#mi-r2", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, ${r(b2 + 2.95)});
${cam("ministere", [958, 560, 1.04], [958, 500, 1.3], 0, D.ministere)}`);
}

// --- 90 % : l'anneau se ferme quand la voix dit le chiffre
scene("anneau", `.an-fond { position: absolute; inset: 0; background: linear-gradient(165deg, #0c1d3c 0%, #081428 55%, #050f1c 100%); }
#an-svg { position: absolute; left: 280px; top: 220px; width: 600px; height: 600px; }
.an-txt { position: absolute; left: 1010px; top: 338px; color: #fff; } #an-n { font-family: Montserrat, sans-serif; font-weight: 900; font-size: 220px; line-height: 1; white-space: nowrap; font-variant-numeric: tabular-nums; }
.an-a { font-family: Montserrat, sans-serif; font-weight: 700; font-size: 46px; color: #82aef5; margin-top: 6px; } .an-b { font-family: Inter, sans-serif; font-size: 32px; margin-top: 12px; }`,
  `    <div class="an-fond"></div>
    <svg id="an-svg" viewBox="0 0 600 600"><circle cx="300" cy="300" r="270" fill="none" stroke="#223149" stroke-width="46"/><circle id="an-arc" cx="300" cy="300" r="270" pathLength="100" fill="none" stroke="#4C8DF6" stroke-width="46" stroke-linecap="round" stroke-dasharray="90 100" transform="rotate(-90 300 300)"/></svg>
    <div class="an-txt"><div id="an-n">90 %</div><div class="an-a">Couverture de tests</div><div class="an-b">des modules qu'il développe</div></div>`,
  `const c = { v: 0 };
tl.fromTo("#an-arc", { strokeDashoffset: 89.5 }, { strokeDashoffset: 0, autoRound: false, duration: 2.3, ease: "power2.inOut" }, 0.1);
tl.fromTo(c, { v: 0 }, { v: 90, duration: 2.3, ease: "power2.inOut", onUpdate: () => { document.querySelector("#an-n").textContent = Math.round(c.v) + " %"; } }, 0.1);`);

// --- Textes et fondus, au-dessus de l'image
const LT = [
  ["fabrice", T["terrasse-a"] + 0.7, 4.3, "#E8A951", "Fabrice Tachago Pola", "18 ans · Terminale C"],
  ["cousin", T["cousin-a"] + 0.5, 3.5, "#E8A951", "Son cousin", "Développeur", 820],
  ["labo", T.labo + 0.9, 4.0, "#E8A951", "Langage Pascal", "Premiers projets personnels"],
  ["expert", T.arrivee + 1.3, 4.4, "#F2B36B", "Expert3Dev SARL", "Yaoundé, Cameroun · 2015–2019"],
  ["cliente", T["cliente-a"] + 0.5, 5.2, "#F2B36B", "Chez une cliente", "Installation de MATRIIX et formation"],
  ["mamh", T.ministere + 0.8, 6.5, "#5B8FD9", "MAMH — Québec", "Ministère des Affaires municipales et de l'Habitation · 2024–2026"],
];
const DIP = [T.carte, T.certifs, T["terrasse-c"], T.revelation];
scene("textes", `#root { background: transparent; }
.lt { position: absolute; inset: 0; color: #fff; }
.lt .ombre { position: absolute; left: -620px; bottom: 0; width: 1960px; height: 460px; background: radial-gradient(ellipse 50% 100% at 50% 100%, rgba(0,0,0,.88), rgba(0,0,0,.62) 40%, rgba(0,0,0,.2) 75%, rgba(0,0,0,0) 100%); }
.lt .bloc { position: absolute; left: 112px; bottom: 104px; padding-left: 28px; }
.lt .filet { position: absolute; left: 0; top: 4px; bottom: 4px; width: 5px; transform-origin: 50% 100%; }
.lt .t { font-family: Montserrat, sans-serif; font-weight: 700; font-size: 58px; line-height: 1.12; white-space: nowrap; } .lt .s { font-family: Inter, sans-serif; font-weight: 400; font-size: 30px; line-height: 1.3; margin-top: 8px; white-space: nowrap; }
#noir { position: absolute; inset: 0; background: #000; }`,
  `    <div id="noir" data-layout-ignore></div>\n` + LT.map(([k, t, d, c, a, b, x = 112]) => `    <div class="lt clip" id="lt-${k}" data-start="${r(t)}" data-duration="${d}" data-track-index="1"><div class="ombre" id="lt-${k}-o"${x === 112 ? "" : ` style="left:${x - 820}px"`}></div><div class="bloc"${x === 112 ? "" : ` style="left:${x}px"`}><div class="filet" id="lt-${k}-f" style="background:${c}"></div><div class="t" id="lt-${k}-t">${a}</div><div class="s" id="lt-${k}-s">${b}</div></div></div>`).join("\n"),
  `const LT = ${JSON.stringify(LT.map(([k, t, d]) => [k, r(t), d]))};
LT.forEach(([k, t, d]) => {
  const id = "#lt-" + k, out = t + d - 0.42;
  tl.fromTo(id + "-o", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, t);
  tl.fromTo(id + "-f", { scaleY: 0 }, { scaleY: 1, duration: 0.6, ease: "power3.out" }, t);
  tl.fromTo(id + "-t", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }, t + 0.08);
  tl.fromTo(id + "-s", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }, t + 0.2);
  tl.fromTo([id + "-o", id + "-f", id + "-t", id + "-s"], { opacity: 1 }, { opacity: 0, duration: 0.4, ease: "power2.in", immediateRender: false }, out);
});
tl.fromTo("#noir", { opacity: 0.6 }, { opacity: 0, duration: 0.8, ease: "power1.out" }, 0);
${JSON.stringify(DIP.map(r))}.forEach((t) => {
  tl.fromTo("#noir", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.in", immediateRender: false }, t - 0.3);
  tl.fromTo("#noir", { opacity: 1 }, { opacity: 0, duration: 0.35, ease: "power1.out", immediateRender: false }, t);
});`);

const voxDur = (id) => r(Math.floor((readFileSync(`assets/mix/${id}.wav`).length - 78) / 2 / (readFileSync(`assets/mix/${id}.wav`).readUInt16LE(22)) / 48000 * 1000) / 1000);
// --- Musique : niveau calculé contre la voix
const words = (id) => JSON.parse(readFileSync(`assets/voice/${id}.words.json`, "utf8"));
const SPEECH = Object.entries(VOICE).map(([id, t]) => { const w = words(id); return [t + w[0].start, t + w.at(-1).end]; });
const talk = []; for (const [a, b] of SPEECH) { const l = talk.at(-1); if (l && a - l[1] < 1.5) l[1] = b; else talk.push([a, b]); }
const LOW = 0.15, HIGH = 0.4;
const CUES = [
  { id: "mus-origines", f: "a-origines", t: 0, at: 0, d: 99.9, hi: 0.52, lo: 0.135, in: 0.3, out: 3.2, lane: 10 },
  { id: "mus-voyage", f: "b-voyage", t: 99.4, at: 0, d: 81.6, hi: 0.46, lo: 0.115, in: 0.6, out: 3, lane: 11 },
  { id: "mus-finale", f: "c-finale", t: 178.6, at: 5.7, d: 67, hi: 0.55, lo: 0.17, in: 2.4, out: 2.2, lane: 10 },
  { id: "mus-fin", f: "c-finale", t: 243.4, at: 92.6, d: r(TOTAL - 243.4), hi: 0.62, lo: 0.4, in: 1.8, out: 2.6, lane: 11 },
];
const lane = (c) => { const P = [], up = c.hi, lo = c.lo, e = c.t + c.d; const add = (t, v) => { const x = r(t - c.t); if (x >= 0 && x <= c.d) P.push({ t: +x.toFixed(2), v }); };
  const inside = talk.some(([a, b]) => c.t >= a - 0.5 && c.t < b); P.push({ t: 0, v: inside ? lo : up });
  for (const [a, b] of talk) { if (b < c.t || a > e) continue; add(a - 0.55, up); add(a - 0.05, lo); add(b + 0.05, lo); add(b + 0.9, up); }
  P.sort((x, y) => x.t - y.t); return JSON.stringify({ version: 1, lanes: [{ target: "volume", points: P.filter((p, i) => !i || p.t > P[i - 1].t) }] }).replace(/"/g, "&quot;"); };

const SFX = [
  ["sfx-ecrit-1", "ecriture", T["carnet-1"] + 0.2, 2.1, 0.8], ["sfx-frappes", "frappes", T.ecran, 8, 0.75], ["sfx-resultat", "../sfx/carillon", T.ecran + DEMO.result, 2.5, 0.22],
  ["sfx-clic", "../sfx/souris", T.rapport + 0.93, 0.3, 0.9, 0.9], ["sfx-ecrit-2", "ecriture", T["carnet-2"] + 0.2, 2, 0.8], ["sfx-ecrit-3", "ecriture", T["carnet-3"] + 0.35, 2, 0.8], ["sfx-trait", "ecriture", VOICE.n18c + 4.05, 0.9, 0.5],
  ["sfx-impact", "../sfx/impact", VOICE.n18e - 0.75, 2.59, 0.4],
];
const host = (s) => `      <div id="${s.id}" class="clip" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r(s.start)}" data-duration="${r(s.dur)}" data-track-index="0" data-width="1920" data-height="1080"></div>`;
const vid = (s) => `      <video id="${s.id}" class="clip plan" data-start="${r(s.start)}" data-duration="${r(s.dur)}" data-track-index="0" src="assets/film/${s.id}.mp4" muted playsinline></video>`;
const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <title>Créer l'intangible</title>
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      .clip { position: absolute; inset: 0; }
      .plan { left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
      #textes { z-index: 5; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${r(TOTAL)}" data-width="1920" data-height="1080" data-fps="${FPS}">
${SHOTS.map((s) => (s.src && !s.scene ? vid(s) : host(s))).join("\n")}
      <div id="textes" class="clip" data-composition-id="textes" data-composition-src="compositions/textes.html" data-start="0" data-duration="${r(TOTAL)}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>

${Object.entries(VOICE).map(([id, t]) => `      <audio id="voix-${id}" src="assets/mix/${id}.wav" data-start="${t}" data-duration="${voxDur(id)}" data-track-index="8" data-volume="0.85" data-audio-group="voix"></audio>`).join("\n")}

${CUES.map((c) => `      <audio id="${c.id}" src="assets/music/${c.f}.mp3" data-start="${c.t}" data-duration="${c.d}" data-media-start="${c.at}" data-track-index="${c.lane}" data-fade-in="${c.in}" data-fade-out="${c.out}" data-automation="${lane(c)}" data-audio-group="musique"></audio>`).join("\n")}

${SFX.map(([id, f, t, d, v, at = 0]) => `      <audio id="${id}" src="${f.startsWith("../") ? "assets/" + f.slice(3) + ".mp3" : `assets/mix/${f}.wav`}" data-start="${r(t)}" data-duration="${d}" data-media-start="${at}" data-track-index="9" data-volume="${v}" data-audio-group="bruitages"></audio>`).join("\n")}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
writeFileSync("index.html", html);
console.log("ok", TOTAL, "s ;", SHOTS.length, "plans ; paroles", talk.map((x) => x.map((v) => v.toFixed(1)).join("–")).join(" "));
