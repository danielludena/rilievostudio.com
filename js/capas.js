/* ==========================================================
   Rilievo Studio · formas por capas y espiral del logo
   Dibujo plano en 2D: sin fotos, sin modelos y sin librerías.
   ========================================================== */
(function () {
  "use strict";
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var limitar = function (n) { return Math.max(0, Math.min(1, n)); };
  var suave = function (n) { n = limitar(n); return n * n * (3 - 2 * n); };
  var tramo = function (n, a, b) { return suave((n - a) / (b - a)); };
  var TAU = Math.PI * 2, CHICA = window.innerWidth < 761, PUNTOS = CHICA ? 90 : 150; // menos detalle en celular para que vaya fluido

  /* La pieza: una forma abstracta. h va de 0 (base) a 1 (punta).
     r = radio · picos y onda = relieve del contorno · vuelta = cuánto se tuerce */
  var PIEZA = { capas: 64, alto: 2.6, picos: 3, vuelta: 3.6,
    r: function (h) { return .7 * Math.sqrt(1 - Math.pow(h, 4)) * (1 - .18 * Math.sin(h * Math.PI)); },
    onda: function () { return .28; } };

  if (CHICA) PIEZA.capas = 50;

  /* Dibuja una forma. o: cx, base (y del piso), u (píxeles por unidad), hechas 0-1, giro, abrir 0-1, colores */
  function forma(c, f, o) {
    var n = f.capas, paso = f.alto * o.u / n, grueso = paso * 1.04, total = o.hechas * (n + 5), q = .27;
    for (var i = 0; i < n; i++) {
      var nace = limitar((total - i) / 5);
      if (nace <= 0) break;
      var e = 1 - Math.pow(1 - nace, 3), h = i / (n - 1), R = f.r(h) * o.u, A = f.onda(h), giro = o.giro + h * f.vuelta;
      var cx = o.cx;
      var y = o.base - (i + 1) * paso * (1 + o.abrir * 1.5) - (1 - e) * paso * 4, xs = [], ys = [], k;
      for (k = 0; k < PUNTOS; k++) {
        var t = k / PUNTOS * TAU, r = R * (1 + (f.picos ? A * Math.cos(f.picos * (t - giro)) : 0));
        xs.push(cx + r * Math.cos(t)); ys.push(y + r * Math.sin(t) * q);
      }
      var contorno = function (dy) { c.beginPath(); for (var j = 0; j < PUNTOS; j++) c.lineTo(xs[j], ys[j] + dy); c.closePath(); };
      c.globalAlpha = e;
      c.lineWidth = Math.max(1, paso * .16);
      contorno(grueso); c.fillStyle = o.color.luz; c.fill(); c.strokeStyle = o.color.linea; c.stroke();
      // sombra plana en el lado derecho
      c.beginPath();
      for (k = 0; k < PUNTOS; k++) {
        var s = (k + 1) % PUNTOS, a = (k + PUNTOS - 1) % PUNTOS, nx = ys[s] - ys[a], ny = -(xs[s] - xs[a]) * q;
        if (ny < 0 || nx / Math.hypot(nx, ny * 1.0001) < o.corte) continue;
        c.moveTo(xs[k], ys[k]); c.lineTo(xs[s], ys[s]); c.lineTo(xs[s], ys[s] + grueso); c.lineTo(xs[k], ys[k] + grueso);
      }
      c.fillStyle = o.color.sombra; c.fill();
      contorno(0); c.fillStyle = o.color.tapa; c.fill(); c.stroke();
    }
    c.globalAlpha = 1;
  }

  function preparar(lienzo, medida) {
    var w = (medida || lienzo).clientWidth, h = (medida || lienzo).clientHeight, d = Math.min(window.devicePixelRatio || 1, CHICA ? 1.75 : 2), c = lienzo.getContext("2d");
    lienzo.width = Math.round(w * d); lienzo.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    return { c: c, w: w, h: h, d: d };
  }

  // ---------- Portada ----------
  var portada = document.querySelector(".portada"), fija = document.querySelector(".portada__fija"), hueco = document.querySelector(".escena");
  var lienzo = document.getElementById("capas-portada"), encabezado = document.querySelector(".encabezado");
  var trazos = document.querySelectorAll("#espiral path"), aro = new Path2D(trazos[0].getAttribute("d")), brazo = new Path2D(trazos[1].getAttribute("d"));
  var foco = trazos[1].getPointAtLength(9), L = preparar(lienzo), aparte = document.createElement("canvas"), T = preparar(aparte, lienzo), k = 0, reloj = 0, antes = 0, cuadro = 0, DURA = 4200;
  var CENTRO = { x: 123.9, y: 358.3 }; // centro del logo
  var tono = function (a, b, t) { return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join() + ")"; };
  var CLARO = { luz: "#FAF8EE", sombra: "#D3C2E4", tapa: "#B592D3", linea: "#5F3F82" };

  function pintar() {
    var c = L.c, f = fija.getBoundingClientRect(), r = hueco.getBoundingClientRect();
    var cx = r.left - f.left + r.width / 2, cy = r.top - f.top + r.height / 2, lado = Math.min(r.width, r.height);
    c.clearRect(0, 0, L.w, L.h);

    // El espiral del logo gira, se abre y se acerca hasta que su trazo cubre la pantalla
    var cerca = Math.pow(k, 1.35), escala = lado * 1.12 / 240, fin = Math.hypot(L.w, L.h) / 4.2;
    escala *= Math.pow(fin / escala, cerca);
    var va = tramo(k, 0, .5), fx = CENTRO.x + (foco.x - CENTRO.x) * va, fy = CENTRO.y + (foco.y - CENTRO.y) * va, px = cx + (L.w / 2 - cx) * va, py = cy + (L.h / 2 - cy) * va;
    c.save();
    c.translate(px, py); c.rotate(-.9 * (1 - tramo(reloj, 0, DURA)) + k * 4.2); c.scale(escala, escala); c.translate(-fx, -fy);
    c.fillStyle = c.strokeStyle = tono([141, 107, 179], [250, 248, 238], tramo(k, .3, .66));
    c.lineWidth = 10; c.lineCap = c.lineJoin = "round";
    c.fill(aro); c.stroke(brazo);
    c.restore();
    if (k > .985) { c.fillStyle = "#FAF8EE"; c.fillRect(0, 0, L.w, L.h); }

    var F = PIEZA, u = Math.min(r.height * .86 / (F.alto + .45), r.width * .42);
    var alfa = 1 - tramo(k, .22, .5);
    if (alfa <= 0) return;
    // al salir, la pieza se dibuja aparte para que se desvanezca entera y no capa por capa
    var tela = alfa < 1 ? T : L;
    if (alfa < 1) T.c.clearRect(0, 0, T.w, T.h);
    forma(tela.c, F, { cx: cx, base: cy + F.alto * u / 2 + u * .06, u: u, hechas: quieto ? 1 : limitar(reloj / (DURA - 500)), giro: 1.9 - 2.4 * tramo(reloj, 0, DURA) + k * 4, abrir: k * 1.6, corte: .5, color: CLARO });
    if (alfa < 1) { c.globalAlpha = alfa; c.drawImage(aparte, 0, 0, L.w, L.h); c.globalAlpha = 1; }
  }
  function ciclo(ahora) {
    cuadro = 0;
    if (reloj < DURA) reloj += Math.min(60, ahora - (antes || ahora));
    antes = ahora;
    pintar();
    if (reloj < DURA) pedir(); else antes = 0;
  }
  function pedir() { if (!cuadro) cuadro = requestAnimationFrame(ciclo); }

  // ---------- Scroll ----------
  var cierre = document.querySelector(".cierre");
  function alMover() {
    var r = portada.getBoundingClientRect(), alto = fija.offsetHeight, tope = encabezado.offsetHeight;
    var nuevo = quieto ? 0 : limitar(-r.top / Math.max(1, r.height - alto * 1.78));
    if (nuevo !== k && r.bottom > -50) { k = nuevo; portada.style.setProperty("--k", k.toFixed(4)); pedir(); }
    encabezado.classList.toggle("sobre-claro", quieto ? r.bottom < tope + 40 : k > .5);
    encabezado.classList.toggle("con-fondo", quieto ? r.bottom < tope + 40 : k > .97);
    encabezado.classList.toggle("en-paso", !quieto && k > .1 && k < .9);
    if (!quieto) { var z = cierre.getBoundingClientRect(); if (z.top < window.innerHeight) cierre.style.setProperty("--giro", ((window.innerHeight - z.top) * .07).toFixed(1) + "deg"); }
  }
  window.addEventListener("scroll", alMover, { passive: true });
  window.addEventListener("resize", function () { L = preparar(lienzo); T = preparar(aparte, lienzo); alMover(); pedir(); });
  if (quieto) reloj = DURA;
  alMover(); pedir();
})();
