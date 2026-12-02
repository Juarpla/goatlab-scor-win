---
title: "Cómo comparar estadísticas de fútbol por 90 minutos"
description: "Normalizar por tiempo permite comparar ritmos de producción. Cómo leer los minutos, distinguir roles y evitar rankings engañosos."
category: "El juego y sus números"
date: 2026-12-01
order: 24
glossary:
  term: "por 90 minutos"
  definition: "Tasa que expresa cuántas acciones corresponderían a 90 minutos al ritmo observado."
highlights:
  - term: "minutos jugados"
    definition: "Denominador de la tasa. Cuenta el tiempo observado bajo la misma convención para los jugadores que comparas."
  - term: "2,1 tiros por 90 minutos"
    definition: "Tasa del jugador B si pasa de 20 a 21 tiros y conserva sus 900 minutos en el ejemplo."
  - term: "5,625 tiros por 90 minutos"
    definition: "Media simple de dos tasas parciales, una de nueve y otra de 2,25. Ponderar por tiempo produce tres tiros por 90."
sources:
  - name: "StatsBomb · Ajuste por cada 90 minutos"
    url: "https://blogarchive.statsbomb.com/es/articulos/futbol/ajuste-por-cada-90-minutos/"
  - name: "StatsBomb · Comparación de suplentes y titulares"
    url: "https://blogarchive.statsbomb.com/articles/soccer/smart-use-of-substitutes-can-make-a-difference/"
---

Comparar jugadores por estadísticas totales suele engañar, ya que ignora el tiempo jugado. Un delantero con tres goles en dos partidos no es comparable con otro que anotó dos en ocho encuentros completos. La clave reside en normalizar los datos **por 90 minutos**, la duración reglamentaria de un partido de fútbol sin prórroga ni penales.

Esta guía desglosa la fórmula de StatsBomb para convertir totales absolutos en tasas consistentes. Aprenderás a calcular el rendimiento relativo, identificar sesgos por minutaje desigual y evitar errores aritméticos comunes. Al final, podrás comparar estadísticas de forma justa entre titulares y suplentes, siempre aplicando una metodología uniforme y transparente.

## La fórmula base

Para normalizar cualquier estadística de fútbol, divide el total acumulado por el número de **minutos jugados** y multiplica el resultado por noventa. Esta operación convierte cifras brutas en una tasa por noventa minutos, eliminando la variable del tiempo. Por ejemplo, si un jugador suma seis tiros en ciento ochenta minutos, el cálculo directo es 6 dividido entre 180, es decir, 0,0333 remates por minuto.

Multiplica la fracción exacta 6/180 por 90 para obtener **3 tiros por 90 minutos**. El resultado proyecta a 90 minutos el ritmo que se observó en esa muestra. La fórmula es universal para asistencias, tiros o duelos, pero exige que el denominador sea el minutaje real, no el número de partidos ni la participación teórica.

Evita usar promedios simples si el minutaje varía. Un jugador que jugó noventa y otro que jugó quince no tienen el mismo peso en la media. La normalización por noventa minutos garantiza que la tasa refleje intensidades comparables. Si el dato es por partido, primero convierte el total a minutos totales acumulados y aplica la división antes de multiplicar por noventa.

## Ejemplo práctico de comparación

Consideremos dos delanteros: el Jugador A registró seis tiros en ciento ochenta minutos, mientras el Jugador B sumó veinte en novecientos. Al aplicar la fórmula, A produce tres tiros por noventa minutos. B, en cambio, genera dos por noventa minutos (veinte dividido por novecientos, multiplicado por noventa). La diferencia numérica es clara: A remató a un ritmo mayor, aunque B haya disparado más en términos absolutos.

Si A anota un tiro adicional manteniendo sus ciento ochenta minutos, su nueva tasa sube a tres punto cinco por noventa. El incremento es de cero punto cinco unidades. Si B logra un tiro extra en sus novecientos minutos, su tasa solo mejora a **2,1 tiros por 90 minutos**. El salto es apenas de cero punto uno. Esto demuestra que los jugadores con menos minutaje tienen tasas más volátiles ante variaciones pequeñas.

El sesgo de suplentes es crucial aquí. Un jugador que juega quince minutos y anota un gol parece devastador si promedias por partido. Pero al normalizar por noventa, esa tasa puede ser desproporcionada si no se pondera el volumen. El ejemplo anterior valida que B necesita volúmenes altos para estabilizar su tasa. A, con menos minutos, experimenta cambios más bruscos en su rendimiento por noventa.

<div class="table-wrap"><table><caption>Ejemplo hipotético · Remates y tiempo de juego</caption><thead><tr><th scope="col">Jugador</th><th scope="col">Remates</th><th scope="col">Minutos</th><th scope="col">Remates por 90</th></tr></thead><tbody><tr><td>A</td><td>6</td><td>180</td><td>3,0</td></tr><tr><td>B</td><td>20</td><td>900</td><td>2,0</td></tr></tbody></table></div>

## Sesgo por minutaje

Los suplentes distorsionan las comparaciones si no se ponderan sus minutos reales. Un jugador que entra a falta de ocho minutos tiene ocho minutos reglamentarios, más el añadido si el proveedor lo incluye. Calcular su tasa por noventa implica un ajuste matemático que debe hacerse explícito. Si usas el total de minutos de la temporada, divide por la suma de todos los minutos jugados y multiplica por noventa para obtener la tasa global.

No promedies tasas parciales de partidos individuales. Si un jugador tuvo una media de tres por noventa en la primera mitad y cinco por noventa en la segunda, el promedio simple sería cuatro. Pero si los minutos no son iguales, esa media está sesgada. Debes calcular el total de goles y el total de minutos de todo el periodo para luego aplicar la fórmula única. La consistencia metodológica es la base de la validez.

Un error común es tratar la media de los promedios como si fuera el promedio de los totales. Son operaciones distintas con resultados diferentes. El primero pondera por partido, el segundo por tiempo. Para comparar rendimiento de temporada, usa siempre el método de totales. Esto evita que un partido corto con alta intensidad altere indebidamente la media de temporada. La transparencia en el cálculo protege contra interpretaciones erróneas.

## Errores de agregación

Analizamos un caso límite: un jugador marca un gol en diez minutos y dos goles en ochenta minutos. Sus tasas parciales son nueve por noventa en el primer tramo y dos punto dos cinco en el segundo. Si promedias ambas tasas, obtienes **5,625 tiros por 90 minutos**, un dato ficticio que no representa su rendimiento real. El cálculo correcto suma los tres goles y divide por los noventa minutos totales, resultando en tres por noventa. La media simple de tasas infla la cifra.

La razón es que la primera tasa tiene menos peso por volumen. El tramo de diez minutos influye desproporcionadamente en la media simple porque cada tramo pesa lo mismo en la media simple, aunque uno tenga ocho veces más minutos. Al agregar totales y minutos antes de normalizar, respetas la proporción real del tiempo. Este error es frecuente en resúmenes de prensa que citan medias de partidos sin considerar el minutaje desigual de cada encuentro.

Siempre verifica tus operaciones sumando los numeradores y los denominadores por separado. No mezcles tasas ya calculadas con nuevos datos parciales. La fórmula debe aplicarse al conjunto global de datos. Un jugador con tres goles en cien minutos y dos en cincuenta tiene cinco goles en ciento cincuenta minutos. La tasa es tres por noventa. Las tasas parciales son 2,7 y 3,6. Promediarlas sin ponderar daría 3,15 en vez de 3,0. La agregación previa evita estos sesgos.

## Contexto y prórroga

La variable titular o suplente afecta la interpretación, pero no la fórmula. Un titular suele jugar noventa minutos, mientras un suplente puede ver poco campo. La tasa por noventa minutos homogeneiza este efecto. Sin embargo, debes indicar si el cálculo asume partidos completos o incluye solo minutos reales. Si un jugador solo juega cuarenta minutos por lesión, su tasa por noventa es teórica, no observada directa. La etiqueta metodológica es vital.

Las competiciones requieren consistencia. No compares una liga con otra si las reglas de prórroga difieren. Si decides incluir una prórroga, sus minutos y eventos se suman al total observado. El multiplicador continúa siendo 90. Si solo cuentas los noventa reglamentarios, descarta la prórroga. Define al inicio de tu análisis qué se incluye. Mezclar tiempos de juego con y sin prórroga sin aclararlo invalida la comparación. La definición debe ser estricta y repetible.

La competición consistente garantiza que las condiciones de juego sean similares. Comparar un partido de Champions League con uno de liga inferior exige contextualizar la intensidad. Pero para el cálculo matemático, solo importa el minutaje y el total de eventos. La decisión práctica es elegir una definición de noventa minutos que se aplique a todos los jugadores. Si usas el tiempo reglamentario, ignora siempre la prórroga. Esa decisión cierra el marco de análisis.
