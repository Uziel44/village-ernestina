/* Panel: disponibilidad (días ocupados por alojamiento) y precios por temporada. JS vanilla.
   Todo se edita en una copia y se manda junta con «Guardar cambios»: PUT /api/admin/precios
     { publicado: {desde, hasta}, temporadas: [{clave, nombre, desde, hasta, minimo}],
       alojamientos: { id: { tarifas: {clave: pesos}, libres: [[desde, hasta]] } } }
   «libres» son tramos: libre desde la noche «desde» hasta la mañana «hasta» ("" = sigue libre hasta el final del rango).
   En pantalla se trabaja con noches sueltas (un día = una noche) y se convierte de una forma a la otra. Texto siempre con textContent. */
(() => {
  "use strict";

  const sesion = window.ernestinaPanel;
  if (!sesion) return;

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
  const campo = (rotulo, input, clase = "") => {
    const l = crear("label", `campo ${clase}`.trim(), crear("span", "", rotulo), input);
    return l;
  };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  /* ---------- Fechas como texto «AAAA-MM-DD» (sin husos horarios) ---------- */
  const aFecha = (iso) => new Date(`${iso}T00:00:00Z`);
  const aIso = (d) => d.toISOString().slice(0, 10);
  const sumar = (iso, dias) => { const d = aFecha(iso); d.setUTCDate(d.getUTCDate() + dias); return aIso(d); };
  const unaFecha = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && aIso(aFecha(v)) === v;
  const diasEntre = (desde, hasta) => { const lista = []; for (let d = desde; d <= hasta; d = sumar(d, 1)) lista.push(d); return lista; };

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
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 429 ? "Demasiados intentos seguidos. Esperá un minuto." : (typeof datos.error === "string" && datos.error.length < 240 ? datos.error : "Algo salió mal. Probá de nuevo."));
    return datos;
  };

  /* ---------- Estado ---------- */
  let precios = null;      // la copia que se edita
  let sucio = false;
  let elegido = null;      // id del alojamiento que se ve en Disponibilidad
  let modo = "ocupado";    // qué se marca con el calendario
  let inicio = null;       // primer día tocado de un rango, a la espera del segundo
  const nombres = sesion.alojamientos;
  const ids = () => Object.keys(nombres);

  const vistaDisp = $('[data-vista="disponibilidad"]');
  const vistaPrecios = $('[data-vista="precios"]');
  const listaDisp = $("[data-lista]", vistaDisp);
  const listaPrecios = $("[data-lista]", vistaPrecios);
  const botones = [$("[data-guardar]", vistaDisp), $("[data-guardar]", vistaPrecios)];
  const estados = [$("[data-estado]", vistaDisp), $("[data-estado]", vistaPrecios)];
  const avisar = (texto) => estados.forEach((e) => { e.textContent = texto; e.classList.toggle("es-error", !/^(Guardad|Cargando|Hay cambios|$)/.test(texto)); });
  const marcarCambio = () => {
    sucio = true;
    avisar("Hay cambios sin guardar.");
    botones.forEach((b) => b.classList.add("pendiente"));
  };

  /* ---------- Tramos <-> noches libres ---------- */
  const nochesLibres = (libres, { desde, hasta }) => {
    const set = new Set();
    for (const [d, h] of libres) {
      const fin = h === "" ? hasta : sumar(h, -1);
      for (const dia of diasEntre(d < desde ? desde : d, fin > hasta ? hasta : fin)) set.add(dia);
    }
    return set;
  };
  const tramosDe = (set, { desde, hasta }) => {
    const tramos = [];
    let abierto = null;
    for (const dia of diasEntre(desde, hasta)) {
      if (set.has(dia)) { if (!abierto) abierto = dia; }
      else if (abierto) { tramos.push([abierto, dia]); abierto = null; }
    }
    if (abierto) tramos.push([abierto, ""]);
    return tramos;
  };

  /* =====================================================================
     Disponibilidad
     ===================================================================== */
  const marcarRango = (id, a, b, libre) => {
    const [desde, hasta] = a <= b ? [a, b] : [b, a];
    const rango = precios.publicado;
    const set = nochesLibres(precios.alojamientos[id].libres, rango);
    for (const dia of diasEntre(desde < rango.desde ? rango.desde : desde, hasta > rango.hasta ? rango.hasta : hasta)) (libre ? set.add(dia) : set.delete(dia));
    precios.alojamientos[id].libres = tramosDe(set, rango);
    marcarCambio();
    pintarDisp();
  };

  const mesesDelRango = () => {
    const { desde, hasta } = precios.publicado;
    const meses = [];
    for (let m = desde.slice(0, 7); m <= hasta.slice(0, 7); m = sumar(`${m}-28`, 4).slice(0, 7)) meses.push(m);
    return meses;
  };

  const calendarioDelMes = (id, mes, libres) => {
    const [anio, num] = mes.split("-").map(Number);
    const rango = precios.publicado;
    const primero = `${mes}-01`;
    const ultimo = sumar(`${num === 12 ? anio + 1 : anio}-${String(num === 12 ? 1 : num + 1).padStart(2, "0")}-01`, -1);
    const caja = crear("section", "mes");
    const cabeza = crear("div", "mes-cabeza", crear("h3", "", `${MESES[num - 1][0].toUpperCase()}${MESES[num - 1].slice(1)} ${anio}`));
    const enRango = (d) => d >= rango.desde && d <= rango.hasta;
    cabeza.append(
      boton("Todo ocupado", "boton-linea boton-chico", () => marcarRango(id, primero, ultimo, false), `Marcar todo ${MESES[num - 1]} como ocupado`),
      boton("Todo libre", "boton-linea boton-chico", () => marcarRango(id, primero, ultimo, true), `Marcar todo ${MESES[num - 1]} como libre`)
    );
    const grilla = crear("div", "mes-dias");
    for (const d of ["lu", "ma", "mi", "ju", "vi", "sá", "do"]) grilla.append(crear("span", "mes-dia-nombre", d));
    const vacios = (aFecha(primero).getUTCDay() + 6) % 7;
    for (let i = 0; i < vacios; i++) grilla.append(crear("span"));
    for (const dia of diasEntre(primero, ultimo)) {
      const n = Number(dia.slice(8));
      if (!enRango(dia)) { grilla.append(crear("span", "dia dia-fuera", String(n))); continue; }
      const libre = libres.has(dia);
      const b = crear("button", `dia ${libre ? "dia-libre" : "dia-ocupado"}${inicio === dia ? " dia-inicio" : ""}`, String(n));
      b.type = "button";
      b.setAttribute("aria-label", `${n} de ${MESES[num - 1]}: ${libre ? "libre" : "ocupado"}${inicio === dia ? ". Primer día elegido" : ""}`);
      b.setAttribute("aria-pressed", String(!libre));
      b.addEventListener("click", () => {
        if (!inicio) { inicio = dia; pintarDisp(); $(`.dia-inicio`, listaDisp)?.focus(); return; }
        const desde = inicio;
        inicio = null;
        marcarRango(id, desde, dia, modo === "libre");
      });
      grilla.append(b);
    }
    caja.append(cabeza, grilla);
    return caja;
  };

  const pintarDisp = () => {
    if (!precios) return;
    if (!elegido) elegido = ids()[0];
    const rango = precios.publicado;
    const libres = nochesLibres(precios.alojamientos[elegido].libres, rango);

    // Rango que se publica
    const desdeIn = Object.assign(crear("input"), { type: "date", value: rango.desde });
    const hastaIn = Object.assign(crear("input"), { type: "date", value: rango.hasta });
    const cambiarRango = () => {
      if (!unaFecha(desdeIn.value) || !unaFecha(hastaIn.value) || desdeIn.value > hastaIn.value) { avisar("Elegí un rango válido: «hasta» no puede ser antes que «desde»."); return; }
      const viejo = precios.publicado;
      for (const id of ids()) precios.alojamientos[id].libres = tramosDe(nochesLibres(precios.alojamientos[id].libres, viejo), { desde: desdeIn.value, hasta: hastaIn.value });
      precios.publicado = { desde: desdeIn.value, hasta: hastaIn.value };
      inicio = null;
      marcarCambio();
      avisar("Hay cambios sin guardar. Los días que se agregaron al rango quedan ocupados: marcá los que estén libres.");
      pintarDisp();
    };
    desdeIn.addEventListener("change", cambiarRango);
    hastaIn.addEventListener("change", cambiarRango);
    const publicado = crear("div", "disp-rango", campo("Mostrar disponibilidad desde", desdeIn), campo("hasta", hastaIn),
      crear("p", "disp-nota", "Fuera de este rango la web dice «Consultar fechas»."));

    // Alojamientos
    const selector = crear("div", "disp-aloj", ...ids().map((id) => {
      const n = nochesLibres(precios.alojamientos[id].libres, rango).size;
      const b = crear("button", `disp-aloj-item${id === elegido ? " activo" : ""}`, crear("span", "disp-aloj-nombre", nombres[id]), crear("span", "disp-aloj-cuenta", `${n} ${n === 1 ? "noche libre" : "noches libres"}`));
      b.type = "button";
      b.setAttribute("aria-pressed", String(id === elegido));
      b.addEventListener("click", () => { elegido = id; inicio = null; pintarDisp(); });
      return b;
    }));

    // Qué se marca
    const modos = crear("div", "disp-modo");
    modos.setAttribute("role", "group");
    modos.setAttribute("aria-label", "Qué querés marcar");
    for (const [valor, texto] of [["ocupado", "Marcar ocupado"], ["libre", "Marcar libre"]]) {
      const b = crear("button", `disp-modo-item modo-${valor}${modo === valor ? " activo" : ""}`, texto);
      b.type = "button";
      b.setAttribute("aria-pressed", String(modo === valor));
      b.addEventListener("click", () => { modo = valor; pintarDisp(); });
      modos.append(b);
    }
    const ayuda = crear("p", "disp-ayuda", inicio
      ? `Elegiste el día ${Number(inicio.slice(8))} de ${MESES[Number(inicio.slice(5, 7)) - 1]}. Tocá el último día del período (puede ser el mismo día).`
      : "Tocá el primer día y después el último: todo lo del medio queda marcado.");
    if (inicio) ayuda.append(" ", boton("Cancelar", "boton-linea boton-chico", () => { inicio = null; pintarDisp(); }));
    const leyenda = crear("p", "disp-leyenda", crear("span", "dia-muestra dia-libre"), " Libre ", crear("span", "dia-muestra dia-ocupado"), " Ocupado ",
      crear("span", "disp-nota", "Cada día es una noche: si alguien se va el 23, el 23 queda libre para el que llega."));
    const meses = crear("div", "disp-meses", ...mesesDelRango().map((m) => calendarioDelMes(elegido, m, libres)));
    const sinLibres = libres.size ? "" : crear("p", "aviso-info", "Sin ninguna noche libre, la web muestra «Consultar fechas» para este alojamiento.");
    listaDisp.replaceChildren(publicado, selector, modos, ayuda, leyenda, meses, sinLibres);
  };

  /* =====================================================================
     Precios y temporadas
     ===================================================================== */
  const nuevaClave = () => `t${Math.random().toString(16).slice(2, 8)}`;
  const pintarPrecios = () => {
    if (!precios) return;
    const temporadas = crear("section", "hoja temporadas");
    temporadas.append(crear("h2", "", "Temporadas"), crear("p", "disp-nota", "Si dos temporadas coinciden en un día, vale la que está más abajo (por eso Carnaval va última). El mínimo es de noches por reserva."));
    precios.temporadas.forEach((t, i) => {
      const nombre = Object.assign(crear("input"), { type: "text", value: t.nombre, maxLength: 40, autocomplete: "off" });
      const desde = Object.assign(crear("input"), { type: "date", value: t.desde });
      const hasta = Object.assign(crear("input"), { type: "date", value: t.hasta });
      const minimo = Object.assign(crear("input"), { type: "number", value: String(t.minimo), min: "1", max: "60", step: "1", inputMode: "numeric" });
      nombre.addEventListener("input", () => { t.nombre = nombre.value; marcarCambio(); });
      desde.addEventListener("change", () => { t.desde = desde.value; marcarCambio(); });
      hasta.addEventListener("change", () => { t.hasta = hasta.value; marcarCambio(); });
      minimo.addEventListener("input", () => { t.minimo = Number(minimo.value); marcarCambio(); });
      const quitar = boton("Quitar", "boton-linea boton-quitar", () => {
        if (precios.temporadas.length === 1) return avisar("Tiene que quedar al menos una temporada.");
        if (!confirm(`¿Quitar la temporada «${t.nombre}»? También se borran sus precios.`)) return;
        precios.temporadas.splice(i, 1);
        for (const a of Object.values(precios.alojamientos)) delete a.tarifas[t.clave];
        marcarCambio();
        pintarPrecios();
      }, `Quitar la temporada ${t.nombre}`);
      temporadas.append(crear("div", "temporada", campo("Nombre", nombre, "campo-nombre"), campo("Desde", desde), campo("Hasta", hasta), campo("Noches mínimas", minimo, "campo-chico"), quitar));
    });
    temporadas.append(boton("Agregar temporada", "boton-oliva", () => {
      if (precios.temporadas.length >= 12) return avisar("Puede haber hasta 12 temporadas.");
      const ultima = precios.temporadas.at(-1);
      const desde = sumar(ultima.hasta, 1);
      const t = { clave: nuevaClave(), nombre: "Nueva temporada", desde, hasta: sumar(desde, 29), minimo: ultima.minimo };
      precios.temporadas.push(t);
      for (const a of Object.values(precios.alojamientos)) a.tarifas[t.clave] = 0;
      marcarCambio();
      pintarPrecios();
      avisar("Hay cambios sin guardar. Completá el precio de la temporada nueva en cada alojamiento.");
    }));

    const tarifas = crear("div", "tarifas-panel");
    for (const id of ids()) {
      const caja = crear("section", "hoja tarifa-aloj", crear("h2", "", nombres[id]));
      const filas = crear("div", "tarifa-filas");
      for (const t of precios.temporadas) {
        const valor = precios.alojamientos[id].tarifas[t.clave];
        const entrada = Object.assign(crear("input"), { type: "text", inputMode: "numeric", autocomplete: "off", value: valor ? String(valor) : "", placeholder: "Sin precio" });
        entrada.setAttribute("aria-label", `Precio por noche de ${nombres[id]} en ${t.nombre}`);
        entrada.addEventListener("input", () => {
          const n = Number(entrada.value.replace(/\D/g, ""));
          precios.alojamientos[id].tarifas[t.clave] = n;
          entrada.classList.toggle("falta", !n);
          marcarCambio();
        });
        entrada.classList.toggle("falta", !valor);
        filas.append(crear("label", "tarifa-fila", crear("span", "", t.nombre), crear("span", "tarifa-valor", crear("span", "", "$"), entrada, crear("span", "", "por noche"))));
      }
      caja.append(filas);
      tarifas.append(caja);
    }
    listaPrecios.replaceChildren(temporadas, tarifas);
  };

  /* ---------- Guardar ---------- */
  const guardar = async () => {
    if (!precios) return;
    for (const t of precios.temporadas) {
      if (!t.nombre.trim()) return avisar("Escribí el nombre de cada temporada.");
      if (!unaFecha(t.desde) || !unaFecha(t.hasta) || t.desde > t.hasta) return avisar(`Revisá las fechas de «${t.nombre}»: «hasta» no puede ser antes que «desde».`);
      if (!Number.isInteger(t.minimo) || t.minimo < 1) return avisar(`Las noches mínimas de «${t.nombre}» tienen que ser 1 o más.`);
    }
    for (const id of ids()) for (const t of precios.temporadas) {
      if (!(precios.alojamientos[id].tarifas[t.clave] > 0)) return avisar(`Falta el precio de «${nombres[id]}» en «${t.nombre}».`);
    }
    botones.forEach((b) => { b.disabled = true; });
    avisar("Guardando…");
    try {
      precios = await llamar("PUT", "/admin/precios", precios);
      sucio = false;
      botones.forEach((b) => b.classList.remove("pendiente"));
      pintarDisp();
      pintarPrecios();
      avisar("Guardado. Se ve en la web al recargarla.");
    } catch (e) {
      avisar(e.message);
    } finally {
      botones.forEach((b) => { b.disabled = false; });
    }
  };
  botones.forEach((b) => b.addEventListener("click", guardar));

  /* ---------- Cuándo se carga ---------- */
  let cargando = false;
  document.addEventListener("panel:vista", async (e) => {
    if (!["disponibilidad", "precios"].includes(e.detail) || precios || cargando) return;
    cargando = true;
    avisar("Cargando…");
    try {
      precios = (await llamar("GET", "/admin/contenido")).precios;
      elegido = ids()[0];
      avisar("");
      pintarDisp();
      pintarPrecios();
    } catch (err) {
      avisar(err.message || "No pudimos cargar. Probá de nuevo en un momento.");
    } finally { cargando = false; }
  });
  document.addEventListener("panel:salio", () => {
    precios = null; sucio = false; inicio = null; elegido = null;
    listaDisp.replaceChildren(); listaPrecios.replaceChildren();
    botones.forEach((b) => b.classList.remove("pendiente"));
  });
})();
