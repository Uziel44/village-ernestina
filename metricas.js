/* Métricas de la web de Ernestina Village. Manda eventos anónimos a POST /api/metricas (ver server/src/metricas.js):
   un id al azar por navegador sirve para contar personas distintas, y no se guarda la IP ni ningún dato personal.
   Los números se ven en panel.html. main.js avisa de alojamientos y WhatsApp con window.metrica(tipo, datos).
   Las visitas de quien entra al panel no se cuentan: queda una marca en ese navegador (se puede quitar desde el panel). */
(() => {
  "use strict";

  const EXCLUIR = "ernestina_no_metricas";
  const VISITANTE = "ernestina_visitante";

  const excluido = () => {
    try { return localStorage.getItem(EXCLUIR) === "1"; } catch (_) { return false; }
  };
  const alAzar = (letra) => `${letra}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const idVisitante = () => {
    try {
      let id = localStorage.getItem(VISITANTE);
      if (!id) localStorage.setItem(VISITANTE, (id = alAzar("v")));
      return id;
    } catch (_) {
      return undefined;
    }
  };
  const sesion = alAzar("s"); // una por cada vez que se abre la página

  const enviar = (tipo, datos) => {
    if (excluido()) return;
    const cuerpo = JSON.stringify({ tipo, visitanteId: idVisitante(), sesionId: sesion, ...datos });
    try {
      if (navigator.sendBeacon?.("/api/metricas", new Blob([cuerpo], { type: "application/json" }))) return;
    } catch (_) { /* sigue con fetch */ }
    fetch("/api/metricas", { method: "POST", headers: { "Content-Type": "application/json" }, body: cuerpo, keepalive: true }).catch(() => {});
  };
  window.metrica = enviar;

  // De dónde llegó: ?utm_source=... (por ejemplo, el enlace de la bio) o el sitio que la enlazó.
  const origen = () => {
    const utm = new URLSearchParams(location.search).get("utm_source");
    if (utm && /^[a-zA-Z0-9][\w.\-]{0,39}$/.test(utm)) return utm.toLowerCase().replace(/_/g, "-");
    try {
      const host = new URL(document.referrer).hostname;
      return host && host !== location.hostname ? host.replace(/^www\./, "") : "directo";
    } catch (_) {
      return "directo";
    }
  };
  enviar("visita", { origen: origen(), dispositivo: matchMedia("(max-width: 900px)").matches ? "m" : "d" });

  // Tiempo con la página a la vista. Se manda el acumulado cada vez que se deja de ver.
  let acumulado = 0;
  let desde = document.visibilityState === "visible" ? performance.now() : null;
  const pausar = () => {
    if (desde === null) return;
    acumulado += performance.now() - desde;
    desde = null;
    if (acumulado >= 1000) enviar("tiempo", { ms: Math.round(acumulado) });
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") pausar();
    else if (desde === null) desde = performance.now();
  });
  addEventListener("pagehide", pausar);

  // Llegó hasta las tarjetas de alojamientos, que muestran los precios.
  const lista = document.querySelector("#lista-alojamientos");
  if (lista && "IntersectionObserver" in window) {
    const observador = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      enviar("vio_alojamientos");
      observador.disconnect();
    }, { rootMargin: "0px 0px -35% 0px" });
    observador.observe(lista);
  }

  // Enlaces que no pasan por main.js.
  document.addEventListener("click", (e) => {
    const enlace = e.target.closest("a[href]");
    if (!enlace) return;
    if (enlace.matches(".menu a.boton")) enviar("clic", { id: "reservar" });
    else if (enlace.href.includes("instagram.com")) enviar("clic", { id: "instagram" });
    else if (enlace.href.includes("google.com/maps")) enviar("clic", { id: "mapa" });
  });
})();
