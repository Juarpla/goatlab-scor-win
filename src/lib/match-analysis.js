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
  { key: 'shots', label: 'Remates' },
  { key: 'shotsOnTarget', label: 'Remates al arco' },
  { key: 'xg', label: 'Calidad de ocasiones (xG)' },
  { key: 'possession', label: 'Posesión', suffix: '%' },
  { key: 'saves', label: 'Atajadas' },
  { key: 'corners', label: 'Córners' },
  { key: 'fouls', label: 'Faltas' },
  { key: 'yellowCards', label: 'Amarillas' },
  { key: 'redCards', label: 'Rojas' },
  { key: 'offsides', label: 'Fueras de juego' },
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
  'marcador de referencia': 'Un resultado que representa el escenario principal del cálculo previo. Hay varios marcadores posibles alrededor de esa lectura.',
  'goles proyectados': 'Promedio orientativo para este cruce. Combina lo que suele marcar un equipo con lo que suele conceder su rival.',
  'ritmo de goles': 'Lectura del volumen de anotaciones que sugiere la suma de las proyecciones de ambos equipos.',
  'primer gol': 'El equipo que abre el marcador cambia las decisiones del rival, que pasa a necesitar al menos un gol para igualar.',
  'remates al arco': 'Disparos que llegaron al arco o acabaron en gol según el registro del proveedor.',
  'calidad de las ocasiones': 'El xG suma la probabilidad estimada de gol de los remates registrados. Mide el peligro que generaron, con el criterio del proveedor.',
  'balón detenido': 'Saques de esquina y faltas que permiten reorganizar el ataque antes de que se reanude el juego.',
  'disciplina': 'Faltas y tarjetas se cuentan por separado. Una falta puede sancionarse sin tarjeta.',
  'forma reciente': 'Describe cómo terminaron los últimos encuentros registrados antes del partido. Las dos muestras pueden tener rivales distintos.',
  'rendimiento por sede': 'Se compara al actual local solo en sus partidos en casa y al visitante solo en sus salidas previas.',
  'cruces directos': 'Partidos anteriores entre los dos clubes. Incluye ambas sedes cuando figuran en el historial verificado.',
  'fuentes de la muestra': 'Proveedores y registros cuyos datos se usaron para comparar los equipos antes de este encuentro.',
};

function matchSections({ teams, common, comparisons, edge, h2h, metrics, forecast }, match) {
  const { home, away } = teams;
  const favorite = forecast && forecast.direction !== 'balanced' ? teams[forecast.direction].name : null;
  const rival = forecast?.direction === 'home' ? away.name : home.name;
  const expectation = forecast?.expected;
  const goalTotal = expectation ? expectation.home + expectation.away : null;
  const tempo = goalTotal == null ? 'sin una proyección de goles' : goalTotal < 2.2 ? 'contenido'
    : goalTotal >= 3 ? 'abierto' : 'intermedio';
  const goalContext = expectation
    ? `La suma de la proyección es de ${matchNumber(goalTotal)} goles y dibuja un partido de ritmo ${tempo}. ${goalTotal < 2.2
      ? 'Con poco margen en el marcador, una sola ocasión clara puede decidir cómo se juega el resto del encuentro.'
      : goalTotal >= 3 ? 'La referencia admite que el partido se abra si los dos equipos consiguen sostener sus llegadas.'
        : 'Hay margen para que el encuentro se abra, especialmente si el equipo que queda atrás encuentra profundidad suficiente para responder.'}`
    : 'La evidencia disponible todavía deja abierta la cantidad de goles. La primera pauta será cuántas llegadas terminan con remates claros y si ambos equipos pueden repetirlas.';
  const scoreText = forecast?.score ? `${forecast.score.home}–${forecast.score.away}` : null;
  const leadReason = edge
    ? `${teams[edge].name} marcó en ${comparisons[edge].scored} de ${common} y su rival recibió en ${comparisons[edge === 'home' ? 'away' : 'home'].conceded} de ${common}. ${favorite && favorite !== teams[edge].name ? 'Ese patrón va en dirección distinta a la ventaja del modelo y deja abierta la posibilidad de un gol del otro lado.' : 'Ese patrón indica por dónde puede aparecer el primer desequilibrio si se repite ante el rival de este partido.'}`
    : 'La frecuencia de gol no separa claramente a los equipos en la muestra comparable. La ventaja se puede mover hacia el club que consiga convertir una posesión larga o una recuperación en un tiro desde dentro del área.';
  const final = FINISHED_STATUSES.has(match.status) && hasScore(match);
  const headline = favorite ? `La previa se inclina por ${favorite} ante ${rival}.`
    : forecast ? `La previa dibuja un partido parejo entre ${home.name} y ${away.name}.`
      : `Para el cruce de ${home.name} con ${away.name}, la cobertura disponible deja abierto el resultado.`;
  const figure = (title, caption, values, unit = '') => ({
    title, caption, labels: ['Local', 'Visita'], values, unit,
  });
  const diagram = (title, caption, labels) => ({ title, caption, labels, values: [] });
  const compare = key => metrics.find(metric => metric.key === key && SIDES.every(side => metric[side].count >= MIN_COMPARABLE));
  const evidence = metric => `${home.name} promedió ${matchNumber(metric.home.value)}${metric.suffix ?? ''} y ${away.name} ${matchNumber(metric.away.value)}${metric.suffix ?? ''}, sobre ${metric.home.count} y ${metric.away.count} partidos con dato.`;
  const technicalFigure = (metric, fallback) => metric
    ? figure(metric.label, 'Referencia de partidos previos empleada para leer este cruce.', SIDES.map(side => metric[side].value), metric.suffix)
    : fallback;
  const attack = compare('shotsOnTarget');
  const quality = compare('xg');
  const corners = compare('corners');
  const cards = compare('yellowCards');
  const attackLead = attack && Math.abs(attack.home.value - attack.away.value) >= 0.5
    ? teams[attack.home.value > attack.away.value ? 'home' : 'away'].name : null;
  const cornerLead = corners && Math.abs(corners.home.value - corners.away.value) >= 0.5
    ? teams[corners.home.value > corners.away.value ? 'home' : 'away'].name : null;
  const halfEvidence = SIDES.filter(side => teams[side].summary.halfCount >= MIN_COMPARABLE).map(side => {
    const { name, summary } = teams[side];
    return `${name} registró goles antes del descanso en ${summary.firstHalfGoals} de ${summary.halfCount}`;
  }).join('. ');
  const latestDirect = h2h[0];
  const latestMeeting = latestDirect
    ? `El registro más reciente es del ${latestDirect.day}. ${home.name} marcó ${latestDirect.gf} y ${away.name} ${latestDirect.ga}.`
    : 'El detalle de forma permite revisar a qué rivales enfrentó cada club y dónde se jugaron esos partidos.';
  const goalForm = ({ name, summary }) => summary.count
    ? `${name} marcó ${matchNumber(summary.goalsFor)} y recibió ${matchNumber(summary.goalsAgainst)} goles por partido`
    : null;
  const priorGoals = SIDES.map(side => goalForm(teams[side])).filter(Boolean);
  const form = ({ name, summary }) => summary.count
    ? `${name} registró ${summary.wins} victorias, ${summary.draws} empates y ${summary.losses} derrotas en ${summary.count} partidos`
    : `${name} aún no tiene resultados recientes disponibles`;
  const sections = [
    {
      id: 'lectura-rapida', kind: 'forecast', title: 'Pronóstico del encuentro',
      visual: expectation ? figure('Goles proyectados', 'Estimación previa por equipo para los dos lados del marcador.', SIDES.map(side => Math.round(expectation[side] * 10) / 10))
        : diagram('Cómo seguir el cruce', 'Fases que conviene observar cuando falta una proyección de goles.', ['Llegadas', 'Primer gol', 'Respuesta']),
      paragraphs: [
        `${final ? `El resultado final fue ${match.homeScore}–${match.awayScore}, en orden local–visitante. ` : ''}${headline} ${scoreText ? `El **marcador de referencia** es ${scoreText}. Es el escenario que mejor ilustra esta lectura entre los resultados que favorecen esa dirección.` : 'Un **marcador de referencia** requiere evidencia de anotación y defensa de los dos clubes. Todavía falta una base comparable para elegirlo.'} ${favorite ? `Para que la ventaja se traduzca en el resultado, ${favorite} tendría que convertir sus mejores llegadas y evitar que ${rival} encuentre espacio a la espalda tras una pérdida. Si el rival puede atacar ese espacio, el encuentro se acerca a un guion más parejo.` : 'La primera diferencia importante estaría en quién llega al área con opciones de remate después de recuperar el balón. Si ninguno domina esa zona, la lectura se inclina hacia un duelo de margen estrecho que puede resolverse en una acción aislada.'}`,
        `Los **goles proyectados** combinan la producción de un equipo con lo que suele conceder el otro. La comparación sirve para ubicar dónde puede nacer la ventaja en este cruce. ${leadReason} El marcador de referencia gana sentido si el club con más llegada consigue convertir esa frecuencia en ocasiones frente a este rival. Si acumula aproximaciones pero el defensor logra que todos los tiros salgan desde lejos, el partido podría exigir más paciencia de la que sugiere la proyección inicial.`,
      ],
    },
    {
      id: 'goles-y-mitades', kind: 'forecast', title: 'Cómo podría cambiar con el primer gol',
      visual: diagram('El efecto de abrir el marcador', 'Un gol cambia quién necesita atacar y qué espacios puede encontrar el otro equipo.', ['Igualdad', 'Primer gol', 'Reacción']),
      paragraphs: [
        `El **ritmo de goles** condiciona la respuesta de los dos equipos. ${goalContext} ${favorite ? `Si ${favorite} abre el marcador, ${rival} tendría que adelantar apoyos para empatar y la ventaja podría ampliarse si deja espacio al perder el balón.` : `Si ${home.name} o ${away.name} anota primero, conviene observar si el otro consigue contestar con llegadas propias o empieza a acumular ataques largos sin remate. El empate puede seguir siendo un escenario plausible si esa reacción produce ocasiones claras.`}`,
        `Si el **primer gol** tarda y el descanso llega con igualdad, un encuentro parejo puede pasar a depender de quién tolere mejor las pérdidas cuando ambos busquen el resultado. ${halfEvidence ? `${halfEvidence}. Ese antecedente sirve para contextualizar el comienzo, con la reserva de que el registro pertenece a otros partidos.` : 'La muestra al descanso todavía es corta. Para valorar cuándo se abre el partido, observa las ocasiones y las recuperaciones cerca del área al inicio de cada mitad.'} Si uno anota en la reanudación, el otro tendría menos tiempo para igualar y podría dejar espacios más grandes que antes de la pausa.`,
      ],
    },
    {
      id: 'ataque-y-control', kind: 'forecast', title: 'Dónde se puede abrir el partido',
      visual: technicalFigure(attack, diagram('De la recuperación al área', 'Secuencia de juego que puede romper el equilibrio.', ['Recuperación', 'Pase', 'Remate'])),
      paragraphs: [
        `Los **remates al arco** son la primera pista para ver si la ventaja proyectada se está materializando. ${attack ? evidence(attack) : 'El registro de disparos todavía no alcanza para separar a los equipos por volumen.'} ${attackLead ? `Si ${attackLead} reproduce esa mayor frecuencia ante este rival, podría tener más oportunidades de abrir el marcador. La señal pierde fuerza si el otro equipo le cierra el centro y le concede solo tiros desde ángulos incómodos.` : 'El partido se puede inclinar hacia quien transforme mejor sus aproximaciones en disparos claros. Al llegar a tres cuartos, importa si los apoyos se ofrecen a espaldas de la defensa o si el ataque tiene que reiniciar la jugada.'}`,
        `La **calidad de las ocasiones** puede explicar una victoria por poco margen aunque el otro equipo tenga más balón. ${quality ? evidence(quality) : 'La comparación de ocasiones de calidad todavía tiene cobertura incompleta para este encuentro.'} En el guion de mayor presión, las recuperaciones cerca del área podrían producir disparos antes de que el rival se reorganice. En un guion más prudente, una ocasión aislada tras un pase entre líneas puede pesar más que varios ataques posicionales. Para contrastar ambos escenarios en este encuentro, fíjate desde dónde llega el remate y cuántos defensores estaban colocados entre el balón y el arco.`,
      ],
    },
    {
      id: 'corners-y-tarjetas', kind: 'forecast', title: 'Qué puede cambiar el pronóstico',
      visual: technicalFigure(corners, diagram('Presión a balón detenido', 'Una serie de interrupciones puede cambiar dónde se juega el partido.', ['Presión', 'Córner', 'Rebote'])),
      paragraphs: [
        `El **balón detenido** puede darle una vía de gol al equipo que encuentre menos espacio en juego abierto. ${corners ? evidence(corners) : 'La cobertura de córners es parcial para este cruce y deja abierta la comparación.'} ${cornerLead ? `Si ${cornerLead} vuelve a forzar más saques de esquina, la lectura cambia cuando gana el primer contacto o mantiene el balón tras el despeje.` : 'Si cualquiera de los dos encadena córners, el momento decisivo será qué equipo controla el primer despeje y vuelve a poner el balón en el área.'} Con el marcador igualado, varias segundas jugadas seguidas pueden invertir quién lleva la iniciativa. Un córner aislado dice menos que la capacidad de mantener al rival defendiendo.`,
        `La **disciplina** también puede alterar el escenario. ${cards ? evidence(cards) : 'El registro disponible no permite anticipar una diferencia sostenida en amarillas.'} Una tarjeta temprana al defensor que cubre la banda más atacada podría limitar sus duelos y obligar a un compañero a salir de posición. Si el equipo con la ventaja proyectada es el que acumula pérdidas o concede faltas cerca del área, el otro tendría una forma de equilibrar el partido sin aumentar mucho su posesión. La lectura cambia cuando ese patrón se repite y genera ocasiones claras.`,
      ],
    },
    {
      id: 'forma-reciente', kind: 'history', title: 'Repaso de los últimos encuentros',
      visual: home.summary.count && away.summary.count
        ? figure('Victorias recientes', 'Partidos ganados en cada muestra. El detalle indica cuántos resultados están disponibles.', [home.summary.wins, away.summary.wins])
        : diagram('Qué cubre el historial', 'El registro distingue los resultados por equipo y por sede.', ['Resultados', 'Localía', 'Muestra']),
      paragraphs: [
        `La **forma reciente** se resume con hasta cinco marcadores por club. ${form(home)}. ${form(away)}. Las listas indican contra quién se disputó cada partido y muestran el marcador desde la perspectiva del equipo que se está leyendo. Los contextos cambian entre rivales y competiciones. ${priorGoals.length ? priorGoals.join('. ') + '.' : 'Las listas muestran qué registros faltan antes de comparar las trayectorias de los equipos.'}`,
        `El **rendimiento por sede** reúne ${home.venue.count} partidos de ${home.name} en casa y ${away.venue.count} de ${away.name} como visitante. El detalle compara goles a favor y en contra sin mezclar sedes. Los promedios de equipos con pocas observaciones pueden cambiar mucho por un solo resultado.`,
      ],
    },
    {
      id: 'historial-y-fuentes', kind: 'history', title: 'Cruces directos y fuentes',
      visual: diagram('De dónde salen los datos', 'Los registros se ordenan por marcador, sede y fuente.', ['Marcador', 'Sede', 'Fuente']),
      paragraphs: [
        `Los **cruces directos** ${h2h.length ? `reúnen ${h2h.length} marcadores anteriores entre ${home.name} y ${away.name}` : 'todavía no tienen marcadores verificados en el registro de este encuentro'}. Cuando están disponibles, la tabla conserva el orden local y visitante de cada fecha. Los cruces más antiguos pueden pertenecer a otras plantillas o momentos de la temporada. ${latestMeeting}`,
        `Las **fuentes de la muestra** acompañan el detalle. Cada promedio utiliza solo partidos que traen la cifra correspondiente. ${forecast?.directCount ? 'Los enfrentamientos recientes aportan un ajuste secundario al análisis del partido.' : 'La forma de cada club ante distintos rivales sostiene la comparación si faltan cruces útiles.'} Las cifras que aparecen en el repaso corresponden a partidos disputados antes de esta ficha.`,
      ],
    },
  ];
  const escape = text => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const annotated = annotateEditorialProse(sections.map(section => section.paragraphs.map(paragraph =>
    `<p>${escape(paragraph).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</p>`).join('')),
  null, Object.entries(definitions).map(([term, definition]) => ({ term, definition })));
  return sections.map((section, index) => ({ ...section, html: annotated[index] }));
}
