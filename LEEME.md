# Rilievo Studio · sitio web

Web estática (HTML, CSS y JavaScript, sin servidor ni base de datos). Funciona en GitHub Pages o en cualquier hosting gratuito.

## Estructura

```
index.html            → toda la página
css/estilos.css       → colores, tipografías y diseño
js/galeria.js         → LISTA DE PIEZAS de la galería (lo único que tocarás seguido)
js/main.js            → menú, galería y formulario de WhatsApp
js/relieve.js         → animación de la portada y del proceso (la pieza se construye capa por capa)
js/capas.js           → datos de relieve de esas figuras (no se edita a mano)
fotos/                → aquí van las fotos de tus piezas
fotos/recortes/       → figuras sin fondo que usa la animación
assets/fonts/         → Dongle (títulos) y Nunito (textos), ya optimizadas para web
assets/logos/         → logos en SVG (gris, beige, redondo y espiral)
assets/og-imagen.png  → imagen que aparece al compartir el link por WhatsApp/Facebook
CNAME                 → tu dominio para GitHub Pages
```

## Ver la página en tu Mac

Abre `index.html` con doble clic. Para verla exactamente como en internet:

```bash
cd ruta/a/rilievo-web
python3 -m http.server 8000
```

y entra a http://localhost:8000

## Publicar en GitHub Pages con tu dominio

1. Crea un repositorio público en GitHub (por ejemplo `rilievo-web`) y sube **el contenido** de esta carpeta (que `index.html` quede en la raíz).
2. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. En la misma pantalla, en **Custom domain**, escribe tu dominio (el mismo que está en el archivo `CNAME`) y guarda.
4. En el panel donde compraste el dominio, agrega estos registros DNS:

| Tipo  | Nombre / Host | Valor                      |
|-------|---------------|----------------------------|
| A     | @             | 185.199.108.153            |
| A     | @             | 185.199.109.153            |
| A     | @             | 185.199.110.153            |
| A     | @             | 185.199.111.153            |
| CNAME | www           | TU-USUARIO.github.io       |

5. Espera a que propague (de minutos a unas horas) y activa **Enforce HTTPS** en Settings → Pages.

> Si tu dominio no es `rilievostudio.com`, cámbialo en el archivo `CNAME` y en las etiquetas `canonical`, `og:image`, `og:url` y el bloque `ld+json` al inicio de `index.html` (busca "rilievostudio.com").

## Agregar fotos a la galería

1. Guarda la foto en `fotos/` con un nombre sin espacios ni tildes, por ejemplo `perrito-max.webp`.
   - Lo ideal: vertical 4:5 (1080 × 1350), fondo limpio y menos de 300 KB. Puedes comprimirla y pasarla a WebP en https://squoosh.app
   - Opcional: una versión pequeña de 640 × 800 (`perrito-max-640.webp`) para que cargue más rápido en celulares.
2. Abre `js/galeria.js` y agrega una línea:

```js
{ foto: "fotos/perrito-max.webp", mini: "fotos/perrito-max-640.webp", nombre: "Max", detalle: "recuerdo de mascota", precio: "$25",
  alt: "Figura de un perrito café sentado sobre una base con su nombre" },
```

- `detalle` y `precio` son opcionales.
- `grande: true` hace que la pieza ocupe el espacio grande de la galería (solo una a la vez).
- `alt` describe la foto para personas que usan lectores de pantalla.

3. Sube los cambios a GitHub. En uno o dos minutos la foto aparece en la web.

> La carpeta `_version-anterior/` guarda la página de antes del rediseño (dic 2026). No hace falta subirla a GitHub.

## Cambiar datos de contacto

- Número de WhatsApp e Instagram: al inicio de `js/main.js` (`WHATSAPP` e `INSTAGRAM`).
- El texto visible del número en el pie de página está en `index.html` (busca "096 256 9028").
- Los mensajes que se escriben solos al tocar cada botón de WhatsApp están en los atributos `data-wa="..."` de `index.html`.

## Licencias de tipografías

Dongle y Nunito usan la SIL Open Font License (ver `assets/fonts/*-OFL.txt`), que permite usarlas en la web.
