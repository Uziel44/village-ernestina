/* Panel: precios por noche y temporadas. JS vanilla.
   Se edita una copia y se manda junta con «Guardar cambios»: PUT /api/admin/precios
     { publicado, temporadas: [{clave, nombre, desde, hasta, minimo}], alojamientos: { id: { tarifas: {clave: pesos}, libres } } }
   «publicado» y «libres» se mandan tal cual llegaron: la disponibilidad ahora sale de la planilla de reservas (panel-reservas.js). */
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
  const nombres = sesion.alojamientos;
  const ids = () => Object.keys(nombres);

  const vistaPrecios = $('[data-vista="precios"]');
  const listaPrecios = $("[data-lista]", vistaPrecios);
  const botones = [$("[data-guardar]", vistaPrecios)];
  const estados = [$("[data-estado]", vistaPrecios)];
  const avisar = (texto) => estados.forEach((e) => { e.textContent = texto; e.classList.toggle("es-error", !/^(Guardad|Cargando|Hay cambios|$)/.test(texto)); });
  const marcarCambio = () => {
    sucio = true;
    avisar("Hay cambios sin guardar.");
    botones.forEach((b) => b.classList.add("pendiente"));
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
    if (e.detail !== "precios" || precios || cargando) return;
    cargando = true;
    avisar("Cargando…");
    try {
      precios = (await llamar("GET", "/admin/contenido")).precios;
      avisar("");
      pintarPrecios();
    } catch (err) {
      avisar(err.message || "No pudimos cargar. Probá de nuevo en un momento.");
    } finally { cargando = false; }
  });
  document.addEventListener("panel:salio", () => {
    precios = null; sucio = false;
    listaPrecios.replaceChildren();
    botones.forEach((b) => b.classList.remove("pendiente"));
  });
})();
