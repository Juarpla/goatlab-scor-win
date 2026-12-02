---
title: "Cómo comprobar si las probabilidades de fútbol están calibradas"
description: "Cuando un modelo dice 60%, ¿ocurre el evento cerca de seis veces de cada diez? Cómo construir e interpretar una tabla de calibración."
category: "El juego y sus números"
date: 2026-12-01
order: 21
glossary:
  term: "calibración"
  definition: "Relación entre probabilidades anunciadas y frecuencias observadas en pronósticos comparables."
highlights:
  - term: "frecuencia observada"
    definition: "Victorias reales divididas entre los partidos del grupo. Se compara con lo que anunció el modelo para ese mismo grupo."
  - term: "puntos porcentuales"
    definition: "Unidad para la resta entre dos porcentajes. En la fila del 60%, observar 48% supone una brecha de doce puntos."
  - term: "25 partidos"
    definition: "Es el grupo más pequeño del ejemplo. Que observe exactamente 80% aporta evidencia limitada sobre el ajuste futuro."
sources:
  - name: "Gneiting, Balabdaoui y Raftery · Calibration and sharpness"
    url: "https://academic.oup.com/jrsssb/article/69/2/243/7109375"
  - name: "Brier · Verificación de pronósticos probabilísticos"
    url: "https://doi.org/10.1175/1520-0493(1950)078%3C0001:VOFEIT%3E2.0.CO;2"
---

Evaluar la calidad de las probabilidades de fútbol exige ir más allá de la precisión inmediata de un partido. La métrica central es la **calibración**, que mide si la **frecuencia observada** de eventos coincide con la probabilidad anunciada por el modelo. Si un sistema predice victoria local con un 30% de probabilidad, en el largo plazo debe ocurrir aproximadamente en 3 de cada 10 casos similares.

Esta guía explica cómo construir una **tabla de confiabilidad** para auditar ese ajuste. Analizaremos tres niveles de probabilidad exacta (30%, 60% y 80%) con volúmenes de datos concretos. Aprenderemos a calcular la diferencia entre lo observado y lo pronosticado, identificando qué filas presentan mayor incertidumbre y distinguimos la calibración de otras métricas como la resolución.

## Construcción de la tabla de confiabilidad

Para auditar la calibración, agrupamos los partidos según la probabilidad exacta asignada por el modelo a la victoria local. En nuestro ejercicio práctico, seleccionamos tres niveles discretos: 30%, 60% y 80%. Esta segmentación permite evaluar si el modelo mantiene su coherencia estadística en distintas zonas de la distribución probabilística, desde escenarios favorables al visitante hasta dominios absolutos del equipo de casa.

El primer paso es guardar el resultado y la probabilidad anunciada antes del inicio de cada partido. No basta con saber cuántas veces acertó el modelo, sino cuánto tiempo mantuvo cada nivel de confianza. Necesitamos registrar la cantidad de observaciones, denotada como *n*, para cada probabilidad exacta. Esta base numérica define la estabilidad de cada fila de la tabla de confiabilidad.

Asumimos que en el nivel del 30% de probabilidad de victoria local, el modelo emitió 100 pronósticos. En el nivel intermedio del 60%, realizó 100 pronósticos. Finalmente, en el nivel alto del 80%, realizó 25 pronósticos. Estos tamaños pertenecen al ejemplo ficticio y permiten comparar grupos con distinta cantidad de observaciones. La diferencia de tamaño entre la última fila y las anteriores es clave para el análisis posterior de incertidumbre.

## Cálculo de frecuencias y diferencias

Un lector debe poder reproducir los cálculos básicos para verificar la calibración. Tomemos el nivel del 30%. Cada uno de los 100 partidos del grupo recibió una probabilidad de victoria local del 30%. En nuestra muestra, **31** de esos 100 partidos terminaron con victoria del local. Calculamos la frecuencia observada dividiendo los éxitos por el total: 31 dividido 100 es 31%. La diferencia es la observada menos la pronosticada: 31% menos 30% igual a **+1** punto porcentual. El modelo estuvo ligeramente conservador.

Ahora aplicamos la lógica al nivel del 60%. A cada uno de los 100 partidos de esa fila le correspondía una probabilidad de victoria local del 60%. En nuestra muestra, **48** de esos 100 partidos terminaron con victoria del local. La frecuencia observada es 48 dividido 100, o 48%. La diferencia es 48% menos 60%, lo que resulta en **-12** **puntos porcentuales**. Aquí el modelo sobreestimó la probabilidad de victoria local en relación con la realidad observada en este bloque.

Finalizamos con el nivel del 80%. Aquí el modelo asignó 80% de probabilidad de victoria local a cada uno de los **25 partidos**. En nuestra muestra, **20** de esos 25 partidos terminaron con victoria del local. La frecuencia observada es 20 dividido 25. Para facilitar la comparación, convertimos esto en porcentajes: 20 entre 25 es igual a 0,80, que es **80%**. La diferencia es 80% menos 80%, igual a **0** puntos porcentuales. En esta fila específica, la calibración es perfecta, aunque el tamaño muestral es pequeño.

<div class="table-wrap"><table><caption>Ejemplo hipotético · Pronósticos de victoria local agrupados por probabilidad</caption><thead><tr><th scope="col">Probabilidad</th><th scope="col">Partidos</th><th scope="col">Victorias</th><th scope="col">Frecuencia</th></tr></thead><tbody><tr><td>30%</td><td>100</td><td>31</td><td>31%</td></tr><tr><td>60%</td><td>100</td><td>48</td><td>48%</td></tr><tr><td>80%</td><td>25</td><td>20</td><td>80%</td></tr></tbody></table></div>

## Incertidumbre y tamaño muestral

Es crucial distinguir entre un error sistemático y la variación natural por azar. La fila de la probabilidad del 80% mostró una diferencia nula, pero el lector debe notar que solo tuvimos **25** observaciones. En estadística, a menor *n*, mayor es la incertidumbre asociada a la media. No podemos concluir que el modelo está perfectamente calibrado en esa zona solo porque acertó en el total de la muestra pequeña. La volatilidad es alta.

Comparemos esto con las filas de 100 observaciones. Una diferencia de +1 punto porcentual en *n* 100 es estadísticamente mucho más fiable que cualquier diferencia en *n* 25. La fila del 25 tiene una **incertidumbre mayor** porque el margen de error estándar es más amplio. Por ello, debemos tratar esa fila con cautela al interpretar los resultados, aunque la diferencia numérica aparezca como cero.

Para el lector, la lección práctica es no ignorar el denominador. Siempre que veas una tabla de confiabilidad, mira el número de casos en cada fila. Un ajuste perfecto en una muestra pequeña es anecdótico, no estructural. Asegúrate de que las conclusiones sobre la calibración global se basen en las filas con volumen suficiente, como las de 100 casos, donde la señal estadística es más robusta.

## Diferencia entre calibración y resolución

Los lectores a menudo confunden calibración con **resolución** o concentración. La calibración responde a: *¿están bien ajustadas las probabilidades?* La resolución responde a: *¿distingue el modelo entre eventos distintos?* Un modelo puede estar perfectamente calibrado pero tener baja resolución si asigna la misma probabilidad media a todos los escenarios, ignorando diferencias contextuales.

Imagina un modelo constante que solo mira la **tasa histórica** de victorias locales en la liga, digamos 45%. Si esa tasa es real, el modelo estará calibrado en promedio: dirá 45% siempre, y el resultado a largo plazo será 45%. Sin embargo, este modelo no discrimina: no sabe que el Madrid juega en casa o que el Rayo es un equipo débil. Su resolución es nula.

Un modelo de alta resolución ajusta las probabilidades según el contexto (jugadores lesionados, forma reciente). A medida que aumenta la resolución, las probabilidades se alejan de la media histórica. Pero más resolución no garantiza calibración; de hecho, a mayor complejidad, mayor riesgo de sesgo. Debemos medir ambas dimensiones por separado. La tabla de confiabilidad verifica solo la primera: si la probabilidad asignada es honesta.

## Validación temporal y decisiones

La validación correcta no usa los mismos datos para entrenar y probar. Debemos emplear **validación temporal**: el modelo se calibra en la temporada anterior y se evalúa en la actual. Esto evita el sobreajuste, donde el modelo memoriza resultados pasados en lugar de aprender patrones generales. La tabla de confiabilidad debe calcularse solo con los pronósticos hechos a ciegas sobre el futuro.

Una muestra aislada deja abierta la posibilidad de que el patrón cambie con más datos. La variabilidad es inherente al fútbol. Una fila de 100 partidos con una desviación de -12 puntos porcentuales es preocupante, pero necesitamos ver si este patrón persiste en múltiples temporadas. Si la desviación cambia de signo y magnitud arbitrariamente, podría ser ruido. La consistencia temporal es la prueba definitiva.

Tu decisión práctica final: calcula la tabla de confiabilidad usando validación temporal y revisa el *n* de cada fila. Si las filas con alto volumen (como 100) muestran desviaciones consistentes y significativas, ajusta tus pesos o descartas el modelo. Si las desviaciones están dentro del margen de error de la muestra, el modelo es **calibrado** y puedes confiar en sus probabilidades para gestionar el riesgo.
