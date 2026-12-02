---
title: "Qué es el xGOT y cómo ayuda a evaluar a los porteros"
description: "Revisamos qué cambia entre la calidad de una ocasión y la colocación del remate, y cómo interpretar los goles evitados."
category: "El juego y sus números"
date: 2026-12-01
order: 20
glossary:
  term: "xGOT"
  definition: "Estimación para un remate a puerta que incorpora información de su ejecución, como la colocación."
highlights:
  - term: "plano de la portería"
    definition: "Opta incorpora la posición estimada de llegada del balón para valorar cómo se ejecutó el tiro a puerta."
  - term: "0,8 goles evitados"
    definition: "En el ejemplo, 1,8 goles esperados de remates a puerta menos un gol recibido en esos mismos tiros."
  - term: "número de tiros a puerta enfrentados"
    definition: "Ayuda a dimensionar la muestra. Un arquero con más intervenciones puede acumular mayor diferencia."
sources:
  - name: "Opta · Qué es xGOT"
    url: "https://theanalyst.com/articles/what-are-expected-goals-on-target-xgot"
  - name: "StatsBomb · Modelo posterior al disparo"
    url: "https://blogarchive.statsbomb.com/articles/soccer/a-new-way-to-measure-keepers-shot-stopping-post-shot-expected-goals/"
---

El **xGOT** de Opta, *expected goals on target*, estima la probabilidad de gol de un tiro a puerta utilizando información disponible después del remate. En su explicación, un tiro libre de Raheem Sterling pasa de 0,10 xG a 0,81 xGOT. La primera cifra describe la situación del disparo. La segunda incorpora hacia dónde iba la pelota dentro de la portería. Las dos estimaciones pertenecen a la misma jugada.

La distinción resulta útil cuando quieres evaluar paradas. Dos arqueros pueden encajar un gol cada uno y haber afrontado remates de dificultad muy diferente. La comparación gana contexto al sumar las probabilidades de los tiros que recibió cada uno y cotejarlas con sus goles encajados en esos mismos tiros. La calidad de esa lectura depende del modelo, la definición de tiro a puerta y el volumen de acciones examinadas.

## Antes del disparo y después del disparo

El xG previo al golpeo asigna una probabilidad a partir de las características que registra el modelo para cada ocasión. El ángulo y la distancia son dos ejemplos de información que permite tratar de forma distinta a un cabezazo cercano y a un disparo lejano. Dos remates que parten de situaciones parecidas pueden tener valores previos parecidos incluso si uno sale hacia el centro y el otro acaba pegado al poste.

En la explicación de Opta, xGOT combina el xG de origen con la ubicación estimada del balón en el **plano de la portería**. Se calcula para **remates a puerta**. Un disparo que sale fuera es relevante para analizar la producción ofensiva de un equipo por xG. En la comparación para un guardameta se selecciona el conjunto de remates a puerta que el proveedor ha valorado. Consultar esa definición importa cuando hay acciones dudosas o cuando se combinan temporadas.

También es útil separar el valor esperado del resultado observado. Un tiro con xGOT de 0,81 puede terminar en gol o en parada. La probabilidad informa sobre la dificultad del remate en el modelo. La comparación con el resultado viene después. Así puedes identificar una parada poco habitual sin convertir el porcentaje de una jugada en una calificación completa del guardameta.

## Lo que muestra el tiro libre de Sterling

Opta usa un tiro libre contra el Crystal Palace para ilustrar el salto de **0,10 a 0,81**. La trayectoria hacia una zona difícil de alcanzar explica por qué el remate a puerta recibe una probabilidad tan distinta de la ocasión original. El segundo número pertenece al tiro ejecutado. En una repetición que solo muestra el inicio de la jugada, falta la información de colocación que permite entender la diferencia.

Imagina que, desde un punto de partida comparable, otro remate entra en el área de alcance más habitual del portero. Su lugar de destino podría producir una estimación posterior más baja con el mismo xG previo. En ambos casos la ocasión inicial se parece. La ejecución que observa el público cambia el contexto de la intervención del arquero. Para leer un gráfico de estos datos, comprueba primero si cada punto representa el origen del disparo o su destino.

El ejemplo de Sterling enseña a leer dos medidas en la misma jugada. Para extrapolar a un jugador conviene ver un conjunto de tiros a puerta. Un caso espectacular puede ayudar a explicar el método y sigue siendo una sola observación. Serie, volumen y definición del proveedor deben acompañar cualquier conclusión sobre la calidad de definición o de parada.

<div class="table-wrap"><table><caption>Un tiro libre de Sterling en el ejemplo de Opta</caption><thead><tr><th scope="col">Momento</th><th scope="col">Indicador</th><th scope="col">Valor estimado</th></tr></thead><tbody><tr><td>Antes del disparo</td><td>xG</td><td>0,10</td></tr><tr><td>Después del remate a puerta</td><td>xGOT</td><td>0,81</td></tr></tbody></table></div>

## Cálculo de goles evitados con los mismos tiros

Supongamos que un portero afronta varios remates a puerta que suman **1,8 xGOT** y encaja un gol en ese grupo. La diferencia entre la suma esperada y el gol observado es de **0,8 goles evitados**. Al construir la cuenta, el valor de cada tiro se suma una vez. En la columna del resultado, cada gol de ese conjunto vale uno y cada tiro a puerta sin gol vale cero.

El signo depende del orden de la resta. Aquí usamos xGOT enfrentado menos goles recibidos. Si el arquero hubiese encajado dos goles en el mismo ejemplo, la diferencia sería de menos 0,2. El signo se interpreta con la definición que encabeza la tabla. Otros informes pueden invertir la resta, por lo que es útil incluir la fórmula en el pie del gráfico.

Si el proveedor excluye los penaltis para un informe concreto, aplica el mismo criterio al numerador observado y a la suma de expectativas. Un gol excluido de los tiros valorados no puede aparecer entre los goles recibidos de esa comparación. En el ejemplo publicado por Opta sobre Dean Henderson en la Premier League 2019/20, el proveedor explicita exclusiones como penaltis y autogoles. Ese detalle permite reconstruir su resultado a partir del conjunto de acciones correcto.

## Cómo comparar arqueros y proveedores

Una cifra acumulada describe la diferencia total en el periodo. Al compararla, acompáñala con el **número de tiros a puerta enfrentados** y el tiempo jugado. Un guardameta que recibe mucho más trabajo tiene más oportunidades de acumular una diferencia grande en ambos sentidos. Mostrar el total junto con el promedio por tiro permite ver cómo cambian las conclusiones cuando la pregunta pasa de contribución acumulada a rendimiento por oportunidad.

StatsBomb usa **PSxG** para su modelo de goles esperados posterior al tiro y ha descrito características de ejecución como colocación y velocidad en su propia metodología. La similitud entre las preguntas de ambos proveedores permite contrastar sus enfoques. Sus estimaciones concretas dependen de variables, datos y ajustes distintos. Una clasificación que mezcla registros de dos modelos en una sola columna debería identificar ese problema antes de interpretar diferencias pequeñas.

Para revisar estabilidad, divide una temporada en tramos comparables o combina varias temporadas con los mismos criterios. Mira qué parte de la diferencia proviene de unos pocos tiros con mucha probabilidad. Un arquero que supera las expectativas en un bloque breve puede seguir haciéndolo en otros bloques. La primera diferencia, por sí sola, deja abierta esa pregunta.

## Lo que conviene mirar en vídeo

El indicador empieza cuando existe un remate que puede evaluarse. Un guardameta también puede llegar primero a un pase profundo, cortar un centro o dirigir una línea defensiva para evitar que haya disparo. Esas acciones merecen indicadores y observación propios. Si un análisis de fichaje solo conserva la cifra de goles evitados, una parte importante del rol quedará fuera de la comparación.

Para llevar el cálculo a un partido, comienza por tres acciones representativas. Compara el xG de origen, la colocación estimada y lo que sucedió. Revisa luego la suma del conjunto de tiros y la lista de exclusiones. Esa secuencia enlaza una parada concreta con la estadística acumulada sin perder de vista qué mide cada número.
