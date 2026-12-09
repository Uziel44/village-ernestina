/* Panel: planilla de reservas por cabaña (pestaña Disponibilidad). JS vanilla.
   Una tabla por mes, como la planilla de Excel: una fila por día, una columna por cabaña y en la celda el nombre y apellido.
   Celda vacía = cabaña libre esa noche. Se puede pegar un bloque copiado de Excel (con o sin fechas y títulos).
   Cada reserva puede marcarse «señado» o «pagado» (barra sobre la tabla) y un nombre se copia a las celdas de al lado
   arrastrando el cuadradito de la esquina, como en Excel (con «Deshacer copia»).
   API: GET /api/admin/contenido (unidades, reservas, pagos) · PUT /api/admin/reservas/AAAA-MM { celdas, pagos } · DELETE /api/admin/reservas/AAAA-MM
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
  let pagos = {};           // { 'AAAA-MM': { 'AAAA-MM-DD': { idCabaña: 'senado' | 'pagado' } } } — solo para celdas con nombre
  let actual = hoy();
  let cargado = false;
  let seleccion = null;     // { dia, unidad } de la celda que se está mirando (la que usan los botones Señado / Pagado)
  let deshacer = null;      // lo que cambió el último relleno, para poder volver atrás

  const vista = $('[data-vista="disponibilidad"]');
  const lista = $("[data-lista]", vista);
  const botonGuardar = $("[data-guardar]", vista);
  const estado = $("[data-estado]", vista);
  const avisar = (texto) => { estado.textContent = texto; estado.classList.toggle("es-error", !/^(Guardad|Cargando|Hay cambios|Se pegaron|Se copió|Se deshizo|Listo|Pegá|$)/.test(texto)); };
  const marcar = (mes) => {
    sucios.add(mes);
    botonGuardar.classList.add("pendiente");
    avisar(`Hay cambios sin guardar en ${[...sucios].sort().map(nombreMes).join(", ")}.`);
  };

  /* ---------- Cambiar una celda ---------- */
  const celdaEn = (dia, unidad) => meses[dia.slice(0, 7)]?.[dia]?.[unidad] ?? "";
  const estadoEn = (dia, unidad) => pagos[dia.slice(0, 7)]?.[dia]?.[unidad] ?? "";
  /* Pone el nombre (y, si se indica, el estado: "senado", "pagado" o "" para ninguno) y devuelve lo que había antes.
     Sin indicar estado, se conserva el que tenía; una celda sin nombre nunca guarda estado. */
  const asignar = (dia, unidad, valor, estado) => {
    const mes = dia.slice(0, 7);
    const antes = { valor: celdaEn(dia, unidad), estado: estadoEn(dia, unidad) };
    meses[mes] ??= {};
    const fila = (meses[mes][dia] ??= {});
    if (valor) fila[unidad] = valor; else delete fila[unidad];
    if (!Object.keys(fila).length) delete meses[mes][dia];
    const marca = !valor ? "" : estado === undefined ? antes.estado : estado;
    if (marca) ((pagos[mes] ??= {})[dia] ??= {})[unidad] = marca;
    else if (pagos[mes]?.[dia]) {
      delete pagos[mes][dia][unidad];
      if (!Object.keys(pagos[mes][dia]).length) delete pagos[mes][dia];
      if (!Object.keys(pagos[mes]).length) delete pagos[mes];
    }
    return antes;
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
    // Si al copiar se perdió la celda vacía de la esquina, los títulos quedan una columna corridos respecto de los datos: se acomodan
    if (modoFechas && columnas && columnas[0] !== undefined) columnas = Object.fromEntries(Object.entries(columnas).map(([j, u]) => [Number(j) + 1, u]));
    const afectados = new Set();
    let hechas = 0;
    const poner = (dia, unidad, valor) => {
      const v = limpiar(valor);
      // Si el nombre es el mismo, se conserva su señado/pagado; si cambia es otra reserva y empieza sin marca
      asignar(dia, unidad, v, celdaEn(dia, unidad) === v ? undefined : "");
      afectados.add(dia.slice(0, 7));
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
  const TEXTO_PAGO = { senado: "señado", pagado: "pagado" };
  const fechaLarga = (dia) => `${Number(dia.slice(8))} de ${MESES[Number(dia.slice(5, 7)) - 1]}`;
  const tablaViva = () => lista.querySelector(".planilla-tabla");

  const mover = (input, df, dc) => {
    const dias = diasDelMes(actual);
    const i = dias.indexOf(input.dataset.dia) + df;
    const j = unidades.findIndex((u) => u.id === input.dataset.unidad) + dc;
    const otro = lista.querySelector(`[data-dia="${dias[i]}"][data-unidad="${unidades[j]?.id}"]`);
    if (otro) { otro.focus({ preventScroll: false }); otro.select(); }
  };

  /* Lo que se ve de cada celda sale de los datos: ocupada, «repite» (mismo nombre que el día anterior) y señado/pagado.
     Se recalcula cuando algo cambia, así que nunca queda un color viejo. */
  const estilos = (t) => {
    if (!t) return;
    const dias = diasDelMes(actual);
    t.querySelectorAll("td input").forEach((inp) => {
      const { dia, unidad } = inp.dataset;
      const valor = celdaEn(dia, unidad);
      const marca = valor ? estadoEn(dia, unidad) : "";
      const i = dias.indexOf(dia);
      inp.classList.toggle("ocupada", !!valor);
      inp.classList.toggle("repite", !!valor && i > 0 && celdaEn(dias[i - 1], unidad) === valor);
      const td = inp.parentElement;
      td.classList.toggle("senado", marca === "senado");
      td.classList.toggle("pagado", marca === "pagado");
      if (marca) td.dataset.marca = marca === "pagado" ? "P" : "S"; else delete td.dataset.marca;
      inp.setAttribute("aria-label", `${inp.dataset.etiqueta}${marca ? `, ${TEXTO_PAGO[marca]}` : ""}`);
    });
  };

  /* Barra «reserva seleccionada»: siempre está, así que al tocar una celda nada se mueve de lugar.
     Dice cuál es la celda y tiene los dos botones: Señado y Pagado (uno u otro; tocar el marcado lo desmarca). */
  let barra = null;
  const actualizarBarra = () => {
    if (!barra) return;
    const nombre = seleccion ? celdaEn(seleccion.dia, seleccion.unidad) : "";
    const marca = nombre ? estadoEn(seleccion.dia, seleccion.unidad) : "";
    const cabana = seleccion ? unidades.find((u) => u.id === seleccion.unidad)?.nombre : "";
    const texto = nombre ? `${cabana}, ${fechaLarga(seleccion.dia)}: ${nombre}`
      : seleccion ? `${cabana}, ${fechaLarga(seleccion.dia)}: está libre. Escribí un nombre para poder marcarla.`
        : "Tocá una celda con nombre para marcarla como señada o pagada.";
    barra.texto.textContent = texto;
    barra.texto.title = texto;
    for (const clave of ["senado", "pagado"]) {
      barra[clave].disabled = !nombre;
      barra[clave].setAttribute("aria-pressed", String(marca === clave));
    }
    barra.deshacer.disabled = !deshacer;
  };
  const cambiarMarca = (clave) => {
    if (!seleccion) return;
    const { dia, unidad } = seleccion;
    const nombre = celdaEn(dia, unidad);
    if (!nombre) return;
    asignar(dia, unidad, nombre, estadoEn(dia, unidad) === clave ? "" : clave);
    marcar(dia.slice(0, 7));
    estilos(tablaViva());
    actualizarBarra();
  };
  const barraReserva = () => {
    const boton2 = (clave, rotulo) => {
      const b = crear("button", "boton boton-linea reserva-marca", crear("span", `marca-chip ${clave}`, clave === "pagado" ? "P" : "S"), rotulo);
      b.type = "button";
      b.addEventListener("click", () => cambiarMarca(clave));
      return b;
    };
    barra = { texto: crear("p", "reserva-texto"), senado: boton2("senado", "Señado"), pagado: boton2("pagado", "Pagado"), deshacer: boton("Deshacer copia", "boton-linea boton-chico reserva-deshacer", deshacerCopia, "Deshacer la última copia") };
    const caja = crear("div", "planilla-reserva", barra.texto, crear("div", "reserva-botones", barra.senado, barra.pagado), barra.deshacer);
    caja.setAttribute("role", "group");
    caja.setAttribute("aria-label", "Reserva seleccionada");
    actualizarBarra();
    return caja;
  };

  /* Deshacer del último relleno: vive en la barra de la reserva (siempre a la vista) y se apaga cuando no hay nada que deshacer */
  const deshacerCopia = () => {
    if (!deshacer) return;
    const cambios = deshacer;
    deshacer = null;
    const tocados = new Set();
    for (const c of [...cambios].reverse()) {
      asignar(c.dia, c.unidad, c.valor, c.estado);
      tocados.add(c.dia.slice(0, 7));
      const inp = lista.querySelector(`[data-dia="${c.dia}"][data-unidad="${c.unidad}"]`);
      if (inp) inp.value = c.valor;
    }
    tocados.forEach((m) => marcar(m));
    estilos(tablaViva());
    actualizarBarra();
    avisar("Se deshizo la copia. Falta guardar.");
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
    const grilla = [];                                   // grilla[día][cabaña] = su casillero
    dias.forEach((dia) => {
      const fecha = new Date(`${dia}T00:00:00Z`);
      const finde = [0, 6].includes(fecha.getUTCDay());
      const fila = crear("tr", finde ? "finde" : "");
      fila.append(Object.assign(crear("th", "planilla-dia", `${Number(dia.slice(8))} ${MESES[Number(dia.slice(5, 7)) - 1].slice(0, 3)}`, crear("small", "", DIAS[fecha.getUTCDay()])), { scope: "row" }));
      const casilleros = [];
      for (const u of unidades) {
        const input = Object.assign(crear("input"), { type: "text", value: celdaEn(dia, u.id), maxLength: MAX_NOMBRE, autocomplete: "off", spellcheck: false });
        input.dataset.dia = dia;
        input.dataset.unidad = u.id;
        input.dataset.etiqueta = `${u.nombre}, ${fechaLarga(dia)}`;
        casilleros.push(input);
        fila.append(crear("td", "", input));
      }
      grilla.push(casilleros);
      cuerpo.append(fila);
    });
    t.append(cuerpo);
    caja.append(t);
    estilos(t);

    /* ----- Relleno: el cuadradito de la esquina de la celda, como en Excel ----- */
    const mango = crear("span", "relleno-mango");
    mango.setAttribute("aria-hidden", "true");
    mango.title = "Arrastralo para copiar este nombre a las celdas de al lado";
    const marco = crear("div", "relleno-marco");
    marco.hidden = true;
    caja.append(marco);
    let arrastre = null;

    const ubicarMango = () => {
      if (arrastre) return;
      const inp = document.activeElement;
      if (inp?.dataset?.dia && t.contains(inp) && celdaEn(inp.dataset.dia, inp.dataset.unidad)) inp.parentElement.append(mango); else mango.remove();
    };
    const lugar = (inp) => [dias.indexOf(inp.dataset.dia), unidades.findIndex((u) => u.id === inp.dataset.unidad)];
    // Las celdas desde el origen hasta donde está el puntero, siguiendo el eje (fila o columna) en el que más se alejó
    const rango = (origen, destino) => {
      const [i0, j0] = lugar(origen);
      const [i1, j1] = lugar(destino);
      const cel = [];
      if (Math.abs(i1 - i0) >= Math.abs(j1 - j0)) for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) cel.push(grilla[i][j0]);
      else for (let j = Math.min(j0, j1); j <= Math.max(j0, j1); j++) cel.push(grilla[i0][j]);
      return cel;
    };
    const dibujar = () => {
      arrastre.marcadas.forEach((c) => c.classList.remove("relleno-destino"));
      const cel = rango(arrastre.origen, arrastre.destino);
      arrastre.marcadas = cel.filter((c) => c !== arrastre.origen);
      arrastre.marcadas.forEach((c) => c.classList.add("relleno-destino"));
      const a = cel[0].getBoundingClientRect();
      const b = cel[cel.length - 1].getBoundingClientRect();
      const cr = caja.getBoundingClientRect();
      const izq = Math.min(a.left, b.left);
      const arr = Math.min(a.top, b.top);
      Object.assign(marco.style, {
        left: `${izq - cr.left + caja.scrollLeft - caja.clientLeft}px`,
        top: `${arr - cr.top + caja.scrollTop - caja.clientTop}px`,
        width: `${Math.max(a.right, b.right) - izq}px`,
        height: `${Math.max(a.bottom, b.bottom) - arr}px`,
      });
      marco.hidden = false;
    };
    const apuntar = () => {
      const debajo = document.elementsFromPoint(arrastre.x, arrastre.y).find((el) => el.tagName === "INPUT" && el.dataset.dia && t.contains(el));
      if (debajo) arrastre.destino = debajo;
      dibujar();
    };
    // Si el puntero llega al borde de lo que se ve, la planilla se desplaza sola (como Excel)
    const empuje = (p, ini, fin) => (p < ini + 28 ? -Math.min(26, (ini + 28 - p) / 2.5) : p > fin - 28 ? Math.min(26, (p - fin + 28) / 2.5) : 0);
    const seguir = () => {
      if (!arrastre) return;
      const r = caja.getBoundingClientRect();
      const dx = empuje(arrastre.x, r.left + (t.querySelector(".planilla-dia")?.offsetWidth ?? 0), r.left + caja.clientWidth);
      const dy = empuje(arrastre.y, r.top + t.tHead.offsetHeight, r.top + caja.clientHeight);
      if (dx || dy) { caja.scrollBy(dx, dy); apuntar(); }
      arrastre.cuadro = requestAnimationFrame(seguir);
    };
    const soltarEscuchas = () => {
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
      window.removeEventListener("pointercancel", alCancelar);
      window.removeEventListener("keydown", alTeclear, true);
    };
    const terminar = () => {
      if (!arrastre) return null;
      cancelAnimationFrame(arrastre.cuadro);
      arrastre.marcadas.forEach((c) => c.classList.remove("relleno-destino"));
      marco.hidden = true;
      caja.classList.remove("rellenando");
      soltarEscuchas();
      const hecho = arrastre;
      arrastre = null;
      return hecho;
    };
    const alMover = (e) => { if (!arrastre) return; arrastre.x = e.clientX; arrastre.y = e.clientY; apuntar(); };
    const alCancelar = () => { terminar(); ubicarMango(); };
    const alTeclear = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); alCancelar(); } };
    const alSoltar = () => {
      const hecho = terminar();
      if (hecho) rellenar(hecho.marcadas, hecho.valor, hecho.estado);
      ubicarMango();
    };
    const rellenar = (destinos, valor, marca) => {
      const cambios = [];
      for (const c of destinos) {
        const antes = asignar(c.dataset.dia, c.dataset.unidad, valor, marca);
        if (antes.valor !== valor || antes.estado !== marca) { cambios.push({ dia: c.dataset.dia, unidad: c.dataset.unidad, ...antes }); c.value = valor; }
      }
      if (!cambios.length) return;
      estilos(t);
      marcar(actual);
      actualizarBarra();
      deshacer = cambios;
      actualizarBarra();
      avisar(`Se copió «${valor}» a ${cambios.length} ${cambios.length === 1 ? "celda" : "celdas"}. Falta guardar.`);
    };

    mango.addEventListener("mousedown", (e) => e.preventDefault());       // la celda no pierde el cursor al agarrar el cuadradito
    mango.addEventListener("pointerdown", (e) => {
      const origen = mango.parentElement?.querySelector("input");
      if (!origen || arrastre || e.button !== 0 || !e.isPrimary) return;
      const valor = celdaEn(origen.dataset.dia, origen.dataset.unidad);
      if (!valor) return;
      e.preventDefault();
      arrastre = { origen, destino: origen, valor, estado: estadoEn(origen.dataset.dia, origen.dataset.unidad), marcadas: [], x: e.clientX, y: e.clientY, cuadro: 0 };
      caja.classList.add("rellenando");
      window.addEventListener("pointermove", alMover);
      window.addEventListener("pointerup", alSoltar);
      window.addEventListener("pointercancel", alCancelar);
      window.addEventListener("keydown", alTeclear, true);
      dibujar();
      arrastre.cuadro = requestAnimationFrame(seguir);
    });

    /* ----- Eventos de la tabla ----- */
    t.addEventListener("input", (e) => {
      const inp = e.target;
      if (!inp.dataset?.dia) return;
      asignar(inp.dataset.dia, inp.dataset.unidad, limpiar(inp.value));
      marcar(inp.dataset.dia.slice(0, 7));
      estilos(t);
      actualizarBarra();
      ubicarMango();
    });
    t.addEventListener("focusin", (e) => {
      const inp = e.target;
      if (!inp.dataset?.dia) return;
      seleccion = { dia: inp.dataset.dia, unidad: inp.dataset.unidad };
      t.querySelectorAll("td.seleccionada").forEach((c) => c.classList.remove("seleccionada"));
      inp.parentElement.classList.add("seleccionada");
      actualizarBarra();
      ubicarMango();
    });
    t.addEventListener("focusout", (e) => { if (!arrastre && !t.contains(e.relatedTarget)) mango.remove(); });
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
    seleccion = null;
    deshacer = null;
    const aviso =[...Object.keys(meses)].length ? "" : crear("p", "aviso-info", "Todavía no cargaste ningún mes. Mientras tanto la web usa las fechas libres que ya tenía. Al guardar el primer mes, la web pasa a usar esta planilla.");
    lista.replaceChildren(barraDeMes(), ayuda(), tiposDeCabana(), aviso, barraReserva(),
      crear("p", "disp-nota planilla-pista", "Para repetir un nombre en otros días o cabañas, tocá la celda y arrastrá el cuadradito de su esquina inferior derecha."),
      tabla(),
      crear("p", "disp-nota", "La web muestra desde el primer mes cargado hasta el último. Los días sin nombre se ven como disponibles, así que cargá cada mes completo antes de guardarlo. Señado y pagado son solo para vos: la web nunca los muestra."));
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
        await llamar("PUT", `/admin/reservas/${mes}`, { celdas: meses[mes] ?? {}, pagos: pagos[mes] ?? {} });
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
      delete pagos[actual];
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
      pagos = JSON.parse(JSON.stringify(c.pagos ?? {}));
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
    cargado = false; unidades = []; meses = {}; pagos = {}; seleccion = null; deshacer = null; barra = null; enServidor = new Set(); sucios = new Set(); actual = hoy();
    lista.replaceChildren();
    botonGuardar.classList.remove("pendiente");
  });
})();
