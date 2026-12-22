/* ==========================================================
   Rilievo Studio · animación en relieve
   Dibuja una pieza capa por capa y revela la foto real ya pintada.
   Usa js/capas.js (relieve) y fotos/recortes/ (figuras sin fondo).
   ========================================================== */
(function () {
  "use strict";
  var CREMA = "250,248,238";
  var limitar = function (n) { return Math.max(0, Math.min(1, n)); };
  var suave = function (n) { n = limitar(n); return n * n * (3 - 2 * n); };

  // Convierte los textos de capas.js en tramos de puntos (x, profundidad)
  function leer(nombre) {
    var d = window.CAPAS[nombre];
    if (d.tramos) return d;
    d.tramos = d.r.map(function (fila) {
      var lista = [], actual = null;
      for (var k = 0; k < fila.length; k++) {
        if (fila[k] === ".") { actual = null; continue; }
        if (!actual) lista.push(actual = []);
        actual.push([(k + .5) / fila.length - .5, (fila.charCodeAt(k) - 97) / 25]);
      }
      return lista.filter(function (t) { return t.length > 1; });
    });
    d.img = new Image();
    d.img.src = "fotos/recortes/" + nombre + ".webp";
    return d;
  }

  function Relieve(lienzo) {
    this.lienzo = lienzo;
    this.c = lienzo.getContext("2d");
    this.medir();
  }
  Relieve.prototype.medir = function () {
    var r = this.lienzo.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    this.lienzo.width = Math.round(r.width * dpr);
    this.lienzo.height = Math.round(r.height * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /* e.modelo   0-1  se ve el modelo completo en líneas tenues
     e.impresa  0-1  cuánto se ha impreso, desde la base
     e.pintada  0-1  cuánto se ve de la foto real, desde la base
     e.giro          radianes        e.alfa  opacidad general   */
  Relieve.prototype.dibujar = function (nombre, e) {
    var d = leer(nombre), c = this.c, W = this.w, H = this.h;
    var alto = H * .84, ancho = alto * d.w / d.h;
    if (ancho > W * .9) { ancho = W * .9; alto = ancho * d.h / d.w; }
    var cx = W / 2, base = H * .93, arriba = base - alto;
    var n = d.tramos.length, cos = Math.cos(e.giro), sen = Math.sin(e.giro), Z = ancho * .3;
    var grosor = Math.max(.9, alto / n * .34), alfa = e.alfa == null ? 1 : e.alfa;

    c.clearRect(0, 0, W, H);
    c.lineJoin = c.lineCap = "round";

    function trazo(puntos, y, frente) {
      c.beginPath();
      for (var i = 0; i < puntos.length; i++) {
        var z = puntos[i][1] * (frente ? Z : -Z * .7);
        c.lineTo(cx + puntos[i][0] * ancho * cos + z * sen, y + z * .1);
      }
      c.stroke();
    }

    var limite = n * (1 - e.impresa), corte = n * (1 - e.pintada), actual = Math.floor(limite);
    for (var f = 0; f < n; f++) {
      if (f >= corte) break;
      var impresa = f >= limite, a = impresa ? .92 : (e.modelo || 0) * .3;
      if (a < .01) continue;
      var y = arriba + (f + .5) / n * alto;
      for (var t = 0; t < d.tramos[f].length; t++) {
        c.lineWidth = grosor * .6;
        c.strokeStyle = "rgba(" + CREMA + "," + a * .28 * alfa + ")";
        trazo(d.tramos[f][t], y, false);
        c.lineWidth = impresa ? grosor : grosor * .6;
        c.strokeStyle = "rgba(" + CREMA + "," + a * alfa + ")";
        trazo(d.tramos[f][t], y, true);
      }
    }

    // Punto de luz que va depositando la capa actual
    var capa = d.tramos[actual];
    if (e.impresa > 0 && e.impresa < 1 && capa && capa.length) {
      var todos = [].concat.apply([], capa), avance = limite - actual;
      var p = todos[Math.floor((actual % 2 ? avance : 1 - avance) * (todos.length - 1))];
      var px = cx + p[0] * ancho * cos + p[1] * Z * sen, py = arriba + (actual + .5) / n * alto + p[1] * Z * .1;
      var luz = c.createRadialGradient(px, py, 0, px, py, 26);
      luz.addColorStop(0, "rgba(255,255,255," + .95 * alfa + ")");
      luz.addColorStop(.18, "rgba(255,255,255," + .5 * alfa + ")");
      luz.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = luz;
      c.fillRect(px - 26, py - 26, 52, 52);
    }

    if (e.pintada > 0 && d.img.complete && d.img.naturalWidth) {
      var q = e.pintada, iw = d.img.naturalWidth, ih = d.img.naturalHeight;
      c.globalAlpha = alfa;
      c.drawImage(d.img, 0, ih * (1 - q), iw, ih * q, cx - ancho / 2, arriba + alto * (1 - q), ancho, alto * q);
      c.globalAlpha = 1;
    }
  };

  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Portada: las piezas se imprimen solas, una tras otra ----------
  function portada() {
    var lienzo = document.getElementById("relieve-portada");
    if (!lienzo) return;
    var r = new Relieve(lienzo), botones = [].slice.call(document.querySelectorAll("[data-pieza]"));
    var pausa = document.getElementById("pausa");
    var IMPRIMIR = 3400, PINTAR = 1300, ESPERAR = 4200, SALIR = 450;
    var i = 0, reloj = 0, antes = 0, visible = true, pausado = quieto, cuadro = 0;

    function pintar() {
      var t = reloj, salida = t - IMPRIMIR - PINTAR - ESPERAR;
      r.dibujar(botones[i].dataset.pieza, {
        modelo: suave(t / 500),
        impresa: .1 + .9 * limitar(t / IMPRIMIR),
        pintada: suave((t - IMPRIMIR) / PINTAR),
        giro: -.75 * (1 - suave(t / IMPRIMIR)),
        alfa: 1 - limitar(salida / SALIR)
      });
    }
    function elegir(k) {
      i = k; reloj = 0;
      botones.forEach(function (b, j) { b.setAttribute("aria-pressed", String(j === i)); });
      leer(botones[(i + 1) % botones.length].dataset.pieza);
    }
    function paso(ahora) {
      cuadro = 0;
      reloj += Math.min(ahora - antes, 50); antes = ahora;
      if (reloj > IMPRIMIR + PINTAR + ESPERAR + SALIR) elegir((i + 1) % botones.length);
      pintar();
      seguir();
    }
    function seguir() {
      if (cuadro || pausado || !visible) return;
      if (!antes) antes = performance.now();
      cuadro = requestAnimationFrame(paso);
    }
    function parar() { cancelAnimationFrame(cuadro); cuadro = 0; antes = 0; }
    function terminada() { reloj = IMPRIMIR + PINTAR; pintar(); }
    function marcarPausa() {
      document.documentElement.classList.toggle("en-pausa", pausado);
      pausa.setAttribute("aria-label", pausado ? "Reproducir la animación" : "Pausar la animación");
    }

    botones.forEach(function (b, k) {
      b.addEventListener("click", function () { elegir(k); if (pausado) terminada(); });
      leer(b.dataset.pieza).img.addEventListener("load", function () { if (pausado && k === i) pintar(); });
    });
    pausa.addEventListener("click", function () {
      pausado = !pausado;
      if (pausado) parar(); else seguir();
      marcarPausa();
    });
    window.addEventListener("resize", function () { r.medir(); pintar(); });
    new IntersectionObserver(function (x) {
      visible = x[0].isIntersecting;
      if (visible) seguir(); else parar();
    }).observe(lienzo);

    elegir(0); marcarPausa();
    if (quieto) terminada(); else { pintar(); seguir(); }
  }

  // ---------- Proceso: la pieza avanza con el scroll ----------
  function proceso() {
    var lienzo = document.getElementById("relieve-proceso"), lista = document.querySelector(".etapas");
    if (!lienzo) return;
    var r = new Relieve(lienzo), nombre = lienzo.dataset.figura, etapas = [].slice.call(lista.children), pedido = 0;

    function pintar() {
      pedido = 0;
      var caja = lista.getBoundingClientRect(), foco = window.innerHeight * .62;
      if (caja.bottom < -200 || caja.top > window.innerHeight + 200) return;
      var s = limitar((foco - caja.top) / caja.height) * etapas.length; // 0 a 4
      r.dibujar(nombre, {
        modelo: .9 + 1.1 * suave(s - .2),
        impresa: limitar((s - 1.5) / 1.1),
        pintada: suave((s - 2.75) / .7),
        giro: -.85 * (1 - suave(s / 2.7))
      });
      var activa = Math.min(etapas.length - 1, Math.floor(s));
      etapas.forEach(function (li, k) { li.classList.toggle("activa", k === activa); });
    }
    function pedir() { if (!pedido) pedido = requestAnimationFrame(pintar); }
    leer(nombre).img.addEventListener("load", pedir);
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", function () { r.medir(); pedir(); });
    lista.classList.add("con-guia");
    pintar();
  }

  portada();
  proceso();
})();
