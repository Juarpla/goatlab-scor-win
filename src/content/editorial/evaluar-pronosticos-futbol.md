---
title: "Cómo saber si un pronóstico de fútbol aporta valor"
description: "Qué mide la puntuación de Brier, cómo se evita la fuga temporal y por qué acertar el favorito cuenta solo parte de la historia."
category: "El juego y sus números"
date: 2026-11-14
order: 9
glossary:
  term: "Brier"
  definition: "Puntuación que compara las probabilidades pronosticadas con el desenlace observado. Un valor menor indica menor error cuadrático."
highlights:
  - term: "capturas fechadas antes del saque"
    definition: "Permiten comprobar qué sabía el pronosticador en el momento de la estimación y detectar información que llegó después."
  - term: "frecuencias históricas"
    definition: "Sirven como referencia sencilla. Compáralas con el modelo sobre el mismo conjunto de partidos y desenlaces."
  - term: "distancia cuadrática"
    definition: "Se eleva al cuadrado la diferencia entre probabilidad y resultado observado. Los errores confiados pesan más en el promedio."
sources:
  - name: "Glenn W. Brier · Artículo original en Monthly Weather Review"
    url: "https://doi.org/10.1175/1520-0493(1950)078%3C0001:VOFEIT%3E2.0.CO;2"
  - name: "GoatLab · Diseño de evaluación y sus límites"
    url: "https://goatlab.win/metodologia/#datos-historicos"
---

Un pronóstico que da 51% a la victoria local y otro que da 90% pueden acertar el mismo favorito. Si el local pierde, la segunda estimación se equivocó con mucha más seguridad. Contar únicamente los aciertos del favorito les da el mismo resultado. La puntuación de Brier mide la diferencia entre lo que el modelo anticipó y lo que sucedió.

## Un empate, dos modelos

Escribamos local, empate y visitante en ese orden. Si el partido empata, los valores observados son 0, 1, 0. Con la suma de cuadrados que usa GoatLab para esta comparación, una previsión de 0,60 / 0,25 / 0,15 obtiene **0,945**. Otra de 0,45 / 0,35 / 0,20 obtiene **0,665**. El valor más bajo indica menor error. También importa la escala, porque algunas implementaciones dividen la suma por el número de categorías.

## La prueba empieza antes del saque

Guarda el pronóstico, la hora efectiva de cálculo y el inicio del encuentro. Evalúa únicamente **capturas fechadas antes del saque**. Si el partido se reprograma y cambia de contexto, vincula cada captura al horario y a la versión de datos correspondientes. Une después el marcador oficial y conserva los partidos ausentes en el recuento de cobertura.

En el primer corte que aplicó este requisito, GoatLab encontró 337 registros de encuentros en su archivo de capturas y ninguno contaba con una marca de cálculo verificable bajo la nueva regla. La evaluación de la serie empezará con las capturas que registren la hora efectiva de cálculo y cuenten con marcador final.

Para que la mejora sea interpretable, compara en la misma muestra con una referencia, por ejemplo las **frecuencias históricas** de local, empate y visitante que estaban disponibles en cada corte. Mide además calibración por intervalos. Si la categoría que recibe alrededor de 60% ocurre mucho menos que seis veces de cada diez en una muestra amplia, hay indicios de exceso de confianza. Para una competición con pocos casos, conviene mostrar el tamaño de la muestra antes de sacar una conclusión.

## Cómo montar una tabla de calibración

Para probar un intervalo de probabilidades, imagina que un modelo pronosticó victoria local entre **55% y 65%** en cien partidos. La media de esos pronósticos fue 60% y se observaron 54 victorias locales. En ese grupo, el resultado observado queda seis puntos por debajo de la media. Con decenas de grupos pequeños, una brecha aislada puede aparecer por azar. Publicar el número de casos en la misma tabla ayuda a valorar el tamaño del efecto.

El empate merece su propia columna. Un modelo puede acertar bastante al equipo favorito y asignar demasiado poco peso al empate en muchos partidos. Comparar las tres clases por separado revela errores que el porcentaje de acierto general mezcla. También ayuda medir la **cobertura**: cuántos partidos quedaron sin pronóstico al faltar alineación, datos de forma u otro insumo.

## Qué cambia al evaluar por orden de fecha

Para replicar la prueba, fija primero el periodo de entrenamiento y reserva fechas posteriores. Une las capturas a cada partido por su identidad y horario. Selecciona la última captura válida **anterior al saque**, incluyendo el momento en que el modelo terminó de calcularla. Un sello del proveedor puede ser anterior al momento en que los demás insumos llegaron, por lo que conviene registrar ambos.

El Brier general resume el resultado, pero una mejora pequeña puede depender de dos fechas extraordinarias o de una liga dominante. Una tabla por competición, otra por mes y una referencia con el mismo conjunto de partidos permiten estudiar la consistencia. El análisis gana valor cuando explica también los partidos en los que el pronóstico se equivocó con mayor seguridad.

## Exactitud top-1 frente a Brier

Dos modelos pueden señalar al mismo equipo favorito con probabilidades distintas. El top-1 premia solo la dirección del acierto, no la magnitud del error. Si ambos adivinan al ganador, obtienen una unidad idéntica en esa métrica. El ranking por acierto oculta la distancia numérica entre la certeza declarada y la realidad observada en el marcador final del encuentro.

La puntuación Brier mide la **distancia cuadrática** entre las probabilidades y el resultado observado. Dos modelos pueden elegir al mismo favorito, aunque uno le asigne 50% y el otro 90%. Al evaluar una serie de partidos, esas diferencias de confianza afectan a la puntuación incluso cuando el acierto del favorito coincide. Harían falta muchos pronósticos para apreciar cómo se comporta cada modelo.

Publica la escala empleada. Algunas implementaciones suman las diferencias cuadráticas de todas las categorías y otras dividen esa suma por el número de categorías. En un caso binario se suele usar el error de la probabilidad del evento de interés. Una puntuación menor significa una distancia cuadrática media menor en el mismo conjunto de pronósticos y con la misma convención.

## Un ejemplo binario simplificado

Imagina dos pronósticos para el mismo evento. El modelo A publica una probabilidad del 60% y el modelo B, del 90%. En este ejemplo binario asignamos valor uno si ocurre el evento y cero si queda sin ocurrir. La fórmula resta el valor observado a la probabilidad expresada como decimal y eleva la diferencia al cuadrado.

Si el evento ocurre, el error de A es (0,60 − 1)² = **0,16** y el de B es (0,90 − 1)² = **0,01**. Ambos eligieron el evento como su desenlace más probable. El acierto del favorito es el mismo, y la puntuación de ese partido recompensa al modelo que concentró más probabilidad en lo que sucedió.

Si el evento queda sin ocurrir, el error de A es (0,60 − 0)² = **0,36** y el de B es (0,90 − 0)² = **0,81**. El pronóstico más confiado recibe una penalización mayor. Esos dos escenarios permiten comprobar a mano el cálculo antes de repetirlo en cientos de partidos y promediar sus puntuaciones.

<div class="table-wrap"><table><caption>Mismo empate observado · Ejemplo de puntuación de Brier</caption><thead><tr><th scope="col">Modelo</th><th scope="col">Error cuadrático total</th></tr></thead><tbody><tr><td>A</td><td>0,945</td></tr><tr><td>B</td><td>0,665</td></tr></tbody></table></div>

## Separación temporal de los datos

Entrenar y validar sobre los mismos partidos crea una ilusión de rendimiento. La memoria del modelo captura patrones pasados que no necesariamente se repiten. Define fechas límite claras: entrenamiento hasta un día específico, validación en el siguiente bloque y prueba solo en partidos posteriores. Ningún insumo de la fase de prueba debe filtrarse hacia las etapas de ajuste previas del proceso.

Registra la fecha de cálculo y la del saque inicial. La pertenencia a cada bloque se puede fijar por la fecha de los encuentros con una regla común a todas las versiones. Guarda también qué datos estaban disponibles al generar cada pronóstico. Esta comprobación detecta, por ejemplo, si una actualización introdujo la alineación de un partido en una predicción que pretende representar varias horas antes.

Auditoría por competición: agrupa los resultados por liga o torneo. Un modelo puede brillar en una competición con goles abundantes y fallar en otra defensiva. Compara siempre el mismo conjunto de encuentros entre versiones. Si añades nuevos partidos solo a la nueva versión, la comparación queda sesgada por diferencias de muestra y contexto no controlados.

## Calibración y discriminación separadas

La discriminación describe si el modelo tiende a ordenar los partidos con mayor probabilidad de un desenlace por encima de aquellos donde ese desenlace es menos probable. La calibración pregunta si coincide el porcentaje pronosticado con la frecuencia observada en el grupo. Puede haber un buen orden de partidos y una tendencia sistemática a dar probabilidades demasiado altas.

No confundas una buena puntuación Brier global con una calibración perfecta. El Brier integra ambas dimensiones en un solo número, perdiendo detalles diagnósticos. Usa el gráfico de fiabilidad para la calibración, mostrando probabilidades predichas contra frecuencias observadas. La discriminación se mide mediante el área bajo la curva del receptor o métricas de ranking ordenado por confianza.

La guía de [calibración](/el-juego-en-datos/calibracion-probabilidades-futbol/) muestra cómo colocar las probabilidades y las frecuencias en una misma tabla. Puedes hacerlo por separado para local, empate y visitante. Si dos versiones tienen puntuaciones similares, esa comparación permite ver en qué grupos discrepan y si hay suficientes casos como para considerar estable la diferencia.