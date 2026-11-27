// ===== MENÚ PRINCIPAL =====
// Se ejecuta antes de juego.js. Deja en window.MF el modo de inicio ("nuevo", "cargar" o null si se queda en el menú)
// y los ajustes del mundo. Para empezar a jugar guarda el modo y recarga la página, así el mundo se genera limpio.
(function () {
  const CLAVE_PARTIDA = "mini-factorio-v1", CLAVE_AJUSTES = "mf_ajustes";
  const ORES = [["mh", "Mena de hierro"], ["mc", "Mena de cobre"], ["pi", "Piedra"], ["ca", "Carbón"]];
  const ETQ = ["1/6", "1/3", "1/2", "1", "2", "3", "6"];                   // lo que vale cada posición del deslizador
  const CAMPOS = [["f", "Frecuencia"], ["s", "Tamaño"], ["r", "Riqueza"]];
  const PRESETS = {
    defecto: { n: "Por defecto", d: "Ajustes normales. La forma recomendada de jugar.", v: [3, 3, 3] },
    escasos: { n: "Recursos escasos", d: "Pocos yacimientos, pequeños y pobres. Hay que explorar mucho.", v: [2, 2, 2] },
    abundantes: { n: "Recursos abundantes", d: "Muchos yacimientos, grandes y ricos. Ideal para construir sin prisas.", v: [4, 4, 4] },
    ricos: { n: "Pocos pero ricos", d: "Yacimientos poco frecuentes, pero con muchísimo mineral cada uno.", v: [2, 3, 5] }
  };
  const el = id => document.getElementById(id);
  const semillaAzar = () => 1 + Math.floor(Math.random() * 999999999);
  const porDefecto = () => ({ semilla: semillaAzar(), ores: Object.fromEntries(ORES.map(([k]) => [k, { on: true, f: 3, s: 3, r: 3 }])) });

  function leerAjustes() {                                                  // ajustes guardados, completando lo que falte
    const base = porDefecto();
    try {
      const a = JSON.parse(localStorage.getItem(CLAVE_AJUSTES));
      if (a) {
        if (Number.isFinite(a.semilla)) base.semilla = a.semilla | 0;
        for (const [k] of ORES) if (a.ores && a.ores[k]) Object.assign(base.ores[k], a.ores[k]);
      }
    } catch (e) { }
    return base;
  }
  function leerPartida() {                                                  // datos del mundo guardado, o null
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE_PARTIDA));
      return d && d.ents ? d : null;
    } catch (e) { return null; }
  }
  function presetActual(a) {                                                // nombre del preset que coincide, o "personalizado"
    for (const [id, p] of Object.entries(PRESETS))
      if (ORES.every(([k]) => a.ores[k].on && a.ores[k].f === p.v[0] && a.ores[k].s === p.v[1] && a.ores[k].r === p.v[2])) return id;
    return "personalizado";
  }

  const modo = sessionStorage.getItem("mf_modo");
  sessionStorage.removeItem("mf_modo");
  let aj = leerAjustes();
  if (modo === "cargar") { const d = leerPartida(); if (d && d.cfg) aj = d.cfg; else aj = { semilla: 0, ores: porDefecto().ores }; }   // partidas antiguas: mundo clásico
  let mpDatos = null;
  if (modo === "mp") { try { mpDatos = JSON.parse(sessionStorage.getItem("mf_mp")); } catch (e) { } if (mpDatos && mpDatos.cfg) aj = mpDatos.cfg; }
  window.MF = modo === "mp" && mpDatos && mpDatos.cfg ? { modo: "mp", ajustes: aj, mp: { url: mpDatos.url, nombre: mpDatos.nombre } } : { modo: modo === "mp" ? null : modo, ajustes: aj };
  if (window.MF.modo) { el("menu").style.display = "none"; return; }       // se viene del menú: a jugar

  // ---------- pantallas ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let datosMp = {}; try { datosMp = JSON.parse(localStorage.getItem("mf_mp_datos")) || {}; } catch (e) { }
  const st = { pantalla: "principal", mp: false, nombre: datosMp.nombre || "Jugador", dir: datosMp.dir || "", info: null, err: "", sock: null };
  const panel = el("menu-panel");
  const atras = () => `<button class="btn rojo" data-ir="${st.mp ? "multi" : "uno"}">Atrás</button>`;
  const fecha = t => t ? new Date(t).toLocaleString("es") : "fecha desconocida";
  const vistas = {
    principal: () => `<div class="tit">Menú principal</div>
      <button class="btn" data-ir="uno">Un jugador</button>
      <button class="btn" data-ir="multi">Multijugador</button>
      <button class="btn" data-ir="ajustes">Ajustes</button>
      <div class="sep"></div><button class="btn rojo" data-acc="salir">Salir</button>`,
    uno: () => `<div class="tit">Un jugador</div>
      <button class="btn" data-ir="nuevo">Nuevo mundo</button>
      <button class="btn" data-ir="cargar">Cargar mundo</button>
      <button class="btn rojo" data-ir="principal">Atrás</button>`,
    multi: () => {
      const i = st.info;
      const ficha = i ? `<div class="mundo"><b>Servidor conectado</b><br>Semilla: ${i.cfg.semilla} · Edificios: ${i.edificios}<br>Jugadores (${i.jugadores.length}/${i.max}): ${i.jugadores.length ? i.jugadores.map(esc).join(", ") : "nadie todavía"}<br>${i.guardado ? "Hay un mundo guardado en el servidor." : "Todavía no hay mundo guardado."}</div>
        <button class="btn verde" data-acc="unirse">Unirse a la partida</button>
        <div class="fila2"><button class="btn" data-acc="mpnuevo">Nuevo mundo</button><button class="btn" data-acc="mpcargar" ${i.guardado ? "" : "disabled"}>Cargar mundo</button></div>` : "";
      return `<div class="tit">Multijugador</div>
        <div class="aviso">Una persona ejecuta <b>node servidor.js</b> en la carpeta del juego (o abre <b>iniciar-servidor.bat</b>) y los demás escriben su dirección aquí.</div>
        <div class="barra"><label for="mp-nombre">Nombre</label><input id="mp-nombre" type="text" maxlength="16" value="${esc(st.nombre)}"></div>
        <div class="barra"><label for="mp-dir">Servidor</label><input id="mp-dir" type="text" placeholder="192.168.1.5:3000" value="${esc(st.dir)}" style="width:190px"><button class="mini" data-acc="conectar">Conectar</button></div>
        ${st.err ? `<div class="aviso">${esc(st.err)}</div>` : ""}${ficha}
        <button class="btn rojo" data-ir="principal">Atrás</button>`;
    },
    nuevo: () => {
      const a = leerAjustes(), p = leerPartida(), act = ORES.filter(([k]) => a.ores[k].on).map(([, n]) => n.replace("Mena de ", "").toLowerCase());
      return `<div class="tit">Nuevo mundo</div>
        <div class="info"><b>Semilla:</b> ${a.semilla}<br><b>Minerales:</b> ${act.length ? act.join(", ") : "ninguno"}<br><b>Ajustes:</b> ${PRESETS[presetActual(a)] ? PRESETS[presetActual(a)].n : "Personalizados"}</div>
        ${p ? '<div class="aviso">Ya hay un mundo guardado. Si creas uno nuevo, se reemplazará.</div>' : ""}
        <button class="btn verde" data-acc="crear">Crear mundo</button>
        <button class="btn" data-ir="ajustes">Cambiar ajustes de recursos</button>
        ${atras()}`;
    },
    cargar: () => {
      const p = leerPartida();
      const cuerpo = p ? `<div class="mundo"><b>Mundo guardado</b><br>Semilla: ${p.cfg ? p.cfg.semilla : 0} · Edificios: ${p.ents.length}<br>${fecha(p.fecha)}</div>
        <div class="fila2"><button class="btn verde" data-acc="cargar">Cargar</button><button class="btn" data-acc="borrar">Borrar</button></div>`
        : '<div class="info">No hay ningún mundo guardado todavía.</div>';
      return `<div class="tit">Cargar mundo</div>${cuerpo}${atras()}`;
    },
    ajustes: () => {
      const a = leerAjustes(), pid = presetActual(a);
      const opciones = Object.entries(PRESETS).map(([id, p]) => `<option value="${id}" ${id === pid ? "selected" : ""}>${p.n}</option>`).join("")
        + (pid === "personalizado" ? '<option value="personalizado" selected>Personalizado</option>' : "");
      const filas = ORES.map(([k, n]) => `<div class="fila ${a.ores[k].on ? "" : "apagada"}" data-k="${k}">
        <label class="nom"><input type="checkbox" data-c="on" ${a.ores[k].on ? "checked" : ""}><img src="img/${k}.png" alt=""> ${n}</label>
        ${CAMPOS.map(([c]) => `<div class="ds"><input type="range" min="0" max="6" step="1" value="${a.ores[k][c]}" data-c="${c}"><span class="val">×${ETQ[a.ores[k][c]]}</span></div>`).join("")}
      </div>`).join("");
      return `<div class="tit">Generador de mapas</div>
        <div class="barra"><select id="preset">${opciones}</select><button class="mini rojo" data-acc="reset" title="Restablecer">⟲</button>
          <label for="semilla">Semilla</label><input id="semilla" type="text" inputmode="numeric" value="${a.semilla}"><button class="mini" data-acc="azar" title="Semilla aleatoria">🎲</button></div>
        <div class="desc" id="desc">${PRESETS[pid] ? PRESETS[pid].d : "Ajustes personalizados."}</div>
        <div class="pestana">Recursos</div>
        <div class="tabla"><div class="cab"><span></span><span>Frecuencia</span><span>Tamaño</span><span>Riqueza</span></div>${filas}</div>
        <div class="nota">Frecuencia: cuántos yacimientos hay · Tamaño: lo grandes que son · Riqueza: mineral por casilla (se agota al minar).<br>Estos ajustes se usan al crear un mundo nuevo.</div>
        <button class="btn rojo" data-ir="principal">Atrás</button>`;
    },
    adios: () => `<div class="tit">Hasta pronto</div><div class="info">Ya puedes cerrar esta pestaña. ¡Gracias por jugar!</div><button class="btn" data-ir="principal">Volver al menú</button>`
  };
  function cerrarSock() { const s = st.sock; st.sock = null; if (s) { try { s.close(); } catch (e) { } } }
  function pintar() {
    if (st.pantalla !== "multi") { cerrarSock(); st.info = null; st.err = ""; }                 // al salir de Multijugador se corta la consulta
    panel.className = st.pantalla === "ajustes" ? "ancho" : st.pantalla === "multi" ? "medio" : ""; panel.innerHTML = vistas[st.pantalla]();
  }
  function guardarMp() { try { localStorage.setItem("mf_mp_datos", JSON.stringify({ nombre: st.nombre, dir: st.dir })); } catch (e) { } }
  function normalizarDir(d) {                                               // "192.168.1.5" -> "192.168.1.5:3000"
    d = String(d || "").trim().replace(/^(https?|wss?):\/\//i, "").replace(/\/.*$/, "");
    return !d ? "" : /:\d+$/.test(d) ? d : d + ":3000";
  }
  function conectar() {
    cerrarSock(); st.err = ""; st.info = null;
    const dir = normalizarDir(st.dir);
    if (!dir) { st.err = "Escribe la dirección del servidor, por ejemplo 192.168.1.5:3000."; return pintar(); }
    let ws; try { ws = new WebSocket("ws://" + dir + "/ws"); } catch (e) { st.err = "La dirección no es válida."; return pintar(); }
    st.sock = ws; st.err = "Conectando...";
    const espera = setTimeout(() => { if (st.sock === ws && !st.info) { st.err = "No se pudo conectar. ¿El servidor está encendido y en la misma red?"; cerrarSock(); pintar(); } }, 4000);
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "info") { st.info = m; st.err = ""; clearTimeout(espera); } else if (m.t === "no") st.err = m.msg || "El servidor rechazó la orden.";
      if (st.pantalla === "multi") pintar();
    };
    ws.onclose = () => { if (st.sock !== ws) return; st.sock = null; clearTimeout(espera); st.err = st.info ? "Se cerró la conexión con el servidor." : "No se pudo conectar con el servidor."; st.info = null; if (st.pantalla === "multi") pintar(); };
    ws.onerror = () => { if (st.sock !== ws || st.info) return; clearTimeout(espera); cerrarSock(); st.err = "No se pudo conectar. ¿El servidor está encendido y en la misma red?"; if (st.pantalla === "multi") pintar(); };
    pintar(); st.err = "Conectando...";
  }
  function guardarAjustes(a) { try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(a)); } catch (e) { } }
  function jugar(m) { try { sessionStorage.setItem("mf_modo", m); } catch (e) { } location.reload(); }

  // ---------- acciones ----------
  const acciones = {
    crear: () => { guardarAjustes(leerAjustes()); jugar("nuevo"); },
    cargar: () => jugar("cargar"),
    borrar: () => { if (confirm("¿Borrar el mundo guardado? No se puede deshacer.")) { localStorage.removeItem(CLAVE_PARTIDA); pintar(); } },
    reset: () => { const a = leerAjustes(); for (const [k] of ORES) a.ores[k] = { on: true, f: 3, s: 3, r: 3 }; guardarAjustes(a); pintar(); },
    azar: () => { const a = leerAjustes(); a.semilla = semillaAzar(); guardarAjustes(a); el("semilla").value = a.semilla; },
    conectar,
    unirse: () => {
      if (!st.info) return;
      st.nombre = (st.nombre || "").trim() || "Jugador"; guardarMp();
      try { sessionStorage.setItem("mf_mp", JSON.stringify({ url: "ws://" + normalizarDir(st.dir) + "/ws", nombre: st.nombre, cfg: st.info.cfg })); } catch (e) { }
      cerrarSock(); jugar("mp");
    },
    mpnuevo: () => {
      if (st.sock && confirm("Se creará un mundo nuevo en el servidor con tus ajustes de recursos y se expulsará a quien esté jugando. ¿Continuar?")) st.sock.send(JSON.stringify({ t: "nuevo", cfg: leerAjustes() }));
    },
    mpcargar: () => {
      if (st.sock && confirm("Se cargará el mundo guardado en el servidor y se expulsará a quien esté jugando. ¿Continuar?")) st.sock.send(JSON.stringify({ t: "cargar" }));
    },
    salir: () => { window.close(); setTimeout(() => { st.pantalla = "adios"; pintar(); }, 150); }
  };
  panel.addEventListener("click", ev => {
    const b = ev.target.closest("[data-ir],[data-acc]");
    if (!b) return;
    if (b.dataset.ir) {
      if (b.dataset.ir === "uno" || b.dataset.ir === "multi") st.mp = b.dataset.ir === "multi";
      st.pantalla = b.dataset.ir; pintar();
      if (st.pantalla === "multi" && !st.dir && typeof fetch === "function")                    // si la página la sirve servidor.js, la dirección ya es esta
        fetch("/mp-info").then(r => r.json()).then(j => { if (j && j.mf && !st.dir) { st.dir = location.host; if (st.pantalla === "multi") pintar(); } }).catch(() => { });
    } else if (acciones[b.dataset.acc]) acciones[b.dataset.acc]();
  });
  function refrescarPreset(a) {                                             // actualiza la lista y la descripción sin repintar todo
    const pid = presetActual(a), sel = el("preset");
    if (!sel) return;
    if (pid === "personalizado" && ![...sel.options].some(o => o.value === "personalizado")) sel.add(new Option("Personalizado", "personalizado"));
    sel.value = pid; el("desc").textContent = PRESETS[pid] ? PRESETS[pid].d : "Ajustes personalizados.";
  }
  panel.addEventListener("input", ev => {                                   // deslizadores y casillas
    const t = ev.target;
    if (t.id === "mp-nombre") { st.nombre = t.value; guardarMp(); return; }
    if (t.id === "mp-dir") { st.dir = t.value; guardarMp(); return; }
    const fila = t.closest && t.closest(".fila");
    if (!fila || !t.dataset.c) return;
    const a = leerAjustes(), k = fila.dataset.k, c = t.dataset.c;
    if (c === "on") { a.ores[k].on = t.checked; fila.classList.toggle("apagada", !t.checked); }
    else { a.ores[k][c] = +t.value; fila.querySelectorAll(".ds")[CAMPOS.findIndex(x => x[0] === c)].querySelector(".val").textContent = "×" + ETQ[+t.value]; }
    guardarAjustes(a); refrescarPreset(a);
  });
  panel.addEventListener("change", ev => {
    const t = ev.target;
    if (t.id === "preset" && PRESETS[t.value]) {
      const a = leerAjustes(), v = PRESETS[t.value].v;
      for (const [k] of ORES) a.ores[k] = { on: true, f: v[0], s: v[1], r: v[2] };
      guardarAjustes(a); pintar();
    } else if (t.id === "semilla") {
      const a = leerAjustes(), n = parseInt(String(t.value).replace(/\D/g, ""), 10);
      a.semilla = Number.isFinite(n) ? Math.min(n, 2147483647) : semillaAzar(); t.value = a.semilla; guardarAjustes(a);
    }
  });
  pintar();
})();
