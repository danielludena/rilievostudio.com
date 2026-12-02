/* ==========================================================
   Rilievo Studio · interacción
   ========================================================== */
(function () {
  "use strict";

  // ---- Datos de contacto (cámbialos aquí si algún día cambian) ----
  var WHATSAPP = "593968665914";
  var INSTAGRAM = "https://instagram.com/rilievostudioec";

  var sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function enlaceWhatsApp(texto) {
    return "https://wa.me/" + WHATSAPP + (texto ? "?text=" + encodeURIComponent(texto) : "");
  }

  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = enlaceWhatsApp(a.getAttribute("data-wa"));
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-ig]").forEach(function (a) {
    a.href = INSTAGRAM;
    a.target = "_blank";
    a.rel = "noopener";
  });

  // ---- Encabezado: borde al bajar y menú del celular ----
  var encabezado = document.querySelector(".encabezado");
  var menu = document.getElementById("menu");
  var botonMenu = document.querySelector(".menu-boton");
  function alBajar() { encabezado.classList.toggle("con-borde", window.scrollY > 8); }
  window.addEventListener("scroll", alBajar, { passive: true });
  alBajar();

  function cerrarMenu() {
    menu.classList.remove("abierto");
    botonMenu.setAttribute("aria-expanded", "false");
    botonMenu.setAttribute("aria-label", "Abrir menú");
  }
  botonMenu.addEventListener("click", function () {
    var abierto = menu.classList.toggle("abierto");
    botonMenu.setAttribute("aria-expanded", String(abierto));
    botonMenu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });
  menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", cerrarMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarMenu(); });

  // ---- Arma tu pedido ----
  var form = document.getElementById("form-pedido");
  var previa = document.getElementById("vista-previa");
  var ciudadOtra = document.getElementById("ciudad-otra");

  function valor(nombre) {
    var el = form.querySelector('[name="' + nombre + '"]:checked');
    return el ? el.value : "";
  }
  function armarMensaje() {
    var ciudad = valor("ciudad");
    if (ciudad === "Otra ciudad") ciudad = ciudadOtra.value.trim() || "Otra ciudad de Ecuador";
    var idea = form.idea.value.trim();
    var nombre = form.nombre.value.trim();
    var l = ["¡Hola, Rilievo Studio! Quiero cotizar una pieza."];
    l.push("• Tipo: " + valor("tipo"));
    l.push("• Tamaño: " + valor("tamano"));
    if (idea) l.push("• Mi idea: " + idea);
    l.push("• Entrega en: " + ciudad);
    if (nombre) l.push("• Mi nombre: " + nombre);
    return l.join("\n");
  }
  function actualizar() {
    var otra = valor("ciudad") === "Otra ciudad";
    ciudadOtra.hidden = !otra;
    previa.textContent = armarMensaje();
  }
  form.addEventListener("input", actualizar);
  form.addEventListener("change", function (e) {
    actualizar();
    if (e.target.name === "ciudad" && e.target.value === "Otra ciudad") ciudadOtra.focus();
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    window.open(enlaceWhatsApp(armarMensaje()), "_blank", "noopener");
  });
  actualizar();

  // El botón flotante de WhatsApp se esconde mientras el formulario está en pantalla
  // y también en la portada, que ya tiene sus propios botones
  var flotante = document.querySelector(".wa-flotante");
  if ("IntersectionObserver" in window && flotante) {
    var tapan = new Set();
    var vigilar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) tapan.add(e.target); else tapan.delete(e.target); });
      flotante.classList.toggle("oculto", tapan.size > 0);
    }, { threshold: 0.2 });
    vigilar.observe(form);
    vigilar.observe(document.querySelector(".portada .acciones"));
  }

  document.getElementById("anio").textContent = new Date().getFullYear();
})();
