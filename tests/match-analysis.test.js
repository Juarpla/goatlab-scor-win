import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import { buildMatchAnalysis } from '../src/lib/match-analysis.js';
import { editorialProseWords } from '../src/lib/editorial.js';
import { predictGoals } from '../src/lib/predictions.js';

const match = { id: 'test-1', home: 'Arsenal FC', away: 'Liverpool FC', kickoff: '2026-12-06T20:00:00Z' };
const now = Date.parse('2026-12-06T16:00:00Z');
const result = (date, home, away, homeScore, awayScore, more = {}) => ({ date, home, away, homeScore, awayScore, ...more });

test('recent form excludes future, ambiguous same-day, and contradictory scores', () => {
  const recent = result('2026-12-02', 'Arsenal', 'Liverpool', 2, 1, { halfTime: { home: 1, away: 0 } });
  const live = result('2026-12-06T14:00:00Z', 'Arsenal', 'Chelsea', 0, 1, { status: '1H' });
  const results = [
    recent, live,
    result('2026-12-06', 'Arsenal', 'Aston Villa', 1, 0),
    result('2026-12-06T18:00:00Z', 'Arsenal', 'Brighton', 5, 0),
    result('2026-12-01', 'Arsenal', 'Fulham', 0, 0),
  ];
  const fixture = { ...match, lastMatches: { home: [
    recent, result('2026-12-01', 'Arsenal', 'Fulham', 1, 0),
  ] } };
  const data = buildMatchAnalysis({ match: fixture, results, now });
  assert.equal(data.teams.home.summary.count, 1);
  assert.equal(data.teams.away.summary.count, 1);
  assert.equal(data.h2h.length, 1);
  assert.equal(data.teams.home.summary.firstHalfGoals, 1);
  assert.equal(data.edge, null);
});

test('observed technical averages preserve genuine zeroes and ignore missing or imputed values', () => {
  const history = [
    result('2026-12-02', match.home, 'Fulham', 0, 0, { statistics: {
      home: { corners: 0, xg: 0.4 }, away: {}, xgEstimated: true, source: 'Bzzoiro',
    } }),
    result('2026-12-01', 'Brighton', match.home, 2, 2, { statistics: {
      home: { corners: 8 }, away: { corners: 5, xg: 1 }, source: 'Bzzoiro',
    } }),
    result('2026-11-30', match.home, 'Sunderland', 0, 1, { statistics: {
      home: { corners: null }, away: { corners: 4 },
    } }),
  ];
  const { metrics } = buildMatchAnalysis({ match, history, now });
  assert.deepEqual(metrics.find(metric => metric.key === 'corners').home, { value: 2.5, count: 2, sources: ['Bzzoiro'] });
  assert.deepEqual(metrics.find(metric => metric.key === 'xg').home, { value: 1, count: 1, sources: ['Bzzoiro'] });
  assert.equal(metrics.find(metric => metric.key === 'corners').away.value, null);
});

test('only the exact historically evaluated model and approved indicators can project', () => {
  const snapshot = { id: match.id, kickoff: match.kickoff, updatedAt: '2026-12-06T13:00:00Z',
    inputs: { lambdaSource: 'Poisson', lambdas: { home: 1.5, away: 1.1 }, sample: { home: 4, away: 5 } },
    markets: { oneX2: { home: 0.99, draw: 0.005, away: 0.005 } },
  };
  const passing = { sampleSize: 210, brierScore: 0.2, baselineBrierScore: 0.25 };
  const evaluation = { evaluatedAt: '2026-12-06T13:00:00Z', poisson: {
    oneX2: passing, over25: { ...passing, sampleSize: 176 }, btts: { ...passing, brierScore: 0.25 },
  } };
  const projections = input => buildMatchAnalysis({ match, snapshot: input, evaluation, now }).projections;
  const published = projections(snapshot);
  assert.equal(published.length, 3);
  assert.equal(published[0].value, predictGoals(1.5, 1.1).homeWin);
  assert.deepEqual(projections({ ...snapshot, updatedAt: match.kickoff }), []);
  assert.deepEqual(projections({ ...snapshot, updatedAt: '2026-12-06T17:00:00Z' }), []);
  assert.deepEqual(projections({ ...snapshot, inputs: { ...snapshot.inputs, lambdaSource: 'Media-liga' } }), []);
});

test('captured and sparse fixtures devote about three quarters of the editorial prose to the outlook', () => {
  const read = path => JSON.parse(readFileSync(new URL(`../public/${path}`, import.meta.url), 'utf8'));
  const results = read('data/results.json').results;
  const history = read('data/history-stats.json').rows;
  const evaluation = read('data/evaluation-report.json');
  const tables = read('data/standings.json');
  for (const fixture of [...read('data/fixtures.json').matches, { ...match, home: 'Equipo de prueba A', away: 'Equipo de prueba B' }]) {
    const path = `match-probabilities/${fixture.id}.json`;
    const snapshot = existsSync(new URL(`../public/${path}`, import.meta.url)) ? read(path) : null;
    const { sections } = buildMatchAnalysis({ match: fixture, results, history, snapshot, evaluation, tables, now: Date.parse(fixture.kickoff) });
    const words = kind => editorialProseWords(sections.filter(section => !kind || section.kind === kind)
      .map(section => section.html).join(''));
    assert.ok(words() >= 800, fixture.id);
    assert.deepEqual(sections.map(section => section.kind), ['forecast', 'forecast', 'forecast', 'forecast', 'history', 'history']);
    const share = words('forecast') / words();
    assert.ok(share >= 0.72 && share <= 0.78, `${fixture.id}: ${share}`);
    for (const section of sections) {
      assert.ok(section.visual.caption);
      assert.equal((section.html.match(/<p>/g) ?? []).length, 2);
      assert.match(section.html, /<button class="editorial-term".+<strong>/);
      assert.equal((section.html.match(/<strong>/g) ?? []).length, (section.html.match(/class="editorial-term"/g) ?? []).length);
    }
  }
});

const noDirect = [
  result('2026-12-04', 'Arsenal', 'Chelsea', 3, 0),
  result('2026-12-01', 'Aston Villa', 'Arsenal', 0, 2),
  result('2026-11-28', 'Arsenal', 'Brighton', 2, 1),
  result('2026-12-03', 'Sunderland', 'Liverpool', 2, 0),
  result('2026-11-30', 'Liverpool', 'Newcastle', 1, 2),
  result('2026-11-27', 'Fulham', 'Liverpool', 2, 1),
];
const standings = {
  premier: { updatedAt: '2026-12-05T13:00:00Z', rows: [
    { team: 'Arsenal', position: 1, played: 10, points: 25, goalsFor: 22, goalsAgainst: 6 },
    { team: 'Liverpool', position: 10, played: 10, points: 14, goalsFor: 12, goalsAgainst: 17 },
  ] },
};

test('a match with no head-to-head still gets an explained result scenario from recent form', () => {
  const data = buildMatchAnalysis({ match, results: noDirect, now });
  assert.equal(data.h2h.length, 0);
  assert.equal(data.forecast.direction, 'home');
  assert.ok(data.forecast.score.home > data.forecast.score.away);
  assert.deepEqual(data.forecast.recentCounts, { home: 3, away: 3 });
  assert.deepEqual(data.forecast.venueCounts, { home: 2, away: 2 });
  assert.equal(data.forecast.directCount, 0);
  assert.deepEqual(data.projections, []);
  const neutral = buildMatchAnalysis({ match: { ...match, neutral: true }, results: noDirect, now });
  assert.deepEqual(neutral.forecast.venueCounts, { home: 0, away: 0 });
});

test('verified league tables contribute to a forecast and cover a short team sample', () => {
  const data = buildMatchAnalysis({ match, results: noDirect, tables: standings, now });
  const withoutTable = buildMatchAnalysis({ match, results: noDirect, now });
  assert.equal(data.standings.home.position, 1);
  assert.equal(data.standings.home.pointsPerGame, 2.5);
  assert.equal(data.forecast.sharedTable, true);
  assert.notDeepEqual(data.forecast.expected, withoutTable.forecast.expected);
  const sparse = buildMatchAnalysis({ match, results: noDirect.slice(0, 1), tables: standings, now });
  assert.ok(sparse.forecast);
  assert.deepEqual(sparse.forecast.recentCounts, { home: 1, away: 0 });
  assert.deepEqual(sparse.forecast.seasonUsed, { home: true, away: true });
  assert.equal(buildMatchAnalysis({ match, results: noDirect.slice(0, 1), now }).forecast, null);
  const future = { premier: { ...standings.premier, updatedAt: '2026-12-06T22:00:00Z' } };
  const archived = { ...match, status: 'FT', homeScore: 0, awayScore: 1 };
  const archivedData = buildMatchAnalysis({ match: archived, results: noDirect, tables: future, now: Date.parse('2026-12-07') });
  assert.equal(archivedData.standings.home, null);
  assert.equal(archivedData.forecast.previous, true);
  assert.equal(archivedData.forecast.direction, 'home');
});

test('standings from separate leagues give context without a cross-league comparison', () => {
  const tables = {
    premier: { ...standings.premier, rows: [standings.premier.rows[0]] },
    laliga: { ...standings.premier, rows: [standings.premier.rows[1]] },
  };
  const data = buildMatchAnalysis({ match: { ...match, competition: 'champions' }, results: noDirect, tables, now });
  assert.equal(data.standings.home.competition, 'premier');
  assert.equal(data.standings.away.competition, 'laliga');
  assert.equal(data.forecast.sharedTable, false);
});

test('only recent head-to-head results adjust the goal outlook', () => {
  const prior = [
    result('2025-12-06', 'Arsenal', 'Liverpool', 1, 5),
    result('2025-11-06', 'Liverpool', 'Arsenal', 3, 0),
    result('2024-01-12', 'Arsenal', 'Liverpool', 5, 0),
  ];
  const data = buildMatchAnalysis({ match, results: [...noDirect, ...prior], now });
  assert.equal(data.h2h.length, 3);
  assert.equal(data.forecast.directCount, 2);
  assert.ok(data.forecast.expected.away > buildMatchAnalysis({ match, results: noDirect, now }).forecast.expected.away);
});
