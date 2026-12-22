/* ==========================================================
   Rilievo Studio · figuras 3D
   Cada figura empieza como un cristal (la idea), se imprime capa
   por capa y termina pintada. Todo se dibuja en vivo con WebGL:
   aquí no hay fotos ni videos. Las figuras están en assets/3d/.
   ========================================================== */
window.Rilievo3D = (function () {
  "use strict";
  var T = window.THREE, ALTO = 2.16, PISO = -.19;
  var lienzo, gl, ambiente, geometrias = {};

  function iniciar() {
    if (gl) return true;
    if (!T) return false;
    try {
      lienzo = document.createElement("canvas");
      gl = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch (e) { return false; }
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.02;
    gl.localClippingEnabled = true;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.setClearColor(0, 0);
    ambiente = estudio();
    return true;
  }

  // Estudio de fotografía virtual: cajas de luz que se reflejan en las piezas
  function estudio() {
    var s = new T.Scene(), caja = new T.BoxGeometry(1, 1, 1);
    s.background = new T.Color("#4a3a5e");
    [["#fff6e6", 9, [-5, 4, 3], [.3, 5, 5]], ["#ffffff", 5, [0, 7, 1], [6, .3, 5]], ["#c79bff", 4, [6, 2, -2], [.3, 6, 4]],
     ["#ffd9b0", 1.6, [3, 1, 7], [5, 3, .3]], ["#2c2038", 1, [0, -5, 0], [14, .3, 14]]].forEach(function (l) {
      var m = new T.Mesh(caja, new T.MeshBasicMaterial({ color: new T.Color(l[0]).multiplyScalar(l[1]) }));
      m.position.set.apply(m.position, l[2]); m.scale.set.apply(m.scale, l[3]); s.add(m);
    });
    var p = new T.PMREMGenerator(gl), t = p.fromScene(s, .035).texture;
    p.dispose();
    return t;
  }

  function bytes(b64) {
    var s = atob(b64), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function geometria(nombre) {
    if (geometrias[nombre]) return geometrias[nombre];
    var d = window.FIGURAS[nombre], q = new Uint16Array(bytes(d.pos).buffer), pos = new Float32Array(q.length);
    for (var i = 0; i < q.length; i++) pos[i] = d.min[i % 3] + q[i] / 65535 * (d.max[i % 3] - d.min[i % 3]);
    var ind = new Uint16Array(bytes(d.ind).buffer);
    for (var k = 1; k < ind.length; k++) ind[k] = ind[k] + ind[k - 1]; // vienen como diferencias
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("pintura", new T.BufferAttribute(bytes(d.col), 4, true));
    g.setIndex(new T.BufferAttribute(ind, 1));
    g.computeVertexNormals();
    return geometrias[nombre] = g;
  }

  // ---------- Materiales ----------
  function plastico(u, corte) {
    var m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .46, clearcoat: .35, clearcoatRoughness: .38, side: T.DoubleSide, clippingPlanes: [corte], clipShadows: true, envMap: ambiente, envMapIntensity: .62 });
    m.onBeforeCompile = function (s) {
      for (var k in u) s.uniforms[k] = u[k];
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 pintura; varying vec4 vPintura; varying float vY; varying vec3 vArriba;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPintura = pintura; vY = position.y; vArriba = normalize(normalMatrix * vec3(0., 1., 0.));");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vPintura; varying float vY; varying vec3 vArriba; uniform float uCorte, uPintado, uLuz; uniform vec3 uFilamento; float pint;")
        .replace("#include <color_fragment>", "pint = 1. - smoothstep(uPintado - .1, uPintado, vY);\n vec3 col = pow(vPintura.rgb, vec3(2.2));\n diffuseColor.rgb = mix(uFilamento, col, pint);")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, mix(.5, .1, vPintura.a), pint);")
        .replace("#include <normal_fragment_maps>", [
          "float f = vY * 330.; float nitidez = 1. - smoothstep(.9, 2.6, fwidth(f));", // las capas se apagan si son más finas que un píxel
          "normal = normalize(normal + vArriba * cos(f) * mix(.3, .13, pint) * nitidez * (1. - vPintura.a * pint));"].join("\n"))
        .replace("#include <opaque_fragment>", [
          "if (!gl_FrontFacing) outgoingLight = uFilamento * .55;", // el interior se ve macizo en el corte
          "outgoingLight += vec3(1., .82, .55) * exp(-abs(vY - uCorte) * 34.) * 1.5 * uLuz;",
          "outgoingLight += vec3(1., .9, .8) * exp(-abs(vY - uPintado + .05) * 26.) * .32 * step(.001, pint) * step(uPintado, 2.2);",
          "#include <opaque_fragment>"].join("\n"));
    };
    return m;
  }
  function cristal(u, corte) {
    return new T.ShaderMaterial({
      uniforms: u, transparent: true, side: T.FrontSide, clipping: true, clippingPlanes: [corte],
      vertexShader: "#include <clipping_planes_pars_vertex>\nvarying vec3 vN, vV; varying float vY;\nvoid main(){ vY = position.y; vN = normalMatrix * normal; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); vV = -mvPosition.xyz;\n#include <clipping_planes_vertex>\n gl_Position = projectionMatrix * mvPosition; }",
      fragmentShader: "#include <clipping_planes_pars_fragment>\nvarying vec3 vN, vV; varying float vY; uniform float uCristal, uCorte;\nvoid main(){\n#include <clipping_planes_fragment>\n vec3 n = normalize(vN), v = normalize(vV); float f = 1. - abs(dot(n, v)); float borde = pow(f, 2.1);" +
        "vec3 r = reflect(-v, n); float brillo = smoothstep(.62, .97, dot(r, normalize(vec3(-.55, .7, .45)))) * .75 + smoothstep(.8, .99, dot(r, normalize(vec3(.8, .25, .35)))) * .5;" +
        "vec3 arco = .5 + .5 * cos(6.283 * (f * 1.15 + vec3(.0, .28, .58)));" +
        "vec3 c = mix(vec3(.80, .70, .95), vec3(1., .97, .92), borde) + (arco - .5) * .34 * smoothstep(.25, .8, f);" +
        "float linea = pow(.5 + .5 * cos(vY * 70.), 14.) * .13; float a = .07 + borde * .82 + brillo + linea;" +
        "gl_FragColor = vec4(c, clamp(a, 0., 1.) * uCristal); }"
    });
  }

  // Gran disco con el espiral de la marca tallado en relieve
  var discoFrag = "varying vec2 vP; uniform float uGiro, uAlfa; uniform vec2 uLuzDir;\n" +
    "float alto(vec2 p){ float r = length(p), a = atan(p.y, p.x) / 6.2832; float s = fract(r * 7. - a - uGiro); float v = smoothstep(.0, .34, s) * (1. - smoothstep(.5, .84, s)); return v * smoothstep(.03, .1, r) * (1. - smoothstep(.93, .975, r)); }\n" +
    "void main(){ float r = length(vP); float e = .006; float h = alto(vP); vec2 g = vec2(alto(vP + vec2(e, 0.)) - h, alto(vP + vec2(0., e)) - h) / e;\n" +
    " vec3 n = normalize(vec3(-g * .028, 1.)); vec3 l = normalize(vec3(uLuzDir, .62)); float d = dot(n, l); float esp = pow(max(dot(reflect(-l, n), vec3(0., 0., 1.)), 0.), 22.);\n" +
    " float aro = smoothstep(.965, .99, r) * (1. - smoothstep(.992, 1., r)); float cerca = smoothstep(-1.1, .9, dot(vP, normalize(uLuzDir)));\n" +
    " vec3 base = mix(vec3(.13, .08, .19), vec3(.40, .28, .55), cerca); vec3 c = base * (.42 + d * .72) + vec3(1., .88, .85) * esp * .07 * cerca + aro * vec3(1., .93, .9) * (.06 + .8 * cerca * cerca);\n" +
    " gl_FragColor = vec4(c, (1. - smoothstep(.992, 1., r)) * uAlfa); }";

  function sombra() {
    return new T.Mesh(new T.PlaneGeometry(3.7, 3.7), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uFuerza: { value: .5 } },
      vertexShader: "varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec2 vP; uniform float uFuerza; void main(){ float r = length(vP * vec2(1., 1.)); float a = (1. - smoothstep(.36, .98, r)); gl_FragColor = vec4(.07, .03, .11, a * a * uFuerza); }"
    }));
  }

  /* Vista: un <canvas> de la página con su figura.
     estado: impresa 0-1 · pintada 0-1 · giro · cristal 0-1 · disco 0-1 · medida 0-1 · cerca */
  function Vista(canvas, op) {
    this.canvas = canvas; this.c = canvas.getContext("2d"); this.op = op;
    this.estado = { impresa: 1, pintada: 1, giro: 0, cristal: 1, disco: op.disco ? 1 : 0, cerca: 1, luz: 0 };
    var s = this.escena = new T.Scene(), u = this.u = {
      uCorte: { value: 0 }, uPintado: { value: 0 }, uLuz: { value: 0 }, uCristal: { value: 1 }, uFilamento: { value: new T.Color(op.filamento || "#d9cfc4") }
    };
    this.camara = new T.PerspectiveCamera(24, 1, .1, 60);
    this.abajo = new T.Plane(new T.Vector3(0, -1, 0), 0); this.arriba = new T.Plane(new T.Vector3(0, 1, 0), 0);
    var g = geometria(op.figura);
    this.grupo = new T.Group();
    this.solida = new T.Mesh(g, plastico(u, this.abajo)); this.solida.castShadow = this.solida.receiveShadow = true;
    this.idea = new T.Mesh(g, cristal(u, this.arriba)); this.idea.renderOrder = 2;
    this.grupo.add(this.solida, this.idea); s.add(this.grupo);
    var suelo = this.suelo = sombra(); suelo.rotation.x = -Math.PI / 2; suelo.position.y = PISO; suelo.renderOrder = -1; s.add(suelo);
    if (op.disco) {
      this.disco = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { uGiro: { value: 0 }, uAlfa: { value: 1 }, uLuzDir: { value: { x: -.7, y: .8 } } },
        vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: discoFrag }));
      this.disco.renderOrder = -2; s.add(this.disco);
    }
    var sol = new T.DirectionalLight("#fff0dc", 2.5); sol.position.set(-3.2, 5, 4); sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.normalBias = .03; sol.shadow.bias = -.0004;
    var k = sol.shadow.camera; k.left = k.bottom = -1.7; k.right = k.top = 1.9; k.near = 1; k.far = 14; s.add(sol);
    var contra = new T.DirectionalLight("#c9a8ff", 1.5); contra.position.set(4, 2.4, -3.5); s.add(contra);
    s.add(new T.HemisphereLight("#fff4ea", "#5a4080", .5));
    this.medir();
  }
  Vista.prototype.medir = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w * h * dpr * dpr > 2.6e6) dpr = Math.max(1, Math.sqrt(2.6e6 / (w * h))); // tope para que vaya fluido
    this.w = Math.max(1, Math.round(w * dpr)); this.h = Math.max(1, Math.round(h * dpr));
    this.canvas.width = this.w; this.canvas.height = this.h;
    this.camara.aspect = this.w / this.h; this.camara.updateProjectionMatrix();
  };
  Vista.prototype.dibujar = function () {
    var e = this.estado, u = this.u, corte = PISO + (ALTO - PISO + .02) * e.impresa;
    u.uCorte.value = corte; u.uPintado.value = PISO + (ALTO - PISO + .16) * e.pintada; u.uCristal.value = e.cristal * e.cristal;
    u.uLuz.value = e.impresa > .001 && e.impresa < .999 ? 1 : e.luz;
    this.abajo.constant = corte; this.arriba.constant = -corte;
    this.solida.visible = e.impresa > .001; this.idea.visible = e.impresa < .999 && e.cristal > .01;
    this.suelo.material.uniforms.uFuerza.value = .22 + .4 * Math.min(1, e.impresa * 3);
    this.grupo.rotation.y = e.giro;
    // encuadre: "alto" es cuánto del lienzo ocupa la figura y "y" dónde queda su centro (0 abajo, 1 arriba)
    var o = this.op, alto = (o.alto || .74) * e.cerca, mitad = Math.tan(this.camara.fov * Math.PI / 360);
    var porAncho = (o.ancho || .82) * e.cerca * this.camara.aspect;
    var dist = Math.max(2.4 / alto, 2.1 / porAncho) / 2 / mitad, visible = dist * mitad;
    var c = this.camara, el = o.elevacion || .16, mira = .93 + (1 - 2 * (o.y || .5)) * visible;
    c.position.set(0, mira + Math.sin(el) * dist, Math.cos(el) * dist); c.lookAt(0, mira, 0);
    if (this.disco) {
      var d = this.disco, R = (o.radio || 1.75) * (e.radio || 1);
      d.position.set(0, .98 + (e.discoY || 0), -1.7); d.quaternion.copy(c.quaternion); d.scale.set(R, R, 1);
      d.material.uniforms.uAlfa.value = e.disco; d.material.uniforms.uGiro.value = e.vuelta || 0;
      d.material.uniforms.uLuzDir.value = { x: -.7 + (e.mx || 0) * .7, y: .8 + (e.my || 0) * .4 };
    }
    var W = Math.max(lienzo.width, this.w), H = Math.max(lienzo.height, this.h);
    if (W !== lienzo.width || H !== lienzo.height) gl.setSize(W, H, false);
    gl.setViewport(0, 0, this.w, this.h); gl.setScissor(0, 0, this.w, this.h); gl.setScissorTest(true);
    gl.clear(); gl.render(this.escena, c);
    this.c.clearRect(0, 0, this.w, this.h);
    this.c.drawImage(lienzo, 0, H - this.h, this.w, this.h, 0, 0, this.w, this.h);
  };
  return { iniciar: iniciar, Vista: Vista };
})();
