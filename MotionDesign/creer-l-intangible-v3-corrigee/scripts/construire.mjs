// Génère index.html et compositions/*.html depuis plan.mjs. À relancer seulement si le plan change : écrase les retouches faites à la main.
import { readFileSync, writeFileSync } from "node:fs";
import { SHOTS, FPS, TOTAL } from "./plan.mjs";
const S = Object.fromEntries(SHOTS.map((s) => [s.id, s]));
const t = (f) => +(f / FPS).toFixed(6);              // images → secondes
const at = (id, sec) => +(sec - S[id].a / FPS).toFixed(4); // seconde du film → temps local de la scène

// Perspective : pose un rectangle w×h sur quatre coins de l'image (HG, HD, BD, BG)
function matrix(w, h, dst) {
  const src = [[0, 0], [w, 0], [w, h], [0, h]], M = [], B = [];
  src.forEach(([x, y], i) => { const [X, Y] = dst[i]; M.push([x, y, 1, 0, 0, 0, -x * X, -y * X], [0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(X, Y); });
  for (let i = 0; i < 8; i++) { let p = i; for (let j = i; j < 8; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; [B[i], B[p]] = [B[p], B[i]];
    for (let j = 0; j < 8; j++) if (j !== i) { const k = M[j][i] / M[i][i]; for (let q = i; q < 8; q++) M[j][q] -= k * M[i][q]; B[j] -= k * B[i]; } }
  const H = B.map((v, i) => v / M[i][i]), f = (n) => +n.toPrecision(9);
  return `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1].map(f).join(",")})`;
}
const COINS = {
  cousin: [[1486.5, 368.3], [1677.3, 355.3], [1635.7, 685.8], [1453.3, 643.5]],
  ecran: [[532, 159.5], [1386.5, 159.5], [1402.5, 784], [517, 784]],
  laptop: [[426, 209], [1501, 209], [1518, 937], [409, 937]],
  cliente: [[868.2, 721], [1124, 720], [1127.5, 891.4], [867.3, 892.6]],
};

const scene = (id, css, body, js) => writeFileSync(`compositions/${id}.html`, `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    .cam { position: absolute; inset: 0; transform-origin: 0 0; }
    .cam > img, .cam > video { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
${css.trim().split("\n").map((l) => "    " + l.trim()).join("\n")}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
${body.trim().split("\n").map((l) => "    " + l).join("\n")}
  </div>
  <script>
    (() => {
      const tl = gsap.timeline({ paused: true });
${js.trim().split("\n").map((l) => "      " + l.trim()).join("\n")}
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`);
// Caméra : cadre (centre x, centre y, zoom) en pixels de l'image
const borne = (v, taille, z) => +Math.min(0, Math.max(taille - taille * z, v)).toFixed(2); // jamais de bord vide
const cadre = ([cx, cy, z]) => `x: ${borne(960 - cx * z, 1920, z)}, y: ${borne(540 - cy * z, 1080, z)}, scale: ${z}`;
const cam = (id, a, b, t0 = 0, d = t(S[id].n), ease = "none") => `tl.fromTo("#${id}-cam", { ${cadre(a)} }, { ${cadre(b)}, duration: ${d}, ease: "${ease}"${t0 ? ", immediateRender: false" : ""} }, ${t0});`;
const fondu = (id, images, sens = "in") => sens === "in"
  ? `tl.fromTo("#${id}-vue", { opacity: 0 }, { opacity: 1, duration: ${t(images)}, ease: "none" }, 0);`
  : `tl.fromTo("#${id}-vue", { opacity: 1 }, { opacity: 0, duration: ${t(images)}, ease: "none", immediateRender: false }, ${t(S[id].n - images)});`;
const plan = (id, inner = "") => `<div id="${id}-vue" class="vue">
  <div class="cam" id="${id}-cam" data-layout-allow-overflow><video id="${id}-video" class="clip" data-start="0" data-duration="${t(S[id].n)}" data-track-index="0" src="assets/film/${id}.mp4" muted playsinline></video>
${inner}  </div>
</div>`;
const VUE = `.vue { position: absolute; inset: 0; background: #000; }`;

// ---------- Terrasse : même titrage que la V3
scene("terrasse", `${VUE}
.ombre { position: absolute; inset: 0; opacity: 0; background: radial-gradient(ellipse 1560px 860px at 0 100%, rgba(0,0,0,.68), rgba(0,0,0,.44) 48%, rgba(0,0,0,0) 100%); }
#te-barre { position: absolute; left: 112px; top: 877px; width: 4px; height: 93px; background: #e8a951; transform-origin: 50% 0; }
#te-nom { position: absolute; left: 144px; top: 865px; font: 700 58px/72px Montserrat, sans-serif; color: #fff; white-space: nowrap; }
#te-age { position: absolute; left: 142px; top: 938px; font: 400 30px/40px Inter, sans-serif; color: rgba(255,255,255,.92); white-space: nowrap; }`,
`${plan("terrasse")}
<div class="ombre" id="te-ombre"></div><div id="te-barre"></div><div id="te-nom">Fabrice Tachago Pola</div><div id="te-age">18 ans · Terminale C · Cameroun</div>`,
`${cam("terrasse", [960, 540, 1], [945, 530, 1.05])}
${fondu("terrasse", 10)}
const e = ${t(168 - S.terrasse.a)}, s = ${t(226 - S.terrasse.a)};
tl.fromTo("#te-ombre", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, e - 0.12);
tl.fromTo("#te-barre", { scaleY: 0 }, { scaleY: 1, duration: 0.4, ease: "power3.out" }, e);
tl.fromTo("#te-nom", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }, e);
tl.fromTo("#te-age", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }, e + 0.12);
tl.fromTo("#te-ombre, #te-barre, #te-nom, #te-age", { opacity: 1 }, { opacity: 0, duration: 0.34, ease: "power1.in", immediateRender: false }, s);`);

scene("terrasse-cu", VUE, plan("terrasse-cu"), cam("terrasse-cu", [960, 540, 1], [880, 505, 1.07]));

// ---------- Chez le cousin : CARTONS.PAS. Le même programme sur le plan large et en gros plan.
const PW = 856, PH = 620;
const TPCSS = (p) => `.${p} { position: absolute; left: 0; top: 0; width: ${PW}px; height: ${PH}px; transform-origin: 0 0; background: #0a1480; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 30px; line-height: 45px; color: #ffe95c; white-space: pre; overflow: hidden; }
.${p} .menu { position: absolute; left: 0; top: 0; width: 100%; height: 38px; background: #c4c4c4; color: #101010; padding-left: 16px; font-size: 23px; line-height: 38px; }
.${p} .menu em { font-style: normal; color: #b01616; } .${p} .menu span { display: inline-block; padding: 0 9px; height: 38px; }
.${p} .nom { position: absolute; left: 0; top: 41px; width: 100%; text-align: center; color: #fff; font-size: 23px; line-height: 32px; }
.${p} .code { position: absolute; left: 0; right: 0; top: 80px; } .${p} .l { position: relative; height: 45px; padding-left: 22px; }
.${p} .code b { color: #fff; font-weight: 700; } .${p} .code u { color: #7fe3ff; text-decoration: none; }
.${p} .etat { position: absolute; left: 0; bottom: 0; width: 100%; height: 36px; background: #c4c4c4; color: #101010; padding-left: 16px; font-size: 22px; line-height: 36px; } .${p} .etat em { font-style: normal; color: #b01616; }
.${p} .sortie { position: absolute; inset: 0; background: #060606; color: #cfcfcf; padding: 92px 60px; font-size: 48px; line-height: 108px; }
.${p} .verre { position: absolute; inset: 0; background: linear-gradient(115deg, rgba(255,240,210,.09), rgba(255,240,210,0) 34%), radial-gradient(ellipse at center, rgba(0,0,0,0) 64%, rgba(0,0,0,.3)); }`;
const FRAPPE = "stock - sortie);";
const M = (l, r) => `<span><em>${l}</em>${r}</span>`;
const code = (p, frappe) => `<div class="menu">${M("F", "ile")}${M("E", "dit")}${M("S", "earch")}<span id="${p}-run"><em>R</em>un</span>${M("C", "ompile")}${M("D", "ebug")}${M("O", "ptions")}</div><div class="nom">CARTONS.PAS</div>
    <div class="code" id="${p}-code"><div class="l" id="${p}-l1"><b>program</b> Cartons;</div><div class="l" id="${p}-l2"><b>var</b> stock, sortie: <b>integer</b>;</div><div class="l" id="${p}-l3"><b>begin</b></div><div class="l" id="${p}-l4">  write(<u>'Cartons en stock : '</u>);</div><div class="l" id="${p}-l5">  readln(stock);</div><div class="l" id="${p}-l6">  write(<u>'Cartons sortis   : '</u>);</div><div class="l" id="${p}-l7">  readln(sortie);</div><div class="l" id="${p}-l8">${frappe}</div><div class="l" id="${p}-l9">  readln;</div><div class="l" id="${p}-l10"><b>end</b>.</div></div>
    <div class="etat"><em>F2</em> Save  <em>F3</em> Open  <em>Alt+F9</em> Compile  <em>Ctrl+F9</em> Run</div>`;
const L8 = `  writeln(<u>'Il en reste : '</u>, `;

// Plan large : le cousin tape, les lignes du programme s'ajoutent à l'écran que Fabrice regarde
const D = [0.5, 1.15, 1.95, 2.6, 3.5];
scene("cousin", `${VUE}\n${TPCSS("ca")}`,
  plan("cousin", `    <div class="ca" data-layout-ignore style="transform:${matrix(PW, PH, COINS.cousin)}">\n    ${code("ca", L8)}\n    <div class="verre"></div></div>\n`),
`${cam("cousin", [960, 540, 1], [1010, 535, 1.06])}
${fondu("cousin", 10)}
["#ca-l4", "#ca-l5", "#ca-l6", "#ca-l7", "#ca-l8"].forEach((s, i) => tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.001 }, ${JSON.stringify(D)}[i]));`);

// Gros plan : frappe du calcul, exécution, 40, 15, résultat 25. Temps en secondes du film.
const E = (s) => at("ecran", s);
const K = { frappe: [...FRAPPE].map((_, i) => +(E(18.72) + i * 0.105 + ((i * 7) % 3) * 0.012).toFixed(3)), run: E(21.5), a: [E(22.2), E(22.45)], aE: E(22.95), b: [E(23.5), E(23.72)], bE: E(24.22), res: E(24.32) };
scene("ecran", `${TPCSS("ec")}
#ec-bande { position: absolute; left: 0; right: 0; top: 0; bottom: 0; background: rgba(255,255,255,.13); }
.ec .cur { display: inline-block; width: 28px; height: 8px; margin-left: 2px; background: #fff; vertical-align: -6px; }
.ec .saisie { color: #fff; } #ec-r3 { color: #fff; font-weight: 700; }`,
`<div class="cam" id="ecran-cam" data-layout-allow-overflow><img id="ecran-plaque" src="assets/plates/ecran.png" alt="" />
  <div class="ec" id="ec-ecran" style="transform:${matrix(PW, PH, COINS.ecran)}">
    ${code("ec", `<i id="ec-bande"></i>${L8}${[...FRAPPE].map((c, i) => `<span id="ec-c${i}">${c}</span>`).join("")}`)}
    <div class="sortie" id="ec-sortie"><div>Cartons en stock : <span class="saisie"><span id="ec-a0">4</span><span id="ec-a1">0</span></span><span class="cur" id="ec-cur1"></span></div><div id="ec-r2">Cartons sortis   : <span class="saisie"><span id="ec-b0">1</span><span id="ec-b1">5</span></span><span class="cur" id="ec-cur2"></span></div><div id="ec-r3">Il en reste : <span id="ec-25">25</span></div></div>
    <div class="verre"></div>
  </div>
</div>`,
`const K = ${JSON.stringify(K)};
const montre = (s, t) => tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.001 }, t);
const cache = (s, t) => tl.fromTo(s, { opacity: 1 }, { opacity: 0, duration: 0.001, immediateRender: false }, t);
K.frappe.forEach((t, i) => montre("#ec-c" + i, t));
tl.fromTo("#ec-run", { backgroundColor: "rgba(0,150,60,0)" }, { backgroundColor: "rgba(0,150,60,1)", duration: 0.05 }, K.run - 0.35);
montre("#ec-sortie", K.run); cache("#ec-code", K.run);
for (const [c, t] of [["#ec-cur1", K.a], ["#ec-cur2", K.b]]) tl.set(c, { x: "-57.6px" }, 0).set(c, { x: "-28.8px" }, t[0]).set(c, { x: "0px" }, t[1]);
montre("#ec-a0", K.a[0]); montre("#ec-a1", K.a[1]); cache("#ec-cur1", K.aE);
montre("#ec-r2", K.aE + 0.04); montre("#ec-b0", K.b[0]); montre("#ec-b1", K.b[1]); cache("#ec-cur2", K.bE);
montre("#ec-r3", K.res);
tl.fromTo("#ec-25", { color: "#ffffff" }, { color: "#f0b04f", duration: 0.45, ease: "power2.out" }, K.res + 0.3);
${cam("ecran", [960, 500, 1.2], [960, 500, 1.42], 0, 2.9, "sine.inOut")}
${cam("ecran", [960, 500, 1.42], [905, 420, 1.7], +(K.run + 0.1).toFixed(3), +(t(S.ecran.n) - K.run - 0.1).toFixed(3), "sine.inOut")}`);

scene("cousin-cu", VUE, plan("cousin-cu"), `${cam("cousin-cu", [960, 540, 1], [890, 510, 1.06])}\n${fondu("cousin-cu", 10, "out")}`);

// ---------- MATRIIX : le panneau flottant de la V3 passe sur l'écran du laptop (mêmes onglets, mêmes chiffres)
const UW = 1080, UH = 728;
const UI = (p) => `.${p} { position: absolute; left: 0; top: 0; width: ${UW}px; height: ${UH}px; transform-origin: 0 0; background: #f6f7fa; color: #1b2431; font: 400 32px/1 Inter, sans-serif; overflow: hidden; }
.${p} .barre { position: absolute; left: 0; top: 0; right: 0; height: 96px; background: #202c3b; }
.${p} .barre b { position: absolute; left: 38px; top: 32px; font: 700 36px/36px Montserrat, sans-serif; color: #fff; }
.${p} .onglet { position: absolute; top: 28px; height: 56px; font-weight: 700; font-size: 32px; line-height: 40px; color: #a3adba; } .${p} .onglet span { position: relative; color: #fff; }
.${p} .onglet i { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: #eeb368; }
.${p} .onglet .on { position: absolute; inset: 0; }
.${p} .page { position: absolute; left: 44px; right: 44px; top: 96px; bottom: 0; }
.${p} h3 { position: absolute; left: 0; top: 36px; font: 700 40px/48px Montserrat, sans-serif; }
.${p} .rang { position: absolute; left: 0; right: 0; height: 80px; border-bottom: 2px solid #e2e3e6; line-height: 78px; padding-left: 8px; font-size: 34px; }
.${p} .rang span { position: absolute; right: 226px; font-weight: 700; } .${p} .rang span + span { right: 76px; } .${p} .rang em { position: absolute; right: 36px; top: 30px; width: 19px; height: 19px; border-radius: 50%; background: #3fab67; } .${p} .rang em.bas { background: #e05334; }
.${p} .tete { height: 60px; line-height: 58px; color: #5f6b7a; font-weight: 700; font-size: 28px; }
.${p} .cout { position: absolute; left: 0; right: 0; height: 72px; line-height: 72px; font-weight: 700; font-size: 34px; } .${p} .cout div { position: absolute; left: 270px; top: 8px; height: 56px; display: flex; transform-origin: 0 50%; } .${p} .cout s { display: block; height: 56px; }
.${p} .leg { position: absolute; left: 0; top: 440px; display: flex; gap: 38px; font-size: 28px; color: #4a5563; } .${p} .leg span::before { content: ""; display: inline-block; width: 22px; height: 22px; border-radius: 4px; background: var(--c); margin-right: 12px; vertical-align: -2px; }
.${p} .part { position: absolute; left: 30px; top: 222px; width: 260px; text-align: center; font: 700 62px/64px Montserrat, sans-serif; } .${p} .sous { position: absolute; left: 0; top: 428px; width: 320px; text-align: center; font-size: 30px; line-height: 40px; white-space: nowrap; color: #4a5563; }
.${p} .droite { position: absolute; left: 396px; right: 0; top: 120px; } .${p} .droite h4 { font: 700 32px/44px Inter, sans-serif; color: #c23f22; margin-bottom: 12px; }
.${p} .art { border-top: 2px solid #e2e3e6; padding: 22px 0; font-size: 34px; line-height: 44px; } .${p} .art b { display: block; } .${p} .art small { font-size: 29px; color: #4a5563; }
.${p} .verre { position: absolute; inset: 0; background: linear-gradient(118deg, rgba(255,255,255,.14), rgba(255,255,255,0) 30%); box-shadow: inset 0 0 70px rgba(40,50,70,.16); }`;
const STOCK = [["Matière première A", "1 240", "400"], ["Matière première B", "310", "350", 1], ["Emballage carton", "2 860", "900"], ["Produit fini X", "645", "200"], ["Produit fini Y", "128", "150", 1]];
const COUTS = [["Produit fini X", [211, 111, 54, 47]], ["Produit fini Y", [174, 138, 41, 60]], ["Produit fini Z", [238, 84, 63, 37]]];
const TEINTES = ["#2f6ed6", "#f2b26a", "#40ab6a", "#9aa6b5"];
const R = 110, C = 2 * Math.PI * R, OK = STOCK.filter((s) => !s[3]).length / STOCK.length; // part des articles au-dessus du seuil
const onglet = (p, id, x, n) => `<div class="onglet" style="left:${x}px">${n}<div class="on" id="${p}-${id}"><span>${n}</span><i></i></div></div>`;
const pages = {
  stocks: (p) => `<div class="page" id="${p}-stocks"><h3>État des stocks</h3><div class="rang tete" style="top:108px">Article<span>Quantité</span><span>Seuil</span></div>${STOCK.map(([a, q, s, bas], i) => `<div class="rang" style="top:${168 + i * 80}px">${a}<span>${q}</span><span>${s}</span><em${bas ? ' class="bas"' : ""}></em></div>`).join("")}</div>`,
  couts: (p) => `<div class="page" id="${p}-couts"><h3>Coûts de fabrication</h3>${COUTS.map(([a, v], i) => `<div class="cout" style="top:${132 + i * 92}px">${a}<div id="${p}-cout${i}">${v.map((w, k) => `<s style="width:${Math.round(w * 1.6)}px;background:${TEINTES[k]}"></s>`).join("")}</div></div>`).join("")}<div class="leg">${["Matières", "Main-d'œuvre", "Énergie", "Frais généraux"].map((n, k) => `<span style="--c:${TEINTES[k]}">${n}</span>`).join("")}</div></div>`,
  rapports: (p) => `<div class="page" id="${p}-rapports"><h3>Rapport personnalisé</h3><svg style="position:absolute;left:20px;top:114px" width="280" height="280" viewBox="-140 -140 280 280"><circle r="${R}" fill="none" stroke="#e0e4ea" stroke-width="44"/><circle id="${p}-anneau" r="${R}" fill="none" stroke="#2f6ed6" stroke-width="44" transform="rotate(-90)" stroke-dasharray="${(C * OK).toFixed(1)} ${C.toFixed(1)}"/></svg><div class="part">${Math.round(OK * 100)} %</div><div class="sous">des articles<br>au-dessus du seuil</div><div class="droite"><h4>À réapprovisionner</h4>${STOCK.filter((s) => s[3]).map(([a, q, s]) => `<div class="art"><b>${a}</b><small>${q} en stock, seuil ${s}</small></div>`).join("")}</div></div>`,
};
const ecranUI = (p, coins, quelles) => `<div class="${p}" style="transform:${matrix(UW, UH, coins)}"${p === "cd" ? " data-layout-ignore" : ""}><div class="barre"><b>MATRIIX</b>${[["o1", 278, "Stocks"], ["o2", 426, "Coûts"], ["o3", 560, "Rapports"]].map((o) => onglet(p, ...o)).join("")}</div>
    ${quelles.map((k) => pages[k](p)).join("\n    ")}
    <div class="verre"></div></div>`;
const T2 = at("laptop", 63.78), T3 = at("laptop", 64.95); // « coûts de fabrication », « rapports personnalisés »
scene("laptop", `${VUE}\n${UI("la")}`,
`<div id="laptop-vue" class="vue"><div class="cam" id="laptop-cam" data-layout-allow-overflow><img id="laptop-plaque" src="assets/plates/laptop.png" alt="" />
  ${ecranUI("la", COINS.laptop, ["stocks", "couts", "rapports"])}
</div></div>`,
`${fondu("laptop", 10)}
const montre = (s, t) => tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.08, ease: "none" }, t);
const cache = (s, t) => tl.fromTo(s, { opacity: 1 }, { opacity: 0, duration: 0.08, ease: "none", immediateRender: false }, t);
cache("#la-o1, #la-stocks", ${T2}); montre("#la-o2, #la-couts", ${T2}); cache("#la-o2, #la-couts", ${T3}); montre("#la-o3, #la-rapports", ${T3});
[0, 1, 2].forEach((i) => tl.fromTo("#la-cout" + i, { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power3.out" }, ${T2} + 0.04 + i * 0.07));
tl.fromTo("#la-anneau", { strokeDasharray: "0 ${C.toFixed(1)}" }, { strokeDasharray: "${(C * OK).toFixed(1)} ${C.toFixed(1)}", duration: 0.6, ease: "power3.out" }, ${T3} + 0.05);
${cam("laptop", [960, 560, 1.06], [962, 556, 1.2], 0, t(S.laptop.n), "sine.inOut")}`);

// Les deux personnes de dos : l'écran est tourné vers elles et vers nous
const CD = t(S["cliente-dos"].n);
// L'écran filmé grandit de 1,37 % pendant le plan (mesuré sur les images 0, 38 et 76) : l'incrustation le suit.
scene("cliente-dos", [VUE, UI("cd"), "#cd-o1, #cd-o2 { opacity: 0; }", "#cd-suivi { position: absolute; inset: 0; transform-origin: 1138px 609px; }"].join("\n"),
  plan("cliente-dos", `    <div id="cd-suivi">${ecranUI("cd", COINS.cliente, ["rapports"])}</div>\n`),
  [cam("cliente-dos", [960, 540, 1], [970, 575, 1.06], 0, CD, "sine.inOut"), `tl.fromTo("#cd-suivi", { scale: 1 }, { scale: 1.0137, duration: ${t(76)}, ease: "none" }, 0);`].join("\n"));
scene("cliente-face", VUE, plan("cliente-face"), cam("cliente-face", [960, 540, 1], [930, 505, 1.07]));

// ---------- Flash-back de 4:31 : mêmes personnages que les scènes corrigées
scene("r-terrasse", VUE, plan("r-terrasse"), `${cam("r-terrasse", [960, 540, 1.02], [950, 532, 1.05])}\ntl.fromTo("#r-terrasse-cam", { opacity: 0 }, { opacity: 1, duration: ${t(13)}, ease: "none" }, 0);`);
scene("r-cousin", `${VUE}\n${TPCSS("rc")}`,
  plan("r-cousin", `    <div class="rc" data-layout-ignore style="transform:${matrix(PW, PH, COINS.cousin)}"><div class="sortie"><div>Cartons en stock : 40</div><div>Cartons sortis   : 15</div><div>Il en reste : 25</div></div><div class="verre"></div></div>\n`),
  `${cam("r-cousin", [1000, 540, 1.04], [1010, 535, 1.07])}\n${fondu("r-cousin", 9)}`);
scene("r-cliente", VUE, plan("r-cliente"), `${cam("r-cliente", [940, 520, 1.04], [930, 512, 1.07])}\n${fondu("r-cliente", 8)}`);
// Plans voisins de la V3 tenus pendant les fondus
scene("r-labo", VUE, `<div id="r-labo-vue" class="vue"><div class="cam"><img id="r-labo-debut" src="assets/raccords/labo-debut.png" alt="" /><video id="r-labo-video" class="clip" data-start="${t(8)}" data-duration="${t(21)}" data-track-index="0" src="assets/raccords/labo.mp4" muted playsinline></video><img id="r-labo-fin" src="assets/raccords/labo-fin.png" alt="" /></div></div>`,
`tl.fromTo("#r-labo-vue", { opacity: 0 }, { opacity: 1, duration: ${t(8)}, ease: "none" }, 0);
tl.fromTo("#r-labo-fin", { opacity: 0 }, { opacity: 1, duration: 0.001 }, ${(t(29) - 0.002).toFixed(4)});`);
scene("r-reunion", VUE, `<div id="r-reunion-vue" class="vue"><div class="cam"><img id="r-reunion-debut" src="assets/raccords/reunion-debut.png" alt="" /></div></div>`,
`tl.fromTo("#r-reunion-vue", { opacity: 0 }, { opacity: 1, duration: ${t(8)}, ease: "none" }, 0);`);

// ---------- Film : la V3 partout, les scènes corrigées par-dessus
const base = [["v3-a", 0, 108], ["v3-b", 726, 1461], ["v3-c", 1803, 6520], ["v3-d", 6644, TOTAL]];
const racc = [["village", 108, 118], ["universite", 716, 726], ["bureau", 1461, 1471]];
const hosts = [...SHOTS.map((s) => [s.id, s.a, s.b]), ["r-labo", 6578, 6615], ["r-reunion", 6636, 6644]].sort((a, b) => a[1] - b[1]);
const host = ([id, a, b], i) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${t(a)}" data-duration="${t(b - a)}" data-track-index="${2 + (i % 2)}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${10 + i}"></div>`;
const vid = (id, a, b, src, off, tr) => `      <video id="${id}" class="clip" data-start="${t(a)}" data-duration="${t(b - a)}"${off ? ` data-media-start="${t(off)}"` : ""} data-track-index="${tr}" src="${src}" muted playsinline style="z-index:${1 + tr}"></video>`;
writeFileSync("index.html", `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Créer l'intangible — V3 corrigée</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1920px; height: 1080px; }
      #root > video { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${t(TOTAL)}" data-width="1920" data-height="1080">
${base.map(([id, a, b]) => vid(id, a, b, "assets/v3/v3.mp4", a, 0)).join("\n")}
${racc.map(([id, a, b]) => vid("raccord-" + id, a, b, `assets/raccords/${id}.mp4`, 0, 1)).join("\n")}
${hosts.map(host).join("\n")}
      <audio id="son-v3" data-start="0" data-duration="${t(TOTAL)}" data-track-index="5" data-volume="1" src="assets/v3/son-v3.m4a"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log("ok", hosts.map((h) => `${h[0]} ${t(h[1])}→${t(h[2])}`).join("\n"));
// Passages corrigés seuls, pour le rendu : même montage, sans la V3 en fond ni le son, qu'assembler.mjs reprend de l'original.
writeFileSync("passages.html", readFileSync("index.html", "utf8").split(/\r?\n/).filter((l) => !/<video id="v3-|<audio /.test(l)).join(String.fromCharCode(10)));
