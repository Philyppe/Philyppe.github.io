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

