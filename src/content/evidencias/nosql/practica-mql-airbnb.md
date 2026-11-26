---
title: Práctica MQL - 30 ejercicios (sample_airbnb)
excerpt: Inserciones, consultas, actualizaciones y agregaciones sobre la colección listingsAndReviews.
publishDate: '2026-11-26'
order: 2
tags: [MongoDB, MQL]
---

## Contexto

Práctica de Bases de Datos 2 (Universidad El Bosque) sobre la base `sample_airbnb`, colección `listingsAndReviews`. Es la práctica individual de Erik Bautista, usada aquí como material de referencia con su permiso.

## Objetivos

- Practicar las operaciones básicas de MongoDB: insertar, consultar, actualizar y agregar.
- Trabajar con documentos anidados y arreglos.

## Desarrollo

| Bloque | Ejercicios | Contenido |
| --- | --- | --- |
| Inserciones | 1 a 5 | `insertOne` y `insertMany`, con objetos anidados y arreglos. El ejercicio 5 prueba un `_id` repetido, que debe fallar con el error E11000. |
| Consultas `find` | 6 a 15 | Filtros por país, camas y precio, `$and`, `$in`, expresiones regulares, búsqueda en arreglos, orden y límite, y campos ausentes o nulos. |
| Actualizaciones | 16 a 20 | `updateOne` y `updateMany` con `$set`, `$push`, `$inc` y `$pull`, y un `upsert`. |
| Agregaciones | 21 a 30 | `$match`, `$count`, `$group`, `$project` con `$toInt`, `$bucket` por rangos de precio, un `$lookup` teórico y agrupaciones por tipo de propiedad y por año. |

## Aprendizajes

- Un `_id` duplicado produce el error E11000, porque MongoDB exige que sea único.
- `$push` agrega a un arreglo y `$pull` quita elementos, lo que permite modificar listas sin reemplazar el documento.
- `upsert` actualiza si el documento existe y lo inserta si no.
- Los *pipelines* se construyen por etapas, y el orden de las etapas cambia el resultado y el rendimiento.

## Script

- [taller_MQL_Practica_BautistaErik.js](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_MQL_Practica_BautistaErik.js)
