---
title: Práctica MQL - 30 ejercicios (sample_airbnb)
excerpt: Inserciones, consultas, actualizaciones y agregaciones sobre la colección listingsAndReviews.
publishDate: '2026-11-26'
updatedDate: '2026-11-26'
order: 2
tags: [MongoDB, MQL]
---

## Contexto

Práctica de Bases de Datos 2 (Universidad El Bosque) sobre la base `sample_airbnb`, colección `listingsAndReviews`. Práctica desarrollada en pareja.

Es el taller introductorio de MongoDB: no es calificable y su propósito es enseñar la estructura de los comandos de MQL y cómo funcionan. Veníamos de trabajar con SQL en Oracle, y MongoDB fue uno de los últimos temas del curso, así que la práctica sirvió para hacer la transición de un modelo relacional a uno de documentos.

## Objetivos

- Practicar las operaciones básicas de MongoDB: insertar, consultar, actualizar y agregar.
- Trabajar con documentos anidados y arreglos.

## De SQL (Oracle) a MQL

Como punto de partida, estas son las equivalencias que usamos para ubicarnos:

| En SQL (Oracle) | En MQL | Ejercicios |
| --- | --- | --- |
| `INSERT INTO ... VALUES` | `insertOne`, `insertMany` | 1 a 4 |
| Restricción de llave primaria (ORA-00001) | Índice único sobre `_id` (error E11000) | 5 |
| `SELECT columnas FROM ... WHERE` | `find(filtro, proyección)` | 6 a 15 |
| `ORDER BY` y `FETCH FIRST n ROWS ONLY` | `sort` y `limit` | 14, 15 |
| `IN (...)`, `LIKE`, `AND` | `$in`, `$regex`, `$and` | 9 a 11 |
| Columna con valores múltiples (tabla hija) | Arreglo dentro del documento, consultado con `$size` o directamente | 12, 13 |
| `UPDATE ... SET ... WHERE` | `updateOne`, `updateMany` con `$set`, `$inc`, `$push`, `$pull` | 16 a 19 |
| `MERGE` (actualizar o insertar) | `updateOne` con `upsert: true` | 20 |
| `COUNT(*)`, `GROUP BY`, `AVG` | `$count`, `$group` con `$sum` y `$avg` | 21 a 24, 29, 30 |
| `HAVING` | un `$match` después del `$group` | — |
| `JOIN` | `$lookup` | 28 |

## Desarrollo

| Bloque | Ejercicios | Contenido |
| --- | --- | --- |
| Inserciones | 1 a 5 | `insertOne` y `insertMany`, con objetos anidados y arreglos. El ejercicio 5 prueba un `_id` repetido, que debe fallar con el error E11000. |
| Consultas `find` | 6 a 15 | Filtros por país, camas y precio, `$and`, `$in`, expresiones regulares, búsqueda en arreglos, orden y límite, y campos ausentes o nulos. |
| Actualizaciones | 16 a 20 | `updateOne` y `updateMany` con `$set`, `$push`, `$inc` y `$pull`, y un `upsert`. |
| Agregaciones | 21 a 30 | `$match`, `$count`, `$group`, `$project` con `$toInt`, `$bucket` por rangos de precio, un `$lookup` teórico y agrupaciones por tipo de propiedad y por año. |

## Detalles del script

- **Campo `price`:** el script lo maneja como decimal (`NumberDecimal`) al insertar y comparar. Para agrupar en rangos con `$bucket` (ejercicio 27) se convierte antes a número con `$toDouble`.
- **Ejercicio 15:** el filtro `{ last_review: null }` cubre a la vez los documentos donde el campo es nulo y donde no existe, que es lo que pide el enunciado.
- **Ejercicio 20:** el `upsert` usa `$setOnInsert`, de modo que los campos solo se escriben si el documento no existía.
- **Ejercicio 21:** se usa `$ifNull` antes de `$size`, porque `$size` falla en una agregación sobre un listing que no tiene el campo `amenities`.
- **Ejercicio 28:** es teórico, porque en `sample_airbnb` no hay una colección `hosts`; el pipeline muestra cómo sería el `$lookup` seguido de `$unwind` con `preserveNullAndEmptyArrays`, para conservar los listings sin anfitrión.

## Aprendizajes

- Un `_id` duplicado produce el error E11000, porque MongoDB exige que sea único.
- `$push` agrega a un arreglo y `$pull` quita elementos, lo que permite modificar listas sin reemplazar el documento.
- `upsert` actualiza si el documento existe y lo inserta si no.
- En MongoDB un arreglo o un objeto anidado hace el papel de una tabla hija: se consulta con la misma consulta, sin `JOIN`, aunque para unir colecciones distintas se necesita `$lookup`.
- Los *pipelines* se construyen por etapas, y el orden de las etapas cambia el resultado y el rendimiento.

## Script

- [Script de la práctica (.js)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_MQL_Practica_BautistaErik.js)
