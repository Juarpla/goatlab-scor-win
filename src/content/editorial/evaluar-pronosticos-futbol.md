---
title: "Cómo saber si un pronóstico de fútbol aporta valor"
description: "Qué mide la puntuación de Brier, cómo se evita la fuga temporal y por qué acertar el favorito cuenta solo parte de la historia."
category: "El juego y sus números"
date: 2026-11-14
order: 9
glossary:
  term: "Brier"
  definition: "Puntuación que compara las probabilidades pronosticadas con el desenlace observado. Un valor menor indica menor error cuadrático."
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

Guarda el pronóstico, la hora efectiva de cálculo y el inicio del encuentro. Evalúa únicamente capturas fechadas antes del saque. Si el partido se reprograma y cambia de contexto, vincula cada captura al horario y a la versión de datos correspondientes. Une después el marcador oficial y conserva los partidos ausentes en el recuento de cobertura.

En el primer corte que aplicó este requisito, GoatLab encontró 337 registros de encuentros en su archivo de capturas y ninguno contaba con una marca de cálculo verificable bajo la nueva regla. La evaluación de la serie empezará con las capturas que registren la hora efectiva de cálculo y cuenten con marcador final.

Para que la mejora sea interpretable, compara en la misma muestra con una referencia, por ejemplo las frecuencias históricas de local, empate y visitante que estaban disponibles en cada corte. Mide además calibración por intervalos. Si la categoría que recibe alrededor de 60% ocurre mucho menos que seis veces de cada diez en una muestra amplia, hay indicios de exceso de confianza. Para una competición con pocos casos, conviene mostrar el tamaño de la muestra antes de sacar una conclusión.

## Cómo montar una tabla de calibración

Para probar un intervalo de probabilidades, imagina que un modelo pronosticó victoria local entre **55% y 65%** en cien partidos. La media de esos pronósticos fue 60% y se observaron 54 victorias locales. En ese grupo, el resultado observado queda seis puntos por debajo de la media. Con decenas de grupos pequeños, una brecha aislada puede aparecer por azar. Publicar el número de casos en la misma tabla ayuda a valorar el tamaño del efecto.

El empate merece su propia columna. Un modelo puede acertar bastante al equipo favorito y asignar demasiado poco peso al empate en muchos partidos. Comparar las tres clases por separado revela errores que el porcentaje de acierto general mezcla. También ayuda medir la **cobertura**: cuántos partidos quedaron sin pronóstico al faltar alineación, datos de forma u otro insumo.

## Qué cambia al evaluar por orden de fecha

Para replicar la prueba, fija primero el periodo de entrenamiento y reserva fechas posteriores. Une las capturas a cada partido por su identidad y horario. Selecciona la última captura válida **anterior al saque**, incluyendo el momento en que el modelo terminó de calcularla. Un sello del proveedor puede ser anterior al momento en que los demás insumos llegaron, por lo que conviene registrar ambos.

El Brier general resume el resultado, pero una mejora pequeña puede depender de dos fechas extraordinarias o de una liga dominante. Una tabla por competición, otra por mes y una referencia con el mismo conjunto de partidos permiten estudiar la consistencia. El análisis gana valor cuando explica también los partidos en los que el pronóstico se equivocó con mayor seguridad.

## Exactitud top-1 frente a Brier

Dos modelos pueden señalar al mismo equipo favorito con probabilidades distintas. El top-1 premia solo la dirección del acierto, no la magnitud del error. Si ambos adivinan al ganador, obtienen una unidad idéntica en esa métrica. El ranking por acierto oculta la distancia numérica entre la certeza declarada y la realidad observada en el marcador final del encuentro.

La puntuación Brier castiga la distancia cuadrática entre cada probabilidad emitida y el resultado binario o de clase. Una estimación alta para el ganador reduce el error, mientras una baja aumenta la penalización. Comparar ambos sistemas muestra que el acierto simple trata igual predicciones de cincuenta por ciento y noventa por ciento. El Brier diferencia la confianza, revelando si el modelo estuvo cerca de la probabilidad real de la categoría.

Al reportar resultados, indica siempre cuál es la referencia base. El top-1 facilita la comunicación rápida, pero es insensible a la calibración interna. El Brier requiere normalizar según la escala utilizada por la implementación. Un error menor en Brier implica una mejor discriminación numérica. El lector debe verificar si la suma se divide por el número de categorías para no inflar artificialmente las cifras.

## Un ejemplo binario simplificado

Imagina dos pronósticos para un resultado binario donde el evento ocurre. El primer modelo asigna una probabilidad de cero punto seis. El segundo afirma la certeza con cero punto nueve. El resultado final es uno. Calculamos el error Brier elevando a la segunda potencia la diferencia entre la probabilidad emitida y el valor observado en cada caso específico.

Para el primer modelo, la diferencia es cero punto cuatro al elevarse a cuadrado. El error resultante es cero punto uno seis, una cifra moderada que refleja una duda razonable. Para el segundo, la diferencia es cero punto uno. Al elevarla a cuadrado, obtenemos cero punto cero uno. Este valor bajo indica que la alta confianza fue acertada y eficiente.

Ahora supongamos que el evento no ocurrió. El primer modelo emite cero punto seis, la diferencia es cero punto cuatro y el error es cero punto uno seis. El segundo emite cero punto nueve, la diferencia es cero punto nueve y el error es cero punto ochenta y uno. El modelo confiado pagó un precio muy alto por su error. Esta simulación hipotética demuestra cómo la certeza amplifica tanto las victorias como los fracasos numéricos.

<div class="table-wrap"><table><caption>Mismo empate observado · Ejemplo de puntuación de Brier</caption><thead><tr><th scope="col">Modelo</th><th scope="col">Error cuadrático total</th></tr></thead><tbody><tr><td>A</td><td>0,945</td></tr><tr><td>B</td><td>0,665</td></tr></tbody></table></div>

## Separación temporal de los datos

Entrenar y validar sobre los mismos partidos crea una ilusión de rendimiento. La memoria del modelo captura patrones pasados que no necesariamente se repiten. Define fechas límite claras: entrenamiento hasta un día específico, validación en el siguiente bloque y prueba solo en partidos posteriores. Ningún insumo de la fase de prueba debe filtrarse hacia las etapas de ajuste previas del proceso.

Registra la fecha exacta de cálculo junto a la del saque. Si un pronóstico se generó semanas antes, pertenece a la ventana de entrenamiento o validación. Un cambio de reglas en la competición puede invalidar datos históricos. Mantener la separación temporal protege contra el sobreajuste y asegura que la mejora detectada sea generalizable a eventos futuros que el modelo no había visto.

Auditoría por competición: agrupa los resultados por liga o torneo. Un modelo puede brillar en una competición con goles abundantes y fallar en otra defensiva. Compara siempre el mismo conjunto de encuentros entre versiones. Si añades nuevos partidos solo a la nueva versión, la comparación queda sesgada por diferencias de muestra y contexto no controlados.

## Calibración y discriminación separadas

La discriminación mide si el modelo distingue correctamente qué equipo gana. Una alta discriminación indica éxito en elegir el ganador. La calibración evalúa si la probabilidad asignada coincide con la frecuencia real de ocurrencia. Un modelo puede ser muy discriminatorio pero mal calibrado, prediciendo siempre a los favoritos con noventa por ciento aunque el resultado real sea sesgado.

No confundas una buena puntuación Brier global con una calibración perfecta. El Brier integra ambas dimensiones en un solo número, perdiendo detalles diagnósticos. Usa el gráfico de fiabilidad para la calibración, mostrando probabilidades predichas contra frecuencias observadas. La discriminación se mide mediante el área bajo la curva del receptor o métricas de ranking ordenado por confianza.

Deja los detalles del binning de probabilidades para guías especializadas. Aquí basta verificar que las bandas de frecuencia sean razonables. Si el modelo asigna poco peso a empates, la calibración de esa clase será falsa. Analiza cada categoría por separado antes de promediar. La decisión práctica consiste en exigir que la discriminación no degrade la calibración al actualizar el modelo de pronóstico.
