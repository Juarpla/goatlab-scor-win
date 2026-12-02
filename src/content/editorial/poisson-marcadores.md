---
title: "Cómo calcula Poisson un marcador de fútbol"
description: "De una tasa esperada de goles a las probabilidades de 0–0 y 1–0, con un ejemplo que puedes reproducir."
category: "El juego y sus números"
date: 2026-11-14
order: 8
glossary:
  term: "tasa esperada"
  definition: "Promedio de goles que el modelo estima para un equipo. La distribución de Poisson reparte ese promedio entre posibles conteos."
highlights:
  - term: "probabilidades para cero, uno, dos o más goles"
    definition: "Poisson distribuye entre posibles conteos la tasa media de cada equipo. La tasa no es un pronóstico de marcador exacto."
  - term: "independientes"
    definition: "Bajo este supuesto, se multiplican las probabilidades de los goles de los dos equipos para obtener la de una celda."
  - term: "victoria local"
    definition: "Suma todas las celdas en que el local marca más que el visitante. Incluso el resultado exacto más probable representa solo una celda."
sources:
  - name: "NIST · Distribución de Poisson"
    url: "https://www.itl.nist.gov/div898/handbook/eda/section3/eda366j.htm"
  - name: "GoatLab · Metodología y fuentes"
    url: "https://goatlab.win/metodologia/#datos-historicos"
---

Si un modelo espera 1,5 goles del local y 0,9 del visitante, la distribución de Poisson convierte esas tasas en **probabilidades para cero, uno, dos o más goles**. Para cada equipo, `P(k) = e^(−λ) · λ^k / k!`, donde λ es su tasa esperada y k el número de goles. El caso de cero se resume en `e^(−λ)`.

## Un cálculo desde cero

En el ejemplo, la probabilidad de que el local se quede a cero es 22,3%; para el visitante es 40,7%. Si los goles de ambos se tratan como **independientes**, el 0–0 tiene un 9,1% de probabilidad, el producto de esos valores. Para el 1–0 se multiplica 33,5%, el valor de un gol local, por el mismo 40,7%.

| Marcador | Probabilidad del ejemplo |
| --- | ---: |
| 0–0 | 9,1% |
| 1–0 | 13,6% |
| 1–1 | 12,2% |
| 2–0 | 10,2% |

Para calcular la **victoria local** se suman todos los resultados en los que los goles del local superan a los del visitante. Conviene conservar suficientes celdas para que los marcadores altos omitidos apenas afecten a la suma.

## Dónde puede fallar

Todo depende de cómo se estiman las tasas. Un promedio de liga, una muestra reciente del club y un ajuste por rival pueden dar números diferentes. El supuesto de independencia también deja fuera el efecto del marcador: tras el primer gol, un equipo puede defender más bajo y el otro atacar con más jugadores. Los pocos marcadores más probables siguen reuniendo solo una parte del total. Una lectura responsable compara la distribución completa con resultados posteriores y con una referencia simple.

## Qué cambia al mover la tasa

Si la tasa local sube de **1,5 a 1,8**, la probabilidad de que ese equipo se quede a cero baja de 22,3% a 16,5%. Con la misma tasa visitante de 0,9, la probabilidad del 0–0 pasa de cerca del 9,1% al 6,7%. Ese cambio ocurre antes de mirar cualquier resultado real. Permite comprobar cuánto depende la salida del modelo de una sola decisión sobre los datos de entrada.

La distribución mueve su masa entre varios marcadores. Para el local, subir su tasa obliga a redistribuir parte de la probabilidad de cero y un gol hacia dos o más. Por eso mirar solo la celda de **1–0** puede esconder un cambio importante en la expectativa total. Un gráfico por escenario ayuda a distinguir el marcador individual más probable del grupo de marcadores en que gana cada equipo.

## Cómo comprobarlo sobre partidos reales

Conviene guardar el pronóstico con la fecha de cálculo y las tasas usadas. Luego se pueden agrupar los marcadores reales por competición y comparar el error en 0–0, 1–0, 0–1 y 1–1 frente al resto. Un patrón persistente en esos resultados bajos puede justificar probar un ajuste de dependencia. Una racha breve puede ser ruido y merece un corte de fechas aparte.

Las decisiones de muestreo deben publicarse junto a la evaluación. Si un proveedor aporta datos de 90 minutos, los goles de prórroga no deberían entrar en esa misma comparación. Si un partido se suspende o reprograma, cada captura debe corresponder a su inicio efectivo. La [guía de evaluación](/el-juego-en-datos/evaluar-pronosticos-futbol/) explica cómo seleccionar esas capturas.

## Sensibilidad total

La sumatoria de goles sigue una Poisson combinada cuya media es 2,4, sumando 1,5 y 0,9. La independencia permite tratar el total como un único proceso. Calcular P(0) exige e a la menos 2,4, resultando 9,07%. P(1) multiplica la constante por 2,4, dando 21,77%. Estos valores representan la probabilidad de que el partido tenga exactamente cero o un gol, sin importar quién los anote.

Para dos goles, el cálculo es e a la menos 2,4 por 2,4 al cuadrado entre 2 factorial. El resultado es 26,13%. La probabilidad de tres o más goles se obtiene restando las anteriores de cien, logrando 43,03%. Esta cola superior agrupa todos los marcadores posibles desde 1–2 hasta 5–0 o más. Asumir independencia asegura que estas probabilidades sean exactas bajo el modelo teórico, sin ajustes por dinámica del juego ni presión psicológica.

Una prueba de sensibilidad eleva la media combinada a 3,0. P(0) baja a 4,98%, P(1) pasa a 14,94% y P(2) a 22,40%. La probabilidad de tres o más aumenta de 43,03% a alrededor de 57,68%. Esta comparación muestra cuánto cambia la distribución con las tasas de entrada. Conserva las dos hipótesis para que el lector pueda reconstruir la magnitud del cambio.

## Lectura de la cuadrícula

La cuadrícula de goles coloca al local en filas y al visitante en columnas. Cada celda contiene la probabilidad conjunta de ambos resultados simultáneos. La fila cero suma todos los marcadores donde el local no anota. La columna cero hace lo mismo para el visitante. Esta estructura visual permite identificar rápidamente dónde se concentra la masa de probabilidad del modelo sin perder de vista los valores individuales de cada intersección específica.

El valor modal es la celda con la probabilidad más alta, como el 1–0 con 13,6%. Sin embargo, la probabilidad agregada de victoria local suma todas las celdas donde la fila supera a la columna. Esa suma supera ampliamente al modal. Confundir ambos conceptos lleva a subestimar el escenario ganador. El modal predice el resultado más probable, pero la agregación mide la posibilidad total de un desenlace a favor de un equipo en cualquier marcador.

Interpretar una simulación hipotética: si la celda 1–0 valiera 15% y la 2–0 solo 8%, la victoria local podría ser del 35% total. El 1–0 sigue siendo el resultado individual más frecuente, pero no abarca la realidad completa. La distribución dispersa su masa en varios marcadores. Analizar la cuadrícula exige distinguir entre el punto de máxima densidad y el área acumulada. Esa separación conceptual previene errores de interpretación cuando se comunican resultados a audiencias no técnicas.

## Independencia y dependencias

El modelo base asume que el gol del local no altera la tasa del visitante. Es una simplificación matemática útil para calcular rápido. En realidad, tras un 1–0, el equipo que pierde suele atacar más y el que lidera defender. Esta dinámica modifica las probabilidades futuras dentro del partido. La independencia ignora esa retroalimentación táctica. Por eso, los marcadores bajos pueden quedar sobrepredichos si el modelo no captura el impulso de remontada que aparece tras el primer gol.

La colisión entre modelos independientes y dependientes es visible en la cola de resultados altos. Un modelo dependiente podría mover masa de celdas como 1–0 hacia 2–1 o 3–2. Eso reduciría la probabilidad de marcador limpio y aumentaría la de partidos abiertos. Verificar este efecto requiere simular secuencias de goles en tiempo, no solo probabilidades estáticas finales. El análisis de sensibilidad de la sección anterior sirve para detectar cuánto peso tiene esta hipótesis en el resultado total.

Si los datos empíricos muestran más 2–2 y 3–3 de los que la Poisson independiente predice, existe una dependencia negativa fuerte. El modelo original falla al tratar los goles como eventos aislados. Ajustar la tasa según el minuto transcurrido y el marcador actual corrige este sesgo. La decisión práctica es retener el modelo simple para baselines y usar el dependiente para evaluaciones finas. Comparar ambas salidas revela el costo de ignorar la dinámica intrínseca del juego.

## Decisión operativa

Para validar un modelo, compare la probabilidad del marcador modal contra la tasa de aciertos real. Si el 1–0 se predice al 13,6% y ocurre en 18% de los partidos, el modelo subestima ese resultado. No basta con mirar el error cuadrático medio global. Analice las celdas individuales donde la desviación es mayor. Esto identifica si el problema es estructural en la distribución o un sesgo puntual en ciertos tipos de encuentros específicos.

Establezca un umbral de tolerancia para las colas. Si P(3 o más) se predice al 43% y la realidad muestra 50%, el modelo es demasiado conservador. Esa brecha indica que las tasas de entrada subestiman el volumen ofensivo. Ajuste la media combinada hasta cerrar la distancia en la cola superior. La consistencia entre la media teórica y la empírica valida la calidad de las tasas estimadas originalmente.

Publique siempre la tasa de entrada y el resultado modal junto a las probabilidades agregadas. El lector debe poder reproducir el cálculo de P(0) en una calculadora básica. Si no puede hacerlo, el modelo es una caja negra. La transparencia en los datos y en la matemática permite a cualquier usuario auditar la lógica. Mantenga la separación entre predicción del marcador individual y probabilidad del desenlace global para evitar ambigüedades en la comunicación final.
