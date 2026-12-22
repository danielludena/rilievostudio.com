/* ==========================================================
   Rilievo Studio · qué hace cada figura 3D en la página
   (el dibujo está en js/escena3d.js)
   ========================================================== */
(function () {
  "use strict";
  var raiz = document.documentElement, quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var limitar = function (n) { return Math.max(0, Math.min(1, n)); };
  var suave = function (n) { n = limitar(n); return n * n * (3 - 2 * n); };
  var tramo = function (n, a, b) { return suave((n - a) / (b - a)); };

  // ---------- Avance del scroll dentro de cada sección fija (0 a 1) ----------
  function avance(el) {
    var r = el.getBoundingClientRect();
    return limitar(-r.top / Math.max(1, r.height - window.innerHeight));
  }

  // ---------- Frase que se enciende palabra por palabra ----------
  var frase = document.querySelector(".frase"), palabras = [];
  if (frase && !quieto) {
    var texto = frase.textContent.trim().split(/\s+/);
    frase.textContent = "";
    texto.forEach(function (p, i) {
      var s = document.createElement("span");
      s.textContent = p;
      frase.append(s, i < texto.length - 1 ? " " : "");
      palabras.push(s);
    });
  }
  function encender() {
    if (!palabras.length) return;
    var r = frase.getBoundingClientRect(), a = (window.innerHeight * .86 - r.top) / (r.height + window.innerHeight * .34);
    palabras.forEach(function (s, i) { s.style.opacity = .3 + .7 * limitar(a * palabras.length * 1.1 - i); });
  }

  // ---------- Etapas del proceso ----------
  var proceso = document.querySelector(".proceso"), etapas = [].slice.call(document.querySelectorAll(".etapas li")), sProceso = 0;
  raiz.classList.add("con-js");
  function marcarEtapa() {
    sProceso = avance(proceso) * etapas.length;
    var k = Math.min(etapas.length - 1, Math.floor(sProceso));
    etapas.forEach(function (li, i) { li.classList.toggle("activa", i === k); li.style.setProperty("--avance", limitar(sProceso - i)); });
  }

  var portada = document.querySelector(".portada"), kPortada = 0;
  function alMover() {
    kPortada = quieto ? 0 : avance(portada);
    portada.style.setProperty("--k", kPortada.toFixed(4));
    encender(); marcarEtapa();
  }
  window.addEventListener("scroll", alMover, { passive: true });
  window.addEventListener("resize", alMover);
  alMover();

  // ---------- Figuras 3D ----------
  var lienzos = [].slice.call(document.querySelectorAll("canvas[data-figura]"));
  function sin3D() { // equipo sin WebGL: una imagen fija del mismo modelo
    lienzos.forEach(function (c) {
      var i = new Image(); i.src = "assets/3d/" + c.dataset.figura + ".webp"; i.alt = c.getAttribute("aria-label") || ""; i.className = "figura-fija";
      c.replaceWith(i);
    });
  }
  if (!window.Rilievo3D || !Rilievo3D.iniciar()) { sin3D(); return; }

  var cargas = {};
  function cargar(nombre, listo) {
    if (window.FIGURAS && window.FIGURAS[nombre]) return listo();
    if (cargas[nombre]) return cargas[nombre].push(listo);
    cargas[nombre] = [listo];
    var s = document.createElement("script");
    s.src = "assets/3d/" + nombre + ".js";
    s.onload = function () { cargas[nombre].forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }

  // Cada tipo de escena traduce tiempo y scroll en el estado de la figura
  var ESCENAS = {
    portada: {
      op: { disco: true, radio: 2.15, alto: .7, ancho: .74, y: .47, elevacion: .15 },
      celular: { alto: .375, ancho: .8, y: .5, radio: 1.65 },
      dura: 5200,
      estado: function (e, t) {
        e.cristal = tramo(t, 0, 900); e.disco = tramo(t, 0, 1300);
        e.impresa = suave((t - 700) / 3300); e.pintada = tramo(t, 3800, 5100);
        e.giro = 1.3 - 1.66 * tramo(t, 200, 4900) - kPortada * 1.1;
        e.vuelta = .22 * tramo(t, 0, 5000) + kPortada * .3; e.cerca = 1 + kPortada * .28; e.radio = 1 + kPortada * .9;
      }
    },
    tarjeta: {
      op: { alto: .66, ancho: .78, y: .56, elevacion: .2 }, dura: 3400,
      estado: function (e, t, v) {
        e.cristal = tramo(t, 0, 500); e.impresa = suave((t - 200) / 2200); e.pintada = tramo(t, 2200, 3300);
        e.giro = -.9 + 1.25 * tramo(t, 0, 3200) + (v.paso - .5) * .9;
      }
    },
    proceso: {
      op: { disco: true, radio: 1.62, alto: .66, ancho: .72, y: .48 }, dura: 0,
      estado: function (e) {
        var s = v3(sProceso);
        e.cristal = .55 + .45 * tramo(s, .5, 1.4); e.impresa = limitar((s - 1.7) / 1.25); e.pintada = tramo(s, 3, 3.65);
        e.giro = -1.5 + s * .5; e.vuelta = s * .09;
      }
    },
    cierre: {
      op: { disco: true, radio: 1.9, alto: .68, ancho: .74, y: .47 }, dura: 0,
      estado: function (e, t, v) { e.impresa = e.pintada = 1; e.giro = -1.3 + v.paso * 1.7; e.vuelta = v.paso * .3; }
    }
  };
  var procesoSuave = null;
  function v3(meta) { // sigue al scroll con un poco de inercia
    procesoSuave = procesoSuave == null || quieto ? meta : procesoSuave + (meta - procesoSuave) * .14;
    return procesoSuave;
  }

  var vistas = [], cuadro = 0, antes = 0;
  function pedir() { if (!cuadro) cuadro = requestAnimationFrame(ciclo); }
  function ciclo(ahora) {
    cuadro = 0;
    var dt = Math.min(100, ahora - (antes || ahora)), seguir = false;
    antes = ahora;
    vistas.forEach(function (v) {
      if (!v.enPantalla) return;
      var d = v.escena, e = v.v.estado, r = v.canvas.getBoundingClientRect();
      if (v.reloj < d.dura) v.reloj += dt;
      v.paso = limitar(1 - (r.top + r.height / 2) / (window.innerHeight + r.height / 2));
      v.raton.x += (v.raton.mx - v.raton.x) * .08; v.raton.y += (v.raton.my - v.raton.y) * .08;
      if (!v.agarrada) { v.inercia *= .93; v.arrastre += v.inercia; }
      d.estado(e, v.reloj, v);
      e.giro += v.arrastre + v.raton.x * .22; e.mx = v.raton.x; e.my = -v.raton.y;
      var firma = [e.impresa, e.pintada, e.giro, e.cristal, e.disco, e.cerca, e.vuelta, e.radio, e.mx].map(function (n) { return (n || 0).toFixed(4); }).join();
      if (firma !== v.firma) { v.firma = firma; v.v.dibujar(); v.canvas.classList.add("lista"); seguir = true; }
      if (v.reloj < d.dura) seguir = true;
    });
    if (seguir) pedir(); else antes = 0;
  }

  function montar(canvas) {
    var escena = ESCENAS[canvas.dataset.escena], op = { figura: canvas.dataset.figura }, k;
    for (k in escena.op) op[k] = escena.op[k];
    if (escena.celular && window.innerWidth <= 760) for (k in escena.celular) op[k] = escena.celular[k];
    var v = { canvas: canvas, escena: escena, v: new Rilievo3D.Vista(canvas, op), reloj: quieto ? escena.dura : 0, paso: .5, arrastre: 0, inercia: 0, enPantalla: true, raton: { x: 0, y: 0, mx: 0, my: 0 } };
    vistas.push(v);
    new IntersectionObserver(function (x) { v.enPantalla = x[x.length - 1].isIntersecting; if (v.enPantalla) pedir(); }).observe(canvas);

    // Girar la pieza arrastrando
    var ultimo = 0;
    canvas.addEventListener("pointerdown", function (ev) { v.agarrada = true; ultimo = ev.clientX; canvas.setPointerCapture(ev.pointerId); });
    canvas.addEventListener("pointermove", function (ev) {
      if (!v.agarrada) return;
      v.inercia = (ev.clientX - ultimo) * .009; v.arrastre += v.inercia; ultimo = ev.clientX; pedir();
    });
    ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function () { v.agarrada = false; if (quieto) v.inercia = 0; pedir(); }); });
    pedir();
  }

  lienzos.forEach(function (c) {
    var o = new IntersectionObserver(function (x) {
      if (!x[x.length - 1].isIntersecting) return;
      o.disconnect();
      cargar(c.dataset.figura, function () { montar(c); });
    }, { rootMargin: c.dataset.escena === "tarjeta" ? "0px 0px -12% 0px" : "60% 0px" });
    o.observe(c);
    if (c.dataset.escena === "tarjeta") { // descarga la figura un poco antes de que se vea
      var p = new IntersectionObserver(function (x) { if (x[0].isIntersecting) { p.disconnect(); cargar(c.dataset.figura, function () {}); } }, { rootMargin: "120% 0px" });
      p.observe(c);
    }
  });
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", function () { vistas.forEach(function (v) { v.v.medir(); v.firma = ""; }); pedir(); });
  if (!quieto && window.matchMedia("(hover: hover)").matches) window.addEventListener("pointermove", function (ev) {
    var x = ev.clientX / window.innerWidth * 2 - 1, y = ev.clientY / window.innerHeight * 2 - 1;
    vistas.forEach(function (v) { v.raton.mx = x; v.raton.my = y; });
    pedir();
  }, { passive: true });
})();
