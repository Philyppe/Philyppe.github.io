---
title: Modelado con patrones de diseño - Calidad del aire en Bogotá (IoT)
excerpt: Modelo documental para sensores IoT con los patrones Bucket, Computed, Schema Versioning y Extended Reference.
publishDate: '2026-11-26'
order: 4
tags: [MongoDB, modelado, patrones de diseño, IoT, Hackolade]
---

## Contexto

Caso 2 de la Parte D del taller de MongoDB, realizado en pareja. Se modela el monitoreo de calidad del aire en Bogotá con sensores IoT que reportan una lectura por minuto (PM2.5, PM10, temperatura, humedad y CO2). Los sensores nuevos miden CO2 y los viejos no, y hay un tablero que muestra promedios por hora y alertas.

Preguntas de negocio: (a) promedio horario de PM2.5 de una localidad en un día y (b) sensores que generaron alertas en la última semana.

## Objetivos

- Reducir el número de documentos que genera una serie de tiempo.
- Aplicar Bucket, Computed, Schema Versioning y Extended Reference, y justificar cada uno.
- Proponer los índices, incluido uno parcial, que responden las preguntas de negocio.
- Escribir las consultas MQL correspondientes.

## Modelo

El modelo tiene tres colecciones: `sensores`, `lecturas_bucket` y `alertas`. Tanto los buckets como las alertas apuntan al sensor con `sensor_id`.

![Diagrama del modelo calidad_aire en Hackolade con las colecciones sensores, lecturas_bucket y alertas y sus dos relaciones hacia sensores](../../../assets/images/mongodb/diagrama-calidad-aire.png)

### Qué se embebe y qué se referencia

Las lecturas se embebieron dentro del bucket porque siempre se leen juntas, son pocas (máximo 60 por documento) y su tamaño es de unos pocos KB, muy lejos del límite de 16 MB. `lecturas_bucket` y `alertas` apuntan al sensor con `sensor_id` porque el catálogo de sensores es independiente, lo comparten las dos colecciones y casi no cambia.

Si todo estuviera embebido, los datos del sensor se repetirían en cada bucket y en cada alerta. Si todo fuera referencia, incluidas las lecturas, habría un documento por minuto y cada consulta tendría que unir muchas colecciones.

## Patrones aplicados

### Bucket

Cada documento de `lecturas_bucket` guarda una hora de un sensor: el `sensor_id`, el inicio y el fin de la hora y un arreglo `mediciones` con hasta 60 lecturas, una por minuto, cada una con `ts`, `pm25`, `pm10`, `temp`, `hum` y `co2`.

Con 200 sensores que reportan cada minuto se generan 288.000 lecturas al día. Sin el patrón habría 288.000 documentos diarios y cerca de 105 millones al año, con índices enormes y consultas lentas. Con el bucket son 4.800 documentos al día, 60 veces menos. Un bucket por hora es suficiente porque el tablero pide promedios por hora; uno por día tendría 1.440 lecturas y se leería más de lo necesario.

### Computed

El campo `resumen` guarda la suma, el promedio, el máximo y el mínimo de PM2.5, y los campos `n_lecturas`, `n_alertas` y `tiene_alerta` guardan el conteo de lecturas, el número de alertas y si hubo alguna en esa hora. Todo se actualiza con `$inc`, `$max` y `$min` cada vez que llega una lectura nueva.

Sin el patrón, cada consulta tendría que recorrer las 60 lecturas de cada bucket, y no se podría crear un índice parcial sobre las alertas porque el dato no estaría guardado en ningún campo. Se guarda la suma y el conteo, y no solo el promedio, porque así el promedio entre varios sensores se calcula exacto (suma total entre conteo total) y no como un promedio de promedios.

### Schema Versioning

Cada documento lleva el campo `schema_version`: los buckets de los sensores viejos son versión 1 y no tienen `co2`, y los de los sensores nuevos son versión 2 y sí lo tienen. El campo es opcional, así que los dos tipos de documento conviven en la misma colección y la aplicación decide cómo leerlos según la versión. Sin el patrón habría que migrar todo el histórico, reescribiendo millones de documentos, o el código fallaría al encontrar documentos con formas distintas.

### Extended Reference

Se copió la `localidad` del sensor dentro de cada bucket. El tablero muestra el promedio por localidad, y con la copia se filtra directo en `lecturas_bucket` con un índice sobre localidad e inicio. Sin ella, cada promedio necesitaría un `$lookup` contra `sensores`, más lento con millones de buckets. La duplicación es aceptable porque la localidad de un sensor casi nunca cambia.

## Documentos de ejemplo

**Colección `sensores`**

```json
{
  "_id": "SEN-0001",
  "localidad": "Chapinero",
  "modelo": "AQ-200",
  "estado": "activo",
  "schema_version": 2
}
```

**Colección `lecturas_bucket`, versión 2 (con `co2`)**

```json
{
  "_id": { "$oid": "6730a1b2c3d4e5f607182930" },
  "sensor_id": "SEN-0001",
  "localidad": "Chapinero",
  "inicio": { "$date": "2026-11-10T08:00:00Z" },
  "fin": { "$date": "2026-11-10T09:00:00Z" },
  "schema_version": 2,
  "n_lecturas": 3,
  "n_alertas": 1,
  "tiene_alerta": true,
  "mediciones": [
    { "ts": { "$date": "2026-11-10T08:00:00Z" }, "pm25": 30.2, "pm10": 55.1, "temp": 14.5, "hum": 72, "co2": 415 },
    { "ts": { "$date": "2026-11-10T08:01:00Z" }, "pm25": 38.4, "pm10": 60.3, "temp": 14.6, "hum": 71, "co2": 420 },
    { "ts": { "$date": "2026-11-10T08:02:00Z" }, "pm25": 35.0, "pm10": 58.0, "temp": 14.6, "hum": 71, "co2": 418 }
  ],
  "resumen": {
    "pm25": { "suma": 103.6, "promedio": 34.53, "max": 38.4, "min": 30.2 }
  }
}
```

**Colección `lecturas_bucket`, versión 1 (sin `co2`)**

```json
{
  "_id": { "$oid": "6730a1b2c3d4e5f607182929" },
  "sensor_id": "SEN-0002",
  "localidad": "Usaquén",
  "inicio": { "$date": "2025-03-04T14:00:00Z" },
  "fin": { "$date": "2025-03-04T15:00:00Z" },
  "schema_version": 1,
  "n_lecturas": 2,
  "n_alertas": 0,
  "tiene_alerta": false,
  "mediciones": [
    { "ts": { "$date": "2025-03-04T14:00:00Z" }, "pm25": 20.5, "pm10": 41.0, "temp": 15.1, "hum": 68 },
    { "ts": { "$date": "2025-03-04T14:01:00Z" }, "pm25": 22.0, "pm10": 43.2, "temp": 15.1, "hum": 68 }
  ],
  "resumen": {
    "pm25": { "suma": 42.5, "promedio": 21.25, "max": 22.0, "min": 20.5 }
  }
}
```

**Colección `alertas`**

```json
{
  "_id": { "$oid": "6730a1b2c3d4e5f607182931" },
  "sensor_id": "SEN-0001",
  "localidad": "Chapinero",
  "ts": { "$date": "2026-11-10T08:01:00Z" },
  "valor": 38.4,
  "umbral": 37
}
```

## Índices propuestos

| Colección | Índice | Por qué se pone |
| --- | --- | --- |
| `lecturas_bucket` | `{ sensor_id: 1, inicio: 1 }` único | Sirve para el *upsert* del bucket: al ser único, nunca se crean dos buckets del mismo sensor en la misma hora. También trae rápido las lecturas de un sensor en un rango de horas. |
| `lecturas_bucket` | `{ localidad: 1, inicio: 1 }` | Responde la pregunta (a). Primero la localidad (igualdad) y después `inicio` (rango de horas del día). |
| `lecturas_bucket` | `{ inicio: 1 }` con filtro parcial `tiene_alerta: true` | Responde la pregunta (b). Solo indexa los buckets con alguna alerta, que son pocos, así que el índice es pequeño y no encarece las escrituras de los demás. La consulta debe incluir `tiene_alerta: true` para que Mongo lo use. |
| `alertas` | `{ ts: -1, sensor_id: 1 }` | Lista las alertas más recientes primero, sin ordenarlas aparte, y permite filtrar por sensor. |
| `sensores` | `{ localidad: 1 }` | Busca los sensores de una localidad. |

## Consultas MQL

**(a) Promedio horario de PM2.5 de una localidad en un día.** Usa los totales ya guardados en cada bucket y los divide entre el total de lecturas, así el promedio es exacto aunque cada sensor tenga un número distinto de lecturas.

```javascript
use('calidad_aire');

db.getCollection('lecturas_bucket').aggregate([
  { $match: {
      localidad: "Chapinero",
      inicio: { $gte: ISODate("2026-11-10T00:00:00Z"),
                $lt:  ISODate("2026-11-11T00:00:00Z") }
  } },
  { $group: {
      _id: "$inicio",
      suma: { $sum: "$resumen.pm25.suma" },
      n: { $sum: "$n_lecturas" }
  } },
  { $project: {
      _id: 0,
      hora: "$_id",
      pm25_promedio: { $round: [{ $divide: ["$suma", "$n"] }, 2] }
  } },
  { $sort: { hora: 1 } }
]);
```

**(b) Sensores que generaron alertas en la última semana.** Filtra por `tiene_alerta`, que ya viene calculado, así que usa el índice parcial y no revisa las lecturas una por una.

```javascript
use('calidad_aire');

db.getCollection('lecturas_bucket').aggregate([
  { $match: {
      tiene_alerta: true,
      inicio: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
  } },
  { $group: {
      _id: "$sensor_id",
      localidad: { $first: "$localidad" },
      alertas: { $sum: "$n_alertas" }
  } },
  { $sort: { alertas: -1 } }
]);
```

## Aprendizajes

- El patrón Bucket reduce el número de documentos de una serie de tiempo sin perder el detalle, y un bucket del tamaño de la pregunta que se hace (aquí, una hora) evita leer de más.
- Guardar suma y conteo en lugar de solo el promedio permite combinar buckets y sensores con un promedio exacto.
- Un índice parcial sobre un campo calculado (`tiene_alerta`) mantiene el índice pequeño y las escrituras baratas.
- Schema Versioning permite que el esquema evolucione sin migrar el histórico.

## Scripts

- [Modelo de Hackolade (.hck.json)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_mflix_Bautista_Lopez/MongoDB%20model%20CalidadAire_Bogota.hck.json)
- [Taller completo (consultas y PDF)](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/nosql/taller_mflix_Bautista_Lopez)
