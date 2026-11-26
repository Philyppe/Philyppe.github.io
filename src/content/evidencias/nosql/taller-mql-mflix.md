---
title: Taller MQL - consultas, agregación e índices (sample_mflix)
excerpt: Catorce puntos en MongoDB sobre el dataset de películas - find, agregación, escritura e índices con explain - más dos modelos con patrones de diseño.
publishDate: '2026-11-11'
updatedDate: '2026-11-26'
order: 1
tags: [MongoDB, MQL, agregación, índices]
---

## Contexto

Taller de Bases de Datos 2 (Universidad El Bosque) realizado en pareja, sobre la base `sample_mflix` del conjunto de datos de ejemplo de MongoDB Atlas. Se ejecutó en un *playground* de MongoDB para VS Code y cada punto muestra la consulta y su resultado. La entrega incluye el script, el documento PDF y dos modelos hechos en Hackolade, que se explican en páginas aparte (ver [Modelos con patrones de diseño](#parte-d-modelado-con-patrones-de-diseño)).

## Objetivos

- Consultar documentos con filtros sobre arreglos, rangos, expresiones regulares y campos anidados.
- Construir *pipelines* de agregación con `$group`, `$bucket`, `$lookup` y `$project`.
- Escribir datos con `$out`, `updateMany` y `deleteMany`.
- Medir el efecto de un índice con `explain("executionStats")`.
- Modelar casos reales con patrones de diseño documentales.

## Desarrollo

### Parte A. Consultas (`find`)

#### Punto 1. Drama 2000-2010 con rating alto

**Enunciado.** Películas de género Drama estrenadas entre 2000 y 2010 con `imdb.rating` mayor o igual a 8, mostrando solo `title`, `year` e `imdb.rating`, ordenadas por rating descendente, con 10 resultados y el conteo total.

Se filtran las películas con "Drama" dentro del arreglo `genres`, con `year` entre 2000 y 2010 y `imdb.rating` de 8 o más. Se proyectan solo los tres campos pedidos, se ordenan de mayor a menor rating y se muestran 10. El conteo con el mismo filtro da **176**.

![Consulta del punto 1](../../../assets/images/mongodb/mflix/p01-1.png)

![Resultado: las 10 películas](../../../assets/images/mongodb/mflix/p01-2.png)

![Conteo con `countDocuments`](../../../assets/images/mongodb/mflix/p01-3.png)

![Conteo total: 176](../../../assets/images/mongodb/mflix/p01-4.png)

#### Punto 2. Tom Hanks sin Steven Spielberg

**Enunciado.** Películas en las que actúe Tom Hanks y cuyo director no sea Steven Spielberg.

Se busca "Tom Hanks" dentro del arreglo `cast` y se aplica `$ne` sobre `directors`, que se cumple cuando ningún elemento del arreglo es Steven Spielberg. Los resultados se ordenan por año y el conteo da **33**.

![Consulta del punto 2](../../../assets/images/mongodb/mflix/p02-1.png)

![Resultado ordenado por año](../../../assets/images/mongodb/mflix/p02-2.png)

![Conteo con `countDocuments`](../../../assets/images/mongodb/mflix/p02-3.png)

![Conteo total: 33](../../../assets/images/mongodb/mflix/p02-4.png)

#### Punto 3. Exactamente tres géneros, con Comedy y Romance

**Enunciado.** Películas con exactamente 3 géneros que incluyan Comedy y Romance.

`$all` exige que `genres` contenga Comedy y Romance sin importar el orden, y `$size: 3` exige que el arreglo tenga exactamente tres géneros. Se muestran las primeras 5 películas y el conteo total es **971**.

![Consulta del punto 3](../../../assets/images/mongodb/mflix/p03-1.png)

![Resultado: las primeras 5 películas](../../../assets/images/mongodb/mflix/p03-2.png)

![Conteo con `countDocuments`](../../../assets/images/mongodb/mflix/p03-3.png)

![Conteo total: 971](../../../assets/images/mongodb/mflix/p03-4.png)

#### Punto 4. Sin `rated`, o UNRATED / NOT RATED

**Enunciado.** Películas que no tengan el campo `rated`, o cuyo valor sea "UNRATED" o "NOT RATED", con su conteo.

`$or` junta dos casos: las películas sin el campo `rated`, detectadas con `$exists: false`, y las que tienen `rated` en "UNRATED" o "NOT RATED", comparadas con `$in`. El conteo total es **9894**.

![Consulta del punto 4](../../../assets/images/mongodb/mflix/p04-1.png)

![Resultado: las primeras 5 películas](../../../assets/images/mongodb/mflix/p04-2.png)

![Conteo con `countDocuments`](../../../assets/images/mongodb/mflix/p04-3.png)

![Conteo total: 9894](../../../assets/images/mongodb/mflix/p04-4.png)

#### Punto 5. Títulos que empiezan por "The" y terminan en "Man"

**Enunciado.** Títulos que empiecen por "The" y terminen en "Man", sin distinguir mayúsculas de minúsculas, con una expresión regular.

La expresión `^The.*Man$` usa `^` para el inicio, `.*` para cualquier texto en medio y `$` para el final, y `$options: "i"` ignora las mayúsculas. Por eso también aparecen títulos que terminan en "woman", como *The 24 Hour Woman*. El conteo es **103**.

![Consulta del punto 5](../../../assets/images/mongodb/mflix/p05-1.png)

![Resultado ordenado por título](../../../assets/images/mongodb/mflix/p05-2.png)

![Conteo con `countDocuments`](../../../assets/images/mongodb/mflix/p05-3.png)

![Conteo total: 103](../../../assets/images/mongodb/mflix/p05-4.png)


### Parte B. Agregación

#### Punto 6. Estadísticas por género

**Enunciado.** Para cada género, número de películas, rating IMDb promedio (redondeado a 2 decimales) y rating máximo, solo para géneros con más de 500 películas, ordenados por promedio descendente.

El *pipeline* primero deja solo los `imdb.rating` numéricos con `$type`, porque hay valores vacíos (""). Luego `$unwind` abre el arreglo `genres` para poder agrupar por género, `$group` calcula cantidad, promedio y máximo, un segundo `$match` conserva los géneros con más de 500 películas, `$project` redondea con `$round` y `$sort` ordena por promedio descendente.

![Pipeline del punto 6 y su resultado](../../../assets/images/mongodb/mflix/p06-1.png)

#### Punto 7. Top 5 de directores

**Enunciado.** Top 5 de directores con más películas con `imdb.rating` mayor o igual a 7.5 (mínimo 5 películas), con la cantidad y una lista de máximo 3 títulos.

Se filtran los ratings numéricos de 7.5 o más, `$unwind` abre `directors`, `$group` cuenta y acumula los títulos con `$push`, y `$match` exige al menos 5 películas. Después `$sort` ordena por cantidad (y por nombre para desempatar), `$limit` deja 5 y `$project` recorta la lista a 3 títulos con `$slice`.

![Pipeline del punto 7 y su resultado](../../../assets/images/mongodb/mflix/p07-1.png)

#### Punto 8. Películas por década

**Enunciado.** Número de películas por década a partir de 1950.

Se filtran los años numéricos desde 1950 y `$bucket` agrupa por intervalos de diez años, de 1950 hasta 2030. El valor `default` recoge cualquier año que quede fuera de los límites.

![Pipeline del punto 8 y su resultado](../../../assets/images/mongodb/mflix/p08-1.png)

#### Punto 9. Top 10 de películas más comentadas

**Enunciado.** Top 10 de películas más comentadas: título, año y número de comentarios, con `$lookup` entre `comments` y `movies`.

Primero se cuentan los comentarios por `movie_id`, se ordenan y se toman 10. Solo entonces se hace el `$lookup` hacia `movies`, de modo que la unión se aplica a 10 documentos y no a toda la colección. Como `$lookup` devuelve un arreglo, `$unwind` lo convierte en objeto y `$project` deja título, año y conteo.

![Pipeline del punto 9 y su resultado](../../../assets/images/mongodb/mflix/p09-1.png)

#### Punto 10. Usuarios con más de 250 comentarios

**Enunciado.** Usuarios (por email) con más de 250 comentarios, con la fecha de su primer y último comentario.

`$group` por `email` cuenta los comentarios y calcula la fecha mínima y máxima con `$min` y `$max`; después `$match` conserva a quienes superan los 250 y `$project` muestra los campos relevantes.

![Pipeline del punto 10 y su resultado](../../../assets/images/mongodb/mflix/p10-1.png)


### Parte C. Escritura e índices

#### Punto 11. Colección `peliculas_pareja` con `$out`

**Enunciado.** Crear la colección con las películas de 2015: título, géneros, rating y un campo calculado `categoria` ("Alta" si rating ≥ 7.5, "Media" si ≥ 6, "Baja" en otro caso) usando `$switch`.

Se filtra 2015 con rating numérico, porque en una comparación de agregación el texto vacío ("") queda mayor que cualquier número y se clasificaría "Alta" por error. `$switch` evalúa las condiciones en orden y toma la primera que se cumple, y `$out` guarda el resultado en la colección. Abajo se ven la creación y la verificación con la distribución por categoría.

![Creación de `peliculas_pareja` con `$out`](../../../assets/images/mongodb/mflix/p11-1.png)

![Verificación: primeros documentos, conteo y distribución por categoría](../../../assets/images/mongodb/mflix/p11-2.png)

#### Punto 12. `updateMany` sobre la categoría "Media"

**Enunciado.** Agregar el campo `revisado: true` e incrementar en 0.1 el rating de las películas de categoría "Media", reportando `matchedCount` y `modifiedCount`.

El filtro selecciona solo las de categoría "Media", y en la misma operación `$set` crea `revisado` y `$inc` suma 0.1 al rating. `matchedCount` (**231**) cuenta las que cumplen el filtro y `modifiedCount` (**231**) las que cambiaron; coinciden porque todas recibieron cambios.

![`updateMany` sobre la categoría Media](../../../assets/images/mongodb/mflix/p12-1.png)

![Resultado: matchedCount 231, modifiedCount 231](../../../assets/images/mongodb/mflix/p12-2.png)

#### Punto 13. `deleteMany` sobre la categoría "Baja"

**Enunciado.** Eliminar las películas de categoría "Baja" y reportar cuántos documentos se borraron.

`deleteMany` aplica el filtro `categoria: "Baja"` y borra todos los documentos que lo cumplen. `deletedCount` fue **62**, igual a las películas "Baja" contadas en el punto 11, lo que confirma que se borró solo esa categoría.

![`deleteMany` y su resultado: deletedCount 62](../../../assets/images/mongodb/mflix/p13-1.png)

#### Punto 14. Índice compuesto con la regla ESR

**Enunciado.** Ejecutar la consulta del punto 1 con `explain("executionStats")` antes y después de crear un índice compuesto (Equality - Sort - Range), comparar `totalDocsExamined`, `executionTimeMillis` y la etapa del plan ganador (COLLSCAN contra IXSCAN), y eliminar el índice al final.

La consulta tiene igualdad en `genres`, rango en `year` y orden por rating, por eso el índice sigue ESR: `genres` primero (igualdad), `imdb.rating` después para que los resultados salgan ya ordenados y `limit(10)` pare pronto, y `year` al final como rango. Sin índice el plan es COLLSCAN; con índice es IXSCAN y examina menos documentos.

![Consulta del punto 1 con `explain` antes del índice](../../../assets/images/mongodb/mflix/p14-1.png)

![Salida del `explain` antes del índice](../../../assets/images/mongodb/mflix/p14-2.png)

![Creación del índice `idx_genres_rating_year`](../../../assets/images/mongodb/mflix/p14-3.png)

![Confirmación del nombre del índice creado](../../../assets/images/mongodb/mflix/p14-4.png)

![Consulta con `explain` después del índice](../../../assets/images/mongodb/mflix/p14-5.png)

![Salida del `explain` después del índice](../../../assets/images/mongodb/mflix/p14-6.png)


### Parte D. Modelado con patrones de diseño

La Parte D pide modelar dos casos en Hackolade, con diagrama, documentos de ejemplo, patrones aplicados, índices y consultas MQL. Cada caso tiene su propia página:

- [Plataforma de domicilios (tipo Rappi)](/evidencias/nosql/modelado-domicilios/): Extended Reference, Subset, Computed y Attribute.
- [Calidad del aire en Bogotá (IoT)](/evidencias/nosql/modelado-calidad-aire/): Bucket, Computed, Schema Versioning y Extended Reference.

## Aprendizajes

- `{ genres: "Drama" }` coincide si el arreglo **contiene** ese valor, sin necesidad de operadores adicionales; `$all` exige todos los valores, `$in` al menos uno y `$size` una longitud exacta.
- `imdb.rating` tiene valores vacíos de texto. Un filtro `$gte: 8` en un `find` los descarta, pero en una agregación el texto se ordena después de cualquier número y `"" >= 7.5` da verdadero, por eso hace falta filtrar con `$type: "number"` antes de clasificar.
- Con arreglos como `genres` o `directors`, `$unwind` es el paso previo para agrupar por cada elemento.
- En el top de películas comentadas conviene agrupar, ordenar y limitar **antes** del `$lookup`, para unir solo 10 documentos.
- `$out` guarda el resultado de un *pipeline* como una colección nueva y reemplaza la anterior si ya existía.
- En un índice compuesto, el orden de los campos sigue la regla ESR: igualdad, orden y rango. `explain("executionStats")` permite comprobar si el plan pasó de COLLSCAN a IXSCAN.

## Scripts

- [Script del taller (.mongodb.js)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_mflix_Bautista_Lopez/taller_Bautista_Lopez.mongodb.js)
- [Documento del taller (PDF)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_mflix_Bautista_Lopez/Taller_Bautista_Lopez.pdf)
- [Carpeta completa con los modelos de Hackolade](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/nosql/taller_mflix_Bautista_Lopez)
