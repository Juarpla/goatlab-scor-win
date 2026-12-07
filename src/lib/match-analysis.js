import { FINISHED_STATUSES } from './football.js';
import { sameClub, teamEsDisplay } from './teams.js';
import { annotateEditorialProse } from './editorial.js';
import { predictGoals, publishablePrediction } from './predictions.js';
import { buildMatchOutlook } from './match-outlook.js';

const SIDES = ['home', 'away'];
const MIN_COMPARABLE = 3;
const isCount = value => Number.isInteger(value) && value >= 0;
const hasScore = row => isCount(row?.homeScore) && isCount(row?.awayScore);
const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const format = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });
export const matchNumber = value => Number.isFinite(value) ? format.format(value) : '—';

export const MATCH_METRICS = [
  { key: 'shots', label: 'Remates', group: 'ataque' },
  { key: 'shotsOnTarget', label: 'Remates al arco', group: 'ataque' },
  { key: 'xg', label: 'Calidad de ocasiones (xG)', group: 'ataque' },
  { key: 'possession', label: 'Posesión', group: 'ataque', suffix: '%' },
  { key: 'saves', label: 'Atajadas', group: 'ataque' },
  { key: 'corners', label: 'Córners', group: 'disciplina' },
  { key: 'fouls', label: 'Faltas', group: 'disciplina' },
  { key: 'yellowCards', label: 'Amarillas', group: 'disciplina' },
  { key: 'redCards', label: 'Rojas', group: 'disciplina' },
  { key: 'offsides', label: 'Fueras de juego', group: 'disciplina' },
];

function sideFor(row, team) {
  if (sameClub(row.home, team)) return 'home';
  if (sameClub(row.away, team)) return 'away';
  return null;
}

function earlierMatch(row, cutoff) {
  if (!hasScore(row) || row.friendly || (row.status && !FINISHED_STATUSES.has(row.status))) return false;
  const date = row.kickoff ?? row.date;
  const time = Date.parse(date);
  if (!Number.isFinite(time) || !Number.isFinite(cutoff)) return false;
  // Date-only rows may refer to a match played later that same day.
  if (date.length === 10) return time < Math.floor(cutoff / 86_400_000) * 86_400_000;
  return time < cutoff;
}

function gameDay(row) {
  return new Date(Date.parse(row.kickoff ?? row.date)).toISOString().slice(0, 10);
}

function historicalRows(match, results, history, cutoff) {
  const batches = [
    [results, 'Base de resultados GoatLab'],
    [match.lastMatches?.home, match.lastMatches?.source ?? 'Historial del encuentro'],
    [match.lastMatches?.away, match.lastMatches?.source ?? 'Historial del encuentro'],
    [match.h2h?.recent, match.h2h?.source ?? 'Historial de cruces'],
    [history, 'Historial estadístico GoatLab'],
  ];
  const rows = [];
  for (const [batch, source] of batches) {
    for (const row of batch ?? []) {
      if (!earlierMatch(row, cutoff) || ![match.home, match.away].some(team => sideFor(row, team))) continue;
      const day = gameDay(row);
      const existing = rows.find(item => item.day === day && sameClub(item.home, row.home) && sameClub(item.away, row.away));
      if (!existing) {
        rows.push({ ...row, day, resultSource: source });
      } else if (existing.homeScore !== row.homeScore || existing.awayScore !== row.awayScore) {
        existing.conflict = true;
      } else {
        existing.halfTime ??= row.halfTime;
        existing.statistics ??= row.statistics;
      }
    }
  }
  return rows.filter(row => !row.conflict).sort((a, b) => b.day.localeCompare(a.day));
}

function perspective(row, team) {
  const side = sideFor(row, team);
  if (!side) return [];
  const opposite = side === 'home' ? 'away' : 'home';
  const half = row.halfTime;
  const hasHalf = SIDES.every(key => isCount(half?.[key]) && half[key] <= row[key + 'Score']);
  return [{
    side,
    day: row.day,
    opponent: teamEsDisplay(row[opposite]),
    gf: row[side + 'Score'],
    ga: row[opposite + 'Score'],
    firstHalf: hasHalf ? half.home + half.away : null,
    source: row.resultSource,
    statistics: row.statistics,
  }];
}

function summarize(rows) {
  const count = rows.length;
  const totalGoals = rows.map(row => row.gf + row.ga);
  const halves = rows.filter(row => row.firstHalf != null);
  const frequency = test => count ? rows.filter(test).length : null;
  return {
    count,
    wins: frequency(row => row.gf > row.ga),
    draws: frequency(row => row.gf === row.ga),
    losses: frequency(row => row.gf < row.ga),
    scored: frequency(row => row.gf > 0),
    conceded: frequency(row => row.ga > 0),
    both: frequency(row => row.gf > 0 && row.ga > 0),
    clean: frequency(row => row.ga === 0),
    goalsFor: average(rows.map(row => row.gf)),
    goalsAgainst: average(rows.map(row => row.ga)),
    goalsTotal: average(totalGoals),
    totals: [2, 3, 4].map(limit => frequency(row => row.gf + row.ga >= limit)),
    halfCount: halves.length,
    firstHalfGoals: halves.filter(row => row.firstHalf > 0).length,
    secondHalfGoals: halves.filter(row => row.gf + row.ga > row.firstHalf).length,
  };
}

function metricValue(stats, metric) {
  const value = stats?.[metric];
  if (!Number.isFinite(value) || value < 0 || (metric === 'possession' && value > 100)) return null;
  return value;
}

function observedMetric(rows, key) {
  const readings = rows.flatMap(row => {
    if (key === 'xg' && row.statistics?.xgEstimated) return [];
    const value = metricValue(row.statistics?.[row.side], key);
    return value == null ? [] : [{ value, source: row.statistics?.source ?? 'Historial estadístico GoatLab' }];
  }).slice(0, 5);
  return {
    value: average(readings.map(row => row.value)),
    count: readings.length,
    sources: [...new Set(readings.map(row => row.source))],
  };
}

function preMatchProjection(match, snapshot, evaluation, cutoff) {
  const kickoff = Date.parse(match.kickoff);
  const captured = Date.parse(snapshot?.updatedAt);
  if (!snapshot || snapshot.id !== match.id || Date.parse(snapshot.kickoff) !== kickoff ||
      !Number.isFinite(captured) || captured >= kickoff || captured > cutoff) return [];
  const inputs = snapshot.inputs;
  const lambdas = inputs?.lambdas;
  if (inputs?.lambdaSource !== 'Poisson' || !SIDES.every(side =>
    inputs.sample?.[side] >= MIN_COMPARABLE &&
    Number.isFinite(lambdas?.[side]) && lambdas[side] > 0 && lambdas[side] <= 8)) return [];

  // Use the same independent Poisson calculation and minimum sample as the backtest.
  const prediction = predictGoals(lambdas.home, lambdas.away);
  const checks = [
    ['Gana el local', prediction.homeWin, evaluation?.poisson?.oneX2],
    ['Empate', prediction.draw, evaluation?.poisson?.oneX2],
    ['Gana el visitante', prediction.awayWin, evaluation?.poisson?.oneX2],
    ['Tres goles o más', prediction.threeOrMoreGoals, evaluation?.poisson?.over25],
    ['Marcan los dos equipos', prediction.bothScore, evaluation?.poisson?.btts],
  ];
  return checks.flatMap(([label, value, metric]) =>
    publishablePrediction(prediction, { ...metric, modelVersion: 'poisson-v1', evaluatedAt: evaluation?.evaluatedAt })
      ? [{ label, value, evaluated: metric.sampleSize }] : []);
}

export function buildMatchAnalysis({ match, results = [], history = [], snapshot = null, evaluation = null, tables = {}, now = Date.now() }) {
  const cutoff = Math.min(Date.parse(match.kickoff), now);
  const rows = historicalRows(match, results, history, cutoff);
  const teams = Object.fromEntries(SIDES.map(side => {
    const name = teamEsDisplay(match[side]);
    const history = rows.flatMap(row => perspective(row, match[side]));
    const recent = history.slice(0, 5);
    const venue = history.filter(row => row.side === side).slice(0, 5);
    return [side, { name, history, recent, summary: summarize(recent), venue: summarize(venue) }];
  }));
  const common = Math.min(teams.home.recent.length, teams.away.recent.length);
  const comparisons = Object.fromEntries(SIDES.map(side => [side, summarize(teams[side].recent.slice(0, common))]));
  const difference = common >= MIN_COMPARABLE
    ? comparisons.home.scored + comparisons.away.conceded - comparisons.away.scored - comparisons.home.conceded
    : 0;
  const edge = Math.abs(difference) < 2 ? null : difference > 0 ? 'home' : 'away';
  const h2h = rows.filter(row => sideFor(row, match.home) && sideFor(row, match.away))
    .slice(0, 5).flatMap(row => perspective(row, match.home));
  const metrics = MATCH_METRICS.map(metric => ({
    ...metric,
    home: observedMetric(teams.home.history, metric.key),
    away: observedMetric(teams.away.history, metric.key),
    current: Object.fromEntries(SIDES.map(side => [side, metricValue(match.statistics?.[side], metric.key)])),
  }));
  const data = {
    teams, common, comparisons, edge, h2h, metrics,
    ...buildMatchOutlook({ match, teams, h2h, tables, cutoff, now }),
    projections: preMatchProjection(match, snapshot, evaluation, cutoff),
    sources: [...new Set(SIDES.flatMap(side => [...teams[side].recent.map(row => row.source),
      ...metrics.flatMap(metric => metric[side].sources)]).concat(h2h.map(row => row.source)))],
  };
  return { ...data, sections: matchSections(data, match) };
}

const definitions = {
  'señal de gol': 'Combina dos recuentos históricos: cuántas veces marcó un equipo y cuántas veces recibió goles su rival, en ventanas del mismo tamaño.',
  'muestra equilibrada': 'Se toman los resultados más recientes de ambos equipos y se reduce la comparación al mismo número de partidos.',
  'forma reciente': 'Describe cómo terminaron los últimos encuentros registrados antes del partido. Las dos muestras pueden tener rivales distintos.',
  'rendimiento por sede': 'Se compara al actual local solo en sus partidos en casa y al visitante solo en sus salidas previas.',
  'ambos equipos marcaron': 'Cuenta los partidos donde cada equipo anotó al menos una vez. Un 1–1 cuenta y un 3–0 no.',
  'arco en cero': 'Un equipo termina un partido con el arco en cero si no recibe ningún gol.',
  'descanso': 'Pausa entre las dos mitades. Para comparar tramos se usan solo partidos con marcador al descanso y resultado final.',
  'primer gol confirmado': 'Apertura del marcador según un evento con minuto publicado. El marcador final, por sí solo, no revela quién anotó primero.',
  'remates al arco': 'Disparos que llegaron al arco o acabaron en gol según el registro del proveedor.',
  'calidad de las ocasiones': 'El xG suma la probabilidad estimada de gol de los remates registrados. Mide el peligro que generaron, con el criterio del proveedor.',
  'córners': 'Saques desde la esquina. La frecuencia observada depende del volumen de ataques y de cómo se defendió ante ellos.',
  'disciplina': 'Faltas y tarjetas se cuentan por separado. Una falta puede sancionarse sin tarjeta.',
  'cruces directos': 'Partidos anteriores entre los dos clubes. Incluye ambas sedes cuando figuran en el historial verificado.',
  'referencia histórica': 'Se contrasta el error del modelo con el de usar las frecuencias habituales de la muestra de evaluación.',
};

function matchSections({ teams, common, comparisons, edge, h2h, metrics, projections, forecast }, match) {
  const { home, away } = teams;
  const lead = edge ? teams[edge] : null;
  const final = FINISHED_STATUSES.has(match.status) && hasScore(match);
  const finalScore = final ? `${home.name} y ${away.name} terminaron ${match.homeScore}–${match.awayScore}. ` : '';
  const watch = final ? 'Para interpretar cómo terminó el encuentro' : 'Para valorar el resultado completo';
  const opposite = edge === 'home' ? 'away' : 'home';
  const figures = (title, caption, values, unit = '') => ({
    title, caption, labels: ['Local', 'Visita'], values, unit,
  });
  const technical = group => metrics.find(metric => metric.group === group && SIDES.every(side => metric[side].count >= MIN_COMPARABLE));
  const describeBoth = ({ name, summary }) => summary.count ? `${name} registró goles de los dos equipos en ${summary.both} de ${summary.count}` : null;
  const bothScored = SIDES.map(side => describeBoth(teams[side])).filter(Boolean).join('. ');
  const attack = technical('ataque');
  const discipline = technical('disciplina');
  const sections = [
    {
      id: 'lectura-rapida', title: 'El partido en una mirada',
      visual: figures('Partidos en que marcó', 'Misma cantidad de partidos recientes para cada equipo.',
        SIDES.map(side => comparisons[side].scored)),
      paragraphs: [
        lead
          ? `${finalScore}La **señal de gol** previa más clara corresponde a ${lead.name}: marcó en ${comparisons[edge].scored} de sus últimos ${common} partidos comparables y ${teams[opposite].name} recibió gol en ${comparisons[opposite].conceded} de los suyos. En sentido inverso, ${teams[opposite].name} anotó en ${comparisons[opposite].scored} de ${common}, mientras que ${lead.name} recibió gol en ${comparisons[edge].conceded}. La diferencia sirve para ${final ? 'contrastar la previa con lo que pasó' : 'identificar dónde buscar el primer desequilibrio táctico'}: cuánto tiempo consigue atacar ese equipo y cómo se protege el rival cuando pierde la pelota.`
          : `${finalScore}${final ? 'Antes del encuentro, los equipos llegaban' : `${home.name} y ${away.name} llegan`} sin una **señal de gol** claramente separada en los resultados que podemos comparar. ${common ? `La comparación usa ${common} encuentros por equipo.` : 'Por ahora no hay resultados anteriores comparables para los dos clubes.'} ${final ? 'En los datos finales puedes revisar' : 'La primera pista en el partido será'} qué equipo consigue terminar sus ataques y qué hace el otro tras recuperar la pelota. Los resultados por separado siguen siendo útiles para entender cómo llega cada uno y qué preguntas deja abiertas esta previa.`,
        `La **muestra equilibrada** le da a ambos equipos el mismo número de oportunidades para aparecer en la comparación. Cruzamos cuántas veces marca uno con cuántas veces recibe goles el otro y exigimos una diferencia mínima de dos observaciones al comparar ambas direcciones. La ventaja describe un patrón de gol, con una muestra corta y rivales distintos. ${watch} también conviene mirar la localía, los empates y los partidos que cada club logró cerrar sin recibir goles.`,
      ],
    },
    {
      id: 'forma-reciente', title: 'Cómo llegan y cuánto cambia la sede',
      visual: figures('Victorias recientes', 'Partidos ganados en el registro reciente. Consulta el tamaño de cada muestra en la tabla.', SIDES.map(side => teams[side].summary.wins)),
      paragraphs: [
        `La **forma reciente** de ${home.name} ${home.summary.count ? `incluye ${home.summary.count} partidos, con ${home.summary.wins} victorias, ${home.summary.draws} empates y ${home.summary.losses} derrotas` : 'todavía no tiene marcadores anteriores en esta muestra'}. La de ${away.name} ${away.summary.count ? `incluye ${away.summary.count}, con ${away.summary.wins} victorias, ${away.summary.draws} empates y ${away.summary.losses} derrotas` : 'queda pendiente de resultados verificables'}. La lista de rivales debajo permite poner esas cifras en contexto. Una racha construida contra equipos que ceden espacio puede decir poco frente a un rival que espera atrás. Mira también si los goles se repartieron en varias fechas o se concentraron en un marcador abultado.`,
        `El **rendimiento por sede** usa dos grupos separados: hasta cinco partidos de ${home.name} en casa y hasta cinco de ${away.name} como visitante. Las muestras disponibles son de ${home.venue.count} y ${away.venue.count}, respectivamente. Compara los goles anotados y recibidos por partido en ese entorno con los de la forma general. Cuando ambas columnas cuentan una historia parecida, hay una referencia más útil para seguir en la cancha. Si al filtrar quedan pocos resultados, una sola goleada puede cambiar mucho el promedio.`,
      ],
    },
    {
      id: 'goles-y-mitades', title: 'Cuántos goles hubo y en qué mitad',
      visual: figures('Goles totales por partido', 'Promedio de goles de los dos equipos sumados en cada marcador de la muestra.', SIDES.map(side => teams[side].summary.goalsTotal)),
      paragraphs: [
        `Cuándo **ambos equipos marcaron** ayuda a distinguir un partido parejo en ataque de una goleada unilateral. ${bothScored ? bothScored + '. ' : ''}La tabla cuenta los encuentros con dos, tres y cuatro goles como mínimo. Un 3–0 entra en dos de esos recuentos y deja un **arco en cero**. Un 2–1 también entra en dos, pero en ese caso anotaron ambos. Leer las filas juntas permite reconocer si el volumen reciente dependió de un solo ataque o de partidos en los que los dos equipos encontraron espacio.`,
        `El marcador al **descanso** separa la primera mitad del tramo restante. Hay ${home.summary.halfCount} marcadores al descanso utilizables para ${home.name} y ${away.summary.halfCount} para ${away.name}. Un partido puede aparecer en ambas filas si tuvo goles antes y después de la pausa. Para señalar un **primer gol confirmado** en este encuentro usamos el minuto de un evento publicado. El reparto por mitades del historial ayuda a orientar la lectura, especialmente si el marcador cambia tras los ajustes del descanso.`,
      ],
    },
    {
      id: 'ataque-y-control', title: 'Quién genera peligro y cómo',
      visual: figures(attack?.label ?? 'De la posesión al remate',
        attack ? 'Promedios observados por equipo en los partidos que registran esta métrica.' : 'Tres pasos de un ataque. Es un esquema de lectura.',
        attack ? SIDES.map(side => attack[side].value) : [], attack?.suffix),
      paragraphs: [
        `Los **remates al arco** miden cuántos intentos llegan a poner a prueba la portería. ${attack ? `La métrica comparable destacada es ${attack.label.toLocaleLowerCase('es')}: ${matchNumber(attack.home.value)}${attack.suffix ?? ''} para ${home.name} y ${matchNumber(attack.away.value)}${attack.suffix ?? ''} para ${away.name}, con ${attack.home.count} y ${attack.away.count} registros.` : 'Las columnas técnicas muestran el alcance del registro. Para destacar una comparación exigimos al menos tres partidos con datos por equipo.'} La posesión ayuda a entender quién tuvo más tiempo el balón. Relacionarla con los tiros y las atajadas permite ver si ese control terminó en ocasiones o si el otro equipo generó peligro con menos posesiones.`,
        'La **calidad de las ocasiones** añade contexto al volumen de disparos. Un remate cercano con espacio suele ser más peligroso que varios intentos lejanos, aunque todos sumen en la columna de tiros. Si el proveedor publica xG para los remates registrados, lo mostramos como una medida estimada de ese peligro. Compara siempre el número de partidos que acompaña a cada dato y revisa si los equipos generaron ocasiones de calidad frente a rivales parecidos. Las cifras registradas en el encuentro aparecen en columnas aparte cuando están disponibles.',
      ],
    },
    {
      id: 'corners-y-tarjetas', title: 'Córners, faltas y tarjetas',
      visual: figures(discipline?.label ?? 'El balón detenido',
        discipline ? 'Promedios históricos de los registros disponibles para cada equipo.' : 'Situaciones a seguir cerca del área y tras una interrupción.',
        discipline ? SIDES.map(side => discipline[side].value) : []),
      paragraphs: [
        `Los **córners** ayudan a detectar presión por fuera y despejes cerca del área. ${discipline ? `La comparación destacada es ${discipline.label.toLocaleLowerCase('es')}: ${matchNumber(discipline.home.value)} para ${home.name} y ${matchNumber(discipline.away.value)} para ${away.name}, sobre ${discipline.home.count} y ${discipline.away.count} registros.` : 'La cobertura técnica es insuficiente para destacar una diferencia con una muestra comparable.'} Si un equipo encadena saques de esquina, mira quién gana el primer contacto y quién llega al rebote. Esas dos jugadas explican cuánto peligro produjo la presión alrededor del área y qué oportunidades dejó para que el rival saliera rápido.`,
        'Para leer la **disciplina**, cruza faltas con amarillas y rojas, cada una con su propia muestra. El árbitro, el ritmo y la ubicación de las infracciones cambian el impacto de esa cifra. Una amarilla temprana puede limitar a un defensor en los duelos siguientes. Los fueras de juego sirven para observar la coordinación entre el pase y la carrera del delantero, sobre todo si la defensa sostiene una línea alta. Un promedio de tarjetas describe lo observado en encuentros anteriores y su interpretación depende de la cobertura del proveedor.',
      ],
    },
    {
      id: 'historial-y-fuentes', title: 'Qué pesa del historial y qué falta confirmar',
      visual: {
        title: 'Orden de lectura', labels: ['Hechos', 'Contexto', 'Estimación'], values: [],
        caption: 'Empieza por los marcadores, revisa la muestra y consulta el escenario de partido cuando haya datos suficientes.',
      },
      paragraphs: [
        `El bloque de **cruces directos** ${h2h.length ? `muestra ${h2h.length} partidos anteriores entre ${home.name} y ${away.name}, con rivales idénticos a los de hoy y plantillas que pudieron cambiar` : 'queda sin marcadores verificados disponibles para esta ficha. En ese caso, la proyección usa los resultados de cada club ante sus otros rivales y el contexto de liga disponible'}. Úsalo para ver si se repite un patrón de goles o si el partido cambia mucho de una sede a otra. Para interpretar ese antecedente, la forma reciente y la alineación confirmada suelen aportar información más cercana a la fecha. Los nombres y condiciones de cada cruce importan especialmente cuando el historial abarca varias temporadas.`,
        `Los datos que ves aquí cumplen funciones distintas. El marcador registrado cuenta lo ocurrido; los promedios resumen solo las observaciones disponibles. ${projections.length ? 'La tabla de estimaciones toma los valores del modelo de goles capturado antes del inicio y muestra cuántos encuentros se evaluaron para cada indicador.' : forecast ? 'El pronóstico orientativo cruza cuánto anota un club con cuánto concede el otro y ajusta la lectura con la sede y los datos de liga disponibles.' : 'Los datos reunidos aún no alcanzan para proyectar goles para los dos equipos.'} Los porcentajes se publican cuando el indicador supera una **referencia histórica**. Incluso con esa validación, los resultados posibles siguen abiertos hasta que se juega el partido.`,
      ],
    },
  ];
  const escape = text => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const annotated = annotateEditorialProse(sections.map(section => section.paragraphs.map(paragraph =>
    `<p>${escape(paragraph).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</p>`).join('')),
  null, Object.entries(definitions).map(([term, definition]) => ({ term, definition })));
  return sections.map((section, index) => {
    const visual = section.visual.values.length && !section.visual.values.every(Number.isFinite)
      ? { ...section.visual, title: 'Cómo leer esta sección', values: [], labels: ['Registro', 'Muestra', 'Contexto'],
        caption: 'Cada comparación indica por separado qué datos estuvieron disponibles.' }
      : section.visual.values.length ? section.visual : {
        ...section.visual, labels: section.id === 'ataque-y-control' ? ['Posesión', 'Tiro', 'Remate al arco']
          : section.id === 'corners-y-tarjetas' ? ['Presión', 'Córner', 'Rebote'] : section.visual.labels,
      };
    return { ...section, visual, html: annotated[index] };
  });
}
