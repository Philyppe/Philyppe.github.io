# E-portafolio de Felipe López · Bases de Datos 2

Sitio personal hecho con [Astro](https://astro.build) a partir del tema Dante, publicado en GitHub Pages: <https://philyppe.github.io>.

## Estructura

```text
scripts/                     Scripts completos, enlazados desde cada evidencia
  sql-avanzado/              JOINs e índices en Oracle
  plsql/                     Taller PL/SQL
  nosql/                     Talleres de MongoDB
  proyecto/                  Proyecto final (MySQL, MongoDB y documentación)
src/content/evidencias/      Una carpeta por categoría; un .md por ejercicio
  <categoria>/index.md       Describe la categoría (isCategory: true, order)
  <categoria>/<ejercicio>.md Página del ejercicio
src/content/pages/           Acerca de mí y Contacto
src/data/site-config.ts      Título, menú, texto de inicio y enlace al video
```

## Agregar una evidencia

1. Copia el script a `scripts/<categoria>/`.
2. Crea `src/content/evidencias/<categoria>/<nombre>.md` con este encabezado y las secciones Contexto, Objetivos, Desarrollo, Aprendizajes y Script:

   ```md
   ---
   title: Título del ejercicio
   excerpt: Resumen de una línea.
   publishDate: '2026-11-26'
   order: 3
   ---
   ```

3. Para una categoría nueva, crea `index.md` en su carpeta con `isCategory: true` y un `order`.

## Video de presentación

Pega el enlace de YouTube o Google Drive en `videoUrl` dentro de `src/data/site-config.ts`.

## Comandos

| Comando           | Acción                                   |
| ----------------- | ---------------------------------------- |
| `npm install`     | Instala las dependencias                 |
| `npm run dev`     | Servidor local en `localhost:4321`       |
| `npm run build`   | Compila el sitio en `./dist/`            |
| `npm run preview` | Previsualiza la compilación              |

El sitio se publica solo al hacer `push` a `main` (workflow en `.github/workflows`).
