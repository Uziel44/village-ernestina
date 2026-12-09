/* Panel de métricas (panel.html). Usa la API del servidor:
     POST /api/login                     -> { token, usuario }
     GET  /api/admin/metricas            -> resumen de los últimos 30 días
     GET  /api/admin/metricas/exportar   -> Excel con todo el historial
   El token vive en sessionStorage (se borra al cerrar la pestaña). Todo texto se pone con textContent. */
(() => {
  "use strict";

  const TOKEN = "ernestina_token";
  const USUARIO = "ernestina_usuario";
  const EXCLUIR = "ernestina_no_metricas"; // la misma marca que lee metricas.js

  const ALOJAMIENTOS = {
    "departamento-de-2-dormitorios": "Departamento de 2 dormitorios",
    "duplex-para-4": "Dúplex para 4",
    "duplex-con-parrilla": "Dúplex con parrilla",
    "duplex-para-7": "Dúplex para 7",
    "departamento-de-1-dormitorio": "Departamento de 1 dormitorio",
    suite: "Suite",
    "villa-privada": "Villa privada",
  };
  const BOTONES = {
    disponibilidad: "Calendario de un alojamiento", guia: "Búsqueda por fechas", consulta: "Formulario de consulta",
    portada: "Portada (debajo del título)", daypass: "Day Pass", pedidos: "Villa, masajes y grupos (antes)", servicios: "Servicios (quincho, masajes, grupos)", pie: "Pie de página", chat: "Chat de ayuda (botón flotante)", otro: "Otras zonas",
  };
  const CLICS = { buscar: "Abrieron la búsqueda por fechas", reservar: "Botón «Reservar» del menú", instagram: "Ver en Instagram", mapa: "Cómo llegar (mapa)", chat: "Abrieron el chat de ayuda" };
  const DISPOSITIVOS = { m: "Celular", d: "Computadora" };

  const $ = (selector) => document.querySelector(selector);
  const acceso = $("[data-acceso]");
  const tablero = $("[data-tablero]");
  const app = $("[data-app]");
  const form = $("[data-form]");
  const aviso = $("[data-acceso-aviso]");
  const entrar = $("[data-entrar]");
  const ver = $("[data-ver]");
  const salir = $("[data-salir]");
  const subtitulo = $("[data-subtitulo]");
  const estado = $("[data-estado]");
  const cuerpo = $("[data-cuerpo]");
  const actualizar = $("[data-actualizar]");
  const exportar = $("[data-exportar]");
  const excluir = $("[data-excluir]");

  const crear = (etiqueta, clase, ...hijos) => {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    nodo.append(...hijos);
    return nodo;
  };
  const numero = new Intl.NumberFormat("es-AR");
  const num = (n) => numero.format(n);
  const cuantos = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
  // Con espacios que no cortan: la unidad no queda sola en otra línea.
  const duracion = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);

  /* ---------- Sesión ---------- */
  const leer = (clave) => { try { return sessionStorage.getItem(clave) || ""; } catch (_) { return ""; } };
  const guardar = (token, usuario) => { try { sessionStorage.setItem(TOKEN, token); sessionStorage.setItem(USUARIO, usuario); } catch (_) { /* sin almacenamiento */ } };
  const borrar = () => { try { sessionStorage.removeItem(TOKEN); sessionStorage.removeItem(USUARIO); } catch (_) { /* nada */ } };

  const mostrar = (dentro) => {
    acceso.hidden = dentro;
    app.hidden = !dentro;
    salir.hidden = !dentro;
  };
  const cerrarSesion = (motivo = "") => {
    borrar();
    cuerpo.replaceChildren();
    document.dispatchEvent(new CustomEvent("panel:salio"));
    form.reset();
    aviso.textContent = motivo;
    mostrar(false);
  };

  // Pedido con la sesión. Si el servidor dice 401, venció: se vuelve al acceso.
  const pedir = async (ruta) => {
    const r = await fetch(ruta, { headers: { Authorization: `Bearer ${leer(TOKEN)}` } });
    if (r.status === 401) cerrarSesion("La sesión venció. Ingresá de nuevo.");
    if (!r.ok) throw new Error(String(r.status));
    return r;
  };

  /* ---------- Piezas ---------- */
  const hoja = (titulo, ...hijos) => crear("section", "hoja", crear("h2", "", titulo), ...hijos);
  const vacio = (texto) => crear("p", "vacio", texto);

  const tabla = (encabezados, filas) => {
    const cabeza = crear("tr", "", ...encabezados.map((h) => Object.assign(crear("th", "", h), { scope: "col" })));
    const cuerpoTabla = filas.map((f) => crear("tr", "", ...f.map((c) => crear("td", "", typeof c === "number" ? num(c) : c))));
    return crear("table", "tabla", crear("thead", "", cabeza), crear("tbody", "", ...cuerpoTabla));
  };

  // Lista ordenada con una barra proporcional al valor más alto
  const ranking = (filas, sinDatos) => {
    if (!filas.length) return vacio(sinDatos);
    const max = Math.max(...filas.map(([, n]) => n));
    return crear("ul", "ranking", ...filas.map(([nombre, n]) => {
      const barra = crear("span", "ranking-barra");
      barra.style.setProperty("--ancho", `${(n / max) * 100}%`);
      barra.setAttribute("aria-hidden", "true");
      return crear("li", "", crear("span", "ranking-nombre", nombre), crear("span", "ranking-cifra", num(n)), barra);
    }));
  };

  const diaCorto = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  const diaLargo = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });

  // Visitas de los últimos 14 días. Se rotulan el día más alto y hoy; el resto se lee al pasar el mouse o en la tabla.
  const columnas = (diarias) => {
    const max = Math.max(1, ...diarias.map((d) => d.visitas));
    const alto = diarias.findIndex((d) => d.visitas === max);
    return crear("ol", "columnas", ...diarias.map((d, i) => {
      const barra = crear("span", "columnas-barra");
      barra.style.setProperty("--alto", `${(d.visitas / max) * 100}%`);
      if (d.visitas && (i === alto || i === diarias.length - 1)) barra.append(crear("span", "columnas-cifra", num(d.visitas)));
      const detalle = `${diaLargo(d.dia)}\n${cuantos(d.visitas, "visita", "visitas")}, ${cuantos(d.personas, "persona", "personas")}\n${cuantos(d.consultas, "consulta", "consultas")} por WhatsApp`;
      const li = crear("li", "", crear("span", "columnas-pista", barra), crear("span", "columnas-dia", diaCorto(d.dia)), crear("span", "globo", detalle));
      li.tabIndex = 0;
      li.setAttribute("aria-label", detalle.replace(/\n/g, ". "));
      return li;
    }));
  };

  const dato = (nombre, valor, nota) =>
    crear("div", "", crear("dt", "", nombre), crear("dd", "", valor), ...(nota ? [crear("small", "", nota)] : []));

  /* ---------- Tablero ---------- */
  const pintar = (m) => {
    const t = m.trafico;
    const parte = (n) => (t.personas ? `${Math.min(100, Math.round((n / t.personas) * 100))}% de las personas` : "");

    const resumen = crear("section", "hoja resumen",
      crear("div", "",
        crear("p", "resumen-cifra", num(m.consultas)),
        crear("p", "resumen-pie", `${m.consultas === 1 ? "vez que abrieron" : "veces que abrieron"} WhatsApp para consultar`)),
      crear("dl", "",
        dato("Visitas", num(t.visitas)),
        dato("Personas distintas", num(t.personas)),
        dato("Nuevas", num(t.nuevas), parte(t.nuevas)),
        dato("Recurrentes", num(t.recurrentes), parte(t.recurrentes)),
        dato("Vieron los alojamientos y precios", num(m.vieronAlojamientos), parte(m.vieronAlojamientos)),
        dato("Tiempo promedio en la página", m.tiempo ? duracion(m.tiempo.promedio) : "Sin datos", m.tiempo ? `la mitad, hasta ${duracion(m.tiempo.mediana)}` : ""),
        dato("Pico en una misma hora (últimas 24)", num(m.pico), m.pico === 1 ? "persona" : "personas")));

    const dias = hoja("Visitas por día",
      columnas(m.diarias));

    const alojamientos = hoja("Alojamientos",
      m.alojamientos.length
        ? tabla(["Alojamiento", "Veces visto", "Calendario abierto", "Consultas"], m.alojamientos.map((a) => [ALOJAMIENTOS[a.id] || a.id, a.vistas, a.disponibilidad, a.consultas]))
        : vacio("Todavía nadie abrió un alojamiento."));

    const rankings = crear("div", "hojas",
      hoja("Desde dónde consultan", ranking(m.whatsapp.map((x) => [BOTONES[x.id] || x.id, x.clics]), "Todavía no hubo consultas.")),
      hoja("Otros botones", ranking(m.clics.map((x) => [CLICS[x.id] || x.id, x.clics]), "Todavía no hubo clics.")),
      hoja("De dónde llegan", ranking(m.origenes.map((x) => [x.id === "directo" ? "Directo (escriben la dirección o abren un enlace)" : x.id, x.visitas]), "Todavía no hay visitas.")),
      hoja("Desde qué equipo", ranking(m.dispositivos.map((x) => [DISPOSITIVOS[x.id] || x.id, x.visitas]), "Todavía no hay visitas.")));

    const detalle = hoja("Detalle de los últimos 14 días",
      tabla(["Día", "Visitas", "Nuevas", "Recurrentes", "Consultas"],
        [...m.diarias].reverse().map((d) => [diaCorto(d.dia), d.visitas, d.nuevas, d.personas - d.nuevas, d.consultas])));

    cuerpo.replaceChildren(resumen, dias, alojamientos, rankings, detalle);
    detalle.style.marginTop = "1rem";
  };

  const cargar = async () => {
    estado.textContent = "";
    actualizar.disabled = true;
    if (!cuerpo.children.length) cuerpo.replaceChildren(vacio("Cargando…"));
    try {
      pintar(await (await pedir("/api/admin/metricas")).json());
      const hora = new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
      subtitulo.textContent = `Últimos 30 días. Actualizado a las ${hora}${leer(USUARIO) ? `, sesión de ${leer(USUARIO)}` : ""}.`;
    } catch (_) {
      if (!app.hidden) estado.textContent = "No pudimos cargar las métricas. Probá de nuevo en un momento.";
    } finally {
      actualizar.disabled = false;
    }
  };

  /* ---------- Acciones ---------- */
  ver.addEventListener("click", () => {
    const campo = form.elements.password;
    const oculto = campo.type === "password";
    campo.type = oculto ? "text" : "password";
    ver.textContent = oculto ? "Ocultar" : "Mostrar";
    ver.setAttribute("aria-pressed", String(oculto));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const usuario = form.elements.usuario.value.trim();
    const password = form.elements.password.value;
    if (!usuario || !password) return (aviso.textContent = "Completá el usuario y la contraseña.");
    aviso.textContent = "";
    entrar.disabled = true;
    try {
      const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ usuario, password }) });
      const datos = await r.json().catch(() => ({}));
      if (!r.ok || !datos.token) {
        form.elements.password.value = "";
        aviso.textContent =
          r.status === 429 ? "Demasiados intentos. Probá de nuevo en un rato."
          : r.status === 404 ? "El panel todavía no está activado en el servidor."
          : r.status >= 500 ? "El servidor no está respondiendo. Probá de nuevo en un momento."
          : "Usuario o contraseña incorrectos.";
        return;
      }
      guardar(datos.token, datos.usuario || usuario);
      try { localStorage.setItem(EXCLUIR, "1"); } catch (_) { /* nada */ } // tus visitas dejan de contarse en este navegador
      excluir.checked = true;
      form.reset();
      irA("metricas");
      mostrar(true);
      cargar();
    } catch (_) {
      aviso.textContent = "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";
    } finally {
      entrar.disabled = false;
    }
  });

  salir.addEventListener("click", () => cerrarSesion());
  actualizar.addEventListener("click", cargar);
  excluir.addEventListener("change", () => {
    try { if (excluir.checked) localStorage.setItem(EXCLUIR, "1"); else localStorage.removeItem(EXCLUIR); } catch (_) { /* nada */ }
  });

  exportar.addEventListener("click", async () => {
    estado.textContent = "";
    exportar.disabled = true;
    try {
      const r = await pedir("/api/admin/metricas/exportar");
      const nombre = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") || "")?.[1] || "ernestina-metricas.xlsx";
      const enlace = Object.assign(document.createElement("a"), { href: URL.createObjectURL(await r.blob()), download: nombre });
      document.body.append(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
    } catch (_) {
      if (!app.hidden) estado.textContent = "No pudimos armar el Excel. Probá de nuevo en un momento.";
    } finally {
      exportar.disabled = false;
    }
  });

  /* ---------- Pestañas ---------- */
  const pestanas = [...document.querySelectorAll("[data-pestana]")];
  const irA = (nombre, enfocar = false) => {
    pestanas.forEach((p) => {
      const activa = p.dataset.pestana === nombre;
      p.setAttribute("aria-selected", String(activa));
      p.tabIndex = activa ? 0 : -1;
      if (activa && enfocar) p.focus();
    });
    tablero.hidden = nombre !== "metricas";
    document.querySelectorAll("[data-vista]").forEach((v) => { v.hidden = v.dataset.vista !== nombre; });
    if (nombre !== "metricas") document.dispatchEvent(new CustomEvent("panel:vista", { detail: nombre }));
  };
  pestanas.forEach((p, i) => {
    p.addEventListener("click", () => irA(p.dataset.pestana));
    p.addEventListener("keydown", (e) => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (paso) { e.preventDefault(); irA(pestanas[(i + paso + pestanas.length) % pestanas.length].dataset.pestana, true); }
      else if (e.key === "Home" || e.key === "End") { e.preventDefault(); irA(pestanas[e.key === "Home" ? 0 : pestanas.length - 1].dataset.pestana, true); }
    });
  });
  // Para panel-contenido.js: la sesión y los nombres, sin repetirlos
  window.ernestinaPanel = { token: () => leer(TOKEN), vencida: () => cerrarSesion("La sesión venció. Ingresá de nuevo."), alojamientos: ALOJAMIENTOS, irA };

  try { excluir.checked = localStorage.getItem(EXCLUIR) === "1"; } catch (_) { /* nada */ }
  if (leer(TOKEN)) { mostrar(true); cargar(); } else mostrar(false);
})();
