---
title: Modelado con patrones de diseño - Plataforma de domicilios
excerpt: Modelo documental para una plataforma tipo Rappi con los patrones Extended Reference, Subset, Computed y Attribute.
publishDate: '2026-11-26'
order: 3
tags: [MongoDB, modelado, patrones de diseño, Hackolade]
---

## Contexto

Caso 1 de la Parte D del taller de MongoDB, realizado en pareja. Se modela una plataforma de domicilios con restaurantes, menús, clientes, repartidores y pedidos, con estas condiciones:

- Un pedido debe conservar el precio y el nombre del plato al momento de la compra, aunque el restaurante cambie el menú después.
- La pantalla del restaurante muestra su calificación promedio y las 10 reseñas más recientes, y algunos restaurantes tienen más de 50.000 reseñas.
- Los productos tienen atributos variables: tamaño, adiciones, nivel de picante y apto vegano.

Preguntas de negocio: (a) pedidos de un cliente en el último mes con el total pagado y (b) top 5 de restaurantes mejor calificados de una ciudad.

## Objetivos

- Decidir qué datos se embeben y cuáles se referencian.
- Aplicar los patrones Extended Reference, Subset, Computed y Attribute, y justificar cada uno.
- Proponer los índices que responden las dos preguntas de negocio.
- Escribir las consultas MQL correspondientes.

## Modelo

El modelo tiene seis colecciones: `restaurantes`, `menus`, `clientes`, `repartidores`, `pedidos` y `resenas`.

![Diagrama del modelo plataforma_domicilios con sus seis colecciones y las relaciones entre ellas](../../../assets/images/mongodb/diagrama-domicilios.png)

*Diagrama dibujado a partir del archivo `.hck.json` del modelo de Hackolade: muestra las mismas colecciones, campos, tipos, índices y relaciones.*

### Qué se embebe y qué se referencia

Se embebieron las direcciones en `clientes`, los platos en `menus` y los ítems en `pedidos`, porque son pocos, tienen un tamaño acotado y siempre se consultan junto al documento principal. Las seis colecciones se conectan entre sí con ids, porque cada una crece o cambia de forma independiente.

Si todo estuviera embebido, el documento del restaurante crecería hasta acercarse al límite de 16 MB, los datos del cliente quedarían duplicados en cada pedido y corregir uno obligaría a actualizar muchos documentos. Si todo fuera referencia, no habría duplicación, pero casi cada pantalla necesitaría un `$lookup` y las consultas serían más lentas.

## Patrones aplicados

### Extended Reference

En cada ítem del pedido se guarda, junto al id del plato, su nombre y su precio en el momento de la compra. También se copia el nombre del restaurante en el pedido, la dirección de entrega y el nombre y apellido del cliente en cada reseña. Así el pedido queda como una foto de lo que realmente se compró aunque el restaurante cambie el menú o el cliente cambie su dirección, y se puede mostrar sin `$lookup`.

Esto implica una pequeña duplicación aceptada, y por eso solo se copian los campos necesarios. Sin el patrón, el pedido solo tendría el id del plato, mostraría el precio nuevo en pedidos viejos (un dato incorrecto) y cada pantalla tendría que unir varias colecciones.

### Subset

En cada restaurante se guardan solo las 10 reseñas más recientes dentro de `resenasRecientes`, y todas las demás quedan en la colección `resenas`. La pantalla del restaurante se arma con una sola lectura. Si se embebieran todas, un restaurante con más de 50.000 reseñas tendría un documento enorme que se cargaría completo cada vez que alguien abre la pantalla, y cada reseña nueva obligaría a reescribirlo. Si no hubiera ninguna embebida, habría que hacer una consulta extra y ordenada a `resenas` cada vez.

### Computed

El campo `calificacion` guarda el promedio, el total de reseñas y la suma de puntajes, y se actualiza con `$inc` cada vez que llega una reseña nueva. Lo mismo ocurre con el `total` del pedido, que se guarda ya sumado. La calificación se lee muchísimas más veces de las que se escribe, así que conviene calcularla al escribir.

Sin el patrón, cada vez que se muestre un restaurante o un ranking habría que recorrer todas sus reseñas con `$avg`, y no se podría crear un índice sobre la calificación porque el valor no estaría guardado en ningún campo. El costo en tamaño es mínimo: tres números por restaurante.

### Attribute

Los platos tienen atributos distintos, así que se guardan dentro de cada plato como un arreglo de pares `clave` y `valor`. Un solo índice sobre la clave y el valor permite buscar por cualquier atributo. Sin el patrón, cada plato tendría campos propios, habría muchos campos vacíos o diferentes entre documentos y haría falta un índice por cada atributo, además de otro más cada vez que se agregue uno nuevo.

## Índices propuestos

| Colección | Índice | Por qué se pone |
| --- | --- | --- |
| `pedidos` | `{ clienteId: 1, fecha: -1 }` | Responde la pregunta (a). Primero va `clienteId` porque se busca un cliente exacto; después `fecha` en descendente, así los pedidos del último mes salen ordenados sin un orden aparte. Sin él habría que revisar los pedidos de todos los clientes. |
| `restaurantes` | `{ ciudad: 1, "calificacion.promedio": -1 }` | Responde la pregunta (b). Primero la ciudad (igualdad) y luego el promedio en descendente (el orden): el top 5 son los cinco primeros del índice. |
| `resenas` | `{ restauranteId: 1, fecha: -1 }` | Trae las reseñas más recientes de un restaurante para llenar `resenasRecientes`. |

## Consultas MQL

**(a) Pedidos de un cliente en el último mes con el total pagado.** El total ya viene calculado en cada pedido.

```javascript
use('plataforma_domicilios');

db.getCollection('pedidos').find(
  { clienteId: ObjectId("665f1c2e8a1b2c3d4e5f6d01"),
    fecha: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
  { _id: 1, fecha: 1, restauranteNombre: 1, total: 1 }
).sort({ fecha: -1 });
```

**(b) Top 5 de restaurantes mejor calificados de una ciudad.** Usa el promedio ya guardado, sin recorrer las reseñas.

```javascript
use('plataforma_domicilios');

db.getCollection('restaurantes').find(
  { ciudad: "Bogotá" },
  { _id: 0, nombre: 1, "calificacion.promedio": 1, "calificacion.totalResenas": 1 }
).sort({ "calificacion.promedio": -1 }).limit(5);
```

## Aprendizajes

- La decisión de embeber o referenciar se toma según cómo se leen los datos: lo que siempre se consulta junto se embebe, y lo que crece sin control se referencia.
- Extended Reference y Computed intercambian un poco de duplicación y de trabajo al escribir por lecturas mucho más rápidas.
- Subset evita cargar miles de reseñas para mostrar diez.
- Un índice compuesto puede responder una pregunta de negocio completa cuando sus campos siguen el orden igualdad, orden, rango.

## Scripts

- [Modelo de Hackolade (.hck.json)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/nosql/taller_mflix_Bautista_Lopez/plataforma_domicilios_corregido.hck.json)
- [Taller completo (consultas y PDF)](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/nosql/taller_mflix_Bautista_Lopez)
