/* ==========================================================
   Rilievo Studio · interacción
   ========================================================== */
(function () {
  "use strict";

  // ---- Datos de contacto (cámbialos aquí si algún día cambian) ----
  var WHATSAPP = "593962569028";
  var INSTAGRAM = "https://instagram.com/rilievostudioec";

  function enlaceWhatsApp(texto) {
    return "https://wa.me/" + WHATSAPP + (texto ? "?text=" + encodeURIComponent(texto) : "");
  }

  // ---- Galería: una tarjeta por cada línea de js/galeria.js ----
  var galeria = document.getElementById("galeria");
  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }
  window.GALERIA.forEach(function (p) {
    var a = crear("a", "pieza" + (p.grande ? " pieza--grande" : ""));
    a.setAttribute("data-wa", "¡Hola, Rilievo Studio! Vi en su página la pieza \"" + p.nombre + "\" y quiero algo parecido.");
    var img = crear("img");
    img.loading = "lazy"; img.width = 1080; img.height = 1350; img.alt = p.alt;
    if (p.mini) {
      img.sizes = p.grande ? "(max-width: 760px) 94vw, 600px" : "(max-width: 760px) 46vw, 290px";
      img.srcset = p.mini + " 640w, " + p.foto + " 1080w";
    }
    img.src = p.foto;
    var pie = crear("span", "pieza__pie");
    var nombre = crear("span", "pieza__nombre", p.nombre);
    if (p.detalle) nombre.appendChild(crear("small", "", p.detalle));
    pie.appendChild(nombre);
    if (p.precio) pie.appendChild(crear("b", "", p.precio));
    a.append(img, pie, crear("span", "pieza__pedir", "Quiero algo así"));
    galeria.appendChild(a);
  });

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
  var portada = document.querySelector(".portada");
  function alBajar() { encabezado.classList.toggle("sobre-claro", window.scrollY > portada.offsetHeight - 40); }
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
  var enviar = document.getElementById("enviar"); // enlace real: también abre dentro de Instagram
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
    enviar.href = enlaceWhatsApp(armarMensaje());
  }
  form.addEventListener("input", actualizar);
  form.addEventListener("change", function (e) {
    actualizar();
    if (e.target.name === "ciudad" && e.target.value === "Otra ciudad") ciudadOtra.focus();
  });
  form.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.target.type !== "text") return;
    e.preventDefault();
    enviar.click();
  });
  actualizar();

  // El botón flotante de WhatsApp se esconde cuando ya hay otro botón de WhatsApp en pantalla
  var flotante = document.querySelector(".wa-flotante");
  if ("IntersectionObserver" in window && flotante) {
    var tapan = new Set();
    var vigilar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) tapan.add(e.target); else tapan.delete(e.target); });
      flotante.classList.toggle("oculto", tapan.size > 0);
    }, { threshold: 0.2 });
    vigilar.observe(form);
    vigilar.observe(document.querySelector(".portada .acciones"));
    vigilar.observe(document.querySelector(".cierre .boton"));
  }

  document.getElementById("anio").textContent = new Date().getFullYear();
})();
