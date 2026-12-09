/* Panel: planilla de reservas por cabaña (pestaña Disponibilidad). JS vanilla.
   Una tabla por mes, como la planilla de Excel: una fila por día, una columna por cabaña y en la celda el nombre y apellido.
   Celda vacía = cabaña libre esa noche. Se puede pegar un bloque copiado de Excel (con o sin fechas y títulos).
   API: GET /api/admin/contenido (unidades, reservas) · PUT /api/admin/reservas/AAAA-MM { celdas } · DELETE /api/admin/reservas/AAAA-MM
        PUT /api/admin/unidades { tipos: { idCabaña: idTipo | null } }
   Los nombres de huéspedes solo viajan entre este panel y el servidor: la web pública nunca los recibe. Todo texto va con textContent. */
(() => {
  "use strict";

  const sesion = window.ernestinaPanel;
  if (!sesion) return;

  const MAX_NOMBRE = 60;
  const $ = (s, r = document) => r.querySelector(s);
  const crear = (etiqueta, clase, ...hijos) => {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    n.append(...hijos);
    return n;
  };
  const boton = (texto, clase, alHacer, etiqueta) => {
    const b = crear("button", `boton ${clase}`, texto);
    b.type = "button";
    if (etiqueta) b.setAttribute("aria-label", etiqueta);
    b.addEventListener("click", alHacer);
    return b;
  };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const DIAS = ["do", "lu", "ma", "mi", "ju", "vi", "sá"];
  const nombreMes = (mes) => `${MESES[Number(mes.slice(5)) - 1][0].toUpperCase()}${MESES[Number(mes.slice(5)) - 1].slice(1)} ${mes.slice(0, 4)}`;

  /* ---------- Fechas como texto «AAAA-MM-DD» ---------- */
  const sumar = (iso, dias) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
  const diasDelMes = (mes) => {
    const [a, m] = mes.split("-").map(Number);
    const fin = sumar(`${m === 12 ? a + 1 : a}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`, -1);
    const lista = [];
    for (let d = `${mes}-01`; d <= fin; d = sumar(d, 1)) lista.push(d);
    return lista;
  };
  const sumarMeses = (mes, n) => { const [a, m] = mes.split("-").map(Number); const t = a * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

  /* ---------- API ---------- */
  const llamar = async (metodo, ruta, cuerpo) => {
    let r;
    try {
      r = await fetch(`/api${ruta}`, {
        method: metodo,
        headers: { Authorization: `Bearer ${sesion.token()}`, Accept: "application/json", ...(cuerpo ? { "Content-Type": "application/json" } : {}) },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
    } catch (_) { throw new Error("No hay conexión con el servidor. Revisá tu internet e intentá de nuevo."); }
    if (r.status === 401) { sesion.vencida(); throw new Error(""); }
    if (r.status === 204) return null;
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 429 ? "Demasiados intentos seguidos. Esperá un minuto." : r.status === 413 ? "Es demasiado para guardar de una vez." : (typeof datos.error === "string" && datos.error.length < 240 ? datos.error : "Algo salió mal. Probá de nuevo."));
    return datos;
  };

  /* ---------- Estado ---------- */
  let unidades = [];        // [{ id, nombre, tipo }]
  let tipos = {};           // id de tipo -> nombre (el panel ya los conoce)
  let meses = {};           // { 'AAAA-MM': { 'AAAA-MM-DD': { idCabaña: nombre } } } — la copia que se edita
  let enServidor = new Set();   // meses que ya cuentan en la web
  let sucios = new Set();       // meses con cambios sin guardar
  let actual = hoy();
  let cargado = false;

  const vista = $('[data-vista="disponibilidad"]');
  const lista = $("[data-lista]", vista);
  const botonGuardar = $("[data-guardar]", vista);
  const estado = $("[data-estado]", vista);
  const avisar = (texto) => { estado.textContent = texto; estado.classList.toggle("es-error", !/^(Guardad|Cargando|Hay cambios|Se pegaron|Listo|Pegá|$)/.test(texto)); };
  const marcar = (mes) => {
    sucios.add(mes);
    botonGuardar.classList.add("pendiente");
    avisar(`Hay cambios sin guardar en ${[...sucios].sort().map(nombreMes).join(", ")}.`);
  };

  /* ---------- Leer lo que se pega ---------- */
  const sinAcentos = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const MES_POR_NOMBRE = { ene: 1, enero: 1, feb: 2, febrero: 2, mar: 3, marzo: 3, abr: 4, abril: 4, may: 5, mayo: 5, jun: 6, junio: 6, jul: 7, julio: 7, ago: 8, agosto: 8, set: 9, sep: 9, sept: 9, septiembre: 9, oct: 10, octubre: 10, nov: 11, noviembre: 11, dic: 12, diciembre: 12 };
  // «5-dic», «1-enero», «5 dic», «05/12», «5/12/2026»: el año que falta es el que deje la fecha más cerca del mes que se está viendo
  const fechaDe = (texto) => {
    const t = sinAcentos(texto).replace(/\.$/, "");
    let dia, mes, anio;
    let m = /^(\d{1,2})\s*[-\/ ]\s*([a-z]+)$/.exec(t);
    if (m) { dia = Number(m[1]); mes = MES_POR_NOMBRE[m[2]]; }
    else if ((m = /^(\d{1,2})[-\/](\d{1,2})(?:[-\/](\d{2,4}))?$/.exec(t))) { dia = Number(m[1]); mes = Number(m[2]); anio = m[3] ? Number(m[3]) : undefined; if (anio && anio < 100) anio += 2000; }
    if (!dia || !mes || dia > 31) return null;
    if (!anio) {
      const [a, mActual] = actual.split("-").map(Number);
      const distancia = (y) => Math.abs((y * 12 + mes) - (a * 12 + mActual));
      anio = [a - 1, a, a + 1].reduce((mejor, y) => (distancia(y) < distancia(mejor) ? y : mejor));
    }
    const iso = `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    return new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null;
  };
  // «Cabaña 3», «cabana 12», «Villa privada», «Day pass» -> id de unidad
  const unidadDe = (texto) => {
    const t = sinAcentos(texto);
    const c = /^cabana\s*(\d{1,2})$/.exec(t);
    if (c) return unidades.find((u) => u.id === `c${Number(c[1])}`)?.id ?? null;
    if (t === "villa privada" || t === "villa") return unidades.find((u) => u.id === "villa")?.id ?? null;
    if (t === "day pass" || t === "daypass") return unidades.find((u) => u.id === "daypass")?.id ?? null;
    return null;
  };
  const limpiar = (v) => String(v ?? "").replace(/^"|"$/g, "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_NOMBRE);

  /* Aplica el texto copiado de Excel. Con fechas en la primera columna, cada fila va a su día (aunque sea de otro mes);
     sin fechas, se pega desde la celda donde estabas. Si trae los títulos («Cabaña 1»…), las columnas se ubican por nombre. */
  const aplicarTexto = (texto, origen) => {
    const filas = texto.replace(/\r/g, "").split("\n");
    while (filas.length && !filas[filas.length - 1].trim()) filas.pop();
    const celdas = filas.map((f) => f.split("\t"));
    if (!celdas.length) return avisar("Pegá algo copiado de Excel.");

    // Títulos de columnas
    let columnas = null;
    let desde = 0;
    for (let i = 0; i < Math.min(3, celdas.length); i++) {
      const mapa = {};
      celdas[i].forEach((c, j) => { const u = unidadDe(limpiar(c)); if (u) mapa[j] = u; });
      if (Object.keys(mapa).length >= 2) { columnas = mapa; desde = i + 1; break; }
    }
    const datos = celdas.slice(desde);
    if (!datos.length) return avisar("Pegaste solo los títulos. Copiá también las filas con los nombres.");
    const fechas = datos.map((f) => fechaDe(limpiar(f[0])));
    const modoFechas = fechas.filter(Boolean).length >= Math.max(1, Math.ceil(datos.length / 2));
    const afectados = new Set();
    let hechas = 0;
    const poner = (dia, unidad, valor) => {
      const mes = dia.slice(0, 7);
      meses[mes] ??= {};
      const fila = (meses[mes][dia] ??= {});
      const v = limpiar(valor);
      if (v) fila[unidad] = v; else delete fila[unidad];
      if (!Object.keys(fila).length) delete meses[mes][dia];
      afectados.add(mes);
      hechas++;
    };

    if (modoFechas) {
      const mapa = columnas ?? Object.fromEntries(unidades.map((u, i) => [i + 1, u.id]));
      datos.forEach((f, i) => {
        if (!fechas[i]) return;                       // filas sin fecha (por ejemplo, las de precios) no se tocan
        for (const [j, unidad] of Object.entries(mapa)) if (Number(j) > 0 || columnas) poner(fechas[i], unidad, f[j]);
      });
    } else {
      const dias = diasDelMes(actual);
      let fila0 = Math.max(0, dias.indexOf(origen?.dia));
      const col0 = Math.max(0, unidades.findIndex((u) => u.id === origen?.unidad));
      if (!origen) fila0 = 0;
      const mapa = columnas ?? Object.fromEntries(datos[0].map((_, j) => [j, unidades[col0 + j]?.id]).filter(([, id]) => id));
      datos.forEach((f, i) => {
        const dia = dias[fila0 + i];
        if (!dia) return;
        for (const [j, unidad] of Object.entries(mapa)) poner(dia, unidad, f[j]);
      });
      if (fila0 + datos.length > dias.length) avisar(`Se pegaron ${hechas} celdas. Las filas que sobraban pasaban del fin de ${nombreMes(actual)} y se dejaron afuera.`);
    }

    if (!afectados.size) return avisar("No encontré fechas ni lugar donde pegar. Copiá las filas con la fecha en la primera columna, o pegá sobre una celda.");
    afectados.forEach((m) => marcar(m));
    if (!afectados.has(actual)) actual = [...afectados].sort()[0];
    pintar();
    avisar(`Se pegaron ${hechas} celdas en ${[...afectados].sort().map(nombreMes).join(", ")}. Revisá y tocá «Guardar cambios».`);
  };

  /* ---------- Pantalla ---------- */
  const celdaEn = (dia, unidad) => meses[dia.slice(0, 7)]?.[dia]?.[unidad] ?? "";

  const mover = (input, df, dc) => {
    const dias = diasDelMes(actual);
    const i = dias.indexOf(input.dataset.dia) + df;
    const j = unidades.findIndex((u) => u.id === input.dataset.unidad) + dc;
    const otro = lista.querySelector(`[data-dia="${dias[i]}"][data-unidad="${unidades[j]?.id}"]`);
    if (otro) { otro.focus({ preventScroll: false }); otro.select(); }
  };

  const tabla = () => {
    const dias = diasDelMes(actual);
    const caja = crear("div", "planilla");
    caja.tabIndex = -1;
    const t = crear("table", "planilla-tabla");
    t.append(crear("caption", "solo-lector", `Reservas de ${nombreMes(actual)}`));
    const cabeza = crear("tr", "", Object.assign(crear("th", "planilla-esquina", "Día"), { scope: "col" }));
    for (const u of unidades) cabeza.append(Object.assign(crear("th", "", u.nombre), { scope: "col" }));
    t.append(crear("thead", "", cabeza));
    const cuerpo = crear("tbody");
    dias.forEach((dia, i) => {
      const fecha = new Date(`${dia}T00:00:00Z`);
      const finde = [0, 6].includes(fecha.getUTCDay());
      const fila = crear("tr", finde ? "finde" : "");
      fila.append(Object.assign(crear("th", "planilla-dia", `${Number(dia.slice(8))} ${MESES[Number(dia.slice(5, 7)) - 1].slice(0, 3)}`, crear("small", "", DIAS[fecha.getUTCDay()])), { scope: "row" }));
      for (const u of unidades) {
        const valor = celdaEn(dia, u.id);
        const igual = valor && i > 0 && celdaEn(dias[i - 1], u.id) === valor;
        const input = Object.assign(crear("input", `${valor ? "ocupada" : ""}${igual ? " repite" : ""}`.trim()), { type: "text", value: valor, maxLength: MAX_NOMBRE, autocomplete: "off", spellcheck: false });
        input.dataset.dia = dia;
        input.dataset.unidad = u.id;
        input.setAttribute("aria-label", `${u.nombre}, ${Number(dia.slice(8))} de ${MESES[Number(dia.slice(5, 7)) - 1]}`);
        fila.append(crear("td", "", input));
      }
      cuerpo.append(fila);
    });
    t.append(cuerpo);
    caja.append(t);

    t.addEventListener("input", (e) => {
      const inp = e.target;
      if (!inp.dataset?.dia) return;
      const v = limpiar(inp.value);
      const mes = inp.dataset.dia.slice(0, 7);
      meses[mes] ??= {};
      const fila = (meses[mes][inp.dataset.dia] ??= {});
      if (v) fila[inp.dataset.unidad] = v; else delete fila[inp.dataset.unidad];
      if (!Object.keys(fila).length) delete meses[mes][inp.dataset.dia];
      inp.classList.toggle("ocupada", !!v);
      marcar(mes);
    });
    t.addEventListener("keydown", (e) => {
      const inp = e.target;
      if (!inp.dataset?.dia) return;
      if (e.key === "ArrowDown" || (e.key === "Enter" && !e.shiftKey)) { e.preventDefault(); mover(inp, 1, 0); }
      else if (e.key === "ArrowUp" || (e.key === "Enter" && e.shiftKey)) { e.preventDefault(); mover(inp, -1, 0); }
    });
    t.addEventListener("paste", (e) => {
      const inp = e.target;
      if (!inp.dataset?.dia) return;
      const texto = e.clipboardData?.getData("text/plain") ?? "";
      if (!/[\t\n]/.test(texto.replace(/\n$/, ""))) return;   // un solo valor: se pega normal
      e.preventDefault();
      aplicarTexto(texto, { dia: inp.dataset.dia, unidad: inp.dataset.unidad });
    });
    return caja;
  };

  const barraDeMes = () => {
    const opciones = new Set([sumarMeses(hoy(), -1), ...Array.from({ length: 19 }, (_, i) => sumarMeses(hoy(), i)), ...Object.keys(meses), actual]);
    const selector = crear("select", "", ...[...opciones].sort().map((m) => Object.assign(crear("option", "", nombreMes(m)), { value: m, selected: m === actual })));
    selector.setAttribute("aria-label", "Mes");
    selector.addEventListener("change", () => { actual = selector.value; pintar(); });
    const contando = enServidor.has(actual);
    const etiqueta = crear("span", `mes-estado ${contando ? "mes-cuenta" : "mes-no"}`, contando ? "La web usa este mes" : "Este mes todavía no se muestra en la web");
    const barra = crear("div", "planilla-barra",
      boton("‹", "boton-linea boton-flecha", () => { actual = sumarMeses(actual, -1); pintar(); }, "Mes anterior"),
      selector,
      boton("›", "boton-linea boton-flecha", () => { actual = sumarMeses(actual, 1); pintar(); }, "Mes siguiente"),
      etiqueta);
    if (contando) barra.append(boton("Dejar de mostrar este mes", "boton-linea boton-chico", quitarMes));
    return barra;
  };

  const ayuda = () => {
    const area = Object.assign(crear("textarea"), { rows: 5, placeholder: "Pegá acá lo que copiaste de Excel" });
    area.setAttribute("aria-label", "Texto copiado de Excel");
    const detalle = crear("details", "planilla-pegar", crear("summary", "", "Pegar varias filas desde Excel"),
      crear("p", "disp-nota", "En Excel seleccioná las celdas (conviene incluir la columna de fechas y los títulos «Cabaña 1», «Cabaña 2»…), copiá y pegá acá. Cada fila va al día que dice su fecha. También podés pegar directo sobre una celda de la tabla."),
      area,
      boton("Aplicar", "boton-oliva boton-chico", () => { if (area.value.trim()) { aplicarTexto(area.value, null); area.value = ""; } }));
    return detalle;
  };

  const tiposDeCabana = () => {
    const filas = unidades.map((u) => {
      const sel = crear("select", "", Object.assign(crear("option", "", "Ninguno (no cuenta para la web)"), { value: "" }),
        ...Object.entries(tipos).map(([id, nombre]) => Object.assign(crear("option", "", nombre), { value: id })));
      sel.value = u.tipo ?? "";
      sel.setAttribute("aria-label", `Tipo de alojamiento de ${u.nombre}`);
      sel.addEventListener("change", async () => {
        sel.disabled = true;
        try {
          const r = await llamar("PUT", "/admin/unidades", { tipos: { [u.id]: sel.value || null } });
          unidades = r.unidades;
          avisar("Guardado. Se ve en la web al recargarla.");
        } catch (e) { avisar(e.message); sel.value = u.tipo ?? ""; }
        sel.disabled = false;
      });
      return crear("label", "campo", crear("span", "", u.nombre), sel);
    });
    return crear("details", "planilla-tipos", crear("summary", "", "¿Qué tipo de alojamiento es cada cabaña?"),
      crear("p", "disp-nota", "La web muestra un alojamiento como disponible una noche si al menos una de sus cabañas no tiene nombre ese día. Esto se elige una sola vez."),
      crear("div", "planilla-tipos-lista", ...filas));
  };

  const pintar = () => {
    if (!cargado) return;
    const y = window.scrollY;
    const aviso = [...Object.keys(meses)].length ? "" : crear("p", "aviso-info", "Todavía no cargaste ningún mes. Mientras tanto la web usa las fechas libres que ya tenía. Al guardar el primer mes, la web pasa a usar esta planilla.");
    lista.replaceChildren(barraDeMes(), ayuda(), tiposDeCabana(), aviso, tabla(),
      crear("p", "disp-nota", "La web muestra desde el primer mes cargado hasta el último. Los días sin nombre se ven como disponibles, así que cargá cada mes completo antes de guardarlo."));
    window.scrollTo(0, y);
  };

  /* ---------- Guardar y quitar ---------- */
  const guardar = async () => {
    if (!cargado || !sucios.size) return avisar(sucios.size ? "" : "No hay cambios para guardar.");
    botonGuardar.disabled = true;
    const hechos = [];
    try {
      for (const mes of [...sucios].sort()) {
        avisar(`Guardando ${nombreMes(mes)}…`);
        await llamar("PUT", `/admin/reservas/${mes}`, { celdas: meses[mes] ?? {} });
        sucios.delete(mes);
        enServidor.add(mes);
        hechos.push(nombreMes(mes));
      }
      botonGuardar.classList.remove("pendiente");
      avisar(`Guardado: ${hechos.join(", ")}. Se ve en la web al recargarla.`);
    } catch (e) {
      avisar(`${hechos.length ? `Se guardó ${hechos.join(", ")}. ` : ""}${e.message}`);
    } finally {
      botonGuardar.disabled = false;
      pintar();
    }
  };
  botonGuardar.addEventListener("click", guardar);

  const quitarMes = async () => {
    if (!confirm(`¿Dejar de mostrar ${nombreMes(actual)} en la web? Los nombres de ese mes se borran del panel.`)) return;
    try {
      await llamar("DELETE", `/admin/reservas/${actual}`);
      enServidor.delete(actual);
      delete meses[actual];
      sucios.delete(actual);
      if (!sucios.size) botonGuardar.classList.remove("pendiente");
      avisar("Listo. Ese mes ya no se muestra en la web.");
      pintar();
    } catch (e) { avisar(e.message); }
  };

  /* ---------- Cuándo se carga ---------- */
  let cargando = false;
  document.addEventListener("panel:vista", async (e) => {
    if (e.detail !== "disponibilidad" || cargado || cargando) return;
    cargando = true;
    avisar("Cargando…");
    try {
      const c = await llamar("GET", "/admin/contenido");
      unidades = c.unidades;
      tipos = sesion.alojamientos;
      meses = JSON.parse(JSON.stringify(c.reservas ?? {}));
      enServidor = new Set(Object.keys(meses));
      const guardados = Object.keys(meses).sort();
      if (!meses[actual] && guardados.length) actual = guardados.includes(hoy()) ? hoy() : guardados[0];
      cargado = true;
      avisar("");
      pintar();
    } catch (err) {
      avisar(err.message || "No pudimos cargar. Probá de nuevo en un momento.");
    } finally { cargando = false; }
  });
  document.addEventListener("panel:salio", () => {
    cargado = false; unidades = []; meses = {}; enServidor = new Set(); sucios = new Set(); actual = hoy();
    lista.replaceChildren();
    botonGuardar.classList.remove("pendiente");
  });
})();
