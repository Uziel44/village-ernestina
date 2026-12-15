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
  const insight = $("[data-insight]");
  const estado = $("[data-estado]");
  const cuerpo = $("[data-cuerpo]");
  const actualizar = $("[data-actualizar]");
  const exportar = $("[data-exportar]");
  const excluir = $("[data-excluir]");

  let observador = null; // redibuja el gráfico de días cuando cambia el tamaño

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
    insight.replaceChildren();
    observador?.disconnect();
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

  /* ---------- Resumen en una pantalla ---------- */
  const SVG = "http://www.w3.org/2000/svg";
  const svg = (etiqueta, atributos = {}, ...hijos) => {
    const nodo = document.createElementNS(SVG, etiqueta);
    for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
    nodo.append(...hijos);
    return nodo;
  };
  const pct = (x, d = 0) => (x * 100).toFixed(d).replace(".", ",");
  const suma = (lista) => lista.reduce((a, b) => a + b, 0);
  const fuerte = (texto) => crear("strong", "", texto);

  // Cuánto cambió contra los 30 días anteriores. Si antes no había nada con qué comparar, no se muestra.
  const cambio = (ahora, antes, puntos) => {
    if (!antes) return crear("span", "delta");
    const dif = puntos ? (ahora - antes) * 100 : ((ahora - antes) / antes) * 100;
    const clase = Math.abs(dif) < (puntos ? 0.05 : 0.5) ? "igual" : dif > 0 ? "sube" : "baja";
    const cifra = puntos ? `${Math.abs(dif).toFixed(1).replace(".", ",")} pts` : `${Math.abs(Math.round(dif))} %`;
    const nodo = crear("span", `delta ${clase}`, `${clase === "igual" ? "=" : dif > 0 ? "▲" : "▼"} ${clase === "igual" ? "igual" : cifra}`);
    nodo.title = "Contra los 30 días anteriores";
    return nodo;
  };

  const mini = (serie, color) => {
    const w = 64, h = 28, max = Math.max(...serie), min = Math.min(...serie);
    const pts = serie.map((v, i) => [(i / Math.max(1, serie.length - 1)) * (w - 4) + 2, h - 3 - ((v - min) / (max - min || 1)) * (h - 8)]);
    return svg("svg", { class: "kpi-mini", viewBox: `0 0 ${w} ${h}`, "aria-hidden": "true" },
      svg("polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: color, "stroke-width": 1.8, "stroke-linejoin": "round", "stroke-linecap": "round" }),
      svg("circle", { cx: pts.at(-1)[0], cy: pts.at(-1)[1], r: 2.6, fill: color }));
  };

  const indicador = ({ etiqueta, valor, unidad, pie, delta, serie, ambar }) => crear("div", `kpi${ambar ? " ambar" : ""}`,
    crear("div", "kpi-etiqueta", etiqueta),
    crear("div", "kpi-fila", crear("div", "kpi-valor", valor, ...(unidad ? [crear("small", "", unidad)] : [])), mini(serie, ambar ? "#e89e47" : "#2f3d6b")),
    crear("div", "kpi-pie", crear("span", "", pie), delta));

  // Barras horizontales con el valor y su proporción del total
  const filasBarras = (lista, sinDatos) => {
    if (!lista.length) return vacio(sinDatos);
    const max = Math.max(...lista.map((x) => x.n)), total = suma(lista.map((x) => x.n));
    return crear("div", "filas", ...lista.map((x) => crear("div", "fila",
      crear("div", "fila-arriba", crear("span", "", x.nombre), crear("span", "", `${num(x.n)} · ${pct(x.n / total)} %`)),
      Object.assign(crear("div", "carril", Object.assign(crear("b", x.ambar ? "ambar" : ""), { style: `width:${(x.n / max) * 100}%` })), {}))));
  };

  const dona = (lista) => {
    const total = suma(lista.map((x) => x.n));
    if (!total) return vacio("Todavía no hay visitas.");
    const colores = ["#2f3d6b", "#8c9bd0", "#d9ddee"], R = 44, C = 2 * Math.PI * R;
    let acum = 0;
    const anillo = svg("svg", { viewBox: "0 0 112 112", "aria-hidden": "true" }, svg("circle", { cx: 56, cy: 56, r: R, fill: "none", stroke: "#eef0f7", "stroke-width": 13 }));
    lista.forEach((x, i) => {
      const largo = (x.n / total) * C;
      anillo.append(svg("circle", { cx: 56, cy: 56, r: R, fill: "none", stroke: colores[i % 3], "stroke-width": 13, "stroke-dasharray": `${Math.max(largo - 2, 0)} ${C}`, "stroke-dashoffset": -acum }));
      acum += largo;
    });
    const primero = lista[0];
    const caja = crear("div", "dona", anillo, crear("div", "dona-centro", crear("strong", "", `${pct(primero.n / total)} %`), crear("span", "", primero.nombre.toLowerCase())));
    caja.setAttribute("role", "img");
    caja.setAttribute("aria-label", lista.map((x) => `${x.nombre} ${pct(x.n / total)} %`).join(", "));
    return crear("div", "dona-caja", caja,
      crear("ul", "refe", ...lista.map((x, i) => {
        const punto = crear("i");
        punto.style.background = colores[i % 3];
        return crear("li", "", punto, x.nombre, crear("b", "", `${pct(x.n / total)} %`));
      })));
  };

  const mezcla = (t) => {
    if (!t.personas) return crear("div");
    const nuevas = Math.round((t.nuevas / t.personas) * 100);
    const barra = crear("div", "mezcla-barra", Object.assign(crear("span"), { style: `width:${nuevas}%;background:#2f3d6b` }), Object.assign(crear("span"), { style: "flex:1;background:#8c9bd0" }));
    barra.setAttribute("role", "img");
    barra.setAttribute("aria-label", `${nuevas} % nuevas, ${100 - nuevas} % vuelven`);
    return crear("div", "mezcla",
      crear("div", "mezcla-texto", crear("span", "", "Nuevas"), crear("span", "", "Vuelven")),
      barra,
      crear("div", "mezcla-texto chico", crear("span", "", `${nuevas} %`), crear("span", "", `${100 - nuevas} %`)));
  };

  // Personas y consultas de los últimos 30 días: dos gráficos que comparten el eje de fechas
  const dibujarSerie = (lienzo, diarias) => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    const n = diarias.length, izq = 30, der = 8, sup = 6, inf = 18, sep = 16;
    const altoB = Math.max(40, (h - sup - inf - sep) * 0.66), altoC = h - sup - inf - sep - altoB;
    const paso = (w - izq - der) / n, ancho = Math.max(3, paso * 0.62);
    const tope = (max, minimo) => { let t = Math.max(minimo, Math.ceil(max / 10) * 10 > 20 ? Math.ceil(max / 10) * 10 : Math.ceil(max)); if (t % 2) t++; return t; };
    const lienzoSvg = svg("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, "aria-hidden": "true" });
    const grafico = (clave, y0, alto, color, max, nombre) => {
      const g = svg("g", { class: "eje" });
      [0, max / 2, max].forEach((m) => {
        const y = y0 + alto - (m / max) * alto;
        g.append(svg("line", { x1: izq, x2: w - der, y1: y, y2: y, stroke: "#e6dfd0", "stroke-width": 1 }), svg("text", { x: izq - 6, y: y + 3, "text-anchor": "end" }, String(m)));
      });
      diarias.forEach((d, i) => {
        const bh = (d[clave] / max) * alto;
        const barra = svg("rect", { x: izq + i * paso + (paso - ancho) / 2, y: y0 + alto - bh, width: ancho, height: Math.max(bh, 0), rx: Math.min(3, ancho / 2), fill: color });
        barra.append(svg("title", {}, `${diaLargo(d.dia)}: ${cuantos(d[clave], nombre[0], nombre[1])}`));
        g.append(barra);
      });
      return g;
    };
    lienzoSvg.append(
      grafico("personas", sup, altoB, "#2f3d6b", tope(Math.max(1, ...diarias.map((d) => d.personas)), 4), ["persona", "personas"]),
      grafico("consultas", sup + altoB + sep, altoC, "#e89e47", tope(Math.max(1, ...diarias.map((d) => d.consultas)), 4), ["consulta", "consultas"]));
    const eje = svg("g", { class: "eje" });
    [0, 7, 14, 21, n - 1].forEach((i) => eje.append(svg("text", { x: izq + i * paso + paso / 2, y: h - 3, "text-anchor": i === n - 1 ? "end" : i === 0 ? "start" : "middle" }, diaCorto(diarias[i].dia))));
    lienzoSvg.append(eje);
    lienzo.replaceChildren(lienzoSvg);
  };

  // Frases que salen de los mismos números. Si no hay suficiente, no se dice nada.
  const notas = (m) => {
    const t = m.trafico, lista = [];
    const nombreDe = (a) => ALOJAMIENTOS[a.id] || a.id;
    const conVistas = m.alojamientos.filter((a) => a.vistas >= 5).map((a) => ({ ...a, r: a.consultas / a.vistas }));
    if (m.alojamientos.length) {
      const a = m.alojamientos[0];
      lista.push(["info", "i", [fuerte(nombreDe(a)), ` es el más mirado (${cuantos(a.vistas, "vista", "vistas")}) y ${cuantos(a.consultas, "persona consultó", "consultas por WhatsApp")}.`]]);
    }
    if (conVistas.length > 1) {
      const orden = [...conVistas].sort((x, y) => y.r - x.r), mejor = orden[0], peor = orden.at(-1);
      if (mejor.r > peor.r) {
        lista.push(["ok", "✓", [fuerte(nombreDe(mejor)), ` es el que más consultas genera: ${pct(mejor.r)} % de las veces que se mira.`]]);
        lista.push(["aviso", "!", [fuerte(nombreDe(peor)), ` se mira (${cuantos(peor.vistas, "vista", "vistas")}) pero solo ${pct(peor.r)} % termina en consulta. Conviene revisar sus fotos y su texto.`]]);
      }
    }
    const totalVis = suma(m.dispositivos.map((x) => x.visitas));
    if (totalVis && m.origenes.length) {
      const equipo = [...m.dispositivos].sort((x, y) => y.visitas - x.visitas)[0], origen = m.origenes[0];
      lista.push(["info", "i", [fuerte(`${pct(equipo.visitas / totalVis)} %`), ` entra desde ${(DISPOSITIVOS[equipo.id] || equipo.id).toLowerCase() === "celular" ? "el celular" : "la " + (DISPOSITIVOS[equipo.id] || equipo.id).toLowerCase()}. ${origen.id === "directo" ? "Lo más común es entrar directo" : `${origen.id} es el origen principal`}, con ${pct(origen.visitas / suma(m.origenes.map((o) => o.visitas)))} % de las visitas.`]]);
    }
    if (m.tiempo && t.personas) lista.push(["info", "i", ["Se quedan ", fuerte(duracion(m.tiempo.promedio)), " en promedio, y la mitad se va antes de ", duracion(m.tiempo.mediana), "."]]);
    if (!lista.length) lista.push(["info", "i", ["Todavía no hay datos suficientes para sacar conclusiones."]]);
    return lista.slice(0, 4);
  };

  const tarjeta = (titulo, nota, ...hijos) => crear("article", "tarjeta", crear("div", "tarjeta-cab", crear("h2", "", titulo), crear("span", "", nota)), ...hijos);
  const cuerpoTarjeta = (...hijos) => crear("div", "tarjeta-cuerpo", ...hijos);

  const tablaAparts = (m) => {
    if (!m.alojamientos.length) return vacio("Todavía nadie abrió un alojamiento.");
    const tasas = m.alojamientos.map((a) => (a.vistas ? a.consultas / a.vistas : 0));
    const mejor = Math.max(...tasas), peor = Math.min(...tasas);
    const filas = m.alojamientos.map((a, i) => {
      const clase = m.alojamientos.length < 2 || mejor === peor ? "medio" : tasas[i] === mejor ? "alto" : tasas[i] === peor ? "bajo" : "medio";
      return crear("tr", "", crear("td", "", ALOJAMIENTOS[a.id] || a.id), crear("td", "", num(a.vistas)), crear("td", "", num(a.disponibilidad)), crear("td", "", num(a.consultas)),
        crear("td", "", crear("span", `porcentaje ${clase}`, `${pct(tasas[i])} %`)));
    });
    return crear("table", "tabla-aparts",
      crear("thead", "", crear("tr", "", ...["Alojamiento", "Veces visto", "Calendario abierto", "Consultas", "Consultan"].map((h) => Object.assign(crear("th", "", h), { scope: "col" })))),
      crear("tbody", "", ...filas));
  };

  const pintarResumen = (m) => {
    const t = m.trafico, a = m.anterior || {};
    const puntosAhora = t.personas ? m.consultaron / t.personas : 0, puntosAntes = a.personas ? a.consultaron / a.personas : 0;
    const diarias = m.diarias;
    const kpis = crear("section", "kpis",
      indicador({ etiqueta: "Personas que entraron", valor: num(t.personas), pie: `${num(t.visitas)} ${t.visitas === 1 ? "visita" : "visitas"}`, delta: cambio(t.personas, a.personas), serie: diarias.map((d) => d.personas) }),
      indicador({ etiqueta: "Visitas nuevas", valor: num(t.nuevas), pie: t.personas ? `${pct(t.nuevas / t.personas)} % del total` : "", delta: cambio(t.nuevas, a.nuevas), serie: diarias.map((d) => d.nuevas) }),
      indicador({ etiqueta: "Vieron alojamientos", valor: num(m.vieronAlojamientos), pie: t.personas ? `${pct(Math.min(1, m.vieronAlojamientos / t.personas))} % de las personas` : "", delta: cambio(m.vieronAlojamientos, a.vieron), serie: diarias.map((d) => d.vieron) }),
      indicador({ etiqueta: "Abrieron un calendario", valor: num(m.calendarios), pie: m.vieronAlojamientos ? `${pct(Math.min(1, m.calendarios / m.vieronAlojamientos))} % de los que vieron` : "", delta: cambio(m.calendarios, a.calendarios), serie: diarias.map((d) => d.calendarios) }),
      indicador({ etiqueta: "Consultas por WhatsApp", valor: num(m.consultas), pie: m.consultas === 1 ? "vez que abrieron WhatsApp" : "veces que abrieron WhatsApp", delta: cambio(m.consultas, a.consultas), serie: diarias.map((d) => d.consultas), ambar: true }),
      indicador({ etiqueta: "Personas que consultan", valor: pct(puntosAhora, 1), unidad: "%", pie: "de quienes entraron", delta: cambio(puntosAhora, puntosAntes, true), serie: diarias.map((d) => (d.personas ? d.consultas / d.personas : 0)), ambar: true }));

    const lienzo = crear("div", "lienzo");
    lienzo.setAttribute("role", "img");
    lienzo.setAttribute("aria-label", "Gráfico de personas y consultas por día de los últimos 30 días. El detalle está en la tabla de abajo.");
    const leyenda = crear("div", "leyenda",
      crear("span", "", Object.assign(crear("i"), { style: "background:#2f3d6b" }), "Personas que entraron"),
      crear("span", "", Object.assign(crear("i"), { style: "background:#e89e47" }), "Consultas por WhatsApp"));
    const serie = tarjeta("Personas y consultas por día", "Últimos 30 días", leyenda, crear("div", "tarjeta-cuerpo grafico", lienzo));
    observador?.disconnect();
    observador = new ResizeObserver(() => dibujarSerie(lienzo, diarias));
    observador.observe(lienzo);

    const equipos = m.dispositivos.map((x) => ({ nombre: DISPOSITIVOS[x.id] || x.id, n: x.visitas })).sort((x, y) => y.n - x.n);
    const origenes = m.origenes.map((x) => ({ nombre: x.id === "directo" ? "Directo" : x.id, n: x.visitas }));
    const botones = [
      ...m.whatsapp.map((x) => ({ nombre: `WhatsApp: ${BOTONES[x.id] || x.id}`, n: x.clics, ambar: true })),
      ...m.clics.map((x) => ({ nombre: CLICS[x.id] || x.id, n: x.clics })),
    ].sort((x, y) => y.n - x.n).slice(0, 6);

    const franjaB = crear("div", "franja b",
      serie,
      tarjeta("Desde qué equipo", "Visitas", cuerpoTarjeta(dona(equipos), mezcla(t))),
      tarjeta("De dónde llegan", "Visitas", cuerpoTarjeta(filasBarras(origenes, "Todavía no hay visitas."))));
    const franjaC = crear("div", "franja c",
      tarjeta("Qué alojamientos miran", "De mayor a menor interés", cuerpoTarjeta(tablaAparts(m))),
      tarjeta("Qué botones tocan", "Clics", cuerpoTarjeta(filasBarras(botones, "Todavía no hubo clics."))),
      tarjeta("Para mirar", "Según estos datos", cuerpoTarjeta(crear("ul", "notas", ...notas(m).map(([clase, marca, partes]) =>
        crear("li", "", crear("span", `marca ${clase}`, marca), crear("span", "", ...partes)))))));
    for (const marca of franjaC.querySelectorAll(".marca")) marca.setAttribute("aria-hidden", "true");

    return crear("div", "vista-resumen", kpis, franjaB, franjaC);
  };

  const fraseResumen = (m) => {
    const t = m.trafico, a = m.anterior || {};
    if (!t.personas) return ["Todavía no hubo visitas en los últimos 30 días."];
    const partes = ["Entraron ", fuerte(`${cuantos(t.personas, "persona", "personas")}`)];
    if (a.personas) {
      const dif = Math.round(((t.personas - a.personas) / a.personas) * 100);
      partes.push(dif === 0 ? ", igual que en los 30 días anteriores" : `, ${Math.abs(dif)} % ${dif > 0 ? "más" : "menos"} que en los 30 días anteriores`);
    }
    partes.push(", y ", fuerte(m.consultas === 1 ? "1 consulta" : `${num(m.consultas)} consultas`), " por WhatsApp.");
    return partes;
  };

  /* ---------- Tablero ---------- */
  const pintar = (m) => {
    const ultimos = m.diarias.slice(-14);
    const dias = hoja("Visitas por día", columnas(ultimos));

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
        [...ultimos].reverse().map((d) => [diaCorto(d.dia), d.visitas, d.nuevas, d.personas - d.nuevas, d.consultas])));

    const abajo = crear("section", "detalle-metricas", dias, alojamientos, rankings, detalle);
    abajo.id = "metricas-detalle";
    abajo.setAttribute("aria-label", "Detalle de las métricas");
    detalle.style.marginTop = "1rem";

    insight.replaceChildren(...fraseResumen(m));
    cuerpo.replaceChildren(pintarResumen(m), abajo);
  };

  const cargar = async () => {
    estado.textContent = "";
    actualizar.disabled = true;
    if (!cuerpo.children.length) cuerpo.replaceChildren(vacio("Cargando…"));
    try {
      pintar(await (await pedir("/api/admin/metricas")).json());
      const hora = new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
      subtitulo.textContent = `Últimos 30 días · actualizado a las ${hora}`;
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
