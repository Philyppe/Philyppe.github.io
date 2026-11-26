---
title: SistemaHorario - gestión de horarios académicos
excerpt: Sistema que genera y administra horarios universitarios, con MySQL como base relacional y MongoDB para el historial.
publishDate: '2026-11-25'
order: 1
tags: [MySQL, MongoDB, proyecto final]
---

## Contexto

Proyecto final de Bases de Datos 2 (Universidad El Bosque), desarrollado con **Erik Bautista**. **SistemaHorario** es un sistema web que genera y administra los horarios académicos de una universidad. Reúne en una base de datos la estructura académica (facultades, carreras, planes de estudio y cursos), la infraestructura (bloques y aulas), las personas (administradores, docentes y estudiantes) y la oferta de cada periodo (grupos, inscripciones y secciones de horario).

Un algoritmo genético propone el horario sin choques de aula, docente ni grupo. Los procedimientos almacenados controlan las inscripciones con transacciones. MongoDB conserva el historial que el modelo relacional descarta.

## El problema

Armar el horario de una facultad es un problema de asignación con muchas restricciones cruzadas: cada grupo necesita un docente, un aula del tipo adecuado y una franja en la que el docente esté disponible, y ninguno de los tres puede estar en dos lugares a la vez. A mano el trabajo es lento y los choques se descubren cuando el periodo ya empezó. A esto se suma el control de cupos: dos estudiantes que se inscriben al mismo tiempo en el último cupo pueden sobrepasar el límite si la validación no es atómica.

## Objetivos

- Modelar el dominio en una base relacional normalizada.
- Llevar las reglas de negocio críticas a la base de datos, con transacciones y *triggers*.
- Usar una base documental para lo que el modelo relacional no conserva.
- Documentar el diseño, las decisiones y la implementación.

## Qué se construyó

**Base relacional (MySQL 8.4)**
- Esquema con 18 tablas, entre ellas `persona`, `docente`, `estudiante`, `curso`, `aula`, `grupo`, `grupo_estudiante` y `seccion`.
- Lógica de negocio en la base de datos: funciones `fn_cupos_disponibles` y `fn_creditos_inscritos`, procedimientos `sp_inscribir_estudiante` y `sp_retirar_estudiante`, y *triggers* sobre `grupo_estudiante`.
- Tabla de auditoría que llenan los *triggers*, y errores propios con códigos 30001 a 30005 (grupo inexistente, estudiante inexistente, ya inscrito, regla de negocio y no inscrito).
- Datos de prueba, pruebas de la base de datos y vistas de reportes como `v_cupos_grupo` y `v_horario_secciones`.

**Base documental (MongoDB)**
- Base `horarios_nosql` con tres colecciones: `historial_generaciones`, `bitacora_eventos` y `notificaciones`.
- Colecciones con validación `$jsonSchema`, índices, operaciones CRUD y agregaciones, por ejemplo eventos por tipo y resultado.

**Infraestructura**
- Dos máquinas virtuales con Ubuntu Server 24.04 LTS, una para MySQL y otra para MongoDB, y un equipo anfitrión con el *front* en Jakarta Faces y un servicio REST en Spring Boot con Java 21.

## Documentación entregada

Propuesta, supuestos, diccionario de datos, modelo entidad-relación y relacional, análisis comparativo de RDBMS y MongoDB, análisis de sistemas operativos (Ubuntu frente a RHEL), implementación en MySQL, modelo e implementación en MongoDB, implementación en máquinas virtuales, reportes SQL, cronograma y EDT, gestión del proyecto e informe ejecutivo.

## Aprendizajes

- Validar un cupo dentro de una transacción, y no en la aplicación, evita que dos inscripciones simultáneas sobrepasen el límite.
- Los *triggers* de auditoría dejan rastro de cada inscripción y retiro sin depender de la aplicación.
- Cada motor tiene su lugar: lo relacional para los datos con reglas e integridad, y lo documental para historiales y bitácoras con forma variable.
- Escribir los supuestos y su impacto ayuda a saber qué pasa si una condición deja de cumplirse.

## Scripts y documentos

- [Scripts de MySQL](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/proyecto/sql_mysql)
- [Scripts de MongoDB](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/proyecto/nosql_mongodb)
- [Documentación completa](https://github.com/Philyppe/Philyppe.github.io/tree/main/scripts/proyecto/documentacion)
- [Repositorio del proyecto](https://github.com/ShadowStriker159/SistemaGestionHorarios)
