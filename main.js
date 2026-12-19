// Datos del complejo. Lo que cambia seguido está acá arriba,
// ordenado para pasarlo después a un panel de administración.

const CONTACTO = {
  // Número en formato internacional, solo dígitos (ej.: 549351XXXXXXX).
  // Mientras esté vacío se abre el enlace de la bio y el mensaje se copia.
  whatsapp: "5493541226905",
  enlaceBio: "https://wa.link/6v6lo1",
  // Datos para la seña o el pago completo (se muestran en el aviso antes de «Consultar por WhatsApp»).
  pago: { alias: "ernestina.vcp", titular: "Bruno Bohlmann" },
};

// Alojamientos, según los audios y fotos que mandó el complejo.
// "libres" son los días libres publicados ([desde, hasta]; "" = sigue libre hasta el final del rango). Se pueden cambiar desde el panel.
// "tarifas": valor por noche en pesos, sin puntos. "fotos": archivos de img/alojamientos/ (la primera es la de la tarjeta).
const PUBLICADO = { desde: "2027-01-01", hasta: "2027-01-31" };

// Temporadas de las tarifas. Carnaval va último porque pisa a febrero.
const TEMPORADAS = [
  { clave: "diciembre", nombre: "Diciembre", desde: "2026-12-01", hasta: "2026-12-31", minimo: 2 },
  { clave: "verano", nombre: "Enero y febrero", desde: "2027-01-01", hasta: "2027-02-28", minimo: 4 },
  { clave: "carnaval", nombre: "Carnaval (5 al 9 de febrero)", desde: "2027-02-05", hasta: "2027-02-09", minimo: 5 },
];

const ALOJAMIENTOS = [
  {
    nombre: "Departamento de 2 dormitorios",
    titulo: "Departamento de 2 dormitorios para 3",
    rasgos: [["users", "3", "huéspedes"], ["rooms", "2", "dormitorios"], ["bath", "1", "baño"], ["utensils", "Cocina", ""]],
    capacidad: 3,
    dormitorios: 2,
    detalle: "Hasta 3 huéspedes",
    descripcion: "En planta baja, con dos dormitorios (uno con cama doble y otro con cama individual), un baño y living comedor con cocina a anafe.",
    tarifas: { diciembre: 150000, verano: 180000, carnaval: 200000 },
    libres: [["2027-01-20", "2027-01-23"]],
    fotos: ["12-2", "11-1", "11-2", "14-1", "14-2", "10-1", "13-1"],
    posicion: "50% 72%",
  },
  {
    nombre: "Dúplex para 4",
    rasgos: [["users", "4", "huéspedes"], ["rooms", "2", "dormitorios"], ["bath", "1", "baño"], ["utensils", "Cocina", ""], ["balcony", "Balcón", ""]],
    capacidad: 4,
    dormitorios: 2,
    detalle: "Hasta 4 huéspedes",
    descripcion: "Abajo, living comedor y cocina a anafe. Arriba, un baño y dos dormitorios: uno con cama doble y otro con dos individuales que se pueden juntar. Tiene balcón con vista.",
    tarifas: { diciembre: 160000, verano: 220000, carnaval: 240000 },
    libres: [["2027-01-19", "2027-01-21"]],
    fotos: ["22-1", "24-1", "23-1", "20-1", "21-2", "21-3", "29-2", "29-1"],
  },
  {
    nombre: "Dúplex con parrilla",
    titulo: "Dúplex con parrilla para 5",
    rasgos: [["users", "5", "huéspedes"], ["rooms", "2", "dormitorios"], ["bath", "2", "baños"], ["utensils", "Cocina", ""], ["balcony", "Balcón", ""], ["grill", "Parrilla", ""]],
    capacidad: 5,
    dormitorios: 2,
    detalle: "Hasta 5 huéspedes",
    descripcion: "Abajo, living comedor, cocina a anafe y un baño. Arriba, dos dormitorios y otro baño. Tiene balcón y parrilla propia.",
    tarifas: { diciembre: 170000, verano: 250000, carnaval: 270000 },
    libres: [["2027-01-03", "2027-01-07"], ["2027-01-17", "2027-01-21"], ["2027-01-25", ""]],
    fotos: ["24-1", "23-1", "20-1", "21-2", "21-3", "29-2", "29-1", "22-1"],
    nota: "Las fotos son del dúplex para 4.",
  },
  {
    nombre: "Dúplex para 7",
    rasgos: [["users", "7", "huéspedes"], ["rooms", "3", "dormitorios"], ["bath", "2", "baños"], ["utensils", "Cocina", ""], ["balcony", "Balcón", ""]],
    capacidad: 7,
    dormitorios: 3,
    detalle: "Hasta 7 huéspedes",
    descripcion: "Abajo, living comedor, cocina a anafe y un dormitorio con baño en suite. Arriba, otros dos dormitorios y otro baño. Tiene balcón.",
    tarifas: { diciembre: 190000, verano: 280000, carnaval: 300000 },
    libres: [],
    fotos: ["34-1", "31-1", "32-1", "33-1", "37-1", "36-1", "35-1"],
  },
  {
    nombre: "Departamento de 1 dormitorio",
    rasgos: [["users", "3", "huéspedes"], ["rooms", "1", "dormitorio"], ["utensils", "Cocina", ""]],
    capacidad: 3,
    dormitorios: 1,
    detalle: "Hasta 3 huéspedes",
    descripcion: "En planta alta, con un dormitorio (una cama doble y una individual) y living comedor con cocina a anafe.",
    tarifas: { diciembre: 130000, verano: 165000, carnaval: 185000 },
    libres: [["2027-01-02", "2027-01-06"], ["2027-01-24", "2027-01-26"], ["2027-01-30", ""]],
    fotos: ["41-1", "40-1", "49_2-1", "43-1", "42-1", "49-1", "47-1", "46-1", "48-1"],
  },
  {
    nombre: "Suite",
    rasgos: [["users", "2", "huéspedes"], ["rooms", "1", "dormitorio"], ["bath", "1", "baño"], ["fridge", "Frigobar", ""], ["balcony", "Balcón", ""], ["grill", "Parrilla", ""]],
    capacidad: 2,
    detalle: "Para 2 huéspedes",
    descripcion: "Como una habitación de hotel: dormitorio y baño, con frigobar y microondas (no tiene cocina). Cada suite tiene su balcón con parrilla privada.",
    tarifas: { diciembre: 110000, verano: 130000, carnaval: 150000 },
    libres: [["2027-01-09", ""]],
    fotos: ["51-1", "53-1", "52-1", "61-2", "60-1", "62-1", "62-2"],
  },
  {
    nombre: "Villa privada",
    titulo: "Villa privada para 7",
    rasgos: [["users", "7", "huéspedes"], ["rooms", "2", "dormitorios"], ["bath", "3", "baños"], ["utensils", "Cocina", ""], ["pool", "Pileta", ""], ["grill", "Parrilla", ""], ["car", "2", "autos"]],
    capacidad: 7,
    dormitorios: 2,
    villa: true,
    detalle: "Hasta 7 huéspedes",
    descripcion: "Una casa aparte, cruzando una callecita de tierra, con pileta, quincho y parrilla propios. Tiene dos dormitorios en suite (uno con una cama doble y una individual, el otro con dos camas marineras), un baño más, living comedor con cocina y lugar para dos autos. Podés usar todas las instalaciones del complejo.",
    tarifas: { diciembre: 280000, verano: 350000, carnaval: 380000 },
    libres: [["2027-01-02", "2027-01-13"], ["2027-01-19", "2027-01-23"], ["2027-01-30", ""]],
    fotos: ["74-1", "73-1", "75-1", "77_2-1", "77-1", "78-1", "76-1", "79-1", "79_2-1"],
  },
];

// En escritorio las tarjetas 1, 4, 5, 6 y 7 son las anchas (ver .mosaico en style.css). "posicion" elige qué parte de la foto se ve.
const EXPERIENCIAS = [
  { titulo: "Pileta con barra", texto: "Tiene banquetas en el agua, al lado de la barra.", foto: "21.jpeg" },
  { titulo: "Tragos", texto: "Se preparan en la barra, al lado de la pileta.", foto: "32.jpeg", posicion: "50% 30%" },
  { titulo: "Hidromasaje climatizado", texto: "Se calienta con energía solar.", foto: "26.jpeg" },
  { titulo: "Atardeceres", texto: "Desde la terraza se ve el sol bajando sobre las sierras.", foto: "34.jpeg" },
  { titulo: "Parque y vistas", texto: "Un parque en altura, con vista a Villa Carlos Paz.", foto: "04.jpeg" },
  { titulo: "Salón con vista", texto: "Tiene ventanales que dan a las sierras.", foto: "28.jpeg" },
  { titulo: "Cancha de pádel", texto: "Jugás con las sierras de fondo.", foto: "03.jpeg" },
];

// Reels del Instagram del complejo. El código es lo que va después de /reel/ en el enlace.
// Algunos reels (por la música) no se dejan ver fuera de Instagram: probarlos antes de sumarlos.
const REELS = [
  { codigo: "DbqgUqyNxOU", titulo: "La pileta y el hidromasaje" },
  { codigo: "DaLLpu5pqFH", titulo: "El complejo desde arriba" },
  { codigo: "Dfcnyh7xzz-", titulo: "Un trago en la barra" },
  { codigo: "DgAXNh4pr2P", titulo: "La pileta vista desde el aire" },
  { codigo: "Dgkzrimh_7I", titulo: "Atardecer en la pileta" },
  { codigo: "DfM2I_yuZvx", titulo: "La pileta desde el jardín" },
  { codigo: "DgFbDbguK0v", titulo: "La vista desde la ventana" },
  { codigo: "DfxF4RAhqqL", titulo: "El cielo reflejado en la pileta" },
];

// Videos que rotan al azar en la portada (celular y escritorio) (img/video/<nombre>.mp4, verticales y sin audio).
const VIDEOS_PORTADA = ["hero-pileta", "parque", "vista", "galeria", "palmeras", "barra", "noche", "hero-atardecer"];

const $ = (selector, raiz = document) => raiz.querySelector(selector);
const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

function crear(etiqueta, atributos = {}, ...hijos) {
  const nodo = Object.assign(document.createElement(etiqueta), atributos);
  nodo.append(...hijos);
  return nodo;
}

// Íconos de trazo fino: el dibujo está en el <svg> del index.html (symbol "i-<nombre>").
function icono(nombre) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.setAttribute("class", "ico");
  svg.setAttribute("aria-hidden", "true");
  uso.setAttribute("href", `#i-${nombre}`);
  svg.append(uso);
  return svg;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesDe = (iso) => MESES[Number(iso.slice(5, 7)) - 1];
const diaDe = (iso) => Number(iso.slice(8));
const unir = (lista) => (lista.length > 1 ? `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}` : lista[0] ?? "");

// Textos de la página que dependen de los precios y fechas que se cargan desde el panel.
function actualizarTextosDeTarifas() {
  const año = (iso) => iso.slice(0, 4);
  const { desde, hasta } = PUBLICADO;
  const rango = mesDe(desde) === mesDe(hasta) && año(desde) === año(hasta) ? `${mesDe(desde)} de ${año(desde)}`
    : año(desde) === año(hasta) ? `${mesDe(desde)} a ${mesDe(hasta)} de ${año(desde)}` : `${mesDe(desde)} de ${año(desde)} a ${mesDe(hasta)} de ${año(hasta)}`;
  const nota = $("[data-nota-fechas]");
  if (nota) nota.textContent = `Estas son las fechas que publicamos para ${rango}. Confirmalas por WhatsApp, porque las fechas y los precios pueden cambiar.`;
  const minimos = $("[data-minimos]");
  if (minimos) {
    const frases = TEMPORADAS.map((t) => `${t.minimo} ${t.minimo === 1 ? "noche" : "noches"} en ${t.nombre.replace(/\s*\(.*\)/, "").toLowerCase()}`);
    minimos.replaceChildren(
      "Sí, para todos los ",
      crear("a", { href: "#alojamientos", textContent: "alojamientos" }),
      `: ${unir(frases)}. Si queda disponibilidad por menos noches entre dos reservas, ese período se puede alquilar. `,
      crear("a", { href: "#consulta", textContent: "Consultanos" }),
      "."
    );
  }
}

function foto(archivo, alt, posicion) {
  const img = crear("img", { alt, loading: "lazy" });
  if (posicion) img.style.objectPosition = posicion;
  img.addEventListener(
    "error",
    () => {
      img.classList.add("sin-foto");
      img.src = "img/isotipo-oscuro.png";
    },
    { once: true }
  );
  // Las fotos fijas de la web tienen su copia liviana .webp al lado; el .jpg queda para lo ya guardado desde el panel.
  img.src = (archivo.startsWith("/") ? archivo : `img/${archivo}`).replace(/^(\/?img\/.*)\.jpe?g$/, "$1.webp"); // "/..." es una foto del servidor (la subió el panel)
  return img;
}

/* ---------- WhatsApp ---------- */

let temporizadorAviso;

function avisar(texto) {
  const aviso = $(".aviso");
  aviso.textContent = texto;
  aviso.classList.add("visible");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove("visible"), 7000);
}

// Métricas del panel (metricas.js). Si no está cargado o este navegador no se cuenta, no hace nada.
const medir = (tipo, datos) => window.metrica?.(tipo, datos);
const claveDe = (nombre) => nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");

// "desde" es el botón que se usó y "alojamiento" el nombre del que se consulta, si hay uno.
function abrirWhatsApp(mensaje, desde = "otro", alojamiento = "") {
  medir("whatsapp", { id: desde, alojamiento: alojamiento && claveDe(alojamiento) });
  const numero = CONTACTO.whatsapp.replace(/\D/g, "");
  if (numero) {
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
    return;
  }
  navigator.clipboard?.writeText(mensaje).then(
    () => avisar("Copiamos tu consulta. Pegala en el chat de WhatsApp."),
    () => avisar("Abrimos WhatsApp. Escribinos tus fechas y la cantidad de huéspedes.")
  );
  window.open(CONTACTO.enlaceBio, "_blank", "noopener");
}

document.addEventListener("click", (evento) => {
  const enlace = evento.target.closest("[data-whatsapp]");
  if (!enlace) return;
  evento.preventDefault();
  const desde = enlace.closest(".portada") ? "portada" : enlace.closest(".daypass") ? "daypass" : enlace.closest(".servicios") ? "servicios" : enlace.closest(".pie") ? "pie" : "otro";
  abrirWhatsApp(enlace.dataset.whatsapp, desde);
});

/* ---------- Selector de fechas: un solo calendario para el ingreso y la salida ---------- */
// Reemplaza al calendario del navegador en los campos «llegada» y «salida» (quedan de solo lectura, con su valor en ISO).
// Se toca el día de llegada y, sin cerrarlo, el de salida. Cuando elige la salida se cierra solo.
const CAMPO_FECHA = 'input[type="date"][name="llegada"], input[type="date"][name="salida"]';

// El navegador escribe la fecha según su idioma (en inglés, mm/dd/yyyy). Para verla siempre en día/mes/año, el texto propio
// del campo se oculta y se dibuja encima. El valor sigue siendo el de un campo de fecha (aaaa-mm-dd).
function fechaEnEspanol(campo) {
  const texto = crear("span", { className: "fecha-texto" });
  texto.setAttribute("aria-hidden", "true");
  const caja = crear("span", { className: "fecha" });
  campo.replaceWith(caja);
  caja.append(campo, texto);
  const nativo = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  const pintar = () => {
    const iso = nativo.get.call(campo);
    texto.textContent = iso ? aTexto(iso) : "dd/mm/aaaa";
    texto.classList.toggle("vacia", !iso);
  };
  // Las fechas también se cargan por código (calendario propio, otros formularios): se redibuja al asignarlas.
  Object.defineProperty(campo, "value", { get: () => nativo.get.call(campo), set: (v) => (nativo.set.call(campo, v), pintar()) });
  campo.addEventListener("change", pintar);
  pintar();
}

const selectorDeFechas = (() => {
  const MESES_ADELANTE = 24;
  const nombreMes = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" });
  const nombreDia = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });
  let dialogo, rotulo, dias, ayuda, anterior, siguiente, borrar;
  let form, ancla, paso, llegada, salida, mes, cierre;

  const hoy = () => aISO(new Date());
  const fecha = (iso) => new Date(`${iso}T12:00:00`);
  const sumarMeses = (m, n) => {
    const [anio, mm] = m.split("-").map(Number);
    return aISO(new Date(anio, mm - 1 + n, 1)).slice(0, 7);
  };

  const escribir = (campo, valor) => {
    if (campo.value === valor) return;
    campo.value = valor;
    campo.dispatchEvent(new Event("change", { bubbles: true })); // los otros formularios y el chat se enteran
  };
  const aplicar = () => {
    escribir(form.elements.llegada, llegada);
    escribir(form.elements.salida, salida);
  };
  const cerrar = () => {
    clearTimeout(cierre);
    if (dialogo?.open) dialogo.close();
  };

  // Bajo el campo; si abajo no entra (la barra fija está al pie), arriba. En pantallas angostas va centrado.
  const posicionar = () => {
    if (!dialogo.open) return;
    dialogo.style.cssText = "";
    if (innerWidth < 640 || !ancla?.isConnected) return;
    const r = ancla.getBoundingClientRect();
    const izquierda = Math.min(Math.max(8, r.left), innerWidth - dialogo.offsetWidth - 8);
    const entraAbajo = r.bottom + 8 + dialogo.offsetHeight <= innerHeight - 8;
    if (!entraAbajo && dialogo.offsetHeight + 16 > r.top) return; // tampoco entra arriba: queda centrado
    Object.assign(dialogo.style, { inset: "auto", margin: "0", left: `${izquierda}px`, ...(entraAbajo ? { top: `${r.bottom + 8}px` } : { bottom: `${Math.max(8, innerHeight - r.top + 8)}px` }) });
  };

  const pintar = (foco) => {
    const [anio, m] = mes.split("-").map(Number);
    rotulo.textContent = nombreMes.format(new Date(anio, m - 1, 1));
    anterior.disabled = mes <= hoy().slice(0, 7);
    siguiente.disabled = mes >= sumarMeses(hoy().slice(0, 7), MESES_ADELANTE);
    const huecos = (new Date(anio, m - 1, 1).getDay() + 6) % 7; // la semana arranca el lunes
    const celdas = ["lu", "ma", "mi", "ju", "vi", "sá", "do"].map((d) => crear("span", { textContent: d }));
    for (let i = 0; i < huecos; i++) celdas.push(crear("i"));
    for (let dia = 1; dia <= new Date(anio, m, 0).getDate(); dia++) {
      const iso = aISO(new Date(anio, m - 1, dia));
      const celda = crear("button", { type: "button", textContent: dia });
      celda.dataset.dia = iso;
      const punta = iso === llegada || iso === salida;
      const medio = salida && iso > llegada && iso < salida;
      if (punta) celda.classList.add("punta");
      if (medio) celda.classList.add("medio");
      celda.setAttribute("aria-pressed", String(Boolean(punta || medio)));
      celda.setAttribute("aria-label", `${nombreDia.format(fecha(iso))}${iso === llegada ? ", ingreso" : iso === salida ? ", salida" : ""}`);
      celda.disabled = iso < hoy();
      celdas.push(celda);
    }
    dias.replaceChildren(...celdas);
    ayuda.textContent = !llegada ? "Tocá el día de ingreso." : !salida ? `Ingreso: ${aTexto(llegada)}. Ahora tocá el día de salida.` : `Del ${aTexto(llegada)} al ${aTexto(salida)}.`;
    borrar.hidden = !llegada;
    if (foco) ($(`[data-dia="${foco}"]`, dias) ?? $("button:not(:disabled)", dias))?.focus({ preventScroll: true });
    posicionar();
  };

  const elegir = (iso) => {
    if (paso === "llegada" || iso <= llegada) {
      // Una llegada nueva: la salida se elige de nuevo, sin cerrar el calendario.
      llegada = iso;
      salida = "";
      paso = "salida";
      aplicar();
      return pintar(iso);
    }
    salida = iso;
    aplicar();
    pintar(iso);
    clearTimeout(cierre);
    cierre = setTimeout(cerrar, 260); // se alcanza a ver el rango marcado
  };

  const construir = () => {
    if (dialogo) return;
    const flecha = (etiqueta, trazo) => {
      const b = crear("button", { type: "button" });
      b.setAttribute("aria-label", etiqueta);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${trazo}"/></svg>`;
      return b;
    };
    anterior = flecha("Mes anterior", "M15 5l-7 7 7 7");
    siguiente = flecha("Mes siguiente", "M9 5l7 7-7 7");
    rotulo = crear("h4");
    rotulo.setAttribute("aria-live", "polite");
    dias = crear("div", { className: "calendario-dias" });
    ayuda = crear("p", { className: "selector-ayuda", role: "status" });
    borrar = crear("button", { type: "button", className: "guia-enlace", textContent: "Borrar fechas" });
    const listo = crear("button", { type: "button", className: "boton boton-oliva", textContent: "Listo" });
    dialogo = crear("dialog", { className: "selector-fechas" },
      crear("div", { className: "calendario" },
        crear("div", { className: "calendario-cabeza" }, anterior, rotulo, siguiente),
        dias,
        ayuda,
        crear("div", { className: "selector-pie" }, borrar, listo)));
    dialogo.setAttribute("aria-label", "Elegir los días de ingreso y de salida");
    document.body.append(dialogo);

    anterior.addEventListener("click", () => { mes = sumarMeses(mes, -1); pintar(); });
    siguiente.addEventListener("click", () => { mes = sumarMeses(mes, 1); pintar(); });
    dias.addEventListener("click", (e) => {
      const iso = e.target.closest("button")?.dataset.dia;
      if (iso) elegir(iso);
    });
    // Con el teclado: flechas de día en día y de semana en semana.
    dias.addEventListener("keydown", (e) => {
      const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      const actual = e.target.closest("button")?.dataset.dia;
      if (!salto || !actual) return;
      e.preventDefault();
      const nueva = aISO(new Date(fecha(actual).getTime() + salto * 864e5));
      if (nueva < hoy() || nueva.slice(0, 7) > sumarMeses(hoy().slice(0, 7), MESES_ADELANTE)) return;
      mes = nueva.slice(0, 7);
      pintar(nueva);
    });
    borrar.addEventListener("click", () => {
      llegada = salida = "";
      paso = "llegada";
      aplicar();
      pintar($("button:not(:disabled)", dias)?.dataset.dia);
    });
    listo.addEventListener("click", cerrar);
    dialogo.addEventListener("click", (e) => e.target === dialogo && cerrar()); // clic afuera
    dialogo.addEventListener("close", () => { clearTimeout(cierre); ancla?.focus({ preventScroll: true }); });
    addEventListener("resize", posicionar);
    addEventListener("scroll", posicionar, { passive: true });
  };

  const abrir = (campo) => {
    if (!campo.form) return;
    construir();
    clearTimeout(cierre);
    form = campo.form;
    ancla = campo;
    llegada = form.elements.llegada.value;
    salida = form.elements.salida.value;
    paso = campo.name === "salida" && llegada ? "salida" : "llegada";
    const base = (paso === "salida" ? salida || llegada : llegada) || hoy();
    mes = (base < hoy() ? hoy() : base).slice(0, 7);
    if (!dialogo.open) dialogo.showModal();
    pintar(base >= hoy() && base.slice(0, 7) === mes ? base : mes === hoy().slice(0, 7) ? hoy() : `${mes}-01`);
  };

  return { abrir };
})();

document.addEventListener("click", (evento) => {
  const campo = evento.target.closest(CAMPO_FECHA);
  if (campo) selectorDeFechas.abrir(campo);
});
// Con el teclado se abre con Enter, espacio o flecha abajo.
document.addEventListener("keydown", (evento) => {
  if (!["Enter", " ", "ArrowDown"].includes(evento.key)) return;
  const campo = evento.target.closest?.(CAMPO_FECHA);
  if (!campo) return;
  evento.preventDefault();
  selectorDeFechas.abrir(campo);
});

/* ---------- Tarifas ---------- */

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

const fotoDe = (nombre) => (nombre.startsWith("/") ? nombre : `alojamientos/${nombre}.jpg`);
const desdeCuanto = (a) => Math.min(...Object.values(a.tarifas));

// Suma noche por noche. null si alguna cae fuera de las temporadas con tarifa.
function calcularEstadia(tarifas, llegada, salida) {
  const valores = [];
  let minimo = 0;
  for (let noche = llegada; noche < salida; noche = diaSiguiente(noche)) {
    const temporada = [...TEMPORADAS].reverse().find((t) => noche >= t.desde && noche <= t.hasta);
    if (!temporada) return null;
    valores.push(tarifas[temporada.clave]);
    minimo = Math.max(minimo, temporada.minimo);
  }
  if (!valores.length) return null;
  return {
    noches: valores.length,
    total: valores.reduce((suma, v) => suma + v, 0),
    porNoche: valores.every((v) => v === valores[0]) ? valores[0] : 0,
    minimo,
  };
}

// El mínimo no corre si las fechas entran en un hueco entre reservas que ya es más corto que el mínimo.
const esHueco = (a, llegada, salida, minimo) =>
  a.libres.some(([desde, hasta]) => hasta && llegada >= desde && salida <= hasta && (Date.parse(hasta) - Date.parse(desde)) / 864e5 < minimo);

// Los textos del precio de unas fechas elegidas (guía, calendario y chat). null si todavía no hay precio publicado para esas fechas.
function textosEstadia(a, llegada, salida) {
  const e = calcularEstadia(a.tarifas, llegada, salida);
  if (!e) return null;
  return {
    noches: e.noches,
    total: pesos.format(e.total),
    mixto: !e.porNoche, // las noches caen en temporadas con distinto precio
    valor: e.porNoche ? `${pesos.format(e.porNoche)} por noche` : `${pesos.format(e.total)} en total`,
    detalle: !e.porNoche ? `${e.noches} noches, con precios de distintas temporadas.` : e.noches > 1 ? `${e.noches} noches: ${pesos.format(e.total)}` : "",
    aviso: e.noches < e.minimo
      ? esHueco(a, llegada, salida, e.minimo)
        ? `Hay disponibilidad entre dos reservas, así que se puede alquilar por menos de ${e.minimo} noches.`
        : `Ojo: en esas fechas el mínimo es de ${e.minimo} noches, salvo que quede disponibilidad por menos noches entre dos reservas.`
      : "",
  };
}

// Precio y aviso de mínimo para unas fechas elegidas (guía y calendario).
function bloqueEstadia(a, llegada, salida) {
  const t = textosEstadia(a, llegada, salida);
  if (!t) return [crear("p", { textContent: "Para esas fechas todavía no hay precio publicado. Consultanos." })];
  return [
    // El total a pagar va en grande; el precio por noche, debajo.
    crear("p", { className: "guia-tarifa" }, `Total por ${nochesEnTexto(t.noches)}: `, crear("strong", { textContent: t.total })),
    ...(t.mixto ? [crear("p", { textContent: "Con precios de distintas temporadas." })] : t.noches > 1 ? [crear("p", { textContent: t.valor })] : []),
    ...(t.aviso ? [crear("p", { textContent: t.aviso })] : []),
  ];
}

function tablaTarifas(a) {
  return crear(
    "dl",
    { className: "tarifas" },
    ...TEMPORADAS.map((t) =>
      crear(
        "div",
        {},
        crear("dt", {}, t.nombre, crear("small", { textContent: `Mínimo ${t.minimo} noches` })),
        crear("dd", { textContent: pesos.format(a.tarifas[t.clave]) })
      )
    )
  );
}

/* ---------- Tarjetas ---------- */

// Las tarjetas, en el mismo orden que ALOJAMIENTOS (la búsqueda las reordena en pantalla, no acá).
const TARJETAS = [];

function pintarAlojamientos() {
  const lista = $("#lista-alojamientos");
  const selector = $(".reserva-completa [name=alojamiento]");

  if (!ALOJAMIENTOS.length) {
    $(".filtro-resultado").textContent = "Todavía no hay alojamientos publicados. Consultanos por WhatsApp.";
  }

  ALOJAMIENTOS.forEach((a) => {
    const ver = crear("button", { type: "button", className: "boton boton-linea tarjeta-ver", textContent: "Ver fotos y precios" });
    ver.setAttribute("aria-label", `Ver fotos y precios: ${a.nombre}`);
    ver.setAttribute("aria-expanded", "false");
    ver.setAttribute("aria-controls", "ficha");
    ver.addEventListener("click", () => abrirFicha(a, ver));
    // La foto también abre la ficha; para el teclado alcanza con el botón.
    const portada = crear("button", { type: "button", className: "tarjeta-foto", tabIndex: -1 }, foto(fotoDe(a.fotos[0]), "", a.posicion));
    portada.setAttribute("aria-hidden", "true");
    portada.addEventListener("click", () => abrirFicha(a, ver));

    const tarjeta = crear(
      "article",
      { className: "tarjeta" },
      portada,
      crear("div", { className: "capsula" }, crear("h3", { textContent: a.titulo ?? a.nombre })),
      crear("p", { className: "tarjeta-precio" }, "Desde ", crear("strong", { textContent: pesos.format(desdeCuanto(a)) }), " por noche"),
      crear("ul", { className: "rasgos" }, ...a.rasgos.map(([ico, texto, lectura]) => crear("li", {}, icono(ico), crear("span", { textContent: texto }), ...(lectura ? [crear("span", { className: "solo-lectores", textContent: ` ${lectura}` })] : [])))),
      crear("p", { className: "tarjeta-disp", hidden: true }),
      crear("p", { className: "aviso-pago tarjeta-aviso", hidden: true }, ...textoDePago()),
      crear("div", { className: "tarjeta-botones" }, ver, crear("button", { type: "button", className: "boton tarjeta-extra", hidden: true }))
    );
    TARJETAS.push(tarjeta);
    lista.append(tarjeta);
    selector.append(crear("option", { value: a.nombre, textContent: `${a.nombre} (${a.detalle.toLowerCase()})` }));
  });
}

// En escritorio la grilla es de 6 columnas: filas de 4 tarjetas (ancha, angosta, angosta, ancha) y de 3 anchas, alternadas.
// Si sobran, la última fila se reparte entera. Sirve para cualquier cantidad.
function anchosMosaico(cantidad) {
  const filas = [[2, 1, 1, 2], [2, 2, 2]];
  const anchos = [];
  for (let fila = 0; anchos.length < cantidad; fila++) {
    const resto = cantidad - anchos.length;
    const molde = filas[fila % 2];
    anchos.push(...(resto >= molde.length ? molde : { 1: [6], 2: [3, 3], 3: [2, 2, 2] }[resto]));
  }
  return anchos;
}

function pintarExperiencias() {
  $("#experiencias").hidden = !EXPERIENCIAS.length;
  const anchos = anchosMosaico(EXPERIENCIAS.length);
  // Cada tarjeta puede tener varias fotos ("fotos"; la primera es la portada y "foto"). El visor recorre las fotos de todas
  // las tarjetas en orden, y al tocar una se abre en la primera de esa tarjeta.
  const laminas = [];
  const primera = EXPERIENCIAS.map((e) => {
    const fotos = e.fotos?.length ? e.fotos : [e.foto];
    const inicio = laminas.length;
    fotos.forEach((f, k) => laminas.push({ titulo: e.titulo, texto: e.texto, foto: f, alt: fotos.length > 1 ? `${e.titulo}, foto ${k + 1} de ${fotos.length}` : e.titulo }));
    return inicio;
  });
  $("#lista-experiencias").append(
    ...EXPERIENCIAS.map((e, i) => {
      const cuantas = e.fotos?.length || 1;
      const abrir = crear("button", { type: "button", className: "mosaico-abrir" });
      abrir.setAttribute("aria-label", cuantas > 1 ? `Ver las ${cuantas} fotos: ${e.titulo}` : `Ver en grande: ${e.titulo}`);
      abrir.addEventListener("click", () => abrirVisor(laminas, primera[i]));
      const tarjeta = crear(
        "figure",
        {},
        foto(e.foto, e.titulo, e.posicion),
        crear("figcaption", {}, crear("h3", { textContent: e.titulo }), crear("p", { textContent: e.texto })),
        abrir
      );
      if (cuantas > 1) {
        const etiqueta = crear("span", { className: "mosaico-fotos", textContent: `${cuantas} fotos` });
        etiqueta.setAttribute("aria-hidden", "true"); // el botón ya lo dice
        tarjeta.append(etiqueta);
      }
      tarjeta.dataset.ancho = anchos[i];
      return tarjeta;
    })
  );
}

// Tiras de fotos del bloque de servicios a pedido: salen de las experiencias del panel, así que si cambian allá, cambian acá.
// Tocar una abre el visor con esas mismas fotos.
function pintarTira(lista, laminas, total) {
  if (!lista || !laminas.length) return;
  const visibles = laminas.slice(0, 4), sobran = (total ?? laminas.length) - visibles.length;
  lista.replaceChildren(...visibles.map((l, k) => {
    const abrir = crear("button", { type: "button" }, foto(l.foto, "", l.posicion));
    abrir.setAttribute("aria-label", `Ver foto ${k + 1} de ${laminas.length}: ${l.titulo}`);
    abrir.addEventListener("click", () => abrirVisor(laminas, k));
    const item = crear("li", {}, abrir);
    if (sobran > 0 && k === visibles.length - 1) {
      const mas = crear("span", { className: "extra-fotos-mas", textContent: `+${sobran}` });
      mas.setAttribute("aria-hidden", "true");
      item.append(mas);
    }
    return item;
  }));
  lista.hidden = false;
}

// Fotos de las experiencias que coinciden con los patrones, una de cada una por vuelta (así se mezclan), hasta "max".
function fotosDeExperiencias(patrones, max) {
  const filas = patrones.map((p) => EXPERIENCIAS.find((e) => p.test(e.titulo))).filter(Boolean)
    .map((e) => (e.fotos?.length ? e.fotos : [e.foto]).map((f, k, todas) => ({ titulo: e.titulo, texto: e.texto, foto: f, posicion: k ? undefined : e.posicion, alt: todas.length > 1 ? `${e.titulo}, foto ${k + 1} de ${todas.length}` : e.titulo })));
  const laminas = [];
  for (let vuelta = 0; laminas.length < max && filas.some((f) => f[vuelta]); vuelta++) {
    for (const f of filas) if (f[vuelta] && laminas.length < max) laminas.push(f[vuelta]);
  }
  return laminas;
}

function pintarFotosServicios() {
  // «Masajes»: todas las fotos de esa experiencia («Hidromasaje» no cuenta: se busca la palabra entera)
  const masajes = fotosDeExperiencias([/\bmasajes?\b/i], 20);
  pintarTira($("[data-fotos-masajes]"), masajes);
  // «Grupos y celebraciones»: algunas del quincho, del pádel y de la pileta
  pintarTira($("[data-fotos-grupos]"), fotosDeExperiencias([/\bquincho\b/i, /p[aá]del/i, /\bpileta\b/i], 4));
}

// Carrusel con el reproductor oficial de Instagram: los videos no se copian al sitio.
function pintarReels() {
  const pista = $("#lista-reels");
  const flechas = $(".carrusel-flechas");
  const botones = $$("button", flechas);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  $(".carrusel").hidden = !REELS.length;
  pista.append(
    ...REELS.map((r) =>
      crear(
        "li",
        {},
        crear("iframe", {
          loading: "lazy",
          title: `Reel de Instagram: ${r.titulo}`,
          allow: "autoplay; encrypted-media; picture-in-picture",
          allowFullscreen: true,
          scrolling: "no",
          src: `https://www.instagram.com/reel/${r.codigo}/embed/?hl=es-la`,
        })
      )
    )
  );

  // Instagram avisa qué alto necesita cada reproductor.
  addEventListener("message", (e) => {
    if (e.origin !== "https://www.instagram.com") return;
    const marco = $$("iframe", pista).find((f) => f.contentWindow === e.source);
    if (!marco) return;
    let datos = e.data;
    try {
      if (typeof datos === "string") datos = JSON.parse(datos);
    } catch {
      return;
    }
    if (datos?.type === "MEASURE" && datos.details?.height > 0) marco.style.height = `${datos.details.height}px`;
  });

  const actualizar = () => {
    const resto = pista.scrollWidth - pista.clientWidth;
    flechas.hidden = resto <= 1;
    botones[0].setAttribute("aria-disabled", String(pista.scrollLeft <= 1));
    botones[1].setAttribute("aria-disabled", String(pista.scrollLeft >= resto - 1));
  };
  botones.forEach((boton) =>
    boton.addEventListener("click", () => {
      const hueco = parseFloat(getComputedStyle(pista).columnGap);
      const tarjeta = pista.firstElementChild.offsetWidth + hueco;
      const cuantas = Math.max(1, Math.floor((pista.clientWidth + hueco) / tarjeta));
      pista.scrollBy({ left: tarjeta * cuantas * Number(boton.dataset.paso), behavior: quieto ? "auto" : "smooth" });
    })
  );
  pista.addEventListener("scroll", actualizar, { passive: true });
  new ResizeObserver(actualizar).observe(pista);
}

// Los videos de portada arrancan solos, salvo que la persona pida menos movimiento.
// En celular hay un solo hueco; desde 700px hay tres. En todos los huecos,
// cuando un video termina entra otro al azar con un fundido, sin repetir los que se ven.
function activarPortada() {
  const boton = $(".video-pausa");
  const ancho = matchMedia("(min-width: 700px)");
  let quiereVer = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let enPantalla = true;
  let bolsa = []; // los que todavía no salieron en esta vuelta

  const huecos = $$(".portada-hueco").map((caja) => {
    const primero = $("video", caja);
    const segundo = primero.cloneNode();
    segundo.removeAttribute("poster");
    caja.append(segundo);
    return {
      videos: [primero, segundo],
      inicial: primero.dataset.clip,
      poster: primero.getAttribute("poster"),
      activo: 0,
      actual: "",
      proximo: "",
    };
  });
  const alAire = (h) => h.videos[h.activo];

  // El botón frena los videos y también las líneas animadas.
  const rotular = () => {
    boton.textContent = quiereVer ? "Pausar video" : "Reproducir video";
    document.documentElement.classList.toggle("quieta", !quiereVer);
  };

  const puedeCorrer = () => quiereVer && enPantalla && !document.hidden;

  const reproducir = (video) =>
    video.play().catch((error) => {
      // El navegador no dejó arrancar solo (por ejemplo, con ahorro de batería).
      if (error.name !== "NotAllowedError") return;
      quiereVer = false;
      rotular();
    });

  const cargar = (video, clip) => {
    video.dataset.clip = clip;
    video.src = `img/video/${clip}.mp4`;
  };

  const sortear = () => {
    const ocupados = huecos.flatMap((h) => [h.actual, h.proximo]);
    const libre = (clip) => !ocupados.includes(clip);
    if (!bolsa.some(libre)) {
      bolsa = [...VIDEOS_PORTADA];
      for (let i = bolsa.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]];
      }
    }
    const i = bolsa.findIndex(libre);
    return i < 0 ? "" : bolsa.splice(i, 1)[0];
  };

  // Va bajando el siguiente en el video que está escondido.
  const preparar = (h) => {
    if (h.proximo) return;
    h.proximo = sortear();
    if (!h.proximo) return;
    const otro = h.videos[1 - h.activo];
    otro.removeAttribute("poster");
    otro.preload = "auto";
    cargar(otro, h.proximo);
  };

  const relevar = (h) => {
    preparar(h);
    if (!puedeCorrer()) return;
    const sale = alAire(h);
    if (!h.proximo) return reproducir(sale);
    const entra = h.videos[1 - h.activo];
    // Recién se cambia cuando el nuevo ya corre: nunca queda el hueco en negro.
    entra.play().then(() => {
      if (!h.proximo || alAire(h) !== sale) return;
      h.activo = 1 - h.activo;
      h.actual = h.proximo;
      h.proximo = "";
      entra.classList.add("activo");
      sale.classList.replace("activo", "saliente");
      setTimeout(() => {
        sale.classList.remove("saliente");
        if (h.proximo) return;
        sale.removeAttribute("src"); // libera memoria hasta que le toque otro
        sale.load();
      }, 700);
      if (!puedeCorrer()) entra.pause(); // se pausó mientras cargaba
    }, () => {});
  };

  const actualizar = () => {
    rotular();
    huecos.forEach((h, i) => {
      if (!ancho.matches && i > 0) return;
      const video = alAire(h);
      if (!puedeCorrer()) return video.pause();
      if (video.ended) return relevar(h);
      reproducir(video);
    });
  };

  // Arma la portada de cero, al cargar y al pasar de celular a pantalla ancha o al revés.
  const configurar = () => {
    huecos.forEach((h, i) => {
      h.videos.forEach((v) => {
        v.pause();
        v.removeAttribute("src");
        v.removeAttribute("poster");
        v.load();
        v.classList.remove("activo", "saliente");
        v.preload = "none";
      });
      Object.assign(h, { activo: 0, actual: "", proximo: "" });
      const video = h.videos[0];
      video.classList.add("activo");
      video.loop = false;
      // En celular se ve solo el primer hueco, con la misma rotación que en escritorio.
      if (ancho.matches || i === 0) {
        video.poster = h.poster;
        h.actual = h.inicial;
        cargar(video, h.inicial);
      }
    });
    actualizar();
  };

  huecos.forEach((h) =>
    h.videos.forEach((video) => {
      video.muted = true;
      video.addEventListener("timeupdate", () => {
        if (video !== alAire(h) || video.duration - video.currentTime >= 2.5) return;
        // Mientras dura el fundido, el que sale todavía se ve: no tocarlo.
        if (!h.videos[1 - h.activo].classList.contains("saliente")) preparar(h);
      });
      video.addEventListener("ended", () => video === alAire(h) && relevar(h));
      // Si el siguiente no carga, se sigue con el que está y después se sortea otro.
      video.addEventListener("error", () => {
        if (video === alAire(h) || !h.proximo) return;
        h.proximo = "";
        if (alAire(h).ended && puedeCorrer()) reproducir(alAire(h));
      });
    })
  );
  boton.addEventListener("click", () => {
    quiereVer = !quiereVer;
    actualizar();
  });
  ancho.addEventListener("change", configurar);
  document.addEventListener("visibilitychange", actualizar);
  // Fuera de la vista se frenan, para no gastar batería.
  new IntersectionObserver(([entrada]) => {
    enPantalla = entrada.isIntersecting;
    actualizar();
  }).observe($(".portada"));
  configurar();
}

// Las líneas entre secciones arrancan de cero cada vez que entran en pantalla.
// El margen de abajo evita que empiecen escondidas detrás de la barra de reserva.
function activarTrazos() {
  const observador = new IntersectionObserver(
    (entradas) => entradas.forEach((e) => e.target.parentElement.classList.toggle("a-la-vista", e.isIntersecting)),
    { rootMargin: "0px 0px -90px 0px" }
  );
  $$(".costura .trazo").forEach((trazo) => observador.observe(trazo));
}

/* ---------- Reservas ---------- */

// Fecha local en formato AAAA-MM-DD (toISOString usaría UTC).
const aISO = (fecha) =>
  [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

const aTexto = (iso) => iso.split("-").reverse().join("/");

function diaSiguiente(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return aISO(new Date(a, m - 1, d + 1));
}

// Textos de unas fechas y unos huéspedes (búsqueda y chat).
const nochesEntre = (llegada, salida) => Math.round((Date.parse(salida) - Date.parse(llegada)) / 864e5);
const nochesEnTexto = (n) => `${n} ${n === 1 ? "noche" : "noches"}`;
const rangoDeFechas = (llegada, salida) =>
  llegada.slice(0, 7) === salida.slice(0, 7)
    ? `Del ${diaDe(llegada)} al ${diaDe(salida)} de ${mesDe(salida)}`
    : `Del ${diaDe(llegada)} de ${mesDe(llegada)} al ${diaDe(salida)} de ${mesDe(salida)}`;
// El último valor de «Menores» se muestra como «+7» y quiere decir 7 o más.
const MENORES_TOPE = 7;
const menoresEnTexto = (ninos) => (Number(ninos) >= MENORES_TOPE ? `${MENORES_TOPE} o más` : String(ninos));
const huespedesEnTexto = (adultos, ninos) => `${adultos} ${adultos === 1 ? "adulto" : "adultos"}${ninos ? ` y ${menoresEnTexto(ninos)} ${ninos === 1 ? "menor" : "menores"}` : ""}`;

// El mensaje de WhatsApp de una consulta. Sin fechas dice «a definir»; con un alojamiento suma el precio que se vio en la web
// y, si las fechas tienen tarifa publicada, el total de la estadía.
function mensajeDeConsulta({ adultos, ninos, llegada, salida }, a) {
  const t = a && llegada ? textosEstadia(a, llegada, salida) : null;
  return [
    "¡Hola! Quería consultar disponibilidad en Ernestina Village.",
    `Adultos: ${adultos}`,
    `Menores: ${menoresEnTexto(ninos)}`,
    ...(llegada ? [`Día de ingreso: ${aTexto(llegada)}`, `Día de salida: ${aTexto(salida)}`] : ["Fechas: a definir"]),
    a && `Me interesa: ${a.nombre}`,
    a && !llegada && `Precio que vi en la web: desde ${pesos.format(desdeCuanto(a))} por noche`,
    t && !t.mixto && `Precio que vi en la web: ${t.valor}`,
    t && `Total de la estadía (${nochesEnTexto(t.noches)}): ${t.total}`,
  ]
    .filter(Boolean)
    .join("\n");
}

// Aviso de cómo se paga, antes de los botones que llevan a consultar (ficha del alojamiento, resultado de la búsqueda y formulario).
function textoDePago() {
  const { alias, titular } = CONTACTO.pago;
  return [
    crear("strong", { textContent: "Solo se acepta efectivo o transferencia." }),
    " Para facilitar y agilizar tu reserva, podés hacer el pago completo o una seña al alias ",
    crear("strong", { textContent: alias }),
    `, a nombre de ${titular}.`,
  ];
}

function activarAvisoPago() {
  $$("[data-aviso-pago]").forEach((p) => p.replaceChildren(...textoDePago()));
}

function activarReservas() {
  const formularios = $$("[data-reserva]");
  const hoy = aISO(new Date());

  // Los tres formularios comparten fechas y personas.
  const compartir = (origen) => {
    formularios.forEach((f) => {
      if (f !== origen.form && f.elements[origen.name]) f.elements[origen.name].value = origen.value;
      const { llegada, salida } = f.elements;
      salida.min = llegada.value ? diaSiguiente(llegada.value) : diaSiguiente(hoy);
    });
  };

  formularios.forEach((form) => {
    form.noValidate = true;
    form.elements.llegada.min = hoy;
    form.elements.salida.min = diaSiguiente(hoy);

    form.addEventListener("change", (e) => {
      if (["llegada", "salida", "adultos", "ninos"].includes(e.target.name)) compartir(e.target);
      $(".reserva-error", form).textContent = "";
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const error = $(".reserva-error", form);

      if (!d.llegada || !d.salida) return (error.textContent = "Elegí el día de ingreso y el día de salida.");
      if (d.llegada < hoy) return (error.textContent = "La llegada no puede ser una fecha pasada.");
      if (d.salida <= d.llegada) return (error.textContent = "La salida tiene que ser posterior a la llegada.");
      error.textContent = "";

      // Portada y barra fija llevan a «Alojamientos» con las fechas y los huéspedes cargados.
      if (form.hasAttribute("data-buscar")) return buscarDisponibilidad(d);

      const lineas = [
        "¡Hola! Quería consultar disponibilidad en Ernestina Village.",
        d.nombre?.trim() && `Nombre: ${d.nombre.trim()}`,
        `Día de ingreso: ${aTexto(d.llegada)}`,
        `Día de salida: ${aTexto(d.salida)}`,
        `Adultos: ${d.adultos}`,
        `Menores: ${menoresEnTexto(d.ninos)}`,
        d.alojamiento && `Alojamiento: ${d.alojamiento}`,
        d.comentario?.trim() && `Comentario: ${d.comentario.trim()}`,
      ];
      abrirWhatsApp(lineas.filter(Boolean).join("\n"), "consulta", d.alojamiento);
    });
  });
}

/* ---------- Ficha de cada alojamiento ---------- */

let abrirFicha;
let cerrarFicha;
let mesPedido = ""; // "2027-01": el calendario de disponibilidad abre en ese mes (lo usa mostrarDisponibilidad)

// Lugares de la ronda para n fotos en un ancho W. El 0 es el centro y los demás siguen el reloj.
function lugaresRonda(n, W) {
  const sep = 8;
  const resto = n - 1;
  // Una fila de fotos chicas, centrada entre x y x + ancho.
  const fila = (cuantas, x, ancho, y, h, maximo) => {
    const w = Math.min((ancho - (cuantas - 1) * sep) / cuantas, maximo);
    const x0 = x + (ancho - cuantas * w - (cuantas - 1) * sep) / 2;
    return Array.from({ length: cuantas }, (_, i) => ({ x: x0 + i * (w + sep), y, w, h }));
  };

  // Celular: las chicas van arriba y abajo.
  if (W < 520) {
    const arriba = resto > 4 ? Math.ceil(resto / 2) : 0;
    const abajo = resto - arriba;
    const chica = Math.round(W * 0.16);
    const centro = { x: 0, y: arriba ? chica + sep : 0, w: W, h: Math.round(W * 0.75) };
    const yAbajo = centro.y + centro.h + sep;
    const pie = fila(abajo, 0, W, yAbajo, chica, W * 0.24);
    return {
      alto: abajo ? yAbajo + chica : centro.y + centro.h,
      lugares: [centro, ...fila(arriba, 0, W, 0, chica, W * 0.24), ...(arriba ? pie.reverse() : pie)],
    };
  }

  // Escritorio: a los costados y, si no entran, abajo. En una caja ancha van hasta cuatro por lado,
  // así la del centro usa todo el alto.
  const alto = Math.round(Math.min(Math.max(innerWidth > 900 ? innerHeight - 348 : W * 0.65, 256), 520));
  const ancha = W >= 760;
  const porLado = ancha ? 4 : 3;
  const der = Math.min(porLado, Math.ceil(resto / 2));
  const izq = Math.min(porLado, resto - der);
  const abajo = resto - der - izq;
  const lado = Math.round(ancha ? Math.min(Math.max((W - alto * 1.45) / 2 - sep, 100), 200) : Math.min(Math.max(W * 0.16, 72), 140));
  const chica = Math.round(alto * 0.2);
  const x = izq ? lado + sep : 0;
  const centro = { x, y: 0, w: W - x - (der ? lado + sep : 0), h: abajo ? alto - chica - sep : alto };
  const columna = (cuantas, cx) => {
    const h = Math.min((centro.h - (cuantas - 1) * sep) / cuantas, lado * 1.3);
    const y0 = (centro.h - cuantas * h - (cuantas - 1) * sep) / 2;
    return Array.from({ length: cuantas }, (_, i) => ({ x: cx, y: y0 + i * (h + sep), w: lado, h }));
  };
  return {
    alto,
    lugares: [centro, ...columna(der, W - lado), ...fila(abajo, centro.x, centro.w, centro.h + sep, chica, lado * 1.25).reverse(), ...columna(izq, 0).reverse()],
  };
}

// Ronda de fotos de la ficha: la elegida grande al centro y las demás alrededor.
// Al avanzar, cada una corre un lugar y el CSS anima el recorrido. Tocar una la abre en grande.
function activarRonda(caja, alPulsar) {
  const galeria = $(".galeria", caja);
  const pista = $(".galeria-pista", caja);
  const cuenta = $(".galeria-cuenta", caja);
  const flechas = $$(".galeria > button", caja);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let fotos = [];
  let actual = 0;
  let ancho = 0;
  let toque = null;
  let arrastro = false;

  galeria.classList.add("ronda");

  // En el centro la foto se ve entera; alrededor se recorta para llenar su lugar.
  const encajar = ({ img, lugar, turno }) => {
    if (!lugar) return;
    const an = img.naturalWidth || 4;
    const al = img.naturalHeight || 3;
    const escala = (turno ? Math.max : Math.min)(lugar.w / an, lugar.h / al);
    Object.assign(img.style, {
      width: `${an * escala}px`,
      height: `${al * escala}px`,
      left: `${(lugar.w - an * escala) / 2}px`,
      top: `${(lugar.h - al * escala) / 2}px`,
    });
  };

  const colocar = (alInstante) => {
    ancho = galeria.clientWidth;
    if (!ancho || !fotos.length) return;
    const { alto, lugares } = lugaresRonda(fotos.length, ancho);
    galeria.classList.toggle("al-instante", Boolean(alInstante));
    pista.style.height = `${alto}px`;
    fotos.forEach((f, i) => {
      f.turno = (i - actual + fotos.length) % fotos.length;
      f.lugar = lugares[f.turno];
      const { x, y, w, h } = f.lugar;
      Object.assign(f.li.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      f.li.style.setProperty("--espera", `${f.turno * 30}ms`);
      f.li.classList.toggle("centro", !f.turno);
      f.boton.setAttribute("aria-current", String(!f.turno));
      encajar(f);
    });
    // Las flechas quedan sobre la foto del centro.
    const c = lugares[0];
    Object.entries({ cx: c.x, cy: c.y, cw: c.w, ch: c.h }).forEach(([clave, px]) => galeria.style.setProperty(`--${clave}`, `${px}px`));
    cuenta.textContent = fotos.length > 1 ? `Foto ${actual + 1} de ${fotos.length}` : "";
    flechas.forEach((b) => (b.hidden = fotos.length < 2));
    if (alInstante) {
      void pista.offsetHeight;
      galeria.classList.remove("al-instante");
    }
  };

  // Desenfoque corto en el tramo más rápido, para las dos que cruzan.
  const difuminar = ({ li }) =>
    li.animate([{ filter: "blur(0)" }, { filter: "blur(5px)", offset: 0.15 }, { filter: "blur(0)", offset: 0.6 }, { filter: "blur(0)" }], { duration: 600 });

  const ir = (n) => {
    const destino = (n + fotos.length) % fotos.length;
    if (destino === actual) return;
    const antes = fotos[actual];
    actual = destino;
    fotos.forEach((f) => f.li.classList.toggle("sale", f === antes));
    colocar();
    if (!quieto.matches) [antes, fotos[actual]].forEach(difuminar);
  };

  flechas.forEach((b) => b.addEventListener("click", () => ir(actual + Number(b.dataset.foto))));
  caja.addEventListener("keydown", (e) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!paso || fotos.length < 2 || e.target.closest(".disp")) return;
    e.preventDefault();
    ir(actual + paso);
  });
  // En el celular se pasa deslizando el dedo.
  pista.addEventListener("pointerdown", (e) => {
    toque = { x: e.clientX, y: e.clientY };
    arrastro = false;
  });
  pista.addEventListener("pointercancel", () => (toque = null));
  pista.addEventListener("pointerup", (e) => {
    if (!toque) return;
    const dx = e.clientX - toque.x;
    const dy = e.clientY - toque.y;
    toque = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    arrastro = true;
    ir(actual + (dx < 0 ? 1 : -1));
  });

  new ResizeObserver(() => galeria.clientWidth !== ancho && colocar(true)).observe(galeria);
  addEventListener("resize", () => colocar(true));

  // Carga las fotos desde la primera. La caja tiene que estar visible.
  return (imagenes) => {
    actual = 0;
    fotos = imagenes.map((img, i) => {
      const boton = crear("button", { type: "button" }, img);
      const f = { img, boton, li: crear("li", {}, boton) };
      // e.detail es 0 cuando el clic viene del teclado.
      boton.setAttribute("aria-label", `Ver en grande: ${img.alt}`);
      boton.addEventListener("click", (e) => (!arrastro || !e.detail) && alPulsar(i));
      img.draggable = false;
      img.loading = "eager";
      img.addEventListener("load", () => {
        img.style.transition = "none";
        encajar(f);
        void img.offsetWidth;
        img.style.transition = "";
      });
      return f;
    });
    pista.replaceChildren(...fotos.map((f) => f.li));
    colocar(true);
    if (quieto.matches) return;
    // Al abrir, las chicas van apareciendo una detrás de otra.
    fotos.slice(1).forEach(({ li }, i) =>
      li.animate([{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "none" }], {
        duration: 420,
        delay: 300 + i * 55,
        easing: "cubic-bezier(.16, 1, .3, 1)",
        fill: "backwards",
      })
    );
  };
}

// Galería deslizable (visor de fotos).
function activarGaleria(caja, alCambiar) {
  const pista = $(".galeria-pista", caja);
  const cuenta = $(".galeria-cuenta", caja);
  const flechas = $$(".galeria button", caja);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const actual = () => Math.round(pista.scrollLeft / (pista.clientWidth || 1));
  const contar = () => {
    const total = pista.childElementCount;
    const n = Math.min(actual(), total - 1);
    cuenta.textContent = total > 1 ? `Foto ${n + 1} de ${total}` : "";
    flechas.forEach((b) => {
      b.hidden = total < 2;
      b.setAttribute("aria-disabled", String(Number(b.dataset.foto) < 0 ? n === 0 : n === total - 1));
    });
    alCambiar?.(n);
  };

  pista.addEventListener("scroll", contar, { passive: true });
  flechas.forEach((b) =>
    b.addEventListener("click", () =>
      pista.scrollTo({ left: (actual() + Number(b.dataset.foto)) * pista.clientWidth, behavior: quieto.matches ? "auto" : "smooth" })
    )
  );
  // Las flechas del teclado pasan de foto sin tener que enfocar la galería.
  caja.addEventListener("keydown", (e) => {
    const paso = { ArrowLeft: "-1", ArrowRight: "1" }[e.key];
    if (!paso || e.target.closest(".disp")) return;
    e.preventDefault();
    flechas.find((b) => b.dataset.foto === paso).click();
  });

  // Carga las fotos y queda en la que se pidió. La caja tiene que estar visible.
  return (imagenes, inicio = 0) => {
    pista.replaceChildren(...imagenes.map((img) => crear("li", {}, img)));
    pista.scrollLeft = inicio * pista.clientWidth;
    contar();
  };
}

let abrirVisor;

function activarVisor() {
  const visor = $(".visor");
  const titulo = $("h2", visor);
  const texto = $(".visor-texto", visor);
  let laminas = [];
  const cargar = activarGaleria(visor, (n) => {
    titulo.textContent = laminas[n].titulo;
    texto.textContent = laminas[n].texto || "";
  });
  $(".guia-cerrar", visor).addEventListener("click", () => visor.close());
  visor.addEventListener("click", (e) => e.target === visor && visor.close()); // clic afuera

  // Cada lámina: { titulo, texto, foto, alt }.
  abrirVisor = (lista, n) => {
    laminas = lista;
    visor.showModal();
    visor.scrollTop = 0;
    cargar(laminas.map((l) => foto(l.foto, l.alt || l.titulo)), n);
    titulo.focus({ preventScroll: true });
  };
}

// Cómo figura una noche. Solo hay disponibilidad publicada para el rango de PUBLICADO.
function estadoNoche(a, iso) {
  if (!a.libres.length || iso < PUBLICADO.desde || iso > PUBLICADO.hasta) return "consultar";
  return a.libres.some(([desde, hasta]) => iso >= desde && (!hasta || iso < hasta)) ? "libre" : "ocupado";
}

// Calendario para elegir las noches de un alojamiento.
function activarDisponibilidad() {
  const caja = $(".disp");
  const rotulo = $(".calendario-cabeza h4", caja);
  const dias = $(".calendario-dias", caja);
  const flechas = $$(".calendario-cabeza button", caja);
  const ayuda = $(".disp-ayuda", caja);
  const adultos = $('[name="adultos"]', caja);
  const menores = $('[name="ninos"]', caja);
  const resultado = $(".disp-resultado", caja);
  const borrar = $(".disp-borrar", caja);
  const trazo = $(".trazo", caja);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  // Los meses que tienen tarifa publicada.
  const meses = [];
  const ultimo = TEMPORADAS.map((t) => t.hasta).sort().at(-1).slice(0, 7);
  for (let mes = TEMPORADAS.map((t) => t.desde).sort()[0].slice(0, 7); mes <= ultimo; ) {
    meses.push(mes);
    const [anio, m] = mes.split("-").map(Number);
    mes = aISO(new Date(anio, m, 1)).slice(0, 7);
  }

  const fecha = (iso) => new Date(`${iso}T12:00:00`);
  const nombreMes = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" });
  const nombreDia = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long" });
  const NOMBRES = { libre: "disponible", consultar: "a confirmar", ocupado: "no disponible" };

  let a = null;
  let boton = null; // el "Ver disponibilidad" que lo abrió
  let mes = 0;
  let llegada = "";
  let salida = "";
  let temporizador;

  // Se puede salir cualquier día mientras las noches del medio no estén ocupadas.
  const puedeSalir = (iso) => {
    if (!llegada || iso <= llegada) return false;
    for (let noche = llegada; noche < iso; noche = diaSiguiente(noche)) if (estadoNoche(a, noche) === "ocupado") return false;
    return true;
  };

  const pintarResumen = () => {
    borrar.hidden = !llegada;
    if (!llegada) ayuda.textContent = "Tocá el día de ingreso.";
    else if (!salida) ayuda.textContent = `Ingreso: ${aTexto(llegada)}. Ahora tocá el día de salida.`;
    else ayuda.textContent = `Del ${aTexto(llegada)} al ${aTexto(salida)}.`;

    if (!salida) return resultado.replaceChildren();
    const libre = estaLibre(a, llegada, salida);
    const noches = Math.round((Date.parse(salida) - Date.parse(llegada)) / 864e5);
    const estado = libre
      ? `Disponible: ${noches} ${noches === 1 ? "noche" : "noches"}.`
      : "Esas fechas te las confirmamos por WhatsApp.";
    resultado.replaceChildren(crear("p", { className: "guia-libre", textContent: estado }), ...bloqueEstadia(a, llegada, salida));
  };

  const pintarMes = (foco) => {
    const [anio, m] = meses[mes].split("-").map(Number);
    rotulo.textContent = nombreMes.format(new Date(anio, m - 1, 1));
    flechas[0].disabled = mes === 0;
    flechas[1].disabled = mes === meses.length - 1;

    const hoy = aISO(new Date());
    const huecos = (new Date(anio, m - 1, 1).getDay() + 6) % 7; // la semana arranca el lunes
    const celdas = ["lu", "ma", "mi", "ju", "vi", "sá", "do"].map((d) => crear("span", { textContent: d }));
    for (let i = 0; i < huecos; i++) celdas.push(crear("i"));
    for (let dia = 1; dia <= new Date(anio, m, 0).getDate(); dia++) {
      const iso = aISO(new Date(anio, m - 1, dia));
      const estado = estadoNoche(a, iso);
      const celda = crear("button", { type: "button", textContent: dia, className: estado });
      celda.dataset.dia = iso;
      const punta = iso === llegada || iso === salida;
      const medio = salida && iso > llegada && iso < salida;
      if (punta) celda.classList.add("punta");
      if (medio) celda.classList.add("medio");
      celda.setAttribute("aria-pressed", String(punta || Boolean(medio)));
      celda.setAttribute("aria-label", `${nombreDia.format(fecha(iso))}, ${NOMBRES[estado]}`);
      const sirveDeSalida = llegada && !salida && puedeSalir(iso);
      celda.disabled = iso < hoy || (estado === "ocupado" && !sirveDeSalida && !punta);
      if (sirveDeSalida && estado === "ocupado") celda.classList.add("solo-salida");
      celdas.push(celda);
    }
    dias.replaceChildren(...celdas);
    if (foco) $(`[data-dia="${foco}"]`, dias)?.focus({ preventScroll: true });
  };

  const pintar = (foco) => {
    pintarMes(foco);
    pintarResumen();
  };

  dias.addEventListener("click", (e) => {
    const iso = e.target.closest("button")?.dataset.dia;
    if (!iso) return;
    // Tocar de nuevo una fecha elegida la desmarca: la de llegada borra todo, la de salida deja solo la llegada.
    if (iso === llegada) {
      llegada = salida = "";
      return pintar(iso);
    }
    if (iso === salida) {
      salida = "";
      return pintar(iso);
    }
    if (llegada && !salida && puedeSalir(iso)) salida = iso;
    else if (estadoNoche(a, iso) !== "ocupado") {
      llegada = iso;
      salida = "";
    }
    pintar(iso);
  });
  flechas.forEach((b) =>
    b.addEventListener("click", () => {
      mes += Number(b.dataset.mes);
      pintarMes();
    })
  );
  borrar.addEventListener("click", () => {
    llegada = salida = "";
    pintar();
  });
  $(".disp-enviar", caja).addEventListener("click", () => {
    if (!salida) {
      ayuda.textContent = llegada ? "Falta el día de salida." : "Primero elegí en el calendario el día de llegada y el de salida.";
      return;
    }
    // El mismo mensaje que el resto de la web: huéspedes, fechas, alojamiento, precio y total de la estadía.
    abrirWhatsApp(mensajeDeConsulta({ adultos: Number(adultos.value), ninos: Number(menores.value), llegada, salida }, a), "disponibilidad", a.nombre);
  });

  // Los menores también ocupan lugar: pueden ser hasta lo que queda de la capacidad después de los adultos.
  const cargarMenores = (elegidos) => {
    const lugar = a.capacidad - Number(adultos.value);
    menores.replaceChildren(...Array.from({ length: lugar + 1 }, (_, i) => crear("option", { textContent: i })));
    menores.value = String(Math.min(elegidos, lugar));
  };
  adultos.addEventListener("change", () => cargarMenores(Number(menores.value)));

  const cerrar = (sinAnimar = false) => {
    if (!boton) return;
    boton.setAttribute("aria-expanded", "false");
    boton = null;
    caja.classList.remove("abierta");
    clearTimeout(temporizador);
    if (sinAnimar || quieto.matches) caja.hidden = true;
    else temporizador = setTimeout(() => (caja.hidden = true), 280);
  };

  const alternar = (alojamiento, quien) => {
    if (boton === quien) return cerrar();
    clearTimeout(temporizador);
    a = alojamiento;
    boton = quien;
    medir("disponibilidad", { id: claveDe(a.nombre) });
    boton.setAttribute("aria-expanded", "true");
    llegada = salida = "";
    // Arranca en el mes con disponibilidad publicada; si no hay, en el primero.
    mes = a.libres.length ? Math.max(0, meses.indexOf(PUBLICADO.desde.slice(0, 7))) : 0;
    if (mesPedido && meses.includes(mesPedido)) mes = meses.indexOf(mesPedido);
    mesPedido = "";
    adultos.replaceChildren(...Array.from({ length: a.capacidad }, (_, i) => crear("option", { textContent: i + 1 })));
    adultos.value = String(Math.min(2, a.capacidad));
    cargarMenores(0);
    caja.hidden = false;
    pintar();
    void caja.offsetHeight; // para que la apertura arranque desde cerrada
    caja.classList.add("abierta");
    trazo.replaceWith(trazo); // la línea se vuelve a dibujar
    const arriba = caja.getBoundingClientRect().top + scrollY - $(".nav").offsetHeight - 8;
    scrollTo({ top: arriba, behavior: quieto.matches ? "auto" : "smooth" });
  };

  return { alternar, cerrar };
}

// No es un popup: se despliega dentro de la grilla, debajo de la fila de la tarjeta.
function activarFicha() {
  const ficha = $(".ficha");
  const titulo = $("#ficha-titulo");
  const cuerpo = $(".ficha-cuerpo", ficha);
  const trazo = $(".trazo", ficha);
  let elegido; // el alojamiento que muestra la ficha
  const cargar = activarRonda(ficha, (n) =>
    abrirVisor(elegido.fotos.map((f, i) => ({ titulo: elegido.nombre, foto: fotoDe(f), alt: `${elegido.nombre}, foto ${i + 1}` })), n)
  );
  const disponibilidad = activarDisponibilidad();
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let boton = null; // el "Ver fotos y precios" que la abrió
  let temporizador;

  const marcar = (b, abierta) => {
    b.setAttribute("aria-expanded", String(abierta));
    b.textContent = abierta ? "Cerrar" : "Ver fotos y precios";
    b.closest(".tarjeta").classList.toggle("elegida", abierta);
  };

  const colocar = () => {
    const tarjeta = boton.closest(".tarjeta");
    const fila = $$("#lista-alojamientos .tarjeta").filter((t) => !t.hidden && t.offsetTop === tarjeta.offsetTop);
    const ultima = fila.at(-1);
    // Solo se mueve si hace falta.
    if (ultima.nextElementSibling !== ficha) ultima.after(ficha);
  };

  cerrarFicha = (sinAnimar = false) => {
    if (!boton) return;
    const quien = boton;
    const teniaFoco = ficha.contains(document.activeElement);
    marcar(quien, false);
    boton = null;
    disponibilidad.cerrar(true);
    ficha.classList.remove("abierta", "entra");
    clearTimeout(temporizador);
    if (sinAnimar || quieto.matches) ficha.hidden = true;
    else temporizador = setTimeout(() => (ficha.hidden = true), 280);
    if (teniaFoco) quien.focus({ preventScroll: true });
  };

  abrirFicha = (a, quien) => {
    if (quien === boton) return cerrarFicha();
    clearTimeout(temporizador);
    elegido = a;
    medir("alojamiento", { id: claveDe(a.nombre) });
    if (boton) marcar(boton, false);
    boton = quien;
    marcar(boton, true);

    // Cada palabra y cada fila llevan su turno (--i) para entrar escalonadas.
    const turno = (nodo, i) => (nodo.style.setProperty("--i", i), nodo);
    titulo.replaceChildren(...(a.titulo ?? a.nombre).split(" ").flatMap((palabra, i) => [i ? " " : "", turno(crear("span", { textContent: palabra }), i)]));
    disponibilidad.cerrar(true);
    const consultar = crear("button", { type: "button", className: "boton boton-ambar", textContent: "Ver disponibilidad" });
    consultar.setAttribute("aria-expanded", "false");
    consultar.setAttribute("aria-controls", "disponibilidad");
    consultar.addEventListener("click", () => disponibilidad.alternar(a, consultar));
    cuerpo.replaceChildren(
      ...(a.nota ? [crear("p", { className: "ficha-nota", textContent: a.nota })] : []),
      crear(
        "div",
        { className: "ficha-precio" },
        crear("p", {}, "Desde ", crear("strong", { textContent: pesos.format(desdeCuanto(a)) }), " / noche"),
        crear("small", { textContent: "El precio final depende de las fechas." })
      ),
      crear("ul", { className: "ficha-datos" }, ...a.rasgos.map(([ico, texto, lectura]) => crear("li", {}, icono(ico), crear("span", { textContent: lectura ? `${texto} ${lectura}` : texto })))),
      tablaTarifas(a),
      crear("p", { className: "aviso-pago" }, ...textoDePago()),
      crear("div", { className: "ficha-acciones" }, consultar)
    );

    [...cuerpo.children].forEach(turno);
    $$(".tarifas > div", cuerpo).forEach(turno);

    ficha.classList.remove("entra");
    ficha.hidden = false;
    colocar();
    cargar(a.fotos.map((n, i) => foto(fotoDe(n), `${a.nombre}, foto ${i + 1}`)));
    void ficha.offsetHeight; // para que las animaciones arranquen desde cero
    ficha.classList.add("abierta", "entra");
    // La línea se vuelve a dibujar desde cero.
    trazo.replaceWith(trazo);

    const arriba = ficha.getBoundingClientRect().top + scrollY - $(".nav").offsetHeight - 12;
    scrollTo({ top: arriba, behavior: quieto.matches ? "auto" : "smooth" });
    titulo.focus({ preventScroll: true });
  };

  $(".ficha-cerrar", ficha).addEventListener("click", () => cerrarFicha());
  ficha.addEventListener("keydown", (e) => e.key === "Escape" && cerrarFicha());
  addEventListener("resize", () => boton && colocar());
}

// Abre la ficha del alojamiento en su tarjeta (si ya está abierta, la deja así).
function abrirTarjeta(a) {
  const ver = $(".tarjeta-ver", TARJETAS[ALOJAMIENTOS.indexOf(a)]);
  if (ver.getAttribute("aria-expanded") !== "true") abrirFicha(a, ver);
}

// Lleva a la tarjeta del alojamiento, abre su ficha y el calendario «Ver disponibilidad» (el mismo de siempre),
// en el mes que se buscaba. Así se ven los días libres con las mismas reglas que en cualquier ficha.
function mostrarDisponibilidad(a, mes = "") {
  abrirTarjeta(a);
  const consultar = $(".ficha-acciones .boton-ambar", $(".ficha"));
  if (consultar && consultar.getAttribute("aria-expanded") !== "true") {
    mesPedido = mes;
    consultar.click();
  }
}

/* ---------- Disponibilidad de los alojamientos ---------- */

// true: figura libre. false: no figura. null: sin fechas, o de un mes que no se publicó.
function estaLibre(a, llegada, salida) {
  if (!a.libres.length || !llegada || llegada < PUBLICADO.desde || llegada > PUBLICADO.hasta) return null;
  return a.libres.some(([desde, hasta]) => llegada >= desde && (!hasta || salida <= hasta));
}

// Cuanto más bajo, mejor va con lo que se contestó.
function peso(a, personas, preferencia) {
  if (preferencia === "villa") return a.villa ? 0 : 1 + a.capacidad;
  const sobra = a.capacidad - personas;
  if (preferencia === "espacio") {
    if (a.villa) return 40;
    return sobra > 0 ? 10 + sobra - (a.dormitorios || 0) : 50;
  }
  return a.villa ? 100 : sobra * 10 + (a.dormitorios || 0);
}

// Entran todos los que alcanzan; primero los que no figuran ocupados.
function ordenarOpciones({ personas, preferencia, llegada, salida }) {
  const ocupado = (a) => (estaLibre(a, llegada, salida) === false ? 1 : 0);
  return ALOJAMIENTOS.filter((a) => a.capacidad >= personas).sort(
    (a, b) => ocupado(a) - ocupado(b) || peso(a, personas, preferencia) - peso(b, personas, preferencia)
  );
}

/* ---------- Búsqueda de disponibilidad ---------- */

// «Ver disponibilidad» de la portada y de la barra fija llega acá con las fechas y los huéspedes ya cargados.
// Las tarjetas de «Alojamientos» pasan a decir si hay lugar y cuánto sale. Si para esa cantidad de huéspedes no hay,
// se ofrecen los alojamientos que sí tienen lugar en esas fechas.
let buscarDisponibilidad;

function activarBusqueda() {
  const panel = $("#busqueda");
  const titulo = $("#busqueda-titulo");
  const datos = $(".busqueda-datos", panel);
  const estado = $(".busqueda-estado", panel);
  const alternativas = $(".busqueda-alternativas", panel);
  const lista = $("#lista-alojamientos");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const ORDEN = { libre: 0, consultar: 1, ocupado: 2, chico: 3 };
  let b = null; // { llegada, salida, adultos, ninos } de la búsqueda que se está mostrando

  const huespedes = () => b.adultos + b.ninos;
  const textoHuespedes = () => `${huespedes()}${b.ninos >= MENORES_TOPE ? " o más" : ""} ${huespedes() === 1 ? "huésped" : "huéspedes"}`;
  // libre: figura libre. consultar: sin dato para esas fechas. ocupado: figura ocupado. chico: no alcanza para tantos huéspedes.
  const estadoDe = (a) => {
    if (a.capacidad < huespedes()) return "chico";
    const libre = estaLibre(a, b.llegada, b.salida);
    return libre ? "libre" : libre === false ? "ocupado" : "consultar";
  };

  const pintarTarjeta = (tarjeta, a, situacion) => {
    const disp = $(".tarjeta-disp", tarjeta);
    const extra = $(".tarjeta-extra", tarjeta);
    const t = situacion === "libre" || situacion === "consultar" ? textosEstadia(a, b.llegada, b.salida) : null;
    const titular = {
      libre: "Disponible en tus fechas",
      consultar: "Disponibilidad a confirmar por WhatsApp",
      ocupado: "No disponible en esas fechas",
      chico: `Entran hasta ${a.capacidad} huéspedes`,
    }[situacion];
    tarjeta.dataset.disp = situacion;
    // El precio por noche ya está arriba («Desde … por noche»): acá va el total de la estadía, en grande.
    disp.replaceChildren(
      crear("strong", { textContent: titular }),
      ...(t ? [crear("span", { className: "disp-total" }, `${nochesEnTexto(t.noches)}: `, crear("strong", { textContent: t.total }))] : []),
      ...(t?.mixto ? [crear("small", { textContent: "Con precios de distintas temporadas." })] : []),
      ...(t?.aviso ? [crear("small", { textContent: t.aviso })] : [])
    );
    disp.hidden = false;
    // El aviso de pago va antes del botón que lleva a consultar por WhatsApp.
    $(".tarjeta-aviso", tarjeta).hidden = situacion !== "libre" && situacion !== "consultar";
    extra.onclick = null;
    if (situacion === "libre" || situacion === "consultar") {
      // Misma consulta que el botón del formulario: fechas, huéspedes, alojamiento y el precio que se vio.
      extra.hidden = false;
      extra.textContent = "Consultar por WhatsApp";
      extra.className = "boton tarjeta-extra boton-ambar";
      extra.setAttribute("aria-label", `Consultar por WhatsApp: ${a.nombre}`);
      extra.onclick = () => abrirWhatsApp(mensajeDeConsulta(b, a), "guia", a.nombre);
      return;
    }
    extra.removeAttribute("aria-label");
    extra.hidden = situacion !== "ocupado";
    if (extra.hidden) return;
    extra.textContent = "Ver días libres";
    extra.className = "boton tarjeta-extra boton-linea";
    extra.onclick = () => mostrarDisponibilidad(a, b.llegada.slice(0, 7));
  };

  // Primero los que tienen lugar, después los que hay que confirmar, los ocupados y los que no alcanzan.
  const ordenar = (situaciones) => {
    cerrarFicha(true);
    lista.after($(".ficha")); // si la ficha estaba dentro de la grilla, sale antes de mover las tarjetas
    lista.append(...TARJETAS.map((t, i) => [t, i]).sort((x, y) => ORDEN[situaciones[x[1]]] - ORDEN[situaciones[y[1]]] || x[1] - y[1]).map(([t]) => t));
  };

  const filaAlternativa = (a) => {
    const t = textosEstadia(a, b.llegada, b.salida);
    const ver = crear("button", { type: "button", className: "boton boton-linea", textContent: "Ver fotos y precios" });
    ver.setAttribute("aria-label", `Ver fotos y precios: ${a.nombre}`);
    ver.addEventListener("click", () => abrirTarjeta(a));
    const consultar = crear("button", { type: "button", className: "boton boton-ambar", textContent: "Consultar estas fechas" });
    consultar.setAttribute("aria-label", `Consultar estas fechas: ${a.nombre}`);
    consultar.addEventListener("click", () => abrirWhatsApp(mensajeDeConsulta(b, a), "guia", a.nombre));
    return crear("li", {},
      crear("div", {}, crear("strong", { textContent: a.nombre }), crear("span", { textContent: `Hasta ${a.capacidad} huéspedes` }), ...(t ? [crear("span", { textContent: t.detalle || t.valor })] : [])),
      crear("div", { className: "busqueda-botones" }, ver, consultar));
  };

  const pintar = () => {
    const n = nochesEntre(b.llegada, b.salida);
    titulo.textContent = `Disponibilidad ${rangoDeFechas(b.llegada, b.salida).toLowerCase()}`;
    datos.textContent = `${nochesEnTexto(n)} · ${huespedesEnTexto(b.adultos, b.ninos)}`;

    const situaciones = ALOJAMIENTOS.map(estadoDe);
    TARJETAS.forEach((t, i) => pintarTarjeta(t, ALOJAMIENTOS[i], situaciones[i]));
    ordenar(situaciones);

    const cuenta = (s) => situaciones.filter((x) => x === s).length;
    const libres = cuenta("libre");
    const porConfirmar = cuenta("consultar");
    const ocupados = cuenta("ocupado");
    let clase = "nada";
    let texto;
    if (situaciones.every((s) => s === "chico")) texto = `Ningún alojamiento publicado es para ${textoHuespedes()}. Escribinos y vemos cómo acomodarlos.`;
    else if (libres) {
      clase = "libre";
      texto = `Hay ${libres} ${libres === 1 ? "alojamiento disponible" : "alojamientos disponibles"} para ${textoHuespedes()} en esas fechas.${porConfirmar ? " Los que dicen «a confirmar» te los confirmamos por WhatsApp." : ""}`;
    } else if (porConfirmar) {
      clase = "confirmar";
      texto = ocupados
        ? "Ninguno figura disponible en esas fechas. Los que dicen «a confirmar» te los confirmamos por WhatsApp."
        : "Para esas fechas todavía no publicamos disponibilidad. Te la confirmamos por WhatsApp.";
    } else texto = `Para ${textoHuespedes()} en esas fechas no figura disponibilidad.`;
    panel.dataset.resultado = clase;
    estado.textContent = texto;

    // Sin lugar para esa cantidad de huéspedes: se ofrece lo que sí está libre en esas fechas.
    const otras = [];
    if (!libres) {
      const menores = ALOJAMIENTOS.filter((a, i) => situaciones[i] === "chico" && estaLibre(a, b.llegada, b.salida) === true);
      if (menores.length) {
        otras.push(
          crear("p", { textContent: "Sí hay lugar en esas fechas en estos alojamientos, aunque cada uno es para menos huéspedes:" }),
          crear("ul", { className: "busqueda-lista" }, ...menores.map(filaAlternativa))
        );
      } else if (clase === "nada") {
        otras.push(crear("p", { textContent: "No figura disponibilidad en los alojamientos publicados. Probá con otras fechas o consultanos." }));
      }
      const cambiarFechas = crear("button", { type: "button", className: "boton boton-linea", textContent: "Probar con otras fechas" });
      cambiarFechas.addEventListener("click", cambiar);
      const escribir = crear("button", { type: "button", className: "boton boton-ambar", textContent: "Consultar por WhatsApp" });
      escribir.addEventListener("click", () => abrirWhatsApp(mensajeDeConsulta(b, null), "guia"));
      otras.push(crear("div", { className: "busqueda-botones" }, cambiarFechas, escribir));
    }
    alternativas.replaceChildren(...otras);
  };

  // Para cambiar fechas o huéspedes: la barra fija si se ve, y si no el formulario de la portada.
  function cambiar() {
    const barra = $(".reserva-barra");
    if ($(".barra").classList.contains("visible") && barra.getClientRects().length) return barra.elements.llegada.focus();
    const portada = $(".reserva-portada");
    portada.scrollIntoView({ block: "center", behavior: quieto.matches ? "auto" : "smooth" });
    portada.elements.llegada.focus({ preventScroll: true });
  }

  const limpiar = () => {
    b = null;
    panel.hidden = true;
    cerrarFicha(true);
    lista.after($(".ficha"));
    lista.append(...TARJETAS);
    TARJETAS.forEach((t) => {
      delete t.dataset.disp;
      $(".tarjeta-disp", t).hidden = true;
      $(".tarjeta-aviso", t).hidden = true;
      $(".tarjeta-extra", t).hidden = true;
    });
  };

  buscarDisponibilidad = (d) => {
    medir("clic", { id: "buscar" });
    b = { llegada: d.llegada, salida: d.salida, adultos: Number(d.adultos) || 2, ninos: Number(d.ninos) || 0 };
    panel.hidden = false;
    pintar();
    scrollTo({ top: panel.getBoundingClientRect().top + scrollY - $(".nav").offsetHeight - 12, behavior: quieto.matches ? "auto" : "smooth" });
    titulo.focus({ preventScroll: true });
  };

  $("[data-busqueda-cambiar]", panel).addEventListener("click", cambiar);
  $("[data-busqueda-limpiar]", panel).addEventListener("click", () => {
    limpiar();
    $("#alojamientos .encabezado").scrollIntoView({ block: "start", behavior: quieto.matches ? "auto" : "smooth" });
  });

  // En celular la barra fija es un solo botón: con las fechas de la portada busca; sin fechas lleva al formulario.
  $("[data-buscar-abrir]").addEventListener("click", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData($(".reserva-portada")));
    if (d.llegada && d.salida && d.llegada >= aISO(new Date()) && d.salida > d.llegada) return buscarDisponibilidad(d);
    $(".reserva-error", $(".reserva-portada")).textContent = "Elegí el día de ingreso y el día de salida.";
    cambiar();
  });
}

/* ---------- Chat de ayuda ---------- */

// Botón de WhatsApp siempre a la vista. Abre una conversación guiada (personas, fechas, alojamiento y precio)
// y recién al final manda todo por WhatsApp. Usa los mismos precios y días libres que la guía y el calendario.
function activarChat() {
  const MENSAJE_MAX = 100; // largo máximo del mensaje para el hotel
  const hoy = aISO(new Date());
  const NS = "http://www.w3.org/2000/svg";
  // alojamiento: undefined sin responder, null «todavía no sé». noSe: tocó «Todavía no sé cuál» (se le abre un mensaje para el hotel).
  // sinLugar: el que tocó sin lugar en sus fechas (se le muestran los días libres y otras opciones).
  const nuevo = () => ({ paso: 0, adultos: 2, ninos: 0, llegada: "", salida: "", alojamiento: undefined, noSe: false, sinLugar: null });
  let r = nuevo();
  let empezada = false;

  const trazo = (d) => {
    const svg = document.createElementNS(NS, "svg");
    const camino = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    camino.setAttribute("d", d);
    svg.append(camino);
    return svg;
  };
  const boton = (clase, etiqueta, ...hijos) => {
    const b = crear("button", { type: "button", className: clase }, ...hijos);
    if (etiqueta) b.setAttribute("aria-label", etiqueta);
    return b;
  };

  // ----- Lo que se arma en pantalla -----
  const abrir = boton("chat-abrir", "Armá tu consulta y seguí por WhatsApp", icono("whatsapp"), crear("span", { className: "chat-abrir-texto", textContent: "Armá tu consulta" }));
  abrir.setAttribute("aria-haspopup", "dialog");
  const dialogo = crear("dialog", { className: "chat" });
  dialogo.setAttribute("aria-labelledby", "chat-titulo");
  const volver = boton("chat-icono", "Volver a la pregunta anterior", trazo("M15 5l-7 7 7 7"));
  const cerrar = boton("chat-icono chat-cerrar", "Cerrar", trazo("M6 6l12 12M18 6L6 18"));
  const cuerpo = crear("div", { className: "chat-cuerpo" });
  dialogo.append(
    crear("div", { className: "chat-cabeza" }, crear("div", { className: "chat-titulos" }, crear("h2", { id: "chat-titulo", textContent: "Armá tu consulta" }), crear("p", { textContent: "Respondé unas preguntas y seguís por WhatsApp." })), volver, cerrar),
    cuerpo
  );
  document.body.append(abrir, dialogo);

  // La barra de reserva sube desde abajo: el botón se corre para no quedar tapado.
  const barra = $(".barra");
  if (barra && "ResizeObserver" in window) new ResizeObserver(() => document.documentElement.style.setProperty("--barra-alto", `${barra.offsetHeight}px`)).observe(barra);

  // ----- Lo que se sabe hasta ahora -----
  const personas = () => r.adultos + r.ninos;
  const textoPersonas = () => `${personas()} ${personas() === 1 ? "persona" : "personas"}`;
  const textoHuespedes = () => huespedesEnTexto(r.adultos, r.ninos);
  const textoFechas = () => (r.llegada ? `${rangoDeFechas(r.llegada, r.salida)}, ${nochesEnTexto(nochesEntre(r.llegada, r.salida))}` : "Todavía no tengo fechas");
  const opciones = () => (personas() > 7 ? [] : ordenarOpciones({ personas: personas(), preferencia: "justo", llegada: r.llegada, salida: r.salida }));
  const hayLugar = (a) => estaLibre(a, r.llegada, r.salida) !== false;

  // Precio de un alojamiento para lo que se contestó: con fechas, el de esas noches; sin fechas, el «desde».
  const precio = (a) => {
    if (!r.llegada) return { valor: `Desde ${pesos.format(desdeCuanto(a))} por noche`, detalle: "", aviso: "" };
    return textosEstadia(a, r.llegada, r.salida) ?? { valor: "Precio a definir", detalle: "Todavía no publicamos el valor de esas fechas.", aviso: "" };
  };
  const disponibilidad = (a) => {
    const libre = estaLibre(a, r.llegada, r.salida);
    if (libre) return "Disponible en tus fechas";
    if (libre === false) return "No disponible en esas fechas";
    return r.llegada ? "Disponibilidad a confirmar por WhatsApp" : "";
  };

  const mensaje = () => mensajeDeConsulta(r, r.alojamiento);

  // ----- Piezas -----
  const burbuja = (texto, quien) => crear("p", { className: `chat-msj chat-${quien}`, textContent: texto });
  const avanzar = (cambios) => {
    Object.assign(r, { sinLugar: null }, cambios);
    r.paso += 1;
    dibujar();
  };

  const controlesPersonas = () => {
    const numeros = (desde, hasta, actual) => Array.from({ length: hasta - desde + 1 }, (_, i) => crear("option", { value: desde + i, textContent: desde + i, selected: desde + i === actual }));
    const adultos = crear("select", { name: "adultos" }, ...numeros(1, 7, r.adultos));
    const ninos = crear("select", { name: "ninos" }, ...numeros(0, MENORES_TOPE, r.ninos));
    ninos.lastElementChild.textContent = `+${MENORES_TOPE}`;
    const form = crear("form", { className: "reserva chat-form" },
      crear("label", {}, "Adultos", adultos),
      crear("label", {}, "Menores", ninos),
      crear("button", { type: "submit", className: "boton boton-oliva", textContent: "Seguir" }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      avanzar({ adultos: Number(adultos.value), ninos: Number(ninos.value) });
    });
    return form;
  };

  const controlesFechas = () => {
    const llegada = crear("input", { type: "date", name: "llegada", value: r.llegada, min: hoy, readOnly: true });
    const salida = crear("input", { type: "date", name: "salida", value: r.salida, min: diaSiguiente(r.llegada || hoy), readOnly: true });
    const error = crear("p", { className: "reserva-error" });
    error.setAttribute("role", "alert");
    const sin = boton("guia-enlace", "", "Todavía no tengo fechas");
    const form = crear("form", { className: "reserva chat-form" },
      crear("label", {}, "Día de ingreso", llegada),
      crear("label", {}, "Día de salida", salida),
      error,
      crear("button", { type: "submit", className: "boton boton-oliva", textContent: "Ver alojamientos" }),
      sin);
    [llegada, salida].forEach(fechaEnEspanol);
    form.noValidate = true;
    form.addEventListener("change", () => {
      salida.min = diaSiguiente(llegada.value || hoy);
      error.textContent = "";
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!llegada.value || !salida.value) return (error.textContent = "Elegí las dos fechas, o tocá «Todavía no tengo fechas».");
      if (llegada.value < hoy) return (error.textContent = "La llegada no puede ser una fecha pasada.");
      if (salida.value <= llegada.value) return (error.textContent = "La salida tiene que ser posterior a la llegada.");
      avanzar({ llegada: llegada.value, salida: salida.value });
    });
    sin.addEventListener("click", () => avanzar({ llegada: "", salida: "" }));
    return form;
  };

  const tarjeta = (a) => {
    const p = precio(a);
    const sinLugar = !hayLugar(a);
    const b = boton(`chat-opcion${sinLugar ? " sin-lugar" : ""}`, "",
      foto(fotoDe(a.fotos[0]), "", a.posicion),
      crear("span", { className: "chat-opcion-nombre", textContent: a.nombre }),
      crear("span", { className: "chat-opcion-dato", textContent: a.detalle }),
      crear("span", { className: "chat-opcion-precio", textContent: p.valor }),
      ...(p.detalle ? [crear("span", { className: "chat-opcion-dato", textContent: p.detalle })] : []),
      ...(disponibilidad(a) ? [crear("span", { className: "chat-opcion-estado", textContent: disponibilidad(a) })] : []),
      ...(sinLugar ? [crear("span", { className: "chat-opcion-pista", textContent: "Tocá para ver sus días libres" })] : []));
    // Sin lugar en sus fechas no se elige: se le muestran los días libres de ese alojamiento y otras opciones.
    b.addEventListener("click", () => (sinLugar ? ((r.sinLugar = a), dibujar()) : avanzar({ alojamiento: a, noSe: false })));
    return b;
  };

  // Lo que sigue a tocar un alojamiento sin lugar: ir a su calendario (el de la ficha) u otra opción que sí tiene lugar.
  const controlesSinLugar = () => {
    const a = r.sinLugar;
    const libres = opciones().filter((o) => o !== a && estaLibre(o, r.llegada, r.salida) === true);
    const ver = crear("button", { type: "button", className: "boton boton-oliva", textContent: "Ver sus días libres en el calendario" });
    ver.addEventListener("click", () => {
      dialogo.close(); // si no, la página queda trabada detrás
      requestAnimationFrame(() => mostrarDisponibilidad(a, r.llegada.slice(0, 7)));
    });
    const otrasFechas = boton("guia-enlace", "");
    otrasFechas.textContent = "Probar con otras fechas";
    otrasFechas.addEventListener("click", () => { Object.assign(r, { paso: 1, sinLugar: null }); dibujar(); });
    const lista = boton("guia-enlace", "");
    lista.textContent = "Volver a la lista";
    lista.addEventListener("click", () => { r.sinLugar = null; dibujar(); });
    return crear("div", { className: "chat-opciones" },
      ver,
      crear("p", { className: "chat-subtitulo", textContent: libres.length ? "En esas fechas sí figuran libres:" : `Ningún otro alojamiento para ${textoPersonas()} figura libre en esas fechas.` }),
      ...libres.map(tarjeta),
      crear("div", { className: "chat-acciones" }, otrasFechas, lista));
  };

  const controlesAlojamiento = () => {
    if (r.sinLugar) return controlesSinLugar();
    const lista = opciones();
    const otras = crear("div", { className: "chat-acciones" });
    if (r.llegada) {
      const otrasFechas = boton("guia-enlace", "");
      otrasFechas.textContent = "Probar con otras fechas";
      otrasFechas.addEventListener("click", () => { r.paso = 1; r.sinLugar = null; dibujar(); });
      otras.append(otrasFechas);
    }
    // «Todavía no sé cuál» solo si ya dio fechas (se anota para esas fechas). Sin fechas tiene que elegir uno;
    // si no hay ninguno para tantas personas, queda «Consultar igual».
    if (r.llegada || !lista.length) {
      const noSe = boton("guia-enlace", "");
      noSe.textContent = lista.length ? "Todavía no sé cuál" : "Consultar igual";
      noSe.addEventListener("click", () => avanzar({ alojamiento: null, noSe: lista.length > 0 }));
      otras.append(noSe);
    }
    return crear("div", { className: "chat-opciones" }, ...lista.map(tarjeta), otras);
  };

  const controlesResumen = () => {
    const a = r.alojamiento;
    const p = a ? precio(a) : null;
    const fila = (titulo, ...valor) => crear("div", {}, crear("dt", { textContent: titulo }), crear("dd", {}, ...valor));
    const linea = (texto) => crear("span", { textContent: texto });
    // Un campo para escribirle al hotel, ya con el pedido de quedar en la lista de interesados (se puede cambiar):
    // si todavía no sabe cuál alojamiento, o si esas fechas no tienen precio publicado.
    const sinPrecio = Boolean(a && r.llegada && !textosEstadia(a, r.llegada, r.salida));
    // El pedido no pasa de 100 caracteres: si con las fechas escritas en palabras se pasa, usa día/mes.
    const armarPedido = (fechas) => (r.noSe ? `No me decido. ¿Me ponen en la lista de interesados${fechas ? ` ${fechas}` : ""}?` : sinPrecio ? `Me interesa ${fechas}. ¿Me suman a la lista de interesados y me avisan el valor?` : "");
    const enPalabras = r.llegada ? rangoDeFechas(r.llegada, r.salida).toLowerCase() : "";
    let pedido = armarPedido(enPalabras);
    if (pedido.length > MENSAJE_MAX) pedido = armarPedido(`del ${aTexto(r.llegada).slice(0, 5)} al ${aTexto(r.salida).slice(0, 5)}`);
    const nota = pedido ? crear("textarea", { name: "mensaje", rows: 3, maxLength: MENSAJE_MAX, value: pedido }) : null;
    const enviar = crear("button", { type: "button", className: "boton boton-ambar chat-enviar" }, icono("whatsapp"), "Seguir por WhatsApp");
    // Sin fechas no se manda nada: se avisa en rojo que antes tiene que elegir una.
    const sinFecha = crear("p", { className: "chat-error" });
    sinFecha.setAttribute("role", "alert");
    enviar.addEventListener("click", () => {
      if (!r.llegada) return (sinFecha.textContent = "Antes tenés que seleccionar una fecha.");
      const escrito = nota?.value.trim();
      const texto = escrito ? `${mensaje()}\nMensaje: ${escrito}` : mensaje();
      dialogo.close(); // si no, el aviso de «copiamos tu consulta» queda tapado
      abrirWhatsApp(texto, "chat", a?.nombre);
    });
    const reiniciar = boton("guia-enlace", "");
    reiniciar.textContent = "Empezar de nuevo";
    reiniciar.addEventListener("click", () => { r = nuevo(); precargar(); dibujar(); });
    return crear("div", { className: "chat-final" },
      crear("dl", { className: "chat-resumen" },
        fila("Huéspedes", linea(textoHuespedes())),
        fila("Fechas", linea(r.llegada ? textoFechas() : "A definir")),
        fila("Alojamiento", linea(a ? a.nombre : "A definir con ustedes"), ...(a && disponibilidad(a) ? [linea(disponibilidad(a))] : [])),
        ...(p ? [fila("Precio", crear("strong", { textContent: p.valor }), ...(p.detalle ? [linea(p.detalle)] : []))] : [])),
      ...(p?.aviso ? [crear("p", { className: "chat-aviso", textContent: p.aviso })] : []),
      ...(nota ? [crear("label", { className: "chat-mensaje" }, "Tu mensaje para el hotel", nota, crear("small", { textContent: `Podés cambiarlo, hasta ${MENSAJE_MAX} caracteres. Va junto con tu consulta.` }))] : []),
      crear("p", { className: "chat-nota", textContent: "El precio y la reserva se confirman por WhatsApp." }),
      sinFecha,
      enviar,
      reiniciar);
  };

  // ----- La conversación: se arma de nuevo con cada respuesta, así «volver» es solo bajar un paso -----
  const preguntaAlojamiento = () => {
    const lista = opciones();
    if (!lista.length) return "Ningún alojamiento publicado es para tantas personas. Mandanos tu consulta y vemos cómo acomodarlos.";
    if (r.llegada && !lista.some(hayLugar)) return "En esas fechas no figura disponibilidad. Podés probar con otras fechas o consultarnos igual.";
    return `Para ${textoPersonas()}${r.llegada ? " en esas fechas" : ""}, esto es lo que tenemos:`;
  };
  const textoSinLugar = (a) => `${a.nombre} no figura libre en esas fechas. En su calendario podés ver qué días tiene libres.`;
  const PREGUNTAS = [() => "¿Cuántas personas son?", () => "¿En qué fechas querés venir?", preguntaAlojamiento, () => "Listo, esto es lo que vas a consultar."];
  const RESPUESTAS = [textoHuespedes, textoFechas, () => (r.alojamiento ? r.alojamiento.nombre : opciones().length ? "Todavía no sé cuál" : "Consultar igual")];
  const CONTROLES = [controlesPersonas, controlesFechas, controlesAlojamiento, controlesResumen];

  function dibujar(enfocar = true) {
    const nodos = [burbuja("¡Hola! Te ayudo a armar tu consulta. Al final la enviás por WhatsApp.", "bot")];
    for (let i = 0; i < r.paso; i++) nodos.push(burbuja(PREGUNTAS[i](), "bot"), burbuja(RESPUESTAS[i](), "yo"));
    // Tocó uno sin lugar: queda su nombre como respuesta y la pregunta nueva dice qué días tiene libres.
    const desvio = r.paso === 2 && r.sinLugar;
    if (desvio) nodos.push(burbuja(PREGUNTAS[2](), "bot"), burbuja(r.sinLugar.nombre, "yo"));
    const pregunta = burbuja(desvio ? textoSinLugar(r.sinLugar) : PREGUNTAS[r.paso](), "bot");
    pregunta.tabIndex = -1;
    nodos.push(pregunta, CONTROLES[r.paso]());
    cuerpo.replaceChildren(...nodos);
    volver.hidden = r.paso === 0;
    cuerpo.scrollTop = 0;
    if (!enfocar) return;
    pregunta.focus({ preventScroll: true });
    if (r.paso) pregunta.scrollIntoView({ block: "start" });
  }

  // Si ya completó algo en la portada, el chat arranca con eso.
  function precargar() {
    const f = $(".reserva-portada");
    if (!f) return;
    const d = Object.fromEntries(new FormData(f));
    r.adultos = Math.min(7, Math.max(1, Number(d.adultos) || 2));
    r.ninos = Math.min(MENORES_TOPE, Math.max(0, Number(d.ninos) || 0));
    if (d.llegada && d.salida && d.llegada >= hoy && d.salida > d.llegada) Object.assign(r, { llegada: d.llegada, salida: d.salida });
  }

  abrir.addEventListener("click", () => {
    medir("clic", { id: "chat" });
    if (!empezada) { precargar(); empezada = true; }
    dialogo.showModal();
    dibujar();
  });
  volver.addEventListener("click", () => {
    if (r.sinLugar) r.sinLugar = null; // vuelve a la lista, no a la pregunta anterior
    else r.paso = Math.max(0, r.paso - 1);
    dibujar();
  });
  cerrar.addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (e) => e.target === dialogo && dialogo.close()); // clic afuera
}

/* ---------- Navegación y barra fija ---------- */

function activarMenu() {
  const boton = $(".nav-boton");
  const menu = $("#menu");
  const cambiar = (abierto) => {
    boton.setAttribute("aria-expanded", String(abierto));
    menu.classList.toggle("abierto", abierto);
  };
  boton.addEventListener("click", () => cambiar(boton.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => e.target.closest("a") && cambiar(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && cambiar(false));
}

// La barra aparece cuando no hay otro formulario de reserva a la vista (ni el pie, que no deja lugar para taparlo).
function activarBarra() {
  const barra = $(".barra");
  const formularios = [$(".reserva-portada"), $(".reserva-completa"), $(".pie")];
  const aLaVista = new Set();
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => (e.isIntersecting ? aLaVista.add(e.target) : aLaVista.delete(e.target)));
    const mostrar = aLaVista.size === 0;
    barra.classList.toggle("visible", mostrar);
    barra.inert = !mostrar;
  });
  formularios.forEach((f) => observador.observe(f));
}

/* ---------- Contenido que se edita desde el panel ---------- */

// Las fotos de cada alojamiento y las tarjetas de «Experiencias» pueden venir del servidor (las cambia el panel).
// Si no responde a tiempo o algo no cuadra, queda lo que está escrito más arriba: la web nunca se rompe por esto.
const FOTO_DEL_SERVIDOR = /^\/(?:img\/[\w./-]{1,140}|api\/fotos\/[a-f0-9]{32}\.(?:jpg|png|webp))$/;
const textoValido = (x, max) => typeof x === "string" && x.length <= max;
// Una tarjeta de «Experiencias» trae de 1 a 10 fotos ("images"; la primera es la portada). Si el servidor no las manda, se acepta.
const fotosValidas = (lista) => lista === undefined || (Array.isArray(lista) && lista.length >= 1 && lista.length <= 10 && lista.every((f) => typeof f === "string" && FOTO_DEL_SERVIDOR.test(f)));

const ISO = /^\d{4}-\d{2}-\d{2}$/;
// Precios, temporadas y días libres que cargó el panel. Si algo no tiene la forma esperada, no se toca nada.
function aplicarPrecios(p) {
  const iso = (v) => typeof v === "string" && ISO.test(v);
  const entero = (v) => Number.isInteger(v) && v > 0;
  if (!p || !iso(p.publicado?.desde) || !iso(p.publicado?.hasta) || !Array.isArray(p.temporadas) || !p.temporadas.length) return;
  const temporadas = p.temporadas.map((t) => ({ clave: t?.clave, nombre: t?.nombre, desde: t?.desde, hasta: t?.hasta, minimo: t?.minimo }));
  if (!temporadas.every((t) => typeof t.clave === "string" && textoValido(t.nombre, 60) && iso(t.desde) && iso(t.hasta) && entero(t.minimo))) return;
  const nuevos = ALOJAMIENTOS.map((a) => {
    const x = p.alojamientos?.[claveDe(a.nombre)];
    if (!x || !temporadas.every((t) => entero(x.tarifas?.[t.clave])) || !Array.isArray(x.libres) || !x.libres.every((l) => Array.isArray(l) && iso(l[0]) && (l[1] === "" || iso(l[1])))) return null;
    return { tarifas: Object.fromEntries(temporadas.map((t) => [t.clave, x.tarifas[t.clave]])), libres: x.libres.map(([d, h]) => [d, h]) };
  });
  if (nuevos.some((n) => !n)) return;
  PUBLICADO.desde = p.publicado.desde;
  PUBLICADO.hasta = p.publicado.hasta;
  TEMPORADAS.splice(0, TEMPORADAS.length, ...temporadas);
  ALOJAMIENTOS.forEach((a, i) => Object.assign(a, nuevos[i]));
}

async function cargarContenido() {
  try {
    const control = new AbortController();
    const plazo = setTimeout(() => control.abort(), 2500);
    const respuesta = await fetch("/api/contenido", { signal: control.signal, headers: { Accept: "application/json" } }).finally(() => clearTimeout(plazo));
    if (!respuesta.ok) return;
    const c = await respuesta.json();
    ALOJAMIENTOS.forEach((a) => {
      const fotos = c?.alojamientos?.[claveDe(a.nombre)];
      if (!Array.isArray(fotos) || !fotos.length || !fotos.every((f) => typeof f === "string" && FOTO_DEL_SERVIDOR.test(f))) return;
      // El encuadre de la tarjeta estaba pensado para la foto de antes: con otra foto de perfil, se centra
      if (fotoDe(fotos[0]) !== fotoDe(a.fotos[0])) delete a.posicion;
      a.fotos = fotos;
    });
    aplicarPrecios(c?.precios);
    if (Array.isArray(c?.experiencias) && c.experiencias.every((e) => textoValido(e?.title, 80) && textoValido(e?.text ?? "", 200) && FOTO_DEL_SERVIDOR.test(e?.image ?? "") && fotosValidas(e?.images))) {
      EXPERIENCIAS.splice(0, EXPERIENCIAS.length, ...c.experiencias.map((e) => ({ titulo: e.title, texto: e.text ?? "", foto: e.image, fotos: e.images ?? [e.image], posicion: e.pos })));
    }
  } catch {
    /* sin servidor o sin respuesta: se usa lo de siempre */
  }
}

/* Reseñas de Google: la cinta avanza sola. Se frena al pasar el mouse, al tocarla, al enfocarla con el teclado
   y con el botón «Pausar». Si la persona pidió menos movimiento, queda quieta y se recorre a mano. */
function activarResenas() {
  const cinta = $("[data-resenas]");
  const pista = cinta && $(".resenas-pista", cinta);
  const boton = $("[data-resenas-pausa]");
  if (!cinta || !pista) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  if (quieto.matches) return;

  // Se duplican las tarjetas para que el recorrido no tenga corte; las copias no las lee el lector de pantalla.
  const originales = [...pista.children];
  originales.forEach((li) => {
    const copia = li.cloneNode(true);
    copia.setAttribute("aria-hidden", "true");
    copia.inert = true;
    pista.append(copia);
  });
  cinta.classList.add("corriendo");
  boton.hidden = false;

  const VELOCIDAD = 38; // píxeles por segundo
  let periodo = 0;
  let pos = cinta.scrollLeft;
  let ultimo = 0;
  let porPersona = false;
  let encima = false;
  let hasta = 0;
  let visible = false;

  const medir = () => { periodo = pista.children[originales.length].offsetLeft - pista.children[0].offsetLeft; };
  const retener = (ms) => { hasta = performance.now() + ms; };
  const corre = (ahora) => visible && !porPersona && !encima && ahora > hasta && !document.hidden && !quieto.matches;

  function paso(ahora) {
    const dt = Math.min(ahora - ultimo, 64) / 1000;
    ultimo = ahora;
    if (periodo && corre(ahora)) {
      pos += VELOCIDAD * dt;
      if (pos >= periodo) pos -= periodo;
      cinta.scrollLeft = pos;
    } else {
      pos = cinta.scrollLeft;
    }
    requestAnimationFrame(paso);
  }

  // Si la persona la arrastra o la recorre con el teclado, vuelve al principio al pasar la mitad.
  cinta.addEventListener("scroll", () => { if (periodo && cinta.scrollLeft >= periodo) cinta.scrollLeft -= periodo; }, { passive: true });
  cinta.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") encima = true; });
  cinta.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") encima = false; });
  cinta.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") retener(1e9); });
  ["pointerup", "pointercancel"].forEach((tipo) => cinta.addEventListener(tipo, (e) => { if (e.pointerType !== "mouse") retener(3000); }));
  cinta.addEventListener("wheel", () => retener(2500), { passive: true });
  cinta.addEventListener("focusin", () => { encima = true; });
  cinta.addEventListener("focusout", () => { encima = false; });

  boton.addEventListener("click", () => {
    porPersona = !porPersona;
    boton.setAttribute("aria-pressed", String(porPersona));
    boton.textContent = porPersona ? "Reanudar" : "Pausar";
  });

  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(cinta);
  addEventListener("resize", medir);
  medir();
  requestAnimationFrame(paso);
}

async function iniciar() {
  await cargarContenido();
  actualizarTextosDeTarifas();
  pintarAlojamientos();
  pintarExperiencias();
  pintarFotosServicios();
  pintarReels();
  activarPortada();
  activarResenas();
  activarTrazos();
  activarAvisoPago();
  $$(CAMPO_FECHA).forEach(fechaEnEspanol);
  activarReservas();
  activarFicha();
  activarVisor();
  activarBusqueda();
  activarMenu();
  activarBarra();
  activarChat();
}

iniciar();
