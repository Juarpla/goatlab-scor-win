---
title: "Cómo el marcador cambia la lectura de tiros y posesión"
description: "El total del partido mezcla momentos muy distintos. Separamos minutos de empate, ventaja y desventaja para interpretar el volumen ofensivo."
category: "El juego y sus números"
date: 2026-12-01
order: 23
glossary:
  term: "estado del marcador"
  definition: "Situación de un equipo en el momento de cada acción: empate, ventaja o desventaja."
highlights:
  - term: "marcador inmediatamente anterior al evento"
    definition: "Regla de asignación: un tiro que rompe el empate se registra como intento mientras se empataba."
  - term: "doce por 90 dividido entre 60"
    definition: "Convierte doce tiros en 60 minutos de desventaja en un ritmo de 18 tiros por 90."
  - term: "calidad media"
    definition: "xG total del tramo dividido por número de remates. Varios tiros adicionales pueden aumentar la suma sin mejorar la calidad por intento."
sources:
  - name: "StatsBomb · Análisis original de los efectos del marcador"
    url: "https://blogarchive.statsbomb.com/articles/soccer/score-effects/"
  - name: "Carlos Lago · Posesión y contexto del partido"
    url: "https://doi.org/10.1080/02640410903131681"
---

Un equipo acaba un partido con 15 tiros y su rival con nueve. Antes de interpretar el total como dominio, comprueba cuándo se produjeron esos remates. Si el primero pasó gran parte de la tarde perdiendo, quizá concentró intentos cuando su rival defendía una ventaja. El **estado del marcador** permite dividir el análisis en empate, ventaja y desventaja desde la perspectiva de cada club. También permite comparar cuánto tiempo estuvo en cada situación.

StatsBomb ha publicado un análisis que encuentra una mayor proporción de tiros para el equipo que pierde por un gol dentro de su muestra. Carlos Lago estudió cómo cambia la posesión según el resultado parcial, la fuerza del adversario y la localía. Los estudios ayudan a plantear una pregunta que se puede comprobar con los datos de cualquier partido bien registrado. ¿El volumen aumentó durante todo el encuentro o se concentró en un estado concreto?

## Reconstruir el resultado en el momento del evento

Empieza con los marcadores y las marcas de tiempo de los goles válidos. Divide el encuentro en tramos en los que se mantiene el mismo resultado parcial. A cada tiro le corresponde el **marcador inmediatamente anterior al evento**. Si un remate rompe el empate, ese remate pertenece al estado de empate. Las acciones siguientes entran en un estado de ventaja para el equipo que marcó y de desventaja para el rival.

Esta convención también aclara cómo tratar correcciones. Si un gol se anula, el estado oficial del partido no cambió a raíz de esa acción. Una fuente puede conservar el remate en su registro aunque cambie el resultado del evento. Antes de combinar el marcador con un archivo de tiros, comprueba cómo codifica el proveedor esos casos. Si hay dos eventos con la misma marca en minutos, el orden registrado de las acciones es más informativo que el minuto redondeado.

Registra también cuánto tiempo estuvo el equipo en cada situación. Un club puede pasar diez minutos empatando y ochenta defendiendo una ventaja. Leer dos barras con su número total de tiros escondería la diferencia de exposición. Una columna de minutos y otra de tiros permite calcular un ritmo, además del conteo. Hay que usar la misma convención de tiempo añadido en todos los tramos de la comparación.

## El ejemplo de quince tiros

Imagina que nuestro equipo estuvo 30 minutos empatando y 60 en desventaja, con tres y doce tiros en cada tramo. Para convertir el primer conteo a una tasa, multiplica tres por 90 y divide entre 30. Resultan **nueve tiros por 90 minutos** al estar empatado. El segundo tramo, **doce por 90 dividido entre 60**, equivale a 18. El total es 15 tiros en 90 minutos, que es el promedio de los dos ritmos ponderado por el tiempo de cada tramo.

El equipo remató el doble de rápido durante los minutos que estuvo perdiendo. Eso permite preguntar qué opciones generó y qué cambió en el rival. Si varios intentos son desde ángulos cerrados, el aumento de volumen puede ir acompañado de una caída de **calidad media**. Si el equipo que gana crea poco en ataque, la menor frecuencia de tiros puede coincidir con un repliegue voluntario o con incapacidad para progresar. Identificar el estado prepara la revisión de vídeo, mientras deja abiertas ambas explicaciones.

<div class="table-wrap"><table><caption>Ejemplo hipotético · Tiros del mismo equipo por estado del marcador</caption><thead><tr><th scope="col">Estado</th><th scope="col">Minutos</th><th scope="col">Tiros</th><th scope="col">Tiros por 90</th></tr></thead><tbody><tr><td>Empate</td><td>30</td><td>3</td><td>9</td></tr><tr><td>Desventaja</td><td>60</td><td>12</td><td>18</td></tr></tbody></table></div>

## Combinar cantidad y calidad

Para revisar los remates, añade una columna de xG por tramo. El total de xG estima la suma de las probabilidades de las ocasiones registradas. El xG por remate se obtiene al dividir esa suma por el número de tiros. Si tres disparos de un tramo suman 0,6 xG, su media es de 0,20 por tiro. Si doce del otro tramo suman 0,9, su media es de 0,075. El segundo tramo del ejemplo produce más expectativa total y menor calidad media por intento.

Otra pregunta útil es cuánto xG generó en el tiempo disponible. Usando los 30 y 60 minutos de los dos tramos ficticios, el primer ritmo equivale a 1,8 xG por 90 y el segundo a 1,35. El total de xG aumentó en el tramo más largo, mientras que el ritmo al que se generaron ocasiones bajó. Esa combinación es fácil de pasar por alto si solo se publica la suma del partido. Cada columna responde a una pregunta distinta sobre intensidad, duración y calidad.

## Separar contexto y causalidad

Las circunstancias que ocurren junto a un gol pueden cambiar la lectura. Una expulsión obliga a jugar con otra estructura, un cambio de extremos altera el volumen de centros y un rival fuerte puede conceder una ventaja mucho menos manejable que otro. Una vez separado el partido por estado, puedes añadir una marca para inferioridad numérica o comparar tramos con un tipo de rival similar. Si se dispone de pocos encuentros, comienza por describir los casos en vez de atribuir el cambio a una causa única.

El tiempo restante merece su propia columna. Perder al inicio permite planificar sustituciones y redistribuir esfuerzos. Perder a falta de cinco minutos puede disparar la urgencia y aumentar ataques directos. Si una evaluación mezcla todos esos minutos como si fueran equivalentes, puede adjudicar al marcador un efecto asociado al cierre de los partidos. Emparejar tramos de duración y momento similares ayuda a distinguir esas condiciones.

## Del registro al resumen del partido

Para aplicar esta guía, prepara una tabla con los minutos, tiros, tiros por 90 y calidad media por estado. Marca las filas sin observaciones y revisa si el titular que pensabas escribir seguiría siendo defendible al leerlas. Si el equipo fue muy agresivo al empatar pero solo acumuló tiros tras quedar por detrás, puedes describir ambas fases. Ese resumen le da al lector una razón para revisar qué cambió en el juego en lugar de dejarlo únicamente con el total de remates.

El procedimiento también permite comparar rivales en la misma previa. Una tabla puede mostrar el ritmo de cada equipo durante sus minutos empatados y reservar otras columnas para cuando iba por delante o por detrás. Si uno de ellos casi nunca estuvo perdiendo, su tasa en desventaja descansará en una muestra corta. Incluye los minutos bajo cada encabezado. Luego elige una acción de vídeo representativa de cada tramo y comprueba si cambió la altura de las líneas, el número de jugadores en el área o la zona desde la que salían los tiros. Así el dato señala una hipótesis táctica que el lector puede observar.
