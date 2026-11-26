---
title: Tipos de datos en MongoDB (BSON)
excerpt: Tipos BSON más usados, cómo verificarlos con $type y convertirlos en un pipeline, con ejemplos sobre sample_airbnb.
publishDate: '2026-11-26'
order: 5
tags: [MongoDB, BSON, tipos de datos]
---

## Contexto

MongoDB guarda los documentos en BSON (Binary JSON), un formato binario que amplía JSON con tipos adicionales como `ObjectId`, `Date`, `Decimal128` y `BinData`. A diferencia de una base relacional como Oracle, donde el tipo se define por columna, en MongoDB **cada valor lleva su propio tipo**. Por eso dos documentos de una misma colección pueden guardar el mismo campo con tipos distintos, y las consultas se comportan diferente según el tipo.

Esta evidencia recoge los tipos BSON de uso diario y cómo comprobarlos sobre la colección `listingsAndReviews` de `sample_airbnb`.

## Objetivos

- Identificar los tipos BSON más usados y su sintaxis en mongosh.
- Saber cuándo conviene cada tipo, en especial para dinero, fechas e identificadores.
- Comprobar los tipos reales de un dataset con `$type` y corregirlos con operadores de conversión.

## Tipos BSON más usados

| Tipo | Alias en `$type` | Número | Ejemplo en mongosh | Cuándo usarlo |
| ---- | ---------------- | ------ | ------------------ | ------------- |
| String | `"string"` | 2 | `"Cozy Cabin Retreat"` | Texto UTF-8 |
| Int32 | `"int"` | 16 | `NumberInt(5)` | Enteros pequeños (contadores, camas) |
| Int64 | `"long"` | 18 | `NumberLong("9007199254740993")` | Enteros grandes |
| Double | `"double"` | 1 | `19.99` | Decimales aproximados (mediciones) |
| Decimal128 | `"decimal"` | 19 | `NumberDecimal("150.00")` | Dinero y cálculos exactos |
| Boolean | `"bool"` | 8 | `true` | Banderas |
| Date | `"date"` | 9 | `ISODate("2026-01-15T10:30:00Z")` | Fechas con milisegundos |
| ObjectId | `"objectId"` | 7 | `ObjectId("65f1a2b3c4d5e6f7a8b9c0d1")` | `_id` automático |
| Array | `"array"` | 4 | `["Wifi", "Kitchen"]` | Listas de valores u objetos |
| Objeto embebido | `"object"` | 3 | `{ country: "Chile" }` | Subdocumentos |
| Null | `"null"` | 10 | `null` | Valor vacío explícito |
| Binary Data | `"binData"` | 5 | `BinData(0, "...")` | Datos binarios y hashes; un UUID es `binData` subtipo 4 |
| Timestamp | `"timestamp"` | 17 | `Timestamp(1, 1)` | Uso interno (oplog, replicación) |
| Regex | `"regex"` | 11 | `/^Ma/i` | Expresiones regulares guardadas |
| MinKey / MaxKey | `"minKey"` / `"maxKey"` | -1 / 127 | `MinKey()` | Comparaciones y rangos de sharding |

El alias `"number"` agrupa `int`, `long`, `double` y `decimal`.

## Desarrollo

### Un documento con varios tipos

```javascript
db.tipos_demo.insertOne({
  name: "Cabaña del Bosque",                         // String
  beds: NumberInt(3),                                // Int32
  price: NumberDecimal("150.00"),                    // Decimal128
  rating: 4.7,                                       // Double
  first_review: ISODate("2026-01-15T10:30:00Z"),     // Date
  address: { country: "Chile", market: "Santiago" }, // Objeto embebido
  amenities: ["Wifi", "Kitchen", "Free parking"]     // Array
});
```

### Comprobar el tipo de un campo

`$type` dentro de un `$group` cuenta cuántos documentos tienen cada tipo en un campo:

```javascript
db.listingsAndReviews.aggregate([
  { $group: { _id: { $type: "$price" }, cantidad: { $sum: 1 } } }
]);
```

Como filtro, `$type` encuentra los documentos donde un campo tiene un tipo concreto:

```javascript
db.listingsAndReviews.find({ minimum_nights: { $type: "string" } }, { name: 1, minimum_nights: 1 }).limit(5);
```

### Un defecto del dataset: números guardados como texto

En `listingsAndReviews`, `minimum_nights` y `maximum_nights` se guardan como texto (`"4"`, `"20"`). Por eso `{ minimum_nights: { $gte: 3 } }` no devuelve resultados, mientras que `{ minimum_nights: "3" }` sí. Una comparación numérica solo funciona sobre valores numéricos.

### Convertir tipos en un pipeline

```javascript
db.listingsAndReviews.aggregate([
  { $project: { name: 1, price_entero: { $toInt: "$price" }, noches_minimas: { $toInt: "$minimum_nights" } } },
  { $limit: 5 }
]);
```

Los operadores de conversión son `$toInt`, `$toLong`, `$toDouble`, `$toDecimal`, `$toString`, `$toDate`, `$toObjectId` y `$convert`, que permite manejar errores con `onError`.

### Errores frecuentes

- **Usar Double para dinero.** Los flotantes tienen error de precisión (`0.1 + 0.2 ≠ 0.3`); para precios y totales se usa Decimal128.
- **Guardar fechas como texto.** Con `Date` se pueden usar `$year`, `$dateToString` y comparaciones por rango.
- **Mezclar tipos en un mismo campo.** Complica las consultas y los índices.
- **`$type: "int"` no incluye `long` ni `double`.** Para cualquier número se usa `"number"`.
- **`{ campo: null }` también coincide con campos ausentes.** Para distinguirlos se usa `$exists` o `$type: "null"`.

## Aprendizajes

- En MongoDB el tipo vive en el valor y no en la columna, así que conviene verificar los tipos reales del dataset antes de consultar.
- Elegir bien el tipo (Decimal128 para dinero, Date para fechas) evita errores de precisión y simplifica las agregaciones.
- `$type` y los operadores `$to...` permiten diagnosticar y corregir datos con tipos inconsistentes sin salir del shell.

## Script

- [Script de tipos de datos (.js)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/tipos_de_datos_bson.js)
