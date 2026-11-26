---
title: Histogramas en Oracle
excerpt: Exposición y laboratorio sobre los cuatro tipos de histograma, cómo los crea Oracle y cómo cambian las estimaciones del optimizador.
publishDate: '2026-11-26'
order: 3
tags: [Oracle, histogramas, estadísticas, optimización]
---

## Contexto

Exposición y laboratorio preparados por Felipe López sobre el capítulo 11, "Histograms", de la guía *Oracle Database SQL Tuning Guide 19c*. Complementa la optimización de consultas: el optimizador elige sus planes a partir de estimaciones de cardinalidad, y un histograma le dice cómo se reparten **realmente** los valores de una columna.

## Objetivos

- Explicar qué es un histograma y por qué mejora el plan de ejecución.
- Entender cuándo crea Oracle un histograma y cómo decide de qué tipo.
- Reconocer los cuatro tipos en las vistas del diccionario de datos y leer sus *endpoints*.

## Fundamentos

Sin histograma, el optimizador reparte las filas de forma pareja entre los valores distintos de la columna. Con histograma conoce el sesgo real de los datos.

El ejemplo de la exposición usa 300.000 pedidos distribuidos en tres estados: California 95 %, Oregón 4 % y Nevada 1 %.

| Situación | Estimación para Oregón | Plan |
| --- | --- | --- |
| Sin histograma | 300.000 / 3 = 100.000 filas | *Full table scan* |
| Con histograma | cerca del 4 % real | *Index scan* |

![Diapositiva: ejemplo de 300.000 pedidos por estado, con y sin histograma](../../../assets/images/histogramas/que-es-un-histograma.png)

Una estimación mejor cambia varias decisiones del plan: la cardinalidad de cada paso, la forma de acceder a los datos (índice o recorrido completo, tanto en igualdad como en rangos), el método y el orden de los JOIN (por ejemplo, *nested loops* o *hash join*) y los recursos que reserva Oracle, como memoria PGA y procesos paralelos.

## ¿Cuándo crea Oracle un histograma?

Con `METHOD_OPT => 'SIZE AUTO'`, que es el valor por defecto, el proceso tiene cuatro pasos:

1. Se ejecuta `DBMS_STATS.GATHER_TABLE_STATS`.
2. Un usuario ejecuta una consulta que filtra por una columna.
3. Oracle registra ese uso del predicado en `SYS.COL_USAGE$`.
4. En el siguiente `GATHER`, `DBMS_STATS` revisa `COL_USAGE$` y crea histogramas donde hacen falta.

![Diapositiva: los cuatro pasos de la creación automática de histogramas](../../../assets/images/histogramas/creacion-automatica.png)

Si nunca se consulta la tabla, Oracle no crea histogramas aunque se recopilen estadísticas.

## ¿Cómo elige el tipo?

La decisión depende de tres datos: **NDV** (valores distintos de la columna), **n** (número de *buckets* pedidos, 254 por defecto) y **p**, un umbral que se calcula como (1 − 1/n) × 100 y vale 99,6 cuando n = 254.

![Diagrama del árbol de decisión: Frequency, Top-Frequency, Height-Balanced o Hybrid según NDV, estimate_percent y el porcentaje de filas de los valores más frecuentes](../../../assets/images/histogramas/arbol-decision.svg)

| Tipo | Condición | Característica clave |
| --- | --- | --- |
| Frequency | NDV ≤ n | Un *bucket* por valor |
| Top-Frequency | NDV > n, `AUTO_SAMPLE_SIZE` y los n valores más frecuentes cubren al menos p % de las filas | Descarta los valores poco significativos |
| Height-Balanced (heredado) | NDV > n y `estimate_percent` distinto de `AUTO_SAMPLE_SIZE` | *Buckets* con cantidad parecida de filas |
| Hybrid | NDV > n, `AUTO_SAMPLE_SIZE` y los n valores más frecuentes cubren menos de p % | Guarda el *endpoint repeat count* |

![Diapositiva: comparación lado a lado de los cuatro tipos de histograma](../../../assets/images/histogramas/resumen-cuatro-tipos.png)

## Laboratorio

El script `laboratorio_histogramas.sql` se ejecuta tal cual, sin modificarlo, y compara cada resultado con las diapositivas. Trabaja con dos tablas pequeñas:

- `LAB_COUNTRIES`: 23 filas y 8 valores distintos, con frecuencias muy desparejas (el valor 52799 aparece 9 veces).
- `LAB_PRODUCTS`: 72 filas y 22 valores distintos.

| Parte | Qué hace |
| --- | --- |
| 0 | Prepara las tablas y muestra la distribución real. |
| 1 | Recopila estadísticas sin que la columna se haya usado en un predicado: el histograma queda en `NONE`. |
| 2 | Reproduce la creación automática: primer `GATHER`, consulta con `WHERE country_subregion_id = 52799` y segundo `GATHER`. |
| 3 | Frequency con `SIZE 254`; se obtiene la frecuencia de cada valor restando *endpoints* consecutivos con `LAG`. |
| 4 | Top-Frequency con `SIZE 7` y `AUTO_SAMPLE_SIZE`; se identifica qué valor queda excluido. |
| 5 | Height-Balanced con `SIZE 7` y `estimate_percent => 100`, que fuerza el camino heredado. |
| 6 | Hybrid sobre `LAB_PRODUCTS` con `SIZE 10`, leyendo `endpoint_repeat_count`. |
| 7 | Resumen del tipo de histograma obtenido en cada escenario. |

Todo se verifica en `USER_TAB_COL_STATISTICS` (columna `HISTOGRAM`) y en `USER_HISTOGRAMS`.

## Resultados

### Frequency

Los *endpoints* son 1, 6, 8, 9, 10, 12, 14 y 23. El *endpoint number* es la frecuencia acumulada, y la diferencia entre dos consecutivos es la frecuencia del valor. Por eso se ve que 52799 aparece 9 veces y es el valor más común de la columna.

![Diapositiva: histograma Frequency sobre LAB_COUNTRIES con sus endpoints](../../../assets/images/histogramas/frequency.png)

### Top-Frequency

Quedan 7 *buckets* (1, 6, 8, 9, 11, 13 y 22). El valor 52795, que solo tiene 1 fila, desaparece porque no es estadísticamente relevante frente al resto.

![Diapositiva: histograma Top-Frequency con 7 buckets; el valor 52795 queda excluido](../../../assets/images/histogramas/top-frequency.png)

### Height-Balanced

De los 7 *buckets* pedidos quedan 5 tras la compresión. Aquí el *endpoint number* es solo el número del *bucket*, no una frecuencia acumulada, y por eso se pierde información frente a Hybrid.

![Diapositiva: histograma Height-Balanced, 7 buckets solicitados y 5 tras la compresión](../../../assets/images/histogramas/height-balanced.png)

### Hybrid

Con 10 *buckets* y 22 valores distintos, el *bucket* con *endpoint* 13 (valor 2014) tiene *repeat count* 8, así que el optimizador sabe con exactitud que ese valor aparece 8 veces.

![Diapositiva: histograma Hybrid sobre LAB_PRODUCTS con endpoint repeat count](../../../assets/images/histogramas/hybrid.png)

## Aprendizajes

- Los histogramas corrigen la suposición de distribución uniforme del optimizador.
- Oracle elige el tipo solo según NDV, n y p; casi nunca hace falta forzarlo.
- Frequency y Top-Frequency dan la mejor precisión cuando pocos valores concentran las filas.
- El *endpoint repeat count* es lo que permite a Hybrid estimar bien los valores "casi populares" que Height-Balanced subestimaba, y por eso es su reemplazo natural.
- Para que `SIZE AUTO` cree un histograma, la columna tiene que haberse usado antes en un predicado.
- Un `estimate_percent` explícito fuerza Height-Balanced, mientras que con `AUTO_SAMPLE_SIZE` Oracle calcula Frequency desde una lectura completa de la tabla.

## Archivos

- [laboratorio_histogramas.sql](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/sql-avanzado/laboratorio_histogramas.sql)
- [Exposición completa (PDF)](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/sql-avanzado/histogramas_exposicion.pdf)

Fuente: Oracle Corporation, *Oracle Database SQL Tuning Guide 19c*, capítulo 11 "Histograms".

Relacionado: [Optimización de consultas e índices en Oracle](/evidencias/sql/optimizacion-indices/).
