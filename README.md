# Mi espacio

Todas mis páginas estáticas en un solo repositorio, con un menú principal.
Publicado con GitHub Pages: https://nmetalica.github.io/static/

## Estructura

```
index.html          menú principal (lee proyectos.json)
proyectos.json      lista de proyectos y categorías
assets/             iconos del menú, volver.js, iconos de la app
<carpeta>/index.html  cada proyecto en su carpeta
nuevo.py            crea un proyecto y lo añade al menú
```

## Añadir un proyecto nuevo

Con el script:

```
python3 nuevo.py mi-proyecto "Título" "Descripción corta" --cat dia --icono book --color "#2f6b57"
python3 nuevo.py mi-proyecto "Título" "Descripción" --html ~/Descargas/pagina.html
python3 nuevo.py --iconos
```

A mano: crea `mi-proyecto/index.html`, añade una entrada en `proyectos.json`
(`id`, `titulo`, `descripcion`, `ruta`, `icono`, `color`, `categoria`) y, si quieres
la pestaña para volver al menú, pega antes de `</body>`:

```html
<script src="../assets/volver.js" defer></script>
```

Después: `git add . && git commit -m "Añade mi-proyecto" && git push`.

Categorías nuevas: añade `{ "id": "...", "nombre": "..." }` en `categorias` de `proyectos.json`.
Iconos nuevos: añade el trazado SVG (viewBox 24, solo línea) en `assets/iconos.json`.

## Reglas para que todo funcione

- Usa rutas **relativas** (`app.js`, no `/app.js`): el sitio vive en `/static/`.
- Todas las páginas comparten origen, así que `localStorage` es común. Pon prefijo propio a tus claves (`acuarela-v1`, `entreno:...`).
- Si una carpeta lleva service worker, regístralo con ruta relativa (`./sw.js`); su alcance queda dentro de su carpeta.
- No pongas service worker en la raíz: interferiría con los de las subcarpetas.
