/* ==========================================================
   GALERÍA DE RILIEVO STUDIO
   ----------------------------------------------------------
   Para agregar una pieza:
   1. Guarda la foto en la carpeta  fotos/  (lo ideal: vertical 4:5,
      1080 × 1350, en .webp o .jpg y de menos de 300 KB).
   2. Copia una línea de abajo y cambia los datos.

   foto     → la foto grande
   mini     → (opcional) una versión pequeña de 640 × 800 para celulares
   nombre   → lo que se lee en la etiqueta
   detalle  → (opcional) texto gris junto al nombre
   precio   → (opcional) por ejemplo "$10"
   grande   → (opcional) true para que ocupe el espacio grande.
              Solo una pieza debería tenerlo.
   alt      → descripción de la foto para personas que no pueden verla
   ========================================================== */

window.GALERIA = [
  { foto: "fotos/bianca.webp",    mini: "fotos/bianca-640.webp",    nombre: "Bianca",                  detalle: "recuerdo de mascota", grande: true,
    alt: "Figura impresa en 3D de una perrita blanca de pelo rizado con sudadera roja, sentada sobre una base dorada con el nombre Bianca" },
  { foto: "fotos/nina.webp",      mini: "fotos/nina-640.webp",      nombre: "Nina",                    detalle: "recuerdo de mascota",
    alt: "Figura de una gata gris pintada a mano, sentada sobre una base negra con el nombre Nina" },
  { foto: "fotos/cocodrilo.webp", mini: "fotos/cocodrilo-640.webp", nombre: "Figura de colección",     detalle: "pintada a mano", precio: "$35",
    alt: "Figura de un cocodrilo rosado con lentes de sol, camisa hawaiana y una copa, sobre una base redonda negra" },
  { foto: "fotos/estrella.webp",  mini: "fotos/estrella-640.webp",  nombre: "Estrella para el árbol",  detalle: "decoración", precio: "$10",
    alt: "Estrella dorada calada de ocho puntas para la punta del árbol de Navidad" },
  { foto: "fotos/aang.webp",      mini: "fotos/aang-640.webp",      nombre: "Figura de personaje",     detalle: "pintada a mano",
    alt: "Figura pequeña de estilo cabezón de un monje con una flecha azul en la cabeza, sosteniendo un bastón" },
];
