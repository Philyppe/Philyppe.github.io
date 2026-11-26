---
title: Taller PL/SQL - Grupo 2
excerpt: Seis partes sobre un sistema de inventario y ventas - procedimientos, funciones, cursores, excepciones, disparadores y un paquete integrador.
publishDate: '2026-10-06'
order: 1
tags: [Oracle, PL/SQL]
---

## Contexto

Taller de la asignatura Bases de Datos 2 (Universidad El Bosque), entregado el 6 de octubre de 2026 y desarrollado en grupo por **Erik Bautista, Felipe López y Mariana Durán**. Trabaja sobre un esquema de inventario y ventas con productos, categorías, clientes, pedidos, detalle de pedido, existencias por bodega y movimientos de inventario. Vale 50 puntos y se evalúa por corrección técnica, justificación de las decisiones y análisis operacional (concurrencia, volumen y error).

## Objetivos

- Programar la lógica de negocio dentro de la base de datos con objetos PL/SQL.
- Justificar cada decisión de diseño, no solo hacer que el código funcione.
- Anticipar cómo se comporta cada objeto con concurrencia, mucho volumen y errores.

## Desarrollo por partes

### Parte 1 - Procedimientos almacenados

- `SP_REGISTRAR_PRODUCTO`: valida precio mayor que costo y categoría existente antes de consumir la secuencia, y traduce el código duplicado a un error propio.
- `SP_AJUSTAR_STOCK`: ajusta la existencia como un conteo físico, bloqueando la fila y sin `COMMIT` interno.
- `SP_CREAR_PEDIDO`: crea un pedido con sus reglas de negocio, cada rechazo con un error y un mensaje distintos.

### Parte 2 - Funciones

- `FN_STOCK_DISPONIBLE`, `FN_CUPO_DISPONIBLE` y `FN_CALCULAR_DESCUENTO`, esta última devolviendo el valor del descuento y no el porcentaje.
- Una consulta que usa la función de stock y ordena de mayor a menor, con la explicación de por qué una función propia puede invocarse desde SQL y qué restricciones tiene.

### Parte 3 - Cursores

- Cursor explícito (`OPEN`, `FETCH`, `CLOSE`) para un reporte de productos con poco stock.
- Cursor parametrizado con cliente y rango de fechas, que reporta 0 en vez de descartar los clientes sin pedidos.
- Cursor `FOR UPDATE` para ajustar precios bloqueando las filas que se leen.
- `SP_LISTAR_MOVIMIENTOS`, que devuelve un `SYS_REFCURSOR` con los movimientos de un producto, y un bloque que lo consume y lo cierra.

### Parte 4 - Manejo de excepciones

- `FN_PRECIO_PRODUCTO`: maneja `NO_DATA_FOUND` y `TOO_MANY_ROWS` con retornos -1 y -2.
- `SP_VALIDAR_DESPACHO`: lanza `RAISE_APPLICATION_ERROR` para que quien llama sepa que el despacho no procede, en lugar de solo imprimir.
- `SP_ANULAR_PEDIDO`: bloquea el pedido con `FOR UPDATE` y distingue los errores por código.
- `SP_REGISTRAR_ERROR`: registra errores en una **transacción autónoma**, de modo que el log sobrevive aunque la transacción principal se revierta.

### Parte 5 - Disparadores

- `TRG_CLIENTE_BI`: antes de insertar, asigna el id desde la secuencia, normaliza el nombre y fija el estado activo.
- `TRG_PRODUCTO_AU_PRECIO`: audita los cambios de precio, solo cuando el precio realmente cambia.
- `TRG_PRODUCTO_BIU_MARGEN`: valida el margen mínimo de la categoría.
- `TRG_DETALLE_AI_STOCK`: descuenta el stock y registra la salida al insertar una línea de pedido.
- `TRG_DETALLE_TOTAL`: recalcula el total del pedido. El primer intento, con un *trigger* de fila, falló con **ORA-04091 (tabla mutante)**; la versión final usa un *compound trigger*.
- `TRG_V_STOCK_IO`: un disparador `INSTEAD OF` que permite actualizar una vista que, directamente, no admite el `UPDATE`.

### Parte 6 - Caso integrador

- Paquete `PKG_VENTAS` con `SP_FACTURAR_PEDIDO`: valida que el pedido esté en BORRADOR, recorre las líneas con un cursor, calcula el descuento y el cupo, pasa el pedido a CONFIRMADO, actualiza el saldo del cliente, usa `SAVEPOINT` para revertir parcialmente ante fallos, registra el error y devuelve el total y el descuento por parámetros `OUT`.
- `TRG_TEST_FALLA_SALDO` sirve para forzar un fallo y comprobar que el `SAVEPOINT` funciona.

## Aprendizajes

- Las validaciones van antes de modificar datos, para no gastar secuencias ni disparar *triggers* innecesariamente.
- La unicidad se garantiza con una restricción, no con un `SELECT` previo, porque otra sesión puede insertar entre la consulta y el `INSERT`.
- Verificar y descontar en una sola sentencia evita que dos sesiones vendan la misma unidad.
- Un *trigger* de fila no puede leer la tabla que está modificando (ORA-04091); un *compound trigger* resuelve el problema acumulando en memoria y consultando en `AFTER STATEMENT`.
- Un error propio con `RAISE_APPLICATION_ERROR` es más útil para quien llama que una excepción sin número.
- Una transacción autónoma permite registrar errores sin depender del `ROLLBACK` de la transacción principal.

## Script

- [TALLER_PLSQL_GRUPO_2.sql](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/plsql/TALLER_PLSQL_GRUPO_2.sql). Incluye la justificación de cada objeto. El taller se ejecuta después del esquema de inventario que entregó el docente (`01_esquema_inventario.sql`).
