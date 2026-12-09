/* Panel: fotos de los alojamientos y tarjetas de «Experiencias» (pestañas de panel.html). JS vanilla. API del servidor:
     GET  /api/admin/contenido                  -> { alojamientos: { id: [url, ...] }, experiencias: [{ id, title, text, image }] }
     POST /api/admin/foto                       -> { url }  (el cuerpo es la foto, ya achicada)
     PUT  /api/admin/alojamientos/:id/fotos     -> { fotos: [url, ...] }  la primera es la de perfil
     POST /api/admin/experiencias, PUT/DELETE /api/admin/experiencias/:id, POST .../:id/mover
   Las fotos se achican en el navegador (WebP, máximo 1600 px de lado) antes de subirlas. Todo texto se pone con textContent. */
(() => {
  "use strict";

  const sesion = window.ernestinaPanel;
  if (!sesion) return;

  const MAX_LADO = 1600;
  const CALIDAD = 0.85;
  const MAX_FOTOS = 12;
  const MAX_EXPERIENCIAS = 12;
  const $ = (selector, raiz = document) => raiz.querySelector(selector);
  const crear = (etiqueta, clase, ...hijos) => {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    nodo.append(...hijos);
    return nodo;
  };
  const boton = (texto, clase, alHacer, etiqueta) => {
    const b = crear("button", `boton ${clase}`, texto);
    b.type = "button";
    if (etiqueta) b.setAttribute("aria-label", etiqueta);
    b.addEventListener("click", alHacer);
    return b;
  };

  const ICONOS = {
    papelera: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
    estrella: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  };
  const icono = (nombre, texto, clase, alHacer, etiqueta, visible) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "icono");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICONOS[nombre]);
    svg.append(path);
    if (!alHacer) return svg;
    const b = boton("", clase, alHacer, etiqueta);
    b.title = texto;
    b.append(svg);
    if (visible) b.append(crear("span", "", visible));
    return b;
  };

  /* ---------- API ---------- */
  class ErrorApi extends Error {}
  const MENSAJES = {
    0: "No hay conexión con el servidor. Revisá tu internet e intentá de nuevo.",
    404: "Eso ya no existe. Actualizamos la lista.",
    413: "La imagen es demasiado grande. Probá con otra.",
    429: "Demasiados intentos seguidos. Esperá un minuto.",
  };
  const llamar = async (metodo, ruta, cuerpo) => {
    const cab = { Authorization: `Bearer ${sesion.token()}`, Accept: "application/json" };
    let datos;
    if (cuerpo instanceof Blob) { datos = cuerpo; cab["Content-Type"] = "application/octet-stream"; }
    else if (cuerpo !== undefined) { datos = JSON.stringify(cuerpo); cab["Content-Type"] = "application/json"; }
    let r;
    try { r = await fetch(`/api${ruta}`, { method: metodo, headers: cab, body: datos }); }
    catch (_) { throw new ErrorApi(MENSAJES[0]); }
    if (r.status === 401) { sesion.vencida(); throw new ErrorApi(""); }
    if (r.status === 204) return null;
    const cuerpoR = await r.json().catch(() => ({}));
    if (!r.ok) {
      const propio = typeof cuerpoR.error === "string" && cuerpoR.error.length < 240 ? cuerpoR.error : "";
      throw new ErrorApi(MENSAJES[r.status] || propio || "Algo salió mal. Probá de nuevo.");
    }
    return cuerpoR;
  };
  const mensajeDe = (e) => (e instanceof ErrorApi ? e.message : "Algo salió mal. Probá de nuevo.");

  /* ---------- Fotos: se achican en el navegador ---------- */
  const aBlob = (canvas, tipo) => new Promise((resolve) => canvas.toBlob(resolve, tipo, CALIDAD));
  const achicar = (archivo) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = async () => {
      URL.revokeObjectURL(url);
      if (!img.naturalWidth || !img.naturalHeight) return reject(new Error("vacia"));
      const k = Math.min(1, MAX_LADO / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; // los PNG con fondo transparente quedan sobre blanco
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      let salida = await aBlob(c, "image/webp");
      if (!salida || salida.type !== "image/webp") salida = await aBlob(c, "image/jpeg");
      if (salida) resolve(salida); else reject(new Error("blob"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
    img.src = url;
  });
  const NO_LEE = "No pudimos leer esa imagen. Probá con una foto JPG, PNG o WebP.";
  const subirFoto = async (archivo) => {
    let chica;
    try { chica = await achicar(archivo); } catch (_) { throw new ErrorApi(NO_LEE); }
    return (await llamar("POST", "/admin/foto", chica)).url;
  };

  let datos = null;
  const cargar = async () => {
    datos = await llamar("GET", "/admin/contenido");
    return datos;
  };

  /* =====================================================================
     Alojamientos: fotos de cada uno
     ===================================================================== */
  const vistaAloj = $('[data-vista="alojamientos"]');
  const listaAloj = $("[data-lista]", vistaAloj);
  const estadoAloj = $("[data-estado]", vistaAloj);

  const tarjetaAloj = (id, nombre, fotos) => {
    const caja = crear("article", "aloj");
    const aviso = crear("p", "aviso-panel aloj-aviso");
    aviso.setAttribute("role", "status");
    const ocupado = (si, texto = "") => {
      caja.setAttribute("aria-busy", String(si));
      caja.classList.toggle("ocupado", si);
      caja.querySelectorAll("button, input").forEach((b) => { b.disabled = si; });
      aviso.textContent = texto;
    };
    const guardarLista = async (nueva, texto) => {
      ocupado(true, texto);
      try {
        const r = await llamar("PUT", `/admin/alojamientos/${id}/fotos`, { fotos: nueva });
        datos.alojamientos[id] = r.fotos;
        pintarAloj();
      } catch (e) {
        ocupado(false, mensajeDe(e));
      }
    };

    // Foto de perfil, grande
    const perfil = crear("div", "aloj-perfil");
    const img = Object.assign(crear("img"), { src: fotos[0], alt: `Foto de perfil de ${nombre}` });
    perfil.append(img, crear("span", "aloj-marca", "Foto de perfil"));

    // Miniaturas
    const tira = crear("ul", "aloj-fotos");
    fotos.forEach((url, i) => {
      const miniatura = Object.assign(crear("img"), { src: url, alt: `Foto ${i + 1} de ${nombre}`, loading: "lazy" });
      const quitar = icono("papelera", "Eliminar esta foto", "boton-icono boton-icono-quitar", () => confirmarQuitar(url), `Eliminar la foto ${i + 1} de ${nombre}`);
      if (fotos.length === 1) { quitar.disabled = true; quitar.title = "Tiene que quedar al menos una foto."; }
      const pie = i === 0
        ? crear("span", "aloj-chip", icono("estrella"), "Foto de perfil")
        : icono("estrella", "Usar de perfil", "boton-icono boton-icono-perfil", () => guardarLista([url, ...fotos.filter((f) => f !== url)], "Cambiando la foto de perfil…"), `Usar la foto ${i + 1} de ${nombre} como perfil`, "Usar de perfil");
      tira.append(crear("li", i === 0 ? "es-perfil" : "", miniatura, quitar, pie));
    });

    // Eliminar: pide confirmación en un cuadro aparte
    const confirmarQuitar = (url) => pedirConfirmacion({
      titulo: "¿Eliminar esta foto?",
      texto: `Se saca de ${nombre} y se borra del servidor. Esta acción no se puede deshacer.`,
      alConfirmar: () => guardarLista(fotos.filter((f) => f !== url), "Eliminando…"),
    });

    // Subir: elegir o soltar archivos
    const entrada = Object.assign(crear("input"), { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif,image/avif", multiple: true, hidden: true });
    const subir = async (archivos) => {
      const lista = [...archivos].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif)$/i.test(f.name));
      if (!lista.length) return (aviso.textContent = "Elegí fotos JPG, PNG o WebP.");
      const lugar = MAX_FOTOS - fotos.length;
      if (lugar <= 0) return (aviso.textContent = `Ya tiene ${MAX_FOTOS} fotos, que es el máximo. Eliminá alguna para subir otra.`);
      const entran = lista.slice(0, lugar);
      ocupado(true);
      const urls = [];
      try {
        for (const [i, f] of entran.entries()) {
          aviso.textContent = `Subiendo ${i + 1} de ${entran.length}…`;
          urls.push(await subirFoto(f));
        }
        const r = await llamar("PUT", `/admin/alojamientos/${id}/fotos`, { fotos: [...fotos, ...urls] });
        datos.alojamientos[id] = r.fotos;
        pintarAloj();
        const nueva = [...listaAloj.querySelectorAll(".aloj")].find((a) => a.dataset.id === id);
        const resto = lista.length - entran.length;
        if (nueva && resto) $(".aloj-aviso", nueva).textContent = `Se subieron ${entran.length}. ${resto === 1 ? "Una foto quedó afuera" : `${resto} fotos quedaron afuera`} por el máximo de ${MAX_FOTOS}.`;
      } catch (e) {
        ocupado(false, mensajeDe(e));
        if (urls.length) aviso.textContent += " Las fotos que sí se subieron no se guardaron; volvé a intentar.";
      }
    };
    entrada.addEventListener("change", () => { const f = entrada.files; if (f && f.length) subir(f); entrada.value = ""; });
    const elegir = crear("label", "boton boton-oliva aloj-subir", `Subir fotos`, entrada);
    caja.addEventListener("dragover", (e) => { if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); caja.classList.add("soltando"); } });
    caja.addEventListener("dragleave", (e) => { if (!caja.contains(e.relatedTarget)) caja.classList.remove("soltando"); });
    caja.addEventListener("drop", (e) => { e.preventDefault(); caja.classList.remove("soltando"); if (e.dataTransfer?.files?.length && caja.getAttribute("aria-busy") !== "true") subir(e.dataTransfer.files); });

    caja.dataset.id = id;
    caja.append(
      crear("div", "aloj-cabeza", crear("h2", "", nombre), crear("p", "aloj-cuenta", `${fotos.length} de ${MAX_FOTOS} fotos`), elegir),
      perfil, tira, aviso
    );
    return caja;
  };

  const pintarAloj = () => {
    const nombres = sesion.alojamientos;
    const ids = Object.keys(nombres);
    // Índice: todos los tipos de alojamiento, con su foto de perfil; al tocar uno se baja a su tarjeta
    const indice = crear("nav", "aloj-indice");
    indice.setAttribute("aria-label", "Tipos de alojamiento");
    for (const id of ids) {
      const fotos = datos.alojamientos[id] || [];
      const b = crear("button", "aloj-indice-item",
        Object.assign(crear("img"), { src: fotos[0] || "", alt: "", loading: "lazy" }),
        crear("span", "aloj-indice-nombre", nombres[id]),
        crear("span", "aloj-indice-cuenta", `${fotos.length} ${fotos.length === 1 ? "foto" : "fotos"}`));
      b.type = "button";
      b.addEventListener("click", () => {
        const t = [...listaAloj.querySelectorAll(".aloj")].find((a) => a.dataset.id === id);
        if (!t) return;
        t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        t.classList.add("destacada");
        setTimeout(() => t.classList.remove("destacada"), 1600);
      });
      indice.append(b);
    }
    listaAloj.replaceChildren(indice, ...ids.map((id) => tarjetaAloj(id, nombres[id], datos.alojamientos[id] || [])));
  };

  /* =====================================================================
     Experiencias: tarjetas con foto, título y texto
     ===================================================================== */
  const vistaExp = $('[data-vista="experiencias"]');
  const listaExp = $("[data-lista]", vistaExp);
  const estadoExp = $("[data-estado]", vistaExp);
  const agregar = $("[data-agregar]", vistaExp);

  const dialogoTarjeta = $("[data-dialogo-tarjeta]");
  const formTarjeta = $("[data-form-tarjeta]", dialogoTarjeta);
  const avisoDialogo = $("[data-aviso-dialogo]", dialogoTarjeta);
  const vistaFoto = $("[data-vista-foto]", dialogoTarjeta);
  const archivoTarjeta = $("[data-archivo]", dialogoTarjeta);
  const cuenta = $("[data-cuenta]", dialogoTarjeta);
  const guardarTarjeta = $("[data-guardar]", dialogoTarjeta);
  let editando = null; // la tarjeta que se edita, o null si es nueva
  let fotoNueva = null; // { blob, vista } elegida y todavía sin subir

  const pintarVistaFoto = (src) => {
    vistaFoto.replaceChildren(src ? Object.assign(crear("img"), { src, alt: "Vista previa de la foto" }) : crear("span", "", "Sin foto"));
    vistaFoto.classList.toggle("is-vacia", !src);
  };
  const soltarVista = () => { if (fotoNueva) URL.revokeObjectURL(fotoNueva.vista); fotoNueva = null; };
  const contar = () => { cuenta.textContent = `${formTarjeta.elements.text.value.length} de 160`; };
  formTarjeta.elements.text.addEventListener("input", contar);

  archivoTarjeta.addEventListener("change", async () => {
    const f = archivoTarjeta.files && archivoTarjeta.files[0];
    archivoTarjeta.value = "";
    if (!f) return;
    avisoDialogo.textContent = "Preparando la foto…";
    try {
      const blob = await achicar(f);
      soltarVista();
      fotoNueva = { blob, vista: URL.createObjectURL(blob) };
      pintarVistaFoto(fotoNueva.vista);
      avisoDialogo.textContent = "";
    } catch (_) {
      avisoDialogo.textContent = NO_LEE;
    }
  });

  const abrirTarjeta = (tarjeta) => {
    editando = tarjeta;
    soltarVista();
    $("[data-dialogo-titulo]", dialogoTarjeta).textContent = tarjeta ? "Editar tarjeta" : "Agregar tarjeta";
    formTarjeta.elements.title.value = tarjeta ? tarjeta.title : "";
    formTarjeta.elements.text.value = tarjeta ? tarjeta.text : "";
    pintarVistaFoto(tarjeta ? tarjeta.image : "");
    avisoDialogo.textContent = "";
    guardarTarjeta.disabled = false;
    contar();
    dialogoTarjeta.showModal();
    formTarjeta.elements.title.focus();
  };
  $("[data-cancelar]", dialogoTarjeta).addEventListener("click", () => dialogoTarjeta.close());
  dialogoTarjeta.addEventListener("close", soltarVista);

  formTarjeta.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = formTarjeta.elements.title.value.trim();
    const text = formTarjeta.elements.text.value.trim();
    if (!title) return (avisoDialogo.textContent = "Escribí el título de la tarjeta.");
    if (!fotoNueva && !(editando && editando.image)) return (avisoDialogo.textContent = "Falta la foto: elegí una imagen.");
    guardarTarjeta.disabled = true;
    avisoDialogo.textContent = fotoNueva ? "Subiendo la foto…" : "Guardando…";
    try {
      const image = fotoNueva ? (await llamar("POST", "/admin/foto", fotoNueva.blob)).url : editando.image;
      if (editando) await llamar("PUT", `/admin/experiencias/${editando.id}`, { title, text, image });
      else await llamar("POST", "/admin/experiencias", { title, text, image });
      dialogoTarjeta.close();
      await recargarExp("Guardado. Se ve en la web al recargarla.");
    } catch (err) {
      avisoDialogo.textContent = mensajeDe(err);
      guardarTarjeta.disabled = false;
    }
  });

  const recargarExp = async (mensaje = "") => {
    try {
      await cargar();
      pintarExp();
      estadoExp.textContent = mensaje;
    } catch (e) {
      estadoExp.textContent = mensajeDe(e);
    }
  };

  const mover = async (t, direccion) => {
    estadoExp.textContent = "";
    try {
      datos = await llamar("POST", `/admin/experiencias/${t.id}/mover`, { direccion });
      pintarExp();
      const sigue = listaExp.querySelector(`[data-id="${t.id}"] [data-dir="${direccion}"]`) || listaExp.querySelector(`[data-id="${t.id}"] button`);
      sigue?.focus();
    } catch (e) {
      estadoExp.textContent = mensajeDe(e);
    }
  };

  const pintarExp = () => {
    const lista = datos.experiencias;
    agregar.disabled = lista.length >= MAX_EXPERIENCIAS;
    agregar.title = agregar.disabled ? `Ya hay ${MAX_EXPERIENCIAS} tarjetas, que es el máximo.` : "";
    if (!lista.length) { listaExp.replaceChildren(crear("li", "vacio", "No hay tarjetas. Tocá «Agregar tarjeta» para crear la primera.")); return; }
    listaExp.replaceChildren(...lista.map((t, i) => {
      const flecha = (dir, texto, simbolo, deshabilitada) => {
        const b = boton(simbolo, "boton-linea boton-flecha", () => mover(t, dir), `${texto}: ${t.title}`);
        b.dataset.dir = dir;
        b.disabled = deshabilitada;
        return b;
      };
      const li = crear("li", "exp");
      li.dataset.id = t.id;
      li.append(
        Object.assign(crear("img", "exp-foto"), { src: t.image, alt: "", loading: "lazy" }),
        crear("div", "exp-texto", crear("h2", "", t.title), crear("p", "", t.text || "Sin texto")),
        crear("div", "exp-acciones",
          crear("div", "exp-orden", flecha("arriba", "Subir", "↑", i === 0), flecha("abajo", "Bajar", "↓", i === lista.length - 1)),
          boton("Editar", "boton-linea", () => abrirTarjeta(t), `Editar ${t.title}`),
          boton("Eliminar", "boton-linea boton-quitar", () => pedirConfirmacion({
            titulo: `¿Eliminar «${t.title}»?`,
            texto: "Deja de verse en la web y se borra su foto del servidor. Esta acción no se puede deshacer.",
            alConfirmar: async () => {
              try { await llamar("DELETE", `/admin/experiencias/${t.id}`); await recargarExp("Se eliminó la tarjeta."); }
              catch (e) { estadoExp.textContent = mensajeDe(e); }
            },
          }), `Eliminar ${t.title}`))
      );
      return li;
    }));
  };
  agregar.addEventListener("click", () => abrirTarjeta(null));

  /* ---------- Confirmación de borrado ---------- */
  const dialogoBorrar = $("[data-dialogo-borrar]");
  let alConfirmar = null;
  const pedirConfirmacion = ({ titulo, texto, alConfirmar: hacer }) => {
    $("[data-borrar-titulo]", dialogoBorrar).textContent = titulo;
    $("[data-borrar-texto]", dialogoBorrar).textContent = texto;
    alConfirmar = hacer;
    dialogoBorrar.showModal();
    $("[data-cancelar]", dialogoBorrar).focus(); // el botón seguro es el que queda a mano
  };
  $("[data-cancelar]", dialogoBorrar).addEventListener("click", () => dialogoBorrar.close());
  $("[data-confirmar]", dialogoBorrar).addEventListener("click", () => {
    const hacer = alConfirmar;
    alConfirmar = null;
    dialogoBorrar.close();
    if (hacer) hacer();
  });
  // Un clic en el fondo oscuro cierra el cuadro
  for (const d of [dialogoBorrar, dialogoTarjeta]) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });

  /* ---------- Cuándo se carga ---------- */
  let cargado = false;
  document.addEventListener("panel:vista", async (e) => {
    if (!cargado) {
      estadoAloj.textContent = estadoExp.textContent = "Cargando…";
      try {
        await cargar();
        cargado = true;
        pintarAloj();
        pintarExp();
        estadoAloj.textContent = estadoExp.textContent = "";
      } catch (err) {
        estadoAloj.textContent = estadoExp.textContent = mensajeDe(err) || "No pudimos cargar. Probá de nuevo en un momento.";
      }
    }
  });
  document.addEventListener("panel:salio", () => {
    cargado = false;
    datos = null;
    listaAloj.replaceChildren();
    listaExp.replaceChildren();
    for (const d of [dialogoBorrar, dialogoTarjeta]) if (d.open) d.close();
  });
})();
