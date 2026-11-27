// ===== MINI-FACTORIO: MUNDO ABIERTO v2 =====
// El menú (menu.js) deja en window.MF el modo de inicio ("nuevo" / "cargar") y los ajustes del mundo.
const AJ_DEF = { semilla: 0, ores: { mh: { on: true, f: 3, s: 3, r: 3 }, mc: { on: true, f: 3, s: 3, r: 3 }, ca: { on: true, f: 3, s: 3, r: 3 }, pi: { on: true, f: 3, s: 3, r: 3 } } };
const MF = (typeof window !== "undefined" && window.MF) || { modo: "nuevo", ajustes: AJ_DEF };
const SEMILLA = MF.ajustes.semilla | 0, OC = MF.ajustes.ores, jugando = !!MF.modo;
const MULT = [1 / 6, 1 / 3, 1 / 2, 1, 2, 3, 6];            // posiciones de los deslizadores: de x1/6 a x6
const cv = document.getElementById("c"), g = cv.getContext("2d");
const T = 32, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// ----- OBJETOS: id -> [nombre, color, abreviatura] -----
const IT = {
  mh: ["Mena de hierro", "#a9bdd1", "Fe"], mc: ["Mena de cobre", "#d9854a", "Cu"], ca: ["Carbón", "#1d1d1d", "C"], pi: ["Piedra", "#c2b79a", "Pd"], ma: ["Madera", "#8b5a2b", "Mad"],
  ph: ["Placa de hierro", "#d5dde5", "Fe"], pc: ["Placa de cobre", "#eba06a", "Cu"], la: ["Ladrillo de piedra", "#b5543a", "Lad"], ac: ["Barra de acero", "#8795a3", "Ac"],
  en: ["Engranaje de hierro", "#9aa4ae", "Eng"], cb: ["Cable de cobre", "#e08a3c", "Cab"], ce: ["Circuito electrónico", "#3da85a", "CE"],
  va: ["Vara de hierro", "#b9c3cc", "Var"], tu: ["Tubería", "#8fa0b0", "Tub"], mo: ["Motor", "#6f7f8f", "Mot"],
  ci: ["Cinta transportadora", "#e0b030", "Cin"], ko: ["Cofre", "#8a5a2b", "Cof"], td: ["Taladradora a combustión", "#c8791e", "Tal"],
  hp: ["Horno de piedra", "#7a3b2e", "HP"], ha: ["Horno de acero", "#5f6a73", "HA"], ea: ["Máquina de ensamblaje 1", "#3b6ea8", "Ens"], ge: ["Motor de vapor", "#3f8f4a", "Vap"],
  bo: ["Caldera", "#a0522d", "Cal"], bw: ["Bomba de agua", "#3a7fbf", "Bom"], pe: ["Poste eléctrico", "#c9a66b", "Pos"],
  pm: ["Perforadora eléctrica", "#e0902a", "Per"], he: ["Horno eléctrico", "#8a8f99", "HE"],
  ins: ["Insertador", "#d6a21e", "Ins"], cf: ["Cinta rápida", "#d9534f", "CiR"], ub: ["Cinta subterránea", "#c9a227", "Sub"], uf: ["Cinta subterránea rápida", "#c0392b", "SuR"], eb: ["Máquina de ensamblaje 2", "#2f5f9a", "En2"],
  ps: ["Panel solar", "#1f3b6e", "Sol"]
};
// ----- RECETAS: i = ingredientes, o = cantidad producida, c = pestaña, m = SOLO en ensamblaje, t = segundos -----
const REC = {
  ci: { i: { ph: 1, en: 1 }, o: 2, c: "log" }, ko: { i: { ma: 2 }, o: 1, c: "log" },
  cf: { i: { en: 5, ci: 1 }, o: 1, c: "log" },
  ub: { i: { ph: 10, ci: 5 }, o: 2, c: "log" }, uf: { i: { en: 40, ub: 2 }, o: 2, c: "log" }, ins: { i: { ce: 1, en: 1, ph: 1 }, o: 1, c: "log" },
  td: { i: { ph: 3, en: 3, hp: 1 }, o: 1, c: "pro" }, hp: { i: { pi: 5 }, o: 1, c: "pro" }, ha: { i: { ac: 6, la: 10 }, o: 1, c: "pro" },
  ea: { i: { ce: 3, en: 5, ph: 9 }, o: 1, c: "pro" }, pm: { i: { ce: 3, en: 5, ph: 10 }, o: 1, c: "pro" }, he: { i: { ac: 10, ce: 5, la: 10 }, o: 1, c: "pro" }, eb: { i: { ac: 2, ce: 3, en: 5, ea: 1 }, o: 1, c: "pro" },
  ps: { i: { ac: 5, ce: 15, pc: 5 }, o: 1, c: "ele" },
  bo: { i: { hp: 1, tu: 4 }, o: 1, c: "ele" }, ge: { i: { en: 8, ph: 5, tu: 10 }, o: 1, c: "ele" },
  bw: { i: { ce: 1, tu: 1, en: 1 }, o: 1, c: "ele" }, pe: { i: { ma: 1, cb: 1 }, o: 2, c: "ele" },
  en: { i: { ph: 2 }, o: 1, c: "int" }, cb: { i: { pc: 1 }, o: 2, c: "int" }, ce: { i: { ph: 1, cb: 3 }, o: 1, c: "int" },
  va: { i: { ph: 1 }, o: 2, c: "int" }, tu: { i: { ph: 1 }, o: 1, c: "int" },
  mo: { i: { ac: 1, en: 1, tu: 2 }, o: 1, c: "int", m: 1, t: 10 },
};
const TABS = [["log", "Logística"], ["pro", "Producción"], ["ele", "Eléctrico"], ["int", "Intermedios"]];
const COLOC = { ci: "b", ko: "k", td: "d", hp: "f", ha: "f", ea: "a", ge: "g", tu: "p", bo: "o", bw: "w", pe: "e", pm: "d", he: "f", cf: "b", ub: "u", uf: "u", ins: "i", eb: "a", ps: "x" }; // objeto -> edificio
const SM = { mh: ["ph", 1, 3], mc: ["pc", 1, 3], pi: ["la", 1, 3], ph: ["ac", 5, 16] }; // fundición: entrada -> [salida, cantidad, segundos]
const ASM = Object.keys(REC).filter(k => !["pro", "ele"].includes(REC[k].c));                       // recetas que admite el ensamblador

const inv = {}, ents = new Map(), P = { x: 0.5, y: 0.5 }, IMG = {};
const have = k => inv[k] || 0;
for (const k in IT) { IMG[k] = new Image(); IMG[k].src = "img/" + k + ".png"; }       // imágenes opcionales en /img/<id>.png
const IMG2 = {};                                                                      // segunda textura de cada mineral: img/mh2.png, mc2, ca2, pi2
for (const k of ["mh", "mc", "ca", "pi"]) { IMG2[k] = new Image(); IMG2[k].src = "img/" + k + "2.png"; }
const lista = im => !!im && im.complete && im.naturalWidth > 0;
let sel = null, rot = 0, msg = "Hay hierro cerca. Explora para encontrar carbón, piedra y cobre. [E] inventario.", msgT = 6, mine = 0;
let mouse = { x: 0, y: 0, down: false }, keys = {}, open = false, tab = 0, hits = [], tip = null;
const logo = new Image(); logo.src = "logo.png";
// Iconos de las pestañas de fabricación (img/ui). Las que no tienen imagen usan el icono de un objeto.
const TIMG = {}, TFALL = { ele: "ge" };
for (const [k, f] of [["log", "logistics"], ["pro", "production"], ["int", "intermediate-products"]]) { TIMG[k] = new Image(); TIMG[k].src = "img/ui/" + f + ".png"; }

// ===== MUNDO INFINITO =====
const hs = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) + Math.imul(SEMILLA, 2246822519);
  n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
function noise(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
  const a = hs(x0, y0, s), b = hs(x0 + 1, y0, s), c = hs(x0, y0 + 1, s), d = hs(x0 + 1, y0 + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const dist = (x, y, a, b) => Math.hypot(x - a, y - b);
// Un solo yacimiento por celda grande, siempre lejos de los bordes: así los minerales quedan muy separados.
// Ajustes (menú): Frecuencia = cuántos yacimientos de ese mineral, Tamaño = cuánto miden, Riqueza = mineral por casilla.
const BASE_W = { mh: 0.30, mc: 0.25, ca: 0.25, pi: 0.20 };               // reparto normal entre minerales
const ACT = ["mh", "mc", "ca", "pi"].filter(k => OC[k].on);              // minerales activados
const rho = k => Math.sqrt(MULT[OC[k].s]);                                // factor de radio por el Tamaño
const SW = ACT.reduce((a, k) => a + BASE_W[k] * MULT[OC[k].f], 0);       // densidad relativa (1 = normal)
const MARG = Math.max(18, Math.ceil(1.3 * 6.5 * Math.max(1, ...ACT.map(rho))) + 4);
const C = Math.max(2 * MARG + 8, SW > 1 ? Math.round(64 / Math.sqrt(SW)) : 64), CEL = new Map();
const SPAWN = [[8, -6, "mh", 4.5], [-20, 12, "ca", 4.2], [18, 20, "pi", 4.2], [-26, -18, "mc", 4.2]]
  .filter(o => OC[o[2]].on).map(o => [o[0], o[1], o[2], o[3] * rho(o[2])]);   // x, y, mineral, radio
const water = (x, y) => dist(x, y, 0, 0) > 9 && !SPAWN.some(s => dist(x, y, s[0], s[1]) < s[3] + 3) && noise(x / 10, y / 10, 7) > 0.7;
function celda(cx, cy) {
  const k = cx + "," + cy; let c = CEL.get(k); if (c) return c;
  const x = cx * C + MARG + hs(cx, cy, 51) * (C - 2 * MARG), y = cy * C + MARG + hs(cx, cy, 52) * (C - 2 * MARG), v = hs(cx, cy, 53) * SW;
  let t = ACT[ACT.length - 1], acc = 0; for (const m of ACT) { acc += BASE_W[m] * MULT[OC[m].f]; if (v < acc) { t = m; break; } }
  c = { x, y, t, r: t ? (4 + hs(cx, cy, 54) * 2.5) * rho(t) : 0 };
  c.on = ACT.length > 0 && hs(cx, cy, 55) < Math.min(1, SW) && dist(x, y, 0, 0) > 16 && SPAWN.every(s => dist(x, y, s[0], s[1]) > 30);
  CEL.set(k, c); return c;
}
function oreGen(x, y) {                                   // mineral que había originalmente en la casilla
  if (water(x, y)) return null;
  for (const [a, b, t, r] of SPAWN) if (dist(x, y, a, b) < r * (0.75 + 0.5 * noise(x / 3.5, y / 3.5, 40))) return t;
  const c = celda(Math.floor(x / C), Math.floor(y / C));
  return c.on && dist(x, y, c.x, c.y) < c.r * (0.7 + 0.6 * noise(x / 3.5, y / 3.5, 41)) ? c.t : null;
}
// Cada casilla tiene una cantidad de mineral (según la Riqueza) que se va gastando al minar; al agotarse desaparece.
const AGOT = new Map(), kk = (x, y) => (x + 32768) * 65536 + (y + 32768);
const total = (x, y, o) => Math.round(600 * MULT[OC[o].r] * (0.5 + hs(x, y, 95)));
function ore(x, y) { const o = oreGen(x, y); return o && (AGOT.get(kk(x, y)) || 0) < total(x, y, o) ? o : null; }
const restante = (x, y) => { const o = oreGen(x, y); return o ? Math.max(0, total(x, y, o) - (AGOT.get(kk(x, y)) || 0)) : 0; };
const gastar = (x, y) => { AGOT.set(kk(x, y), (AGOT.get(kk(x, y)) || 0) + 1); if (typeof alGastar === "function") alGastar(x, y); };   // alGastar lo define el servidor

// ===== BIOMAS =====
// El terreno cambia de forma gradual por regiones muy grandes: de pradera húmeda a desierto.
// Dentro de cada familia hay varias texturas; en las fronteras se mezclan dos terrenos.
const NOMS = ["grass-1", "grass-2", "grass-3", "grass-4", "dirt-1", "dirt-2", "dirt-3", "dirt-4", "dirt-5", "dirt-6", "dirt-7", "dry-dirt", "sand-1", "sand-2", "sand-3", "red-desert-2"];
const FAM = [                                             // de húmedo a árido
  ["grass-2", "grass-1"],                                 // pradera
  ["grass-1", "grass-3", "grass-2"],                      // hierba seca
  ["grass-3", "grass-4", "dirt-7"],                       // tierra oscura
  ["dirt-6", "dirt-5", "dry-dirt", "dirt-4"],             // tierra
  ["dirt-3", "dirt-2", "dirt-1", "red-desert-2"],         // tierra clara
  ["sand-3", "sand-2", "sand-1"]                          // desierto
].map(l => l.map(n => NOMS.indexOf(n)));
const SUELO = NOMS.map(n => { const img = new Image(); img.src = "img/suelo/" + n + ".png";
  return { img, n1: 16, n4: n.startsWith("grass") ? 4 : 8, col: n.startsWith("grass") ? "#44602f" : n.startsWith("sand") ? "#b88a49" : "#7a5230" }; });
function ecualizar(f) {                                   // devuelve el percentil (0..1) de f, para repartir los biomas por igual
  const m = []; for (let j = -30; j < 30; j++) for (let i = -30; i < 30; i++) m.push(f(i * 61 + 5, j * 61 + 9));
  m.sort((a, b) => a - b);
  return (x, y) => { const a = f(x, y); let lo = 0, hi = m.length; while (lo < hi) { const k = (lo + hi) >> 1; if (m[k] < a) lo = k + 1; else hi = k; } return lo / m.length; };
}
const aridez = ecualizar((x, y) => noise(x / 110, y / 110, 60) * 0.65 + noise(x / 45, y / 45, 61) * 0.35);
const variante = ecualizar((x, y) => noise(x / 55, y / 55, 62));
function bioma(x, y) {                                    // -> [textura, peso de la mezcla, textura vecina]
  const u = aridez(x, y) * sm(Math.min(1, Math.hypot(x, y) / 70));   // cerca del inicio siempre hay pradera
  const N = FAM.length, f = Math.min(u * N, N - 0.001), i = Math.floor(f), fr = f - i;
  const j = fr > 0.5 ? Math.min(i + 1, N - 1) : Math.max(i - 1, 0), d = fr > 0.5 ? 1 - fr : fr;
  const w = j === i ? 0 : Math.max(0, 0.5 * (1 - d / 0.2));
  const v = variante(x, y) + (hs(x, y, 63) - 0.5) * 0.12;
  const pick = k => FAM[k][Math.min(FAM[k].length - 1, Math.max(0, Math.floor(v * FAM[k].length)))];
  return [pick(i), w, pick(j), i];
}
function baldosaA(A, x, y, sx, sy, a, c) {                // dibuja una casilla de la textura A (c = lienzo donde pintar)
  c.globalAlpha = a;
  if (!lista(A.img)) { c.fillStyle = A.col; c.fillRect(sx, sy, T, T); }
  else if (hs(x >> 2, y >> 2, 70) < 0.45) {                // bloque grande de 4x4 casillas
    const v = Math.floor(hs(x >> 2, y >> 2, 71) * A.n4);
    c.drawImage(A.img, v * 128 + (x & 3) * 32, 32 + (y & 3) * 32, 32, 32, sx, sy, T, T);
  } else c.drawImage(A.img, Math.floor(hs(x, y, 72) * A.n1) * 32, 0, 32, 32, sx, sy, T, T);
  c.globalAlpha = 1;
}
const baldosa = (ti, x, y, sx, sy, a, c = g) => baldosaA(SUELO[ti], x, y, sx, sy, a, c);
function suelo(x, y, sx, sy, bm) { const [a, w, b] = bm || bioma(x, y); baldosa(a, x, y, sx, sy, 1); if (w > 0.02) baldosa(b, x, y, sx, sy, w); }

// ===== AGUA Y ORILLAS =====
// Cada casilla de agua es somera (junto a la tierra) o profunda. Las orillas se dibujan con las hojas de transición:
// la zona somera se funde sobre la profunda, y la tierra se funde sobre la somera con la misma forma.
const mkAgua = (n, col) => { const img = new Image(); img.src = "img/agua/" + n + ".png"; return { img, n1: 8, n4: 8, col }; };
const AGUA = [null, mkAgua("somera", "#2c7a8a"), mkAgua("profunda", "#1c5675")];   // índice = tipo(x, y)
const ORI = new Image(); ORI.src = "img/agua/orillas.png";
const SC = document.createElement("canvas"); SC.width = SC.height = T; const sg = SC.getContext("2d");
const TIPO = new Map();
function tipo(x, y) {                                     // 0 = tierra, 1 = agua somera, 2 = agua profunda
  const k = (x + 32768) * 65536 + (y + 32768); let t = TIPO.get(k); if (t !== undefined) return t;
  if (!water(x, y)) t = 0;
  else { t = 2; for (let dy = -1; dy <= 1 && t === 2; dy++) for (let dx = -1; dx <= 1; dx++) if (!water(x + dx, y + dy)) { t = 1; break; } }
  TIPO.set(k, t); return t;
}
const LADOS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, DIAG = { NE: [1, -1], SE: [1, 1], SW: [-1, 1], NW: [-1, -1] };
const FILA_LADO = { N: 0, E: 1, S: 2, W: 3 }, FILA_ESQ = { NE: 0, SE: 1, SW: 2, NW: 3 }, FILA_U = { S: 0, W: 1, N: 2, E: 3 };   // fila de cada hoja según el lado
function piezas(x, y, es) {                               // qué recortes de orilla hacen falta; es(dx, dy) = ¿ese vecino es de capa superior?
  const L = [], ks = Object.keys(LADOS).filter(k => es(...LADOS[k])), n = ks.length, tiene = k => ks.includes(k), col = i => Math.floor(hs(x, y, 90 + i) * 6) * 32;
  if (n === 4) L.push({ cx: 192, cy: 128, d: "N" });
  else if (n === 3) L.push({ cx: 192, cy: FILA_U[Object.keys(LADOS).find(k => !tiene(k))] * 32, d: ks[0] });
  else if (n === 2 && tiene("N") !== tiene("S")) L.push({ cx: col(0), cy: 256 + FILA_ESQ[(tiene("N") ? "N" : "S") + (tiene("E") ? "E" : "W")] * 32, d: ks[0] });
  else ks.forEach((k, i) => L.push({ cx: col(i), cy: FILA_LADO[k] * 32, d: k }));
  for (const k of Object.keys(DIAG)) if (es(...DIAG[k]) && !tiene(k[0]) && !tiene(k[1])) L.push({ cx: col(4), cy: 128 + FILA_ESQ[k] * 32, d: k });
  return L;
}
function pintaOrilla(pz, x, y, sx, sy, tierra) {
  if (!lista(ORI)) return;
  if (!tierra) { g.drawImage(ORI, pz.cx, pz.cy, 32, 32, sx, sy, T, T); return; }
  const [dx, dy] = LADOS[pz.d] || DIAG[pz.d];             // terreno del vecino, recortado con la forma de la orilla
  sg.globalCompositeOperation = "source-over"; sg.clearRect(0, 0, T, T);
  baldosa(bioma(x + dx, y + dy)[0], x, y, 0, 0, 1, sg);
  sg.globalCompositeOperation = "destination-in"; sg.drawImage(ORI, pz.cx, pz.cy, 32, 32, 0, 0, T, T);
  g.drawImage(SC, sx, sy);
}
function aguaTile(x, y, sx, sy) {
  const t = tipo(x, y); baldosaA(AGUA[t], x, y, sx, sy, 1, g);
  const objetivo = t === 2 ? 1 : 0;                       // sobre la profunda se funde la somera; sobre la somera, la tierra
  for (const p of piezas(x, y, (a, b) => tipo(x + a, y + b) === objetivo)) pintaOrilla(p, x, y, sx, sy, t === 1);
}

// ===== ÁRBOLES =====
// Hay más árboles en las praderas y casi ninguno en el desierto. Se agrupan en bosques y cada tipo
// de árbol (verde, otoñal, redondo...) crece solo en ciertos terrenos. Los talados no vuelven a salir.
const ARB = [1, 2, 3, 4, 5, 6, 7].map(n => { const im = new Image(); im.src = "img/arboles/arbol-" + n + ".png"; return im; });
const ARB_FAM = [[0, 4, 5, 6], [1, 2, 4], [6, 3, 2, 1], [2, 3, 1], [2, 3], [2]];   // árboles por familia de terreno
const ARB_DENS = [1, 0.85, 0.6, 0.3, 0.12, 0.02];                                     // cantidad de árboles por familia
const TALADOS = new Set();
function arbolEn(x, y, fam) {                             // -> índice del árbol de la casilla, o -1
  const h = hs(x, y, 80);
  if (h > 0.35 || dist(x, y, 0, 0) < 5 || TALADOS.has(x + "," + y)) return -1;
  if (fam === undefined) fam = bioma(x, y)[3];
  const bosque = Math.max(0, Math.min(0.3, (noise(x / 16, y / 16, 81) - 0.5) * 1.4));
  if (h > (0.02 + bosque) * ARB_DENS[fam] || water(x, y) || oreGen(x, y)) return -1;
  const L = ARB_FAM[fam]; return L[Math.floor(hs(x, y, 82) * L.length)];
}

// ===== EDIFICIOS =====
const key = (x, y) => x + "," + y, get = (x, y) => ents.get(key(x, y));
function crear(item, x, y) {
  const t = COLOC[item], e = { t, x, y, r: rot, item, el: item === "pm" || item === "he", sat: 0 };
  e.kw = t === "a" ? (item === "eb" ? 150 : 75) : t === "i" ? 13 : item === "pm" ? 90 : item === "he" ? 180 : 0;           // consumo en kW
  if (t === "d") Object.assign(e, { o: ore(x, y), fuel: 0, tm: 0, out: [] });
  if (t === "f") Object.assign(e, { fuel: 0, inp: null, n: 0, tm: 0, out: [], spd: item === "ha" || item === "he" ? 2 : 1 });
  if (t === "a") Object.assign(e, { rec: null, ing: {}, out: [], tm: 0, vel: item === "eb" ? 0.75 : 0.5 });
  if (t === "i") Object.assign(e, { mano: null, tm: 0 });
  if (t === "o") Object.assign(e, { fuel: 0, tm: 0, on: false, agua: false });
  if (t === "g") e.steam = false;
  if (t === "b") { e.it = []; e.v = item === "cf" ? 3.2 : 1.6; }
  if (t === "k") e.inv = {};
  if (t === "u") { Object.assign(e, { it: [], v: item === "uf" ? 3.2 : 1.6, role: "in", par: null, L: 0.9, cap: 3 }); unir(e); }
  ents.set(key(x, y), e);
}
function unir(e) {                                        // busca detrás una entrada libre del mismo tipo: así esta pieza es su salida
  const [dx, dy] = D[e.r], max = e.item === "uf" ? 7 : 5;   // alcance: 5 casillas (7 la rápida)
  for (let k = 1; k <= max; k++) {
    const o = get(e.x - dx * k, e.y - dy * k);
    if (!o || o.t !== "u") continue;
    if (o.item === e.item && o.r === e.r && o.role === "in" && !o.par) {
      e.role = "out"; e.par = key(o.x, o.y); o.par = key(e.x, e.y); o.L = k; o.cap = k * 3 + 1;
    }
    return;                                               // el primer túnel que se encuentra decide
  }
}
function accept(e, t, dry) {                              // dry = solo comprobar, sin mover nada
  if (!e) return false;
  if (e.t === "b" || e.t === "u") { const n = e.it.length; if (n < (e.cap || 3) && (!n || e.it[n - 1].p > 0.33)) { if (!dry) e.it.push({ t, p: 0 }); return true; } return false; }
  if (e.t === "k") { if (!dry) e.inv[t] = (e.inv[t] || 0) + 1; return true; }
  if ((t === "ca" || t === "ma") && "dfo".includes(e.t) && !e.el && e.fuel < 40) { if (!dry) e.fuel += t === "ca" ? 8 : 4; return true; }
  if (e.t === "f" && SM[t] && (!e.inp || e.inp === t) && e.n < 10) { if (!dry) { e.inp = t; e.n++; } return true; }
  if (e.t === "a" && e.rec) { const n = REC[e.rec].i[t]; if (n && (e.ing[t] || 0) < n * 2) { if (!dry) e.ing[t] = (e.ing[t] || 0) + 1; return true; } }
  return false;
}
function tomar(s, dst) {                                  // el insertador coge solo lo que el destino acepta
  if (!s) return null;
  if (s.out && s.out.length) { const i = s.out.findIndex(t => accept(dst, t, true)); if (i >= 0) return s.out.splice(i, 1)[0]; }
  if (s.t === "k") for (const k in s.inv) if (s.inv[k] > 0 && accept(dst, k, true)) { s.inv[k]--; return k; }
  if ((s.t === "b" || (s.t === "u" && s.role === "out")) && s.it.length && s.it[0].p >= 0.9 && accept(dst, s.it[0].t, true)) return s.it.shift().t;
  return null;
}
function empujar(e) {
  if (!e.out.length) return;
  const [dx, dy] = D[e.r];
  if (accept(get(e.x + dx, e.y + dy), e.out[0])) e.out.shift();
}
let NETS = {}, LINKS = [], redT = 0;
function hayAgua(b) {                                     // ¿hay una bomba conectada por tuberías a la caldera?
  const q = [], vis = new Set();
  const add = (x, y) => { const e = get(x, y); if (e && (e.t === "p" || e.t === "w") && !vis.has(key(x, y))) { vis.add(key(x, y)); q.push(e); } };
  for (const [dx, dy] of D) add(b.x + dx, b.y + dy);
  while (q.length) { const c = q.shift(); if (c.t === "w") return true; for (const [dx, dy] of D) add(c.x + dx, c.y + dy); }
  return false;
}
function red() {                                          // recalcula agua, vapor y redes eléctricas
  const all = [...ents.values()], ps = all.filter(e => e.t === "e"), par = ps.map((_, i) => i);
  const root = i => par[i] === i ? i : (par[i] = root(par[i]));
  LINKS = [];
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++)
    if (dist(ps[i].x, ps[i].y, ps[j].x, ps[j].y) <= 7) { par[root(i)] = root(j); LINKS.push([ps[i], ps[j]]); }
  ps.forEach((p, i) => p.net = root(i));
  for (const e of all) if (e.t === "g") e.steam = false;
  for (const b of all.filter(e => e.t === "o")) {         // caldera: agua + combustible -> vapor para los motores pegados
    b.agua = hayAgua(b); b.on = b.fuel >= 1 && b.agua;
    if (!b.on) continue;
    const q = [b], vis = new Set([key(b.x, b.y)]);
    while (q.length) { const c = q.shift(); for (const [dx, dy] of D) { const n = get(c.x + dx, c.y + dy); if (n && n.t === "g" && !vis.has(key(n.x, n.y))) { vis.add(key(n.x, n.y)); n.steam = true; q.push(n); } } }
  }
  NETS = {};
  for (const e of all) {
    if (e.t !== "e") e.net = null;
    const prod = e.t === "g" || e.t === "x", cons = e.kw > 0;
    if (!prod && !cons) continue;
    const i = ps.findIndex(p => Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)) <= 2);   // cobertura 5x5 del poste
    if (i < 0) continue;
    const r = root(i); e.net = r; const n = NETS[r] || (NETS[r] = { prod: 0, dem: 0 });
    if (e.t === "g" && e.steam) n.prod += 900;
    if (e.t === "x") n.prod += 42;
    if (cons && e.trab) n.dem += e.kw;
  }
  for (const n of Object.values(NETS)) n.sat = n.dem ? Math.min(1, n.prod / n.dem) : (n.prod ? 1 : 0);
  for (const e of all) if (e.kw > 0) e.sat = e.net != null && NETS[e.net] ? NETS[e.net].sat : 0;
}
function actualizar(dt) {
  redT -= dt; if (redT <= 0) { redT = 0.4; red(); }
  for (const e of ents.values()) {
    if (e.t === "d") {
      const libre = e.out.length < 10, w = e.el ? e.sat : (e.fuel >= 1 ? 1 : 0);
      e.trab = e.el && libre;
      if (libre && w > 0) {
        e.tm += dt * w;
        if (e.tm >= (e.el ? 0.75 : 1.5)) {
          e.tm = 0;
          if (!ore(e.x, e.y)) e.agotada = true;                           // sin mineral: no produce ni gasta combustible
          else { if (!e.el) e.fuel--; e.out.push(e.o); gastar(e.x, e.y); }
        }
      }
      empujar(e);
    } else if (e.t === "f") {
      const r = e.inp && SM[e.inp], ok = r && e.out.length < 10 && e.n >= r[1], w = e.el ? e.sat : (e.fuel >= 1 ? 1 : 0);
      e.trab = e.el && ok;
      if (ok && w > 0) {
        e.tm += dt * e.spd * w;
        if (e.tm >= r[2]) { e.tm = 0; e.n -= r[1]; if (!e.el) e.fuel--; e.out.push(r[0]); if (!e.n) e.inp = null; }
      }
      empujar(e);
    } else if (e.t === "a") {
      const r = e.rec && REC[e.rec], ok = r && e.out.length < 10 && Object.entries(r.i).every(([k, v]) => (e.ing[k] || 0) >= v);
      e.trab = !!ok;
      if (ok && e.sat > 0) {
        e.tm += dt * e.sat * e.vel;
        if (e.tm >= (r.t || 1)) { e.tm = 0; for (const [k, v] of Object.entries(r.i)) e.ing[k] -= v; for (let j = 0; j < r.o; j++) e.out.push(e.rec); }
      }
      empujar(e);
    } else if (e.t === "i") {
      const [dx, dy] = D[e.r], src = get(e.x - dx, e.y - dy), dst = get(e.x + dx, e.y + dy);
      e.trab = !!(src && dst);
      if (e.trab && e.sat > 0) {
        e.tm += dt * e.sat;
        if (e.tm >= 0.45) { e.tm = 0; if (e.mano) { if (accept(dst, e.mano)) e.mano = null; } else e.mano = tomar(src, dst); }
      }
    } else if (e.t === "o") {
      if (e.on) { e.tm += dt; if (e.tm >= 6) { e.tm = 0; e.fuel--; } }
    } else if (e.t === "b" || e.t === "u") {
      const it = e.it, entra = e.t === "u" && e.role === "in", fin = entra ? (e.par ? e.L : 0.9) : 1;   // la entrada recorre todo el túnel
      for (let i = 0; i < it.length; i++) { it[i].p += e.v * dt; const lim = i ? it[i - 1].p - 0.33 : fin; if (it[i].p > lim) it[i].p = lim; }
      if (it.length && it[0].p >= fin) {
        const [dx, dy] = D[e.r], dst = entra ? (e.par ? ents.get(e.par) : null) : get(e.x + dx, e.y + dy);
        if (accept(dst, it[0].t)) it.shift();
      }
    }
  }
}

// ===== JUGADOR =====
// Hoja de animación img/personaje.png: 7 columnas x 4 filas de 32x44 px.
// Columnas: 0-3 caminar, 4 reposo, 5-6 minar/talar. Filas: 0 abajo, 1 arriba, 2 izquierda, 3 derecha.
const SPRS = ["personaje", "personaje-azul", "personaje-verde", "personaje-morado"].map(n => { const im = new Image(); im.src = "img/" + n + ".png"; return im; });   // un color por jugador
const J = { dir: 0, t: 0, t2: 0, mov: false, work: false };
function mirarA(x, y) { const a = x + 0.5 - P.x, b = y + 0.5 - P.y; J.dir = Math.abs(a) > Math.abs(b) ? (a > 0 ? 3 : 2) : (b > 0 ? 0 : 1); }
function pintarSprite(img, col, dir, cx, cy, color) {      // (cx, cy) = punto de pantalla donde pisa el personaje
  if (!lista(img)) { g.fillStyle = color || "#fff"; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill(); return; }
  g.imageSmoothingEnabled = false;                         // pixel art nítido
  g.drawImage(img, col * 32, dir * 44, 32, 44, Math.round(cx - 16), Math.round(cy - 38), 32, 44);
  g.imageSmoothingEnabled = true;
}
function dibujarJugador(W, H) {
  const col = J.work ? 5 + Math.floor(J.t2 * 4) % 2 : J.mov ? Math.floor(J.t * 9) % 4 : 4;
  pintarSprite(SPRS[miId % 4], col, J.dir, W / 2, H / 2, COLJ[miId % 4]);
  if (MP) etiqueta(MP.nombre, W / 2, H / 2, COLJ[miId % 4]);
}
const say = t => { msg = t; msgT = 3; };
const mt = () => ({ x: Math.floor((mouse.x - cv.width / 2) / T + P.x), y: Math.floor((mouse.y - cv.height / 2) / T + P.y) });
const cerca = (x, y) => Math.hypot(x + 0.5 - P.x, y + 0.5 - P.y) <= 6;
function caminar(dt) {
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (dx && dy) { dx *= 0.707; dy *= 0.707; }
  const ox = P.x, oy = P.y, nx = P.x + dx * 5 * dt, ny = P.y + dy * 5 * dt;
  const bloq = (a, b) => water(a, b) || arbolEn(a, b) >= 0;                // los árboles también bloquean el paso
  if (!bloq(Math.floor(nx), Math.floor(P.y))) P.x = nx;
  if (!bloq(Math.floor(P.x), Math.floor(ny))) P.y = ny;
  J.mov = P.x !== ox || P.y !== oy;
  if (J.mov) { J.t += dt; J.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1); }
}
function accionar(dt) {
  const { x, y } = mt(); J.work = false;
  if (open || mapa.on || !mouse.down || !cerca(x, y)) { mine = 0; return; }
  const e = get(x, y), ar = arbolEn(x, y);
  if (sel) {
    if (e || water(x, y)) return;
    if (ar >= 0) return say("Hay un árbol en esa casilla.");
    if (COLOC[sel] === "d" && !ore(x, y)) return say("La taladradora necesita un yacimiento.");
    if (COLOC[sel] === "w" && !D.some(([a, b]) => water(x + a, y + b))) return say("La bomba debe ir en la orilla del agua.");
    if (MP) return pedirColocar(sel, x, y);
    crear(sel, x, y); inv[sel]--; if (inv[sel] <= 0) sel = null;
  } else if (!e && ar >= 0) {                              // talar: 1 s por árbol, da 4 de madera
    mine += dt; J.work = true; J.t2 += dt; mirarA(x, y);
    if (mine >= 1) { mine = 0; if (MP) enviar({ t: "talar", x, y, px: P.x, py: P.y }); else { TALADOS.add(x + "," + y); inv.ma = have("ma") + 4; say("Has talado un árbol: +4 madera."); } }
  } else if (!e && ore(x, y)) {
    mine += dt; J.work = true; J.t2 += dt; mirarA(x, y);
    if (mine >= 0.5) { mine = 0; if (MP) enviar({ t: "minar", x, y, px: P.x, py: P.y }); else { const o = ore(x, y); inv[o] = have(o) + 1; gastar(x, y); } }
  }
}
function devolver(e) {                                    // devuelve el edificio y su contenido al inventario
  inv[e.item] = have(e.item) + 1;
  for (const t of e.out || []) inv[t] = have(t) + 1;
  for (const m of [e.inv, e.ing]) if (m) for (const k in m) inv[k] = have(k) + m[k];
  if (e.inp) inv[e.inp] = have(e.inp) + e.n;
  if (e.mano) inv[e.mano] = have(e.mano) + 1;
  if (e.it) for (const i of e.it) inv[i.t] = have(i.t) + 1;
}
function quitar() {
  const { x, y } = mt(), e = get(x, y);
  if (open || mapa.on || !e || !cerca(x, y)) return;
  if (MP) return enviar({ t: "quitar", x, y, px: P.x, py: P.y });
  if (e.t === "u" && e.par) { const o = ents.get(e.par); if (o) { o.par = null; if (o.role === "in") { o.L = 0.9; o.cap = 3; } } }
  devolver(e); ents.delete(key(x, y)); say("Has recogido: " + IT[e.item][0]);
}
function usar(shift) {                                    // F: cargar y recoger. Mayús+F: cambiar receta
  const { x, y } = mt(), e = get(x, y);
  if (open || mapa.on || !e || !cerca(x, y)) return say("Apunta a una máquina cercana.");
  if (MP) return enviar({ t: "usar", x, y, shift: !!shift, inv, px: P.x, py: P.y });
  const m = [], add = (t, n) => inv[t] = have(t) + n;
  if (e.out && e.out.length) { m.push("recoges " + e.out.length); for (const t of e.out) add(t, 1); e.out = []; }
  if (e.t === "k") { for (const t in e.inv) { if (e.inv[t]) m.push("recoges " + e.inv[t] + " " + IT[t][0].toLowerCase()); add(t, e.inv[t]); } e.inv = {}; }
  const comb = have("ca") > 0 ? "ca" : have("ma") > 0 ? "ma" : null;               // carbón primero, si no madera
  if ("dfo".includes(e.t) && !e.el && comb && e.fuel < 40) {
    const u = comb === "ca" ? 8 : 4, n = Math.min(have(comb), Math.ceil((40 - e.fuel) / u)); inv[comb] -= n; e.fuel += n * u; m.push("cargas " + n + " " + IT[comb][0].toLowerCase());
  }
  if (e.t === "f") {
    const t = e.inp || ["mh", "mc", "pi", "ph"].find(k => have(k) > 0);
    if (t && have(t) > 0 && e.n < 10 && (!e.inp || e.inp === t)) { const n = Math.min(have(t), 10 - e.n); inv[t] -= n; e.inp = t; e.n += n; m.push("metes " + n + " " + IT[t][0].toLowerCase()); }
  }
  if (e.t === "a") {
    if (shift || !e.rec) { for (const k in e.ing) add(k, e.ing[k]); e.ing = {}; e.rec = ASM[(ASM.indexOf(e.rec) + 1) % ASM.length]; m.push("receta: " + IT[e.rec][0]); }
    for (const [k, v] of Object.entries(REC[e.rec].i)) {
      const n = Math.min(have(k), v * 2 - (e.ing[k] || 0));
      if (n > 0) { inv[k] -= n; e.ing[k] = (e.ing[k] || 0) + n; m.push("metes " + n + " " + IT[k][0].toLowerCase()); }
    }
  }
  say(m.length ? "Has hecho: " + m.join(", ") + "." : "Nada que hacer aquí.");
}
function fabricar(id) {
  const r = REC[id];
  if (r.m) return say("Esto solo se fabrica en una máquina de ensamblaje.");
  if (!Object.entries(r.i).every(([k, v]) => have(k) >= v)) return say("Te faltan materiales.");
  for (const [k, v] of Object.entries(r.i)) inv[k] -= v;
  inv[id] = have(id) + r.o; say("Fabricado: " + IT[id][0] + (r.o > 1 ? " x" + r.o : ""));
}

// ===== DIBUJO =====
function icono(id, x, y, s) {
  const im = IMG[id];
  if (im.complete && im.naturalWidth) return g.drawImage(im, x, y, s, s);
  const c = IT[id][1], v = parseInt(c.slice(1), 16), lum = (v >> 16) * 0.3 + (v >> 8 & 255) * 0.6 + (v & 255) * 0.1;
  g.fillStyle = c; g.fillRect(x + 3, y + 3, s - 6, s - 6);
  g.fillStyle = lum > 140 ? "#111" : "#fff"; g.font = "bold 11px Consolas, monospace"; g.textAlign = "center";
  g.fillText(IT[id][2], x + s / 2, y + s / 2 - 6); g.textAlign = "left";
}
function mini(id, cx, cy, s) {                           // icono pequeño centrado en (cx, cy)
  const im = IMG[id];
  if (lista(im)) return g.drawImage(im, cx - s / 2, cy - s / 2, s, s);
  g.fillStyle = IT[id][1]; g.beginPath(); g.arc(cx, cy, s / 3, 0, 7); g.fill();
}
function flecha(cx, cy, r, s, c) {
  g.save(); g.translate(cx, cy); g.rotate(r * Math.PI / 2); g.fillStyle = c;
  g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.6, -s * 0.7); g.lineTo(-s * 0.6, s * 0.7); g.fill(); g.restore();
}
function dibujarEnt(e, sx, sy, a) {
  g.globalAlpha = a; const cx = sx + T / 2, cy = sy + T / 2;
  if (e.t === "b") {
    g.fillStyle = "#4a4a4a"; g.fillRect(sx + 2, sy + 2, T - 4, T - 4); flecha(cx, cy, e.r, 7, e.v > 2 ? "#e08080" : "#777");
    for (const i of e.it) { const [dx, dy] = D[e.r]; mini(i.t, cx + dx * (i.p - 0.5) * T, cy + dy * (i.p - 0.5) * T, 14); }
  } else if (e.t === "u") {                                // cinta subterránea: una mitad queda tapada por la "capucha"
    const [dx, dy] = D[e.r], ent = e.role !== "out", k = ent ? 1 : -1, col = e.item === "uf" ? "#c0392b" : "#c9a227";
    g.fillStyle = "#4a4a4a"; g.fillRect(sx + 2, sy + 2, T - 4, T - 4); flecha(cx - dx * 8 * k, cy - dy * 8 * k, e.r, 5, "#777");
    const hx = dx ? (dx * k > 0 ? cx : sx + 2) : sx + 2, hy = dy ? (dy * k > 0 ? cy : sy + 2) : sy + 2, hw = dx ? T / 2 - 2 : T - 4, hh = dy ? T / 2 - 2 : T - 4;
    g.fillStyle = col; g.fillRect(hx, hy, hw, hh); g.fillStyle = "#1c1c1c"; g.fillRect(hx + 3, hy + 3, hw - 6, hh - 6);
    for (const i of e.it) if (ent ? i.p < 0.5 : i.p > 0.5) mini(i.t, cx + dx * (i.p - 0.5) * T, cy + dy * (i.p - 0.5) * T, 14);   // solo se ven fuera de tierra
  } else if (e.t === "p") {
    g.fillStyle = "#3b82c4"; g.fillRect(cx - 4, cy - 4, 8, 8);
    for (const [dx, dy] of D) { const n = get(e.x + dx, e.y + dy); if (n && "pwo".includes(n.t)) g.fillRect(cx - 4 + dx * 10, cy - 4 + dy * 10, 8, 8); }
  } else if (e.t === "i") {
    g.fillStyle = "#6c7178"; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    flecha(cx + D[e.r][0] * 8, cy + D[e.r][1] * 8, e.r, 6, "#e0b030");
    if (e.mano) { g.fillStyle = IT[e.mano][1]; g.beginPath(); g.arc(cx + D[e.r][0] * 14, cy + D[e.r][1] * 14, 3.5, 0, 7); g.fill(); }
    if (a === 1 && !(e.sat > 0)) { g.strokeStyle = "#e0a030"; g.lineWidth = 2; g.strokeRect(sx + 6, sy + 6, T - 12, T - 12); }
  } else if (e.t === "e") {
    g.strokeStyle = "#8a6a3a"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + 11); g.lineTo(cx, cy - 7); g.stroke();
    g.fillStyle = "#ffe066"; g.beginPath(); g.arc(cx, cy - 8, 3.5, 0, 7); g.fill();
  } else {
    g.fillStyle = IT[e.item][1]; g.fillRect(sx + 2, sy + 2, T - 4, T - 4);
    if (e.t === "d" && e.o) mini(e.o, cx, cy, 20);
    if (e.t === "f" && e.tm > 0) { g.fillStyle = "#ffb347"; g.fillRect(sx + 10, sy + 10, 12, 12); }
    if (e.t === "a" && e.rec) icono(e.rec, sx + 6, sy + 6, T - 12);
    if (e.t === "o") { g.fillStyle = e.on ? "#ff9a3c" : "#4a2a1a"; g.fillRect(sx + 9, sy + 9, 14, 14); }
    if (e.t === "g") { g.fillStyle = e.steam ? "#ffe066" : "#2b5a31"; g.fillRect(sx + 11, sy + 8, 10, 16); }
    if (e.t === "x") { g.strokeStyle = "#6fa0ff"; g.lineWidth = 1; g.strokeRect(sx + 6, sy + 6, T - 12, T - 12); g.beginPath(); g.moveTo(cx, sy + 6); g.lineTo(cx, sy + T - 6); g.moveTo(sx + 6, cy); g.lineTo(sx + T - 6, cy); g.stroke(); }
    if (e.t === "w") { g.fillStyle = "#bfe3ff"; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill(); }
    if ("dfa".includes(e.t)) flecha(cx + D[e.r][0] * 11, cy + D[e.r][1] * 11, e.r, 5, "#fff");
    if (a === 1) {
      const sinComb = (e.t === "o" || ((e.t === "d" || e.t === "f") && !e.el)) && e.fuel < 1, sinLuz = e.kw > 0 && !(e.sat > 0);
      if (sinComb || sinLuz) { g.strokeStyle = sinComb ? "#e33" : "#e0a030"; g.lineWidth = 2; g.strokeRect(sx + 2, sy + 2, T - 4, T - 4); }
    }
  }
  g.globalAlpha = 1;
}
const panel = (x, y, w, h, c = "rgba(0,0,0,.65)") => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dentro = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;

function ranura(x, y, id, n, dim, info, click) {          // casilla de inventario / receta
  g.fillStyle = "#3a3d42"; g.fillRect(x, y, 40, 40); g.strokeStyle = "#17181a"; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 39, 39);
  if (!id) return;
  g.globalAlpha = dim ? 0.35 : 1; icono(id, x + 2, y + 2, 36); g.globalAlpha = 1;
  if (n > 1) { g.font = "bold 11px Consolas, monospace"; g.fillStyle = "#fff"; g.textAlign = "right"; g.fillText(n, x + 38, y + 27); g.textAlign = "left"; }
  if (dentro(x, y, 40, 40)) { tip = info; g.strokeStyle = "#f5e050"; g.strokeRect(x + 0.5, y + 0.5, 39, 39); }
  if (click) hits.push({ x, y, w: 40, h: 40, f: click });
}
function dibujarUI() {
  const W = cv.width, H = cv.height, pw = 820, ph = 400, px = Math.round((W - pw) / 2), py = Math.round((H - ph) / 2);
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, W, H);
  panel(px, py, pw, ph, "#26282c"); panel(px + 8, py + 36, 370, ph - 44, "#1d1f22"); panel(px + 394, py + 36, 418, ph - 44, "#1d1f22");
  g.font = "bold 15px Consolas, monospace"; g.fillStyle = "#f2f2f2"; g.fillText("Inventario", px + 16, py + 12); g.fillText("Fabricación", px + 402, py + 12);
  g.font = "11px Consolas, monospace"; g.fillStyle = "#999"; g.fillText("[E] cerrar", px + pw - 80, py + 14);
  const ids = Object.keys(IT).filter(k => have(k) > 0);
  for (let i = 0; i < 56; i++) {                          // inventario: 8 columnas
    const id = ids[i], x = px + 16 + (i % 8) * 44, y = py + 46 + Math.floor(i / 8) * 44;
    ranura(x, y, id, id && have(id), false, id && { n: IT[id][0], id, l: COLOC[id] ? ["Clic: colocar en el mundo"] : [] }, id && COLOC[id] ? () => { sel = id; open = false; } : null);
  }
  TABS.forEach(([k, n], i) => {                           // pestañas de fabricación (con icono)
    const x = px + 402 + i * 58, y = py + 42, on = i === tab, im = TIMG[k];
    panel(x, y, 54, 46, on ? "#5a5e66" : "#32353a"); if (on) panel(x, y + 43, 54, 3, "#f5e050");
    if (im && im.complete && im.naturalWidth) g.drawImage(im, x + 7, y + 3, 40, 40); else icono(TFALL[k], x + 9, y + 5, 36);
    if (dentro(x, y, 54, 46)) tip = { n, l: [] };
    hits.push({ x, y, w: 54, h: 46, f: () => tab = i });
  });
  const rs = Object.keys(REC).filter(k => REC[k].c === TABS[tab][0]);
  for (let i = 0; i < 40; i++) {
    const id = rs[i], x = px + 402 + (i % 8) * 44, y = py + 98 + Math.floor(i / 8) * 44;
    if (!id) { ranura(x, y); continue; }
    const r = REC[id], ok = !r.m && Object.entries(r.i).every(([k, v]) => have(k) >= v);
    ranura(x, y, id, 0, !ok, { n: IT[id][0] + (r.o > 1 ? " x" + r.o : ""), id, rec: r, l: r.m ? ["Solo en máquina de ensamblaje"] : ["Clic: fabricar"] }, () => fabricar(id));
    if (r.m) { g.fillStyle = "#e0a030"; g.font = "bold 10px Consolas, monospace"; g.fillText("M", x + 4, y + 4); }
  }
  g.font = "11px Consolas, monospace"; g.fillStyle = "#888"; g.fillText("M = solo en ensamblaje (F con la máquina)", px + 402, py + ph - 24);
  const bx = px + 16, by = py + ph - 34, bw = 190, ok = confirmarBorrar > 0;                      // botón de nueva partida
  panel(bx, by, bw, 22, ok ? "#a33" : "#4a2a2a"); g.font = "12px Consolas, monospace"; g.fillStyle = "#fff"; g.fillText(ok ? "¿Seguro? Pulsa otra vez" : "Nueva partida (borra todo)", bx + 8, by + 5);
  hits.push({ x: bx, y: by, w: bw, h: 22, f: nuevaPartida });
}
function dibujarTip() {
  if (!tip) return;
  const L = [{ t: tip.n, c: "#fff", id: tip.id }];
  if (tip.rec) for (const [k, v] of Object.entries(tip.rec.i)) L.push({ t: `${IT[k][0]}: ${have(k)}/${v}`, c: have(k) >= v ? "#8fe08f" : "#ff8a8a", id: k });
  for (const t of tip.l || []) L.push({ t, c: "#f5e050" });
  g.font = "12px Consolas, monospace";
  const w = Math.max(...L.map(l => g.measureText(l.t).width + (l.id ? 20 : 0))) + 20, h = 10 + L.length * 20;
  const tx = Math.min(mouse.x + 14, cv.width - w - 4), ty = Math.min(mouse.y + 14, cv.height - h - 4);
  panel(tx, ty, w, h, "rgba(10,10,10,.92)");
  L.forEach((l, i) => { const y = ty + 5 + i * 20; if (l.id) mini(l.id, tx + 18, y + 8, 16); g.fillStyle = l.c; g.fillText(l.t, tx + 10 + (l.id ? 20 : 0), y + 2); });
}
function infoEnt(e) {
  const c = n => Math.round(n / 0.8) / 10 + " carbón", red = e => e.net == null ? "sin poste cerca" : e.sat > 0 ? Math.round(e.sat * 100) + "%" : "sin electricidad";
  const nombre = IT[e.item][0], N = NETS[e.net];
  if (e.t === "d") return [nombre + ": " + IT[e.o][0].toLowerCase().replace("mena de ", ""), e.el ? "Energía: " + red(e) : "Combustible: " + c(e.fuel), "Salida: " + e.out.length, ore(e.x, e.y) ? "Mineral restante: " + restante(e.x, e.y) : "AGOTADA: no queda mineral"];
  if (e.t === "f") return [nombre, `Entrada: ${e.inp ? IT[e.inp][0] + " x" + e.n : "-"}`, e.el ? "Energía: " + red(e) : "Combustible: " + c(e.fuel), "Salida: " + e.out.length];
  if (e.t === "a") return [nombre, "Receta: " + (e.rec ? IT[e.rec][0] : "ninguna (F)"), "Energía: " + red(e), "Salida: " + e.out.length];
  if (e.t === "o") return [nombre, "Combustible: " + c(e.fuel), "Agua: " + (e.agua ? "sí" : "NO (tuberías hasta una bomba)"), e.on ? "Produciendo vapor" : "Apagada"];
  if (e.t === "g") return [nombre, e.steam ? "Con vapor: 900 kW" : "Sin vapor (pégalo a una caldera encendida)", e.net == null ? "Sin poste cerca" : "Conectado a la red"];
  if (e.t === "e") return [nombre, N ? `Red: produce ${N.prod} kW / pide ${N.dem} kW` : "Red sin máquinas"];
  if (e.t === "u") return [nombre, e.role === "in" ? (e.par ? "Entrada: túnel de " + e.L + " casillas" : "Entrada sin salida (pon otra detrás)") : (e.par ? "Salida del túnel" : "Salida sin entrada"), "Objetos dentro: " + e.it.length];
  if (e.t === "w") return [nombre, "Bombea agua a las tuberías"];
  if (e.t === "x") return [nombre, "Produce 42 kW de media", e.net == null ? "Sin poste cerca" : "Conectado a la red"];
  if (e.t === "i") return [nombre, "Mueve de atrás hacia adelante", "Energía: " + red(e)];
  if (e.t === "k") return ["Cofre", ...Object.keys(e.inv).filter(k => e.inv[k]).map(k => `${IT[k][0]}: ${e.inv[k]}`)];
  return null;
}
function dibujar() {
  const W = cv.width, H = cv.height; hits = []; tip = null;
  const x0 = Math.floor(P.x - W / 2 / T) - 1, x1 = Math.ceil(P.x + W / 2 / T) + 1, y0 = Math.floor(P.y - H / 2 / T) - 1, y1 = Math.ceil(P.y + H / 2 / T) + 1;
  const arboles = [], pintarArbol = ([v, sx, sy]) => {
    const im = ARB[v];
    if (lista(im)) g.drawImage(im, sx + T / 2 - 36, sy + T - 70, 72, 72); else { g.fillStyle = "#2f6b2f"; g.beginPath(); g.arc(sx + T / 2, sy - 6, 22, 0, 7); g.fill(); }
  };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const sx = Math.round((x - P.x) * T + W / 2), sy = Math.round((y - P.y) * T + H / 2);
    if (water(x, y)) aguaTile(x, y, sx, sy);
    else {
      const bm = bioma(x, y); suelo(x, y, sx, sy, bm);
      const ar = arbolEn(x, y, bm[3]); if (ar >= 0 && !get(x, y)) arboles.push([ar, sx, sy, y]);
    }
    const o = ore(x, y);
    if (o) {
      const tex = [IMG[o], IMG2[o]].filter(lista);          // variedad: cada casilla elige una de las texturas
      if (tex.length) g.drawImage(tex[Math.floor(hs(x, y, 30) * tex.length)], sx, sy, T, T);
      else { g.fillStyle = IT[o][1]; for (let k = 0; k < 5; k++) g.fillRect(sx + 4 + hs(x, y, 10 + k) * (T - 11), sy + 4 + hs(x, y, 20 + k) * (T - 11), 5, 5); }
    }
  }
  for (const e of ents.values()) dibujarEnt(e, Math.round((e.x - P.x) * T + W / 2), Math.round((e.y - P.y) * T + H / 2), 1);
  g.strokeStyle = "#d8b25a"; g.lineWidth = 2;
  for (const [a, b] of LINKS) { g.beginPath(); g.moveTo(Math.round((a.x - P.x) * T + W / 2) + T / 2, Math.round((a.y - P.y) * T + H / 2) + 6); g.lineTo(Math.round((b.x - P.x) * T + W / 2) + T / 2, Math.round((b.y - P.y) * T + H / 2) + 6); g.stroke(); }
  for (const a of arboles) if (a[3] <= Math.floor(P.y)) pintarArbol(a);       // árboles detrás del jugador
  const m = mt(), hx = Math.round((m.x - P.x) * T + W / 2), hy = Math.round((m.y - P.y) * T + H / 2), e = get(m.x, m.y);
  if (!open) {
    if (sel === "pe") { g.fillStyle = "rgba(255,230,100,.18)"; g.fillRect(hx - 2 * T, hy - 2 * T, 5 * T, 5 * T); }
    if (sel && !e) dibujarEnt({ t: COLOC[sel], item: sel, sat: 1, kw: 0, r: rot, it: [], out: [], fuel: 1, tm: 0, o: ore(m.x, m.y), rec: null }, hx, hy, 0.5);
    g.strokeStyle = cerca(m.x, m.y) ? "rgba(255,255,255,.8)" : "rgba(255,80,80,.8)"; g.lineWidth = 1; g.strokeRect(hx + 0.5, hy + 0.5, T - 1, T - 1);
  }
  dibujarOtros(W, H, true);
  dibujarJugador(W, H);
  dibujarOtros(W, H, false);
  for (const a of arboles) if (a[3] > Math.floor(P.y)) pintarArbol(a);        // árboles delante del jugador

  g.font = "bold 14px Consolas, 'Courier New', monospace"; g.textBaseline = "top";
  panel(10, 10, 250, 44); const tx = lista(logo) ? 56 : 20; if (lista(logo)) g.drawImage(logo, 16, 14, 36, 36);
  g.fillStyle = "#3ad6d6"; g.fillText("MINI-FACTORIO", tx, 18); g.font = "12px Consolas, monospace"; g.fillStyle = "#ddd"; g.fillText("[E] Inventario · [Tab] Mapa", tx, 36);
  if (msgT > 0) { g.font = "bold 14px Consolas, monospace"; g.globalAlpha = Math.min(1, msgT); const w = g.measureText(msg).width + 24; panel(W / 2 - w / 2, 12, w, 28); g.fillStyle = "#f5e050"; g.fillText(msg, W / 2 - w / 2 + 12, 19); g.globalAlpha = 1; }
  if (guardadoT > 0) { g.font = "12px Consolas, monospace"; g.fillStyle = `rgba(255,255,255,${Math.min(1, guardadoT) * 0.8})`; g.fillText("Partida guardada", W - 140, H - 20); }
  if (sel) { g.font = "bold 14px Consolas, monospace"; const t = `Colocando: ${IT[sel][0]} (x${have(sel)})  [R] rotar  [Q] cancelar`, w = g.measureText(t).width + 24; panel(W / 2 - w / 2, H - 70, w, 28); g.fillStyle = "#fff"; g.fillText(t, W / 2 - w / 2 + 12, H - 63); }
  g.font = "12px Consolas, monospace"; g.fillStyle = "rgba(255,255,255,.85)";
  g.fillText("WASD mover · Clic mantenido: minar/colocar · E: inventario · R: rotar · F: cargar/recoger · Mayús+F: receta · Clic der.: quitar · Q: cancelar", 12, H - 20);
  if (!open && !mapa.on && !e) { const o = ore(m.x, m.y); if (o) { const t = IT[o][0] + ": " + restante(m.x, m.y), w = 20 + t.length * 7; panel(mouse.x + 14, mouse.y + 14, w, 24); g.font = "12px Consolas, monospace"; g.fillStyle = "#fff"; g.fillText(t, mouse.x + 24, mouse.y + 20); } }
  if (!open && !mapa.on && e) { const L = infoEnt(e); if (L) { g.font = "12px Consolas, monospace"; const w = Math.max(...L.map(t => g.measureText(t).width)) + 20; panel(mouse.x + 14, mouse.y + 14, w, 10 + L.length * 16); g.fillStyle = "#fff"; L.forEach((t, i) => g.fillText(t, mouse.x + 24, mouse.y + 20 + i * 16)); } }
  dibujarMinimapa(W);
  if (open) { dibujarUI(); dibujarTip(); }
  if (mapa.on) dibujarMapaGrande(W, H);
}

// ===== MAPAS =====
// Se revela lo que has visto (chunks de 16x16 casillas, hasta 40 casillas alrededor de ti). El minimapa muestra la zona cercana;
// con Tab se abre el mapa grande con todo lo explorado. Ninguno dibuja árboles.
const CH = 16, EXPL = new Set(), CMAPA = new Map(), mapa = { on: false, cx: 0, cy: 0, s: 3, drag: false };
const MCOL = { mh: "#8fb8ff", mc: "#ff9a52", ca: "#050505", pi: "#f1e6b0" }, FCOL = ["#4f6e2b", "#6f6f2e", "#6a5231", "#7b5a37", "#b08050", "#caa15f"];
let nuevosCh = 0, exploT = 0;
function colorMapa(x, y) {
  const t = tipo(x, y); if (t === 2) return "#1c5675"; if (t === 1) return "#2c7a8a";
  return MCOL[ore(x, y)] || FCOL[bioma(x, y)[3]];
}
function chunkMapa(cx, cy) {                              // imagen de 16x16 píxeles de un chunk (se crea una vez y se guarda)
  const k = cx + "," + cy; let c = CMAPA.get(k); if (c) return c;
  if (nuevosCh >= 30) return null; nuevosCh++;           // máximo 30 por fotograma para no frenar el juego
  c = document.createElement("canvas"); c.width = c.height = CH; const q = c.getContext("2d");
  for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { q.fillStyle = colorMapa(cx * CH + i, cy * CH + j); q.fillRect(i, j, 1, 1); }
  CMAPA.set(k, c); return c;
}
function explorar() {
  const r = 40;
  for (let cy = Math.floor((P.y - r) / CH); cy <= Math.floor((P.y + r) / CH); cy++)
    for (let cx = Math.floor((P.x - r) / CH); cx <= Math.floor((P.x + r) / CH); cx++) EXPL.add(cx + "," + cy);
}
function pintaMapa(ox, oy, w, h, ccx, ccy, s) {           // zona (ox, oy, w, h) centrada en la casilla (ccx, ccy), s píxeles por casilla
  g.imageSmoothingEnabled = false; nuevosCh = 0;
  const x0 = ccx - w / 2 / s, y0 = ccy - h / 2 / s;
  for (let cy = Math.floor(y0 / CH); cy <= Math.floor((y0 + h / s) / CH); cy++)
    for (let cx = Math.floor(x0 / CH); cx <= Math.floor((x0 + w / s) / CH); cx++) {
      if (!EXPL.has(cx + "," + cy)) continue;
      const c = chunkMapa(cx, cy); if (c) g.drawImage(c, Math.round(ox + (cx * CH - x0) * s), Math.round(oy + (cy * CH - y0) * s), Math.ceil(CH * s), Math.ceil(CH * s));
    }
  g.fillStyle = "#ffb347"; const d = Math.max(2, s);
  for (const e of ents.values()) g.fillRect(ox + (e.x - x0) * s, oy + (e.y - y0) * s, d, d);
  const jx = ox + (P.x - x0) * s, jy = oy + (P.y - y0) * s;
  for (const o of otros.values()) { g.fillStyle = COLJ[o.id % 4]; g.fillRect(ox + (o.x - x0) * s - 3, oy + (o.y - y0) * s - 3, 6, 6); }
  g.fillStyle = "#fff"; g.fillRect(jx - 3, jy - 3, 6, 6); g.strokeStyle = "#000"; g.lineWidth = 1; g.strokeRect(jx - 3.5, jy - 3.5, 7, 7);
  g.imageSmoothingEnabled = true;
}
function dibujarMinimapa(W) {
  const w = 200, h = 200, ox = W - w - 10, oy = 10;
  g.fillStyle = "rgba(0,0,0,.7)"; g.fillRect(ox - 4, oy - 4, w + 8, h + 8);
  g.save(); g.beginPath(); g.rect(ox, oy, w, h); g.clip(); g.fillStyle = "#0b0e11"; g.fillRect(ox, oy, w, h);
  pintaMapa(ox, oy, w, h, P.x, P.y, 2); g.restore();
  g.font = "11px Consolas, monospace"; g.fillStyle = "#ddd"; g.fillText("[Tab] mapa grande", ox + 2, oy + h + 8);
}
function dibujarMapaGrande(W, H) {
  g.fillStyle = "rgba(6,8,10,.97)"; g.fillRect(0, 0, W, H);
  pintaMapa(0, 0, W, H, mapa.cx, mapa.cy, mapa.s);
  g.font = "bold 14px Consolas, monospace"; g.fillStyle = "#fff"; g.fillText("MAPA", 20, 18);
  g.font = "12px Consolas, monospace"; g.fillStyle = "#ccc"; g.fillText("Rueda: zoom · Arrastrar: mover · [Tab] o [Esc]: cerrar", 20, 38);
  [["mh", "Hierro"], ["mc", "Cobre"], ["ca", "Carbón"], ["pi", "Piedra"], ["ed", "Edificios"]].forEach(([k, n], i) => {
    g.fillStyle = k === "ed" ? "#ffb347" : MCOL[k]; g.fillRect(20, 62 + i * 20, 12, 12); g.strokeStyle = "#888"; g.strokeRect(20.5, 62.5 + i * 20, 12, 12);
    g.fillStyle = "#ddd"; g.fillText(n, 40, 62 + i * 20);
  });
}

// ===== MULTIJUGADOR (cliente) =====
// Con servidor.js en marcha, el mundo vive en el servidor. Aquí se envían las órdenes (construir, minar, talar, usar, quitar)
// y se aplican los cambios que él confirma. El inventario es de cada jugador y se guarda en el servidor con su nombre.
const MP = MF.modo === "mp" && MF.mp ? MF.mp : null;
const COLJ = ["#f0a020", "#4aa3ff", "#5ad06b", "#b57bff"];     // color de cada jugador (el de su casco)
const otros = new Map(), enVuelo = new Map();
let miId = 0, ws = null, mpListo = false, mpError = "", posT = 0, invT = 0;
const enviar = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const nuevoOtro = o => ({ id: o.id, nombre: o.nombre, x: o.x, y: o.y, tx: o.x, ty: o.y, d: 0, mov: false, work: false, t: 0, t2: 0 });
function pedirColocar(item, x, y) {                        // el servidor decide; el objeto se descuenta cuando él confirma
  const ahora = Date.now(), k = x + "," + y; let pend = 0;
  for (const [c, v] of enVuelo) { if (ahora - v.t > 800) enVuelo.delete(c); else if (v.item === item) pend++; }
  if (enVuelo.has(k) || have(item) - pend <= 0) return;
  enVuelo.set(k, { t: ahora, item });
  enviar({ t: "col", item, x, y, r: rot, px: P.x, py: P.y });
}
function conectarMP() {
  try { ws = new WebSocket(MP.url); } catch (err) { mpError = "Dirección de servidor no válida."; return; }
  ws.onopen = () => enviar({ t: "hola", nombre: MP.nombre });
  ws.onmessage = ev => { try { mensajeMP(JSON.parse(ev.data)); } catch (err) { console.error(err); } };
  ws.onerror = () => { if (!mpListo) { mpError = mpError || "No se pudo conectar con el servidor."; } };
  ws.onclose = () => { mpError = mpError || (mpListo ? "Se perdió la conexión con el servidor." : "No se pudo conectar con el servidor."); mpListo = false; };
}
function mensajeMP(m) {
  switch (m.t) {
    case "bienvenida":
      miId = m.id; for (const k of Object.keys(inv)) delete inv[k]; Object.assign(inv, m.inv || {});
      if (typeof m.x === "number") { P.x = m.x; P.y = m.y; }
      for (const o of m.otros || []) otros.set(o.id, nuevoOtro(o));
      if (JSON.stringify(m.cfg) !== JSON.stringify(MF.ajustes)) {      // el servidor tiene otro mundo: se vuelve a entrar con el suyo
        try { sessionStorage.setItem("mf_modo", "mp"); sessionStorage.setItem("mf_mp", JSON.stringify({ url: MP.url, nombre: MP.nombre, cfg: m.cfg })); } catch (err) { }
        location.reload();
      }
      break;
    case "mundo":
      ents.clear(); for (const e of m.ents) ents.set(key(e.x, e.y), e);
      TALADOS.clear(); for (const k of m.talados) TALADOS.add(k);
      AGOT.clear(); for (const [k, v] of m.agot) AGOT.set(k, v);
      mpListo = true; break;
    case "dif":
      for (const e of m.ents) ents.set(key(e.x, e.y), e);
      for (const [k, v] of m.agot || []) AGOT.set(k, v);
      break;
    case "col":
      ents.set(key(m.e.x, m.e.y), m.e); enVuelo.delete(key(m.e.x, m.e.y));
      if (m.por === miId) { inv[m.item] = Math.max(0, have(m.item) - 1); if (have(m.item) <= 0 && sel === m.item) sel = null; }
      break;
    case "del": ents.delete(m.k); break;
    case "tala": TALADOS.add(m.k); break;
    case "delta":
      for (const k in m.d) inv[k] = Math.max(0, have(k) + m.d[k]);
      if (m.msg) say(m.msg); break;
    case "no": if (m.k) enVuelo.delete(m.k); if (m.msg) say(m.msg); if (m.fatal) { mpError = m.msg; mpListo = false; } break;
    case "entra": otros.set(m.id, nuevoOtro(m)); say(m.nombre + " se ha unido a la partida."); break;
    case "sale": { const o = otros.get(m.id); otros.delete(m.id); if (o) say(o.nombre + " ha salido de la partida."); break; }
    case "pos":
      for (const j of m.j) { const o = otros.get(j.id); if (o) { o.tx = j.x; o.ty = j.y; o.d = j.d; o.mov = !!j.m; o.work = !!j.w; } }
      break;
    case "cerrado": mpError = m.msg || "El servidor cerró esta partida."; mpListo = false; if (ws) ws.close(); break;
  }
}
function mpTick(dt) {
  for (const o of otros.values()) {                        // movimiento suave de los demás jugadores
    o.x += (o.tx - o.x) * Math.min(1, dt * 10); o.y += (o.ty - o.y) * Math.min(1, dt * 10);
    if (o.mov) o.t += dt; if (o.work) o.t2 += dt;
  }
  posT -= dt; if (posT <= 0) { posT = 0.1; enviar({ t: "pos", x: P.x, y: P.y, d: J.dir, m: J.mov ? 1 : 0, w: J.work ? 1 : 0 }); }
  invT -= dt; if (invT <= 0) { invT = 5; enviar({ t: "inv", inv }); }
}
function etiqueta(nombre, cx, cy, color) {
  g.font = "bold 12px Consolas, monospace"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "#000";
  g.strokeText(nombre, cx, cy - 56); g.fillStyle = color; g.fillText(nombre, cx, cy - 56); g.textAlign = "left";
}
function dibujarOtros(W, H, delante) {                     // los que están más arriba que tú se pintan antes; los de abajo, después
  for (const o of otros.values()) {
    if ((o.y <= P.y) !== delante) continue;
    const cx = (o.x - P.x) * T + W / 2, cy = (o.y - P.y) * T + H / 2, c = o.id % 4;
    pintarSprite(SPRS[c], o.work ? 5 + Math.floor(o.t2 * 4) % 2 : o.mov ? Math.floor(o.t * 9) % 4 : 4, o.d, cx, cy, COLJ[c]);
    etiqueta(o.nombre, cx, cy, COLJ[c]);
  }
}
function dibujarConectando() {
  const W = cv.width, H = cv.height; g.fillStyle = "#0b0e11"; g.fillRect(0, 0, W, H);
  g.font = "bold 18px Consolas, monospace"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = mpError ? "#ff8a8a" : "#f5e050";
  g.fillText(mpError || "Conectando con el servidor...", W / 2, H / 2);
  if (mpError) { g.font = "13px Consolas, monospace"; g.fillStyle = "#ccc"; g.fillText("Pulsa F5 para volver al menú.", W / 2, H / 2 + 30); }
  g.textAlign = "left"; g.textBaseline = "top";
}

// ===== GUARDADO (se guarda en el navegador, no hace falta servidor) =====
// El mundo no se guarda porque se genera siempre igual; solo lo que cambia: inventario, edificios, árboles talados y tu posición.
const CLAVE = "mini-factorio-v1";
let borrando = false, guardadoT = 0, confirmarBorrar = 0;
function guardar() {
  if (borrando || !jugando) return;
  if (MP) { enviar({ t: "inv", inv }); guardadoT = 2; return; }       // en red el mundo lo guarda el servidor
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ v: 1, inv, P, rot, ents: [...ents.values()], talados: [...TALADOS], expl: [...EXPL], agot: [...AGOT], cfg: MF.ajustes, fecha: Date.now() }));
    guardadoT = 2;
  } catch (err) { /* sin permiso o sin espacio: se ignora */ }
}
function cargar() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (!d || d.v !== 1) return false;
    Object.assign(inv, d.inv); P.x = d.P.x; P.y = d.P.y; rot = d.rot || 0;
    for (const e of d.ents) ents.set(key(e.x, e.y), e);
    for (const k of d.talados) TALADOS.add(k);
    for (const k of d.expl || []) EXPL.add(k);
    for (const [k, v] of d.agot || []) AGOT.set(k, v);
    return true;
  } catch (err) { return false; }
}
// ===== MENÚ DE PAUSA (Esc dentro del juego) =====
let pausado = false;
function pausar(v) {
  pausado = v; mouse.down = false; keys = {};
  const pa = document.getElementById("pausa"); if (pa && pa.style) pa.style.display = v ? "flex" : "none";
}
(function () {
  const b = id => document.getElementById(id);
  if (!b("p-seguir")) return;
  b("p-seguir").onclick = () => pausar(false);
  b("p-guardar").onclick = () => { guardar(); if (MP) enviar({ t: "guardar" }); b("p-guardar").textContent = "Partida guardada ✓"; setTimeout(() => { b("p-guardar").textContent = "Guardar partida"; }, 1500); };
  b("p-salir").onclick = () => { guardar(); if (MP && ws) { ws.close(); setTimeout(() => location.reload(), 200); } else location.reload(); };                       // al recargar sin modo, aparece el menú principal
})();
function nuevaPartida() {                                 // hay que pulsar dos veces seguidas
  if (confirmarBorrar > 0) { borrando = true; try { localStorage.removeItem(CLAVE); } catch (err) { } location.reload(); }
  else confirmarBorrar = 4;
}

// ===== BUCLE Y ENTRADA =====
let last = 0;
function bucle(ts) {
  const dt = pausado ? 0 : Math.min((ts - last) / 1000 || 0, 0.05); last = ts;      // en pausa el tiempo no avanza
  if (MP && !mpListo) { dibujarConectando(); requestAnimationFrame(bucle); return; }
  if (!open && !mapa.on) caminar(dt); else J.mov = false;
  exploT -= dt; if (exploT <= 0) { exploT = 0.25; explorar(); }
  accionar(dt); actualizar(dt); if (MP) mpTick(dt); if (msgT > 0) msgT -= dt; if (guardadoT > 0) guardadoT -= dt; if (confirmarBorrar > 0) confirmarBorrar -= dt; dibujar(); requestAnimationFrame(bucle);
}
const ajustar = () => { cv.width = innerWidth; cv.height = innerHeight; };
addEventListener("resize", ajustar); ajustar();
addEventListener("keydown", ev => {
  if (!jugando) return;
  const k = ev.key.toLowerCase(); keys[k] = true;
  if (pausado) { if (k === "escape") pausar(false); return; }
  if (k === "escape" && !open && !mapa.on && !sel) { pausar(true); return; }          // Esc sin nada que cerrar abre la pausa
  if (k === "tab") { ev.preventDefault(); mapa.on = !mapa.on; open = false; mapa.cx = P.x; mapa.cy = P.y; return; }
  if (mapa.on) { if (k === "escape") mapa.on = false; return; }
  if (k === "e") open = !open;
  else if (k === "escape") { if (open) open = false; else sel = null; }
  else if (k === "q") sel = null;
  else if (k === "r") rot = (rot + 1) % 4;
  else if (k === "f") usar(ev.shiftKey);
  if (k.startsWith("arrow")) ev.preventDefault();
});
addEventListener("keyup", ev => { keys[ev.key.toLowerCase()] = false; });
addEventListener("blur", () => { keys = {}; mouse.down = false; });
cv.addEventListener("mousemove", ev => {
  if (mapa.on && mapa.drag) { mapa.cx -= (ev.clientX - mouse.x) / mapa.s; mapa.cy -= (ev.clientY - mouse.y) / mapa.s; }
  mouse.x = ev.clientX; mouse.y = ev.clientY;
});
cv.addEventListener("wheel", ev => { if (!mapa.on) return; ev.preventDefault(); mapa.s = Math.max(0.5, Math.min(10, mapa.s * (ev.deltaY < 0 ? 1.2 : 1 / 1.2))); }, { passive: false });
cv.addEventListener("mousedown", ev => {
  mouse.x = ev.clientX; mouse.y = ev.clientY;
  if (mapa.on) { mapa.drag = ev.button === 0; return; }
  if (open) { if (ev.button === 0) { const h = hits.find(h => dentro(h.x, h.y, h.w, h.h)); if (h) h.f(); } return; }
  if (ev.button === 0) mouse.down = true; else if (ev.button === 2) quitar();
});
addEventListener("mouseup", ev => { if (ev.button === 0) { mouse.down = false; mapa.drag = false; } });
cv.addEventListener("contextmenu", ev => ev.preventDefault());
setInterval(guardar, 10000); addEventListener("beforeunload", guardar); addEventListener("pagehide", guardar);
if (jugando) {
  if (MP) conectarMP();
  else if (MF.modo === "cargar" && cargar()) { msg = "Partida cargada."; msgT = 4; }
  requestAnimationFrame(bucle);
}
