---
title: "Qué dicen los goles esperados sobre un partido"
description: "Dos equipos pueden sumar el mismo xG con ocasiones muy distintas. Un ejemplo muestra cómo leer esa diferencia."
category: "El juego y sus números"
date: 2026-11-14
order: 7
glossary:
  term: "xG"
  definition: "Probabilidad estimada de que un remate acabe en gol, dadas las características que recoge el modelo."
highlights:
  - term: "0,60 xG"
    definition: "Valor esperado de esa ocasión. En un solo remate, 0,60 equivale a una probabilidad estimada de gol del 60%."
  - term: "seis de 0,10"
    definition: "Seis remates pequeños suman el mismo xG de un tiro de 0,60. La probabilidad de marcar al menos una vez depende de cómo se distribuyen."
  - term: "remates reales"
    definition: "El xG posterior al encuentro parte de acciones observadas. Una previa necesita estimar qué tiros se producirían."
sources:
  - name: "StatsBomb · Qué son los goles esperados"
    url: "https://statsbomb.com/soccer-metrics/expected-goals-xg-explained/"
  - name: "GoatLab · Metodología y fuentes"
    url: "https://goatlab.win/metodologia/#datos-historicos"
---

El xG asigna a un remate una probabilidad estimada de gol a partir de sus características. Una ocasión de **0,60 xG** representa un tipo de remate que el modelo espera que se convierta alrededor de seis veces de cada diez. Los proveedores pueden llegar a valores distintos porque observan variables distintas, desde la distancia y el ángulo hasta la posición de defensores y arquero.

## Una ocasión clara o seis pequeñas

El equipo A tiene un tiro de 0,60 xG. El equipo B tiene **seis de 0,10**. Ambos suman 0,60 xG. El equipo A concentra toda su amenaza en una ocasión. Para el equipo B, si suponemos que los tiros son independientes, la probabilidad de fallarlos todos es 0,90 elevado a seis, cerca del 53%. La probabilidad de marcar al menos una vez es entonces de alrededor del 47%, frente al 60% del A.

| Secuencia | Suma de xG | Probabilidad de al menos un gol en el ejemplo |
| --- | ---: | ---: |
| Un tiro de 0,60 | 0,60 | 60% |
| Seis tiros de 0,10 | 0,60 | 46,9% |

La diferencia surge porque el equipo B tiene varias oportunidades de marcar dos veces. El valor esperado mide el promedio de goles en muchas repeticiones. El porcentaje de conseguir al menos uno mide una sola condición. La independencia es una simplificación: un remate tras un rebote depende de lo que ocurrió en el tiro anterior.

## Cómo aplicarlo durante la jornada

Separa el xG calculado sobre **remates reales** del xG previo al partido que estima el volumen y la calidad futuros. En una crónica, empieza por cuántas ocasiones hubo, cómo se distribuyeron y en qué momento del marcador aparecieron. Un equipo que iba perdiendo puede acumular remates tras adelantarse el rival y alterar el perfil de la segunda mitad.

## El contexto cambia el peso del total

Un equipo puede terminar con **1,20 xG y cero goles**. Bajo un modelo razonable, ese resultado es compatible con una tarde de mala definición o buenas intervenciones del rival. Para distinguir las explicaciones ayuda observar la calidad de los remates, cuántos encontraron portería y qué secuencias potenciales acabaron sin tiro. El xG previo al disparo suele valorar el contexto del remate. Las variantes posteriores al disparo pueden introducir la colocación de la pelota.

También importa **cuándo** llegaron las ocasiones. Si un equipo se adelanta pronto y el rival termina tirando desde posiciones malas, el total puede acercarse aunque se mantenga una diferencia importante en el tipo de peligro. Una curva por minutos ayuda a ubicar ese cambio de comportamiento. Para interpretarla, marca también el primer gol, una expulsión o el momento en que se agotaron los cambios.

## Tres preguntas para leer la cifra

Primero, quién calculó la estadística y qué datos observó. Segundo, cómo se distribuyeron los tiros entre **ocasiones claras y remates de baja probabilidad**. Tercero, si el partido tenía algún hecho que alteró la muestra. Un penal añade una ocasión de valor alto, mientras que una cadena de dos tiros en la misma jugada puede contar más de una acción vinculada.

En una comparación por temporada, conviene usar el mismo proveedor y el mismo criterio para todas las fechas. Si se mezclan metodologías, un cambio aparentemente abrupto puede venir de la medición. La secuencia hipotética de esta página ofrece una forma de comprobar cómo se comportan dos muestras con el mismo total.

## Cuatro tiros y el cero

Imagina cuatro remates idénticos con 0,25 xG. La suma algebraica es 1,00 xG. Bajo la hipótesis estricta de independencia, la probabilidad de que todos fallen es 0,75 elevado a cuatro. Multiplicando 0,75 por sí mismo tres veces más, obtenemos 0,3164. El porcentaje de al menos un gol es 68,4%. Este cálculo hipotético ilustra la dispersión.

La expectativa total de uno no garantiza un gol. Es solo el promedio acumulado. El lector debe distinguir entre la suma de probabilidades y la probabilidad de éxito del conjunto. Cuatro tiros bajos pueden producir más goles que uno mediano en repetición infinita, pero en un partido único, el resultado binario varía según la secuencia específica de fallos.

Si el proveedor registra estos cuatro tiros como eventos independientes, subestima la correlación real. Un rebote de arquero aumenta la probabilidad del segundo tiro. El modelo de 0,25 asume condiciones nuevas. Si el segundo tiro ocurre tras un despeje débil, su valor real es mayor. Ajustar la independencia requiere revisar la física del juego, no solo la matemática.

Un ejemplo inventado: cuatro tiros de 0,25 xG suman 1,0. La probabilidad de cero goles, asumiendo independencia total, es 0,75 a la cuarta potencia. El cálculo es 0,75 por 0,75, que da 0,5625. Al multiplicar por 0,75 dos veces más, llegamos a 0,3164, o 31,6%. Por tanto, hay un 68,4% de probabilidad de marcar. Esto supera la intuición de la suma lineal de valores individuales.

## Acumulación y muestras pequeñas

La acumulación de xG permite comparar volúmenes totales, pero esconde la estructura interna. Un equipo con diez tiros de 0,10 tiene más datos estadísticos que uno con dos tiros de 0,50. La muestra pequeña amplifica el ruido. Un solo gol en un tiro de 0,50 duplica la expectativa. El error de muestreo es mayor cuando los tiros son escasos y de alta varianza.

Para auditar una definición de proveedor, verifica si incluye o excluye los penaltis. Muchos sistemas separan los tiros normales de los penaltis para aislar la calidad táctica. Comparar equipos con y sin penaltis distorsiona la evaluación ofensiva. El penal es una constante de alta probabilidad. Excluirlo revela la creación de juego en situaciones abiertas, que es donde reside la creatividad táctica real.

La comparación sin penaltis requiere restar el valor esperado de esas acciones. Si un equipo tuvo dos penaltis a favor y uno en contra, descontar esos 0,80 xG aproximados permite ver el remanente. El lector debe preguntar si el total publicado ya neteó estas cifras. Una auditoría básica consiste en replicar la suma con y sin penaltis y medir la variación porcentual.

## Correlación en cadenas ofensivas

Los rebotes encadenados violan el supuesto de independencia. Si un arquero despeja y el delantero remata de nuevo, la probabilidad de gol del segundo tiro depende del primero. No son eventos aleatorios aislados. El proveedor puede asignar 0,40 al primer tiro y 0,60 al segundo. La suma es 1,00, pero la correlación positiva infla el riesgo real de gol en esa secuencia.

Auditar la definición del proveedor implica verificar si aplica penalizaciones por correlación. Algunos sistemas descuentan el xG de tiros tras rebote propio para evitar la doble cuenta. Si el artículo suma lineales todos los tiros de una jugada de cinco rebotes, sobreestima la amenaza. La distinción es crucial: la suma aritmética no equivale a la probabilidad conjunta de la jugada completa.

Un error común es tratar cada rebote como una nueva oportunidad independiente. En realidad, el contexto espacial es el mismo. La distancia al arco y la posición del portero no cambian drásticamente entre el rebote y el disparo. El modelo debe ponderar la continuidad. El lector debe identificar si el dato presentado refleja oportunidades aisladas o jugadas continuas para interpretar correctamente el riesgo.

## Decisión práctica de análisis

Para reproducir el cálculo, extrae los tiros individuales de una secuencia de rebote. Calcula el producto de las probabilidades de fallo. Si el proveedor ofrece solo la suma, asume que no descontó la correlación. Usa el ejemplo de cuatro tiros de 0,25 como referencia de base. Compara el resultado de 68,4% de éxito con el porcentaje real de goles en esas jugadas históricas.

Identifica si la muestra incluye penaltis. Si no, suma el valor de los tiros de penal por separado. Esta separación permite evaluar la efectividad en juego abierto. Una decisión práctica es filtrar los datos por tipo de ocasión. Ignorar esta distinción mezcla eventos de alta certeza con situaciones de baja probabilidad, distorsionando el perfil ofensivo del equipo en su conjunto.

La conclusión operativa es verificar la independencia antes de sumear. Si los tiros son correlacionados, usa modelos de secuencia o resta el valor de los rebotes. No confíes ciegamente en la suma lineal. El xG es una herramienta de estimación, no una predicción determinista. El lector debe aplicar la auditoría de definiciones para asegurar que compara metodologías consistentes y no artefactos de medición.
