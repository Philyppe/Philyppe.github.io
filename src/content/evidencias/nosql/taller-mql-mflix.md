---
title: Taller MQL - consultas, agregación e índices (sample_mflix)
excerpt: Catorce puntos en MongoDB sobre el dataset de películas - find, agregación, escritura e índices con explain.
publishDate: '2026-11-11'
order: 1
tags: [MongoDB, MQL, agregación]
---

## Contexto

Taller de Bases de Datos 2 (Universidad El Bosque) realizado con **Erik Bautista**, sobre la base `sample_mflix` del conjunto de datos de ejemplo de MongoDB Atlas. La entrega incluye el script, el documento PDF y dos modelos de datos documentales hechos en Hackolade.

## Objetivos

- Consultar documentos con filtros sobre arreglos, rangos, expresiones regulares y campos anidados.
- Construir *pipelines* de agregación.
- Escribir datos con `$out`, `updateMany` y `deleteMany`.
- Medir el efecto de un índice con `explain("executionStats")`.

## Desarrollo

**Parte A - Consultas (`find`)**
1. Películas de Drama entre 2000 y 2010 con `imdb.rating` mayor o igual a 8, mostrando solo título, año y calificación, con las 10 mejores y el conteo total.
2. Películas con Tom Hanks cuyo director no sea Steven Spielberg.
3. Películas con exactamente tres géneros que incluyan Comedy y Romance.
4. Películas sin el campo `rated`, o con valor "UNRATED" o "NOT RATED".
5. Títulos que empiecen por "The" y terminen en "Man", sin distinguir mayúsculas.

**Parte B - Agregación (puntos 6 a 10)**
Consultas con *pipelines* de agregación sobre la misma colección.

**Parte C - Escritura e índices**
11. Crear la colección `peliculas_pareja` con `$out` a partir de las películas de 2015.
12. `updateMany` para agregar `revisado: true` e incrementar el rating.
13. `deleteMany` de las películas de categoría "Baja".
14. `explain("executionStats")` de la consulta del punto 1, antes y después de crear un índice.

**Modelos documentales**
La carpeta del taller trae también dos modelos hechos en Hackolade: uno de calidad del aire en Bogotá y otro de una plataforma de domicilios.

## Aprendizajes

- `{ genres: "Drama" }` coincide si el arreglo **contiene** ese valor, sin necesidad de operadores adicionales.
- Un filtro numérico como `$gte: 8` descarta los valores vacíos de texto, porque un texto no se compara con números.
- Un índice bien elegido reduce los documentos examinados, y `executionStats` lo demuestra con números.
- `$out` permite guardar el resultado de un *pipeline* como una colección nueva.

## Scripts

- [taller_Bautista_Lopez.mongodb.js](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_mflix_Bautista_Lopez/taller_Bautista_Lopez.mongodb.js)
- [Documento del taller (PDF)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_mflix_Bautista_Lopez/Taller_Bautista_Lopez.pdf)
- [Carpeta completa con los modelos de Hackolade](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/nosql/taller_mflix_Bautista_Lopez)
