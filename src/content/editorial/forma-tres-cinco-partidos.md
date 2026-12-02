---
title: "¿Tres partidos o cinco para medir la forma de un equipo?"
description: "Qué cambia cuando acortas la ventana de resultados y cómo probar si una racha breve da mejores señales."
category: "El juego y sus números"
date: 2026-11-14
order: 10
glossary:
  term: "ventana"
  definition: "Número de partidos recientes que entra en el cálculo. Cuando llega uno nuevo, sale el más antiguo de esa ventana."
highlights:
  - term: "4 de 9 puntos"
    definition: "Ejemplo después de que entra una derrota en la ventana de tres: queda una victoria, un empate y una derrota."
  - term: "diferencia de goles"
    definition: "Resultado del análisis: goles a favor menos goles en contra. Permite medir cuánto se equivoca una ventana en promedio."
  - term: "rivales"
    definition: "Una racha depende también del calendario. Comparar oponentes parecidos ayuda a distinguir forma y dificultad."
sources:
  - name: "GoatLab · Datos históricos, ventanas y contexto"
    url: "https://goatlab.win/metodologia/#datos-historicos"
  - name: "Football-Data.org · Documentación de partidos"
    url: "https://docs.football-data.org/general/v4/match.html"
---

Imagina un club que, del partido más antiguo al más nuevo, pierde dos veces, gana dos y empata. Con cinco encuentros el equipo obtiene **7 de 15 puntos posibles**, el 46,7%. Con tres consigue **7 de 9**, el 77,8%. Ambos números proceden de la misma secuencia. La ventana corta responde con rapidez a una mejora; la larga conserva más contexto.

## El coste de una jornada atípica

Si el siguiente partido es una derrota, la ventana de tres pasa a victoria, empate y derrota, es decir, **4 de 9 puntos**. La de cinco queda en derrota, victoria, victoria, empate y derrota, todavía 7 de 15. Antes de interpretar la caída, mira contra quién jugó, dónde y qué pasó en el encuentro. Una expulsión temprana o un calendario excepcional pueden producir un salto en una muestra corta.

## Qué mostró una primera prueba

GoatLab comparó ambas ventanas sobre **126 partidos** de su base en un corte de noviembre de 2026. Para estimar la **diferencia de goles** del siguiente partido, promedió el margen de cada equipo en la misma competición y tomó la mitad de la diferencia entre los dos promedios. Cada equipo debía tener al menos cinco partidos anteriores en esa competición.

| Ventana | Error absoluto medio en diferencia de goles |
| --- | ---: |
| Tres partidos | 1,37 |
| Cinco partidos | 1,34 |

La ventaja observada fue de unos **0,03 goles** de error medio. La diferencia es pequeña y corresponde a esta muestra y a esta fórmula. Para saber si se mantiene, habría que repetir la prueba por liga y con varias temporadas.

## Cómo comparar las ventanas

Reúne varios meses de jornadas y fija un objetivo, como la diferencia de goles del próximo partido. Para cada fecha, calcula ambas ventanas usando solo partidos anteriores y el mismo criterio de competición. Conserva una muestra común para que los dos métodos se enfrenten a exactamente los mismos cruces. Entrena o ajusta con fechas anteriores y comprueba el error en fechas posteriores.

También se puede evaluar una media ponderada donde los últimos partidos pesan más y los antiguos siguen aportando contexto. Publica la muestra por liga y, si procede, por localía. El ejemplo inicial explica la sensibilidad de ambas ventanas. Una comparación fuera de muestra en otras temporadas ayudaría a comprobar si la ventaja se repite.

## El efecto de quién estaba enfrente

Dos equipos pueden lograr **siete puntos en cinco partidos** con **rivales** completamente distintos. Si uno acumuló esos puntos contra equipos del fondo y el otro afrontó dos partidos de visitante ante líderes, la cifra bruta describe dos muestras con distinta dificultad. Para comparar la forma en serio, hay que mostrar rivales, fecha, competición y localía. Un ajuste por fuerza del contrincante necesita una referencia disponible antes del partido.

En el ejemplo de GoatLab, el margen medio usa la diferencia de goles, así que una goleada aislada pesa más que un triunfo ajustado. Una variante robusta podría limitar el efecto de una diferencia extrema o combinar el margen con goles esperados si están disponibles de forma comparable. Es una propuesta para otra prueba. Para medir su efecto habría que enfrentar ambas fórmulas sobre los mismos 126 partidos o una muestra posterior equivalente.

## Qué preguntar al ver una racha

Pregunta si el periodo coincide con un cambio de entrenador, lesiones o un calendario muy cargado. Una ventana corta puede recoger un cambio reciente y también puede incluir dos cruces poco representativos. Una larga suaviza ese ruido y tarda más en reflejar cambios persistentes. En ambos casos **la regla se fija antes de conocer el resultado siguiente** para evitar seleccionar la ventana que hace ver mejor al equipo.

La diferencia de 0,03 goles del corte inicial da una referencia del tamaño del efecto. Para decidir si compensa cambiar de ventana, conviene publicar el error por competición y comprobar si la mejora persiste durante varias jornadas.

## Mecánica de las medias móviles

Considera una secuencia de diferencia de goles ordenada de la más antigua a la más reciente: +2, −1, 0, +1, −2. La media de los tres últimos términos, −1, 0 y +1, es cero. La media de los cinco restantes, incluidos los dos más antiguos, suma +1 entre cinco, resultando +1/3. Estos cálculos simples definen el estado inicial de ambas ventanas antes de cualquier novedad.

Al añadir un nuevo resultado de +3, la ventana de tres se actualiza con los términos más recientes: −2, +1 y +3. Su suma es +2 y su media, 2/3. La ventana de cinco incorpora el histórico completo: +1, −1, 0, +1, −2 y +3. La suma total asciende a +2, repartida en cinco posiciones efectivas tras descartar el más antiguo, produciendo una media de 0,2. Este desplazamiento muestra cómo cambia el centro de gravedad.

La transición de una media negativa o neutra a una positiva altera la percepción de forma. El paso de cero a 2/3 en la muestra corta indica un impulso reciente. La reducción de +1/3 a 0,2 en la muestra larga sugiere que el nuevo dato fuerte diluye el peso de las derrotas previas. Entender esta mecánica permite anticipar cuándo una ventana se vuelve más optimista o pesimista.

## Congelar la muestra previa

Para evitar sesgos de selección, la ventana de cálculo debe cerrarse antes de conocer el resultado del partido siguiente. Si se elige la muestra de tres o cinco partidos después de ver el marcador, se fuerza la coincidencia con la realidad. Esta práctica, conocida como peeking, invalida la comparación porque el criterio de corte depende del evento que se pretende predecir o explicar.

El procedimiento correcto consiste en congelar la secuencia de diferencia de goles disponible al cierre de la jornada anterior. Solo esos datos alimentan la media. Cualquier actualización posterior no afecta al valor de referencia usado para el análisis histórico. Mantener esta disciplina garantiza que los errores de predicción se calculen sobre información genuinamente anterior al evento.

Imagina un equipo que acaba de ganar +3 y tiene la opción de usar solo esa victoria o el bloque de cinco partidos. Si el siguiente partido se pierde, quien eligió la ventana larga verá una caída menos drástica en su media. Quien eligió la corta verá un retroceso a cero. La decisión debe basarse en la regla fija, no en el resultado observado.

## Emparejar por contexto táctico

Las medias de diferencia de goles son incomparables si no se ajustan por rival y localía. Un +2 contra un equipo colista no equivale a un +2 ante un líder en su estadio. Para comparar dos equipos, se emparejan sus últimos partidos según la dificultad del contrincante y el factor campo. Solo así la media refleja la capacidad real y no la calidad de la competencia enfrentada.

El descanso también distorsiona la señal. Un equipo con cuatro jornadas seguidas puede sufrir fatiga que no aparece en la media simple. Al emparejar, se verifica que ambos conjuntos hayan tenido ritmos similares. Si uno disputó una copa intermedia y otro no, el contexto físico justifica un ajuste o descarta la comparabilidad directa de las cifras brutas de goles.

En el ejemplo inventado, el +3 reciente ocurre tras una semana de descanso extra. El rival fue un equipo mediocle que se reorganizó tras una mala racha. Al emparejar con otro equipo que jugó cada tres días contra rivales fuertes, el +3 de este club pesa menos en valor predictivo. El contexto táctico debe corregir la media antes de proyectar rendimiento.

## Decisión ante la volatilidad

Al observar el salto de media de 0 a 2/3 en la ventana corta, la tentación es asumir un cambio estructural. Sin embargo, con solo tres datos nuevos, la volatilidad estadística es alta. Una única derrota futura devolvería la media a cero. La ventana larga, al moverse de +1/3 a 0.2, ofrece estabilidad pero lentitud para detectar mejoras reales.

La decisión práctica consiste en usar ambas ventanas como límites de confianza. Si la media corta sube y la larga se mantiene plana, se interpreta como un pico momentáneo, posiblemente por contexto favorable. Si ambas tienden a subir, se consolida una mejoría sostenida. Nunca se descarta la muestra larga solo porque la corta luce mejor en un instante puntual.

Para el lector, la herramienta es clara: calcula ambas medias con datos congelados, verifica el contexto de los rivales y compara la trayectoria. Si la diferencia entre ellas es mayor que el error típico de la liga, explora causas tácticas. Si no, mantén la media larga como referencia principal y trata la corta como señal de alerta temprana, no como veredicto definitivo.
