# Rilievo Studio · sitio web

Web estática (HTML, CSS y JavaScript, sin servidor ni base de datos). Funciona en GitHub Pages o en cualquier hosting gratuito.

## Estructura

```
index.html            → toda la página
css/estilos.css       → colores, tipografías y diseño
js/main.js            → menú y formulario de WhatsApp
js/escena3d.js        → dibujo 3D: materiales, luces y cámara
js/animaciones.js     → qué hace cada figura (tiempos, giros y scroll)
assets/3d/            → figuras 3D (.js) y su imagen fija de respaldo (.webp)
assets/vendor/        → three.js 0.170, la librería 3D (licencia MIT)
herramientas/modelos.py → programa que esculpe las figuras y genera assets/3d/*.js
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

## Figuras 3D

La página no usa fotos: el perrito, el astronauta y el cactus son modelos 3D originales que se dibujan en vivo.

- Colores y formas: `herramientas/modelos.py`. Después de cambiarlo, ejecuta `python3 herramientas/modelos.py assets/3d`.
- Duración y giro de cada animación: `ESCENAS` en `js/animaciones.js`.
- Si el equipo no puede mostrar 3D, aparece la imagen `.webp` de la misma figura.

> `fotos/` y `js/galeria.js` quedaron de la versión anterior y la página ya no los usa.

> La carpeta `_version-anterior/` guarda la página de antes del rediseño (dic 2026). No hace falta subirla a GitHub.

## Cambiar datos de contacto

- Número de WhatsApp e Instagram: al inicio de `js/main.js` (`WHATSAPP` e `INSTAGRAM`).
- El texto visible del número en el pie de página está en `index.html` (busca "096 256 9028").
- Los mensajes que se escriben solos al tocar cada botón de WhatsApp están en los atributos `data-wa="..."` de `index.html`.

## Licencias de tipografías

Dongle y Nunito usan la SIL Open Font License (ver `assets/fonts/*-OFL.txt`), que permite usarlas en la web.
