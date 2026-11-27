// ===== SERVIDOR DE MINI-FACTORIO =====
// Sirve los archivos del juego y mantiene el mundo compartido para el modo multijugador.
// Uso:   node servidor.js            (puerto 3000)      node servidor.js 4000   (otro puerto)
// No necesita instalar nada: solo Node.js. El mundo se guarda en mundo.json, en esta misma carpeta.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), vm = require("vm"), os = require("os");
const PUERTO = Number(process.argv[2]) || Number(process.env.PUERTO) || 3000;
const CARPETA = __dirname, ARCHIVO = process.env.MUNDO_ARCHIVO || path.join(CARPETA, "mundo.json");
const MAX_JUGADORES = 8;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json" };

// ---------- puente: código que se ejecuta DENTRO del juego (juego.js) cargado sin pantalla ----------
// El servidor reutiliza la misma simulación del juego, así que máquinas, cintas y energía funcionan igual que en solitario.
function PUENTE() {
  const sucio = new Set(), prev = new Map();
  globalThis.alGastar = (x, y) => sucio.add(kk(x, y));        // casillas de mineral que han cambiado
  const r2 = v => Math.round(v * 100) / 100;
  const firma = e => (e.t === "b" || e.t === "u")             // en las cintas no cuenta la posición exacta de cada objeto
    ? e.t + e.r + (e.role || "") + (e.par || "") + (e.L || "") + e.it.map(i => i.t).join("")
    : JSON.stringify(e, (k, v) => typeof v === "number" && !Number.isInteger(v) ? r2(v) : v);
  const limpia = o => { const r = {}; if (o && typeof o === "object") for (const k of Object.keys(o)) { const v = o[k]; if (/^[a-z]{2,3}$/.test(k) && typeof v === "number" && v >= 0 && v < 1e9) r[k] = Math.floor(v); } return r; };
  const cerca = (pos, x, y) => Math.hypot(x + 0.5 - pos.x, y + 0.5 - pos.y) <= 7;
  function comoJugador(pos, x, y, invC, fn) {                 // ejecuta una acción del juego "como si fuera" ese jugador
    const px = P.x, py = P.y, mio = Object.assign({}, inv);
    for (const k of Object.keys(inv)) delete inv[k];
    Object.assign(inv, invC);
    P.x = pos.x; P.y = pos.y; mouse.x = cv.width / 2 + (x + 0.5 - P.x) * T; mouse.y = cv.height / 2 + (y + 0.5 - P.y) * T;
    open = false; mapa.on = false; msg = "";
    const antes = Object.assign({}, inv);
    try { fn(); } finally {
      var delta = {}, fin = Object.assign({}, inv), texto = msg;
      for (const k of new Set(Object.keys(antes).concat(Object.keys(fin)))) { const d = (fin[k] || 0) - (antes[k] || 0); if (d) delta[k] = d; }
      for (const k of Object.keys(inv)) delete inv[k];
      Object.assign(inv, mio); P.x = px; P.y = py;
    }
    return { delta, msg: texto };
  }
  return {
    tick: dt => actualizar(dt),
    volcar: () => ({ ents: Array.from(ents.values()), talados: Array.from(TALADOS), agot: Array.from(AGOT) }),
    cargar: d => {
      for (const e of d.ents || []) ents.set(key(e.x, e.y), e);
      for (const k of d.talados || []) TALADOS.add(k);
      for (const [k, v] of d.agot || []) AGOT.set(k, v);
    },
    resumen: () => ({ edificios: ents.size }),
    diff: () => {                                              // solo lo que ha cambiado desde la última vez
      const ent = [];
      for (const [k, e] of ents) { const f = firma(e); if (prev.get(k) !== f) { prev.set(k, f); ent.push(e); } }
      for (const k of Array.from(prev.keys())) if (!ents.has(k)) prev.delete(k);
      const ag = []; for (const k of sucio) ag.push([k, AGOT.get(k) || 0]); sucio.clear();
      return { ents: ent, agot: ag };
    },
    colocar: (item, x, y, r, pos) => {                         // devuelve el edificio creado o un texto con el motivo del rechazo
      if (!COLOC[item]) return "Objeto desconocido.";
      if (!cerca(pos, x, y)) return "Está demasiado lejos.";
      if (get(x, y) || water(x, y)) return "Esa casilla no está libre.";
      if (arbolEn(x, y) >= 0) return "Hay un árbol en esa casilla.";
      if (COLOC[item] === "d" && !ore(x, y)) return "La taladradora necesita un yacimiento.";
      if (COLOC[item] === "w" && !D.some(d => water(x + d[0], y + d[1]))) return "La bomba debe ir en la orilla del agua.";
      rot = r & 3; crear(item, x, y);
      const e = get(x, y); prev.set(key(x, y), firma(e)); return e;
    },
    talar: (x, y, pos) => {
      if (!cerca(pos, x, y)) return "Está demasiado lejos.";
      if (get(x, y) || arbolEn(x, y) < 0) return "Ahí no hay ningún árbol.";
      TALADOS.add(x + "," + y); return { k: x + "," + y };
    },
    minar: (x, y, pos) => {
      if (!cerca(pos, x, y)) return "Está demasiado lejos.";
      const o = ore(x, y); if (get(x, y) || !o) return "Ahí no queda mineral.";
      gastar(x, y); return { o };
    },
    accionUsar: (x, y, shift, invC, pos) => {
      if (!get(x, y)) return { delta: {}, msg: "Apunta a una máquina cercana.", e: null };
      const r = comoJugador(pos, x, y, limpia(invC), () => usar(shift));
      const e = get(x, y); if (e) prev.set(key(x, y), firma(e));
      r.e = e || null; return r;
    },
    accionQuitar: (x, y, pos) => {
      if (!get(x, y)) return null;
      const k = key(x, y), r = comoJugador(pos, x, y, {}, () => quitar());
      r.borrado = !get(x, y); if (r.borrado) prev.delete(k);
      return r;
    }
  };
}

// ---------- el mundo ----------
const ORES = ["mh", "mc", "ca", "pi"];
const cfgPorDefecto = () => ({ semilla: 1 + Math.floor(Math.random() * 999999999), ores: Object.fromEntries(ORES.map(k => [k, { on: true, f: 3, s: 3, r: 3 }])) });
function limpiarCfg(c) {                                       // acepta solo valores razonables
  const base = cfgPorDefecto(); if (!c || typeof c !== "object") return base;
  if (Number.isFinite(c.semilla)) base.semilla = c.semilla | 0;
  for (const k of ORES) {
    const o = c.ores && c.ores[k]; if (!o) continue;
    base.ores[k] = { on: o.on !== false, f: Math.min(6, Math.max(0, o.f | 0)), s: Math.min(6, Math.max(0, o.s | 0)), r: Math.min(6, Math.max(0, o.r | 0)) };
  }
  return base;
}
let mundo = null;
const jugadores = new Map();                                    // nombre -> { inv, x, y }  (se guarda con el mundo)
function crearMundo(cfg, datos) {
  const falso = () => new Proxy({}, { get: (t, k) => k === "measureText" ? () => ({ width: 50 }) : (typeof t[k] !== "undefined" ? t[k] : () => { }), set: (t, k, v) => (t[k] = v, true) });
  const lienzo = { getContext: () => falso(), addEventListener() { }, width: 1000, height: 700 };
  class Img { constructor() { this.complete = true; this.naturalWidth = 10; } }
  const almacen = { getItem: () => null, setItem() { }, removeItem() { } };
  const ctx = vm.createContext({
    window: { MF: { modo: "servidor", ajustes: cfg } }, document: { getElementById: () => lienzo, createElement: () => ({ getContext: () => falso(), width: 0, height: 0 }) },
    Image: Img, innerWidth: 1000, innerHeight: 700, addEventListener() { }, setInterval: () => 0, setTimeout: () => 0, requestAnimationFrame() { },
    localStorage: almacen, sessionStorage: almacen, location: { reload() { } }, console
  });
  vm.runInContext(fs.readFileSync(path.join(CARPETA, "juego.js"), "utf8"), ctx, { filename: "juego.js" });
  vm.runInContext("var API = (" + PUENTE.toString() + ")();", ctx);
  const API = vm.runInContext("API", ctx);
  if (datos) API.cargar(datos);
  return { cfg, API };
}
const haySave = () => fs.existsSync(ARCHIVO);
function guardarMundo() {
  const v = mundo.API.volcar();
  const datos = { v: 1, cfg: mundo.cfg, ents: v.ents, talados: v.talados, agot: v.agot, jugadores: Object.fromEntries(jugadores), fecha: Date.now() };
  try { fs.writeFileSync(ARCHIVO + ".tmp", JSON.stringify(datos)); fs.renameSync(ARCHIVO + ".tmp", ARCHIVO); }
  catch (e) { console.error("No se pudo guardar el mundo:", e.message); }
}
function cargarDeDisco() {
  const d = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
  jugadores.clear(); for (const [n, j] of Object.entries(d.jugadores || {})) jugadores.set(n, j);
  mundo = crearMundo(limpiarCfg(d.cfg), d);
}

// ---------- WebSocket mínimo (sin librerías) ----------
const conexiones = new Set(), clientes = new Map();              // todas las conexiones / solo los jugadores ya dentro (id -> cliente)
const redondear = (k, v) => typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;
function trama(texto) {
  const p = Buffer.from(texto, "utf8"), n = p.length; let h;
  if (n < 126) h = Buffer.from([0x81, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, p]);
}
const enviar = (cli, obj) => { if (!cli.socket.destroyed && cli.socket.writable) cli.socket.write(trama(JSON.stringify(obj, redondear))); };
const difundir = (obj, excepto) => { const t = trama(JSON.stringify(obj, redondear)); for (const c of clientes.values()) if (c !== excepto && !c.socket.destroyed) c.socket.write(t); };
function leer(cli) {
  for (; ;) {
    const b = cli.buf; if (b.length < 2) return;
    const fin = !!(b[0] & 0x80), op = b[0] & 0x0f, masc = !!(b[1] & 0x80); let n = b[1] & 0x7f, off = 2;
    if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); off = 4; }
    else if (n === 127) { if (b.length < 10) return; n = Number(b.readBigUInt64BE(2)); off = 10; }
    if (n > 5e6) return cli.socket.destroy();
    const mascara = masc ? b.subarray(off, off + 4) : null; if (masc) off += 4;
    if (b.length < off + n) return;
    const datos = Buffer.from(b.subarray(off, off + n)); if (mascara) for (let i = 0; i < n; i++) datos[i] ^= mascara[i & 3];
    cli.buf = b.subarray(off + n);
    if (op === 8) { try { cli.socket.write(Buffer.from([0x88, 0])); } catch (e) { } return cli.socket.end(); }
    if (op === 9) { if (n < 126) cli.socket.write(Buffer.concat([Buffer.from([0x8a, n]), datos])); }
    else if (op === 1 || op === 0) {
      if (op === 1) cli.frag = []; cli.frag.push(datos);
      if (fin) { const txt = Buffer.concat(cli.frag).toString("utf8"); cli.frag = []; try { mensaje(cli, txt); } catch (e) { console.error("Error con un mensaje:", e); } }
    }
  }
}

// ---------- lógica de la partida ----------
const infoMundo = () => ({ t: "info", cfg: mundo.cfg, edificios: mundo.API.resumen().edificios, jugadores: [...clientes.values()].map(c => c.nombre), guardado: haySave(), max: MAX_JUGADORES });
const libreId = () => { for (let i = 0; ; i++) if (!clientes.has(i)) return i; };
function expulsarATodos(msg, excepto) { for (const c of [...clientes.values()]) if (c !== excepto) { enviar(c, { t: "cerrado", msg }); c.socket.end(); } clientes.clear(); }
function entrar(cli, m) {
  if (clientes.size >= MAX_JUGADORES) return enviar(cli, { t: "no", msg: "La partida está llena.", fatal: true });
  const nombre = String(m.nombre || "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 16) || "Jugador";
  for (const c of clientes.values()) if (c.nombre.toLowerCase() === nombre.toLowerCase()) return enviar(cli, { t: "no", msg: "Ya hay alguien conectado con el nombre «" + nombre + "».", fatal: true });
  cli.id = libreId(); cli.nombre = nombre; cli.unido = true; clientes.set(cli.id, cli);
  const guardado = jugadores.get(nombre) || { inv: {}, x: 0.5 + (cli.id % 3), y: 0.5 };
  jugadores.set(nombre, guardado); cli.x = guardado.x; cli.y = guardado.y; cli.d = 0; cli.m = 0; cli.w = 0;
  enviar(cli, { t: "bienvenida", id: cli.id, cfg: mundo.cfg, inv: guardado.inv, x: cli.x, y: cli.y, otros: [...clientes.values()].filter(c => c !== cli).map(c => ({ id: c.id, nombre: c.nombre, x: c.x, y: c.y })) });
  enviar(cli, Object.assign({ t: "mundo" }, mundo.API.volcar()));
  difundir({ t: "entra", id: cli.id, nombre, x: cli.x, y: cli.y }, cli);
  console.log("  + " + nombre + " se ha unido (" + clientes.size + " jugador/es)");
}
function nuevoMundo(cli, cfg) {
  expulsarATodos("El anfitrión ha creado un mundo nuevo.", cli);
  jugadores.clear(); mundo = crearMundo(limpiarCfg(cfg)); guardarMundo();
  console.log("  Mundo nuevo creado (semilla " + mundo.cfg.semilla + ")"); enviar(cli, infoMundo());
}
function cargarMundo(cli) {
  if (!haySave()) return enviar(cli, { t: "no", msg: "No hay ningún mundo guardado en el servidor." });
  expulsarATodos("El anfitrión ha cargado otro mundo.", cli);
  try { cargarDeDisco(); console.log("  Mundo cargado desde mundo.json"); enviar(cli, infoMundo()); }
  catch (e) { enviar(cli, { t: "no", msg: "No se pudo cargar el mundo guardado." }); }
}
function mensaje(cli, texto) {
  let m; try { m = JSON.parse(texto); } catch (e) { return; }
  if (!m || typeof m.t !== "string") return;
  if (!cli.unido) {                                           // menú: consultar y gestionar el mundo antes de entrar
    if (m.t === "hola") return entrar(cli, m);
    if (m.t === "nuevo") return nuevoMundo(cli, m.cfg);
    if (m.t === "cargar") return cargarMundo(cli);
    return;
  }
  const num = v => Number.isFinite(v) ? v : null, ent = v => Number.isFinite(v) ? Math.floor(v) : null;
  const pos = { x: num(m.px) ?? cli.x, y: num(m.py) ?? cli.y };
  switch (m.t) {
    case "pos": cli.x = num(m.x) ?? cli.x; cli.y = num(m.y) ?? cli.y; cli.d = m.d & 3; cli.m = m.m ? 1 : 0; cli.w = m.w ? 1 : 0; cli.sucio = true;
      Object.assign(jugadores.get(cli.nombre), { x: cli.x, y: cli.y }); break;
    case "inv": { const r = {}; if (m.inv && typeof m.inv === "object") for (const k of Object.keys(m.inv)) { const v = m.inv[k]; if (/^[a-z]{2,3}$/.test(k) && Number.isFinite(v) && v >= 0 && v < 1e9) r[k] = Math.floor(v); } jugadores.get(cli.nombre).inv = r; break; }
    case "col": {
      const x = ent(m.x), y = ent(m.y); if (x === null || y === null) break;
      const r = mundo.API.colocar(String(m.item), x, y, m.r | 0, pos);
      if (typeof r === "string") enviar(cli, { t: "no", msg: r, k: x + "," + y });
      else difundir({ t: "col", e: r, por: cli.id, item: String(m.item) });
      break;
    }
    case "talar": {
      const x = ent(m.x), y = ent(m.y); if (x === null || y === null) break;
      const r = mundo.API.talar(x, y, pos);
      if (typeof r === "string") enviar(cli, { t: "no", msg: r });
      else { difundir({ t: "tala", k: r.k }); enviar(cli, { t: "delta", d: { ma: 4 }, msg: "Has talado un árbol: +4 madera." }); }
      break;
    }
    case "minar": {
      const x = ent(m.x), y = ent(m.y); if (x === null || y === null) break;
      const r = mundo.API.minar(x, y, pos);
      if (typeof r === "string") enviar(cli, { t: "no", msg: r });
      else enviar(cli, { t: "delta", d: { [r.o]: 1 } });
      break;
    }
    case "usar": {
      const x = ent(m.x), y = ent(m.y); if (x === null || y === null) break;
      const r = mundo.API.accionUsar(x, y, !!m.shift, m.inv, pos);
      enviar(cli, { t: "delta", d: r.delta, msg: r.msg });
      if (r.e) difundir({ t: "dif", ents: [r.e], agot: [] });
      break;
    }
    case "quitar": {
      const x = ent(m.x), y = ent(m.y); if (x === null || y === null) break;
      const r = mundo.API.accionQuitar(x, y, pos); if (!r) break;
      enviar(cli, { t: "delta", d: r.delta, msg: r.msg });
      if (r.borrado) difundir({ t: "del", k: x + "," + y });
      break;
    }
    case "guardar": guardarMundo(); enviar(cli, { t: "delta", d: {}, msg: "Mundo guardado en el servidor." }); break;
  }
}

// ---------- servidor HTTP: sirve el juego y atiende las conexiones WebSocket ----------
const servidor = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  if (url === "/mp-info") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ mf: true })); }
  const ruta = path.normalize(path.join(CARPETA, url === "/" ? "index.html" : url));
  if (ruta !== CARPETA && !ruta.startsWith(CARPETA + path.sep)) { res.writeHead(403); return res.end("Prohibido"); }
  if (path.basename(ruta).startsWith("mundo.json") || path.basename(ruta).startsWith(".")) { res.writeHead(404); return res.end("No encontrado"); }
  fs.readFile(ruta, (err, datos) => {
    if (err) { res.writeHead(404); return res.end("No encontrado"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(ruta).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" }); res.end(datos);
  });
});
servidor.on("upgrade", (req, socket) => {
  const clave = req.headers["sec-websocket-key"];
  if (req.url !== "/ws" || !clave) return socket.destroy();
  const acepta = crypto.createHash("sha1").update(clave + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acepta + "\r\n\r\n");
  const cli = { socket, buf: Buffer.alloc(0), frag: [], unido: false };
  conexiones.add(cli); socket.setNoDelay(true);
  socket.on("data", d => { cli.buf = Buffer.concat([cli.buf, d]); leer(cli); });
  const fin = () => {
    if (!conexiones.delete(cli)) return;
    if (cli.unido && clientes.get(cli.id) === cli) {
      clientes.delete(cli.id); difundir({ t: "sale", id: cli.id });
      console.log("  - " + cli.nombre + " ha salido (" + clientes.size + " jugador/es)");
      if (clientes.size === 0) guardarMundo();
    }
  };
  socket.on("close", fin); socket.on("error", fin);
  enviar(cli, infoMundo());                                   // quien se conecta recibe enseguida el estado del servidor
});

// ---------- el reloj del servidor ----------
let ultimo = Date.now(), tPos = 0, tDif = 0, tGuardar = 0, avisado = false;
setInterval(() => {
  const ahora = Date.now(), dt = Math.min((ahora - ultimo) / 1000, 0.1); ultimo = ahora;
  if (clientes.size === 0) return;                            // sin jugadores el mundo se queda quieto
  try { mundo.API.tick(dt); } catch (e) { if (!avisado) { avisado = true; console.error("Error en la simulación:", e); } }
  tPos += dt; tDif += dt; tGuardar += dt;
  if (tPos >= 0.1) {                                          // posiciones de los jugadores
    tPos = 0; const sucios = [...clientes.values()].filter(c => c.sucio);
    if (sucios.length) {
      for (const c of clientes.values()) { const j = sucios.filter(o => o !== c).map(o => ({ id: o.id, x: o.x, y: o.y, d: o.d, m: o.m, w: o.w })); if (j.length) enviar(c, { t: "pos", j }); }
      for (const c of sucios) c.sucio = false;
    }
  }
  if (tDif >= 0.5) { tDif = 0; const d = mundo.API.diff(); if (d.ents.length || d.agot.length) difundir({ t: "dif", ents: d.ents, agot: d.agot }); }
  if (tGuardar >= 30) { tGuardar = 0; guardarMundo(); }
}, 50);

// ---------- arranque ----------
if (haySave()) { try { cargarDeDisco(); console.log("Mundo cargado desde mundo.json"); } catch (e) { console.error("mundo.json está dañado; se crea un mundo nuevo."); mundo = null; } }
if (!mundo) { mundo = crearMundo(cfgPorDefecto()); console.log("Mundo nuevo creado (semilla " + mundo.cfg.semilla + ")"); }
const salir = () => { console.log("\nGuardando el mundo..."); try { guardarMundo(); } catch (e) { } process.exit(0); };
process.on("SIGINT", salir); process.on("SIGTERM", salir);
servidor.listen(PUERTO, () => {
  console.log("\n=== Mini-Factorio: servidor en marcha ===");
  console.log("  En este ordenador:   http://localhost:" + PUERTO);
  for (const lista of Object.values(os.networkInterfaces())) for (const i of lista || []) if (i.family === "IPv4" && !i.internal) console.log("  Para tus amigos:     http://" + i.address + ":" + PUERTO + "   (misma red Wi-Fi o cable)");
  console.log("\nAbre esa dirección, elige Multijugador y pulsa «Conectar». Para apagar el servidor: Ctrl + C.\n");
});
