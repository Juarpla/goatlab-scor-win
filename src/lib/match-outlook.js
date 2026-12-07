import { leagueName } from './leagues.js';
import { predictGoals } from './predictions.js';
import { sameClub } from './teams.js';

const DAY = 86_400_000;
const DOMESTIC_LEAGUES = ['laliga', 'premier'];
const SIDES = ['home', 'away'];
const MIN_FORM = 3;
const MIN_SEASON = 5;
const MAX_FORM_AGE = 180 * DAY;
const MAX_TABLE_AGE = 45 * DAY;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const pointsPerGame = row => Number.isFinite(row.points) && row.played > 0 ? row.points / row.played : null;

function standingFor(team, competition, tables, cutoff) {
  const candidates = [...new Set([...DOMESTIC_LEAGUES, competition])];
  for (const id of candidates) {
    const table = tables[id];
    const updatedAt = Date.parse(table?.updatedAt);
    if (!Number.isFinite(updatedAt) || updatedAt >= cutoff || cutoff - updatedAt > MAX_TABLE_AGE) continue;
    const records = table.rows?.filter(row => sameClub(row.team, team)) ?? [];
    if (records.length !== 1) continue;
    const row = records[0];
    if (!Number.isInteger(row.position) || row.position < 1 || !Number.isInteger(row.played) || row.played < 0) continue;
    return {
      competition: id,
      league: leagueName(id) ?? id,
      position: row.position,
      played: row.played,
      pointsPerGame: pointsPerGame(row),
      goalsFor: row.goalsFor,
      goalsAgainst: row.goalsAgainst,
      source: table.provider ?? null,
      comparable: !Object.keys(table.groups ?? {}).length,
    };
  }
  return null;
}

function recentRates(games, venue, standing) {
  const tableAvailable = standing?.played >= MIN_SEASON &&
    [standing.goalsFor, standing.goalsAgainst].every(value => Number.isFinite(value) && value >= 0);
  if (games.length < MIN_FORM && !tableAvailable) return null;

  // A recent game in the corresponding venue weighs 1.5, without counting it twice.
  // Season averages anchor small samples and can supply a side with sparse results.
  const seasonWeight = tableAvailable ? 2 : 0;
  const weights = games.map(game => game.side === venue ? 1.5 : 1);
  const weight = weights.reduce((sum, entry) => sum + entry, seasonWeight);
  const rate = (key, seasonGoals) => (games.reduce((sum, row, index) => sum + row[key] * weights[index], 0) +
    (tableAvailable ? seasonWeight * seasonGoals / standing.played : 0)) / weight;
  return {
    scored: rate('gf', standing?.goalsFor),
    conceded: rate('ga', standing?.goalsAgainst),
    usedSeason: tableAvailable,
  };
}

export function buildMatchOutlook({ match, teams, h2h, tables, cutoff, now }) {
  const kickoff = Date.parse(match.kickoff);
  const standings = Object.fromEntries(SIDES.map(side => [
    side, standingFor(match[side], match.competition, tables, cutoff),
  ]));
  const leading = { standings, forecast: null };
  if (!Number.isFinite(kickoff) || !Number.isFinite(cutoff)) return leading;

  const neutral = match.neutral === true || match.detail?.neutral === true;
  const profile = Object.fromEntries(SIDES.map(side => {
    const recent = teams[side].recent.filter(row => cutoff - Date.parse(row.day) <= MAX_FORM_AGE);
    const venueCount = neutral ? 0 : recent.filter(row => row.side === side).length;
    return [side, { recent, venueCount, rates: recentRates(recent, neutral ? null : side, standings[side]) }];
  }));
  // This is a pre-match scenario. Archived and live pages label it accordingly.
  if (!profile.home.rates || !profile.away.rates) return leading;
  const h2hRecent = h2h.filter(row => cutoff - Date.parse(row.day) <= 730 * DAY);
  const direct = h2hRecent.length >= 2 ? h2hRecent : [];
  const sharedTable = standings.home && standings.away &&
    standings.home.competition === standings.away.competition &&
    standings.home.comparable && standings.away.comparable && SIDES.every(side =>
      standings[side].played >= MIN_SEASON && Number.isFinite(standings[side].pointsPerGame));
  const tableTilt = sharedTable ? clamp((standings.home.pointsPerGame - standings.away.pointsPerGame) * 0.06, -0.12, 0.12) : 0;
  const expected = {};
  for (const side of SIDES) {
    const opponent = side === 'home' ? 'away' : 'home';
    const own = profile[side].rates;
    const opposing = profile[opponent].rates;
    const recentRate = (own.scored + opposing.conceded) / 2;
    const directGoals = direct.reduce((sum, row) => sum + (side === 'home' ? row.gf : row.ga), 0);
    const blended = direct.length ? recentRate * 0.9 + 0.1 * directGoals / direct.length : recentRate;
    expected[side] = clamp(blended * (1 + (side === 'home' ? tableTilt : -tableTilt)), 0.15, 4.5);
  }

  const model = predictGoals(expected.home, expected.away);
  const balanced = model.draw >= Math.max(model.homeWin, model.awayWin) || Math.abs(model.homeWin - model.awayWin) < 0.08;
  const direction = balanced ? 'balanced' : model.homeWin > model.awayWin ? 'home' : 'away';
  const score = direction === 'balanced' ? model.scores[0] : model.scores.find(row =>
    direction === 'home' ? row.home > row.away : row.away > row.home);
  return {
    standings,
    forecast: {
      direction, score, expected, directCount: direct.length,
      recentCounts: Object.fromEntries(SIDES.map(side => [side, profile[side].recent.length])),
      venueCounts: Object.fromEntries(SIDES.map(side => [side, profile[side].venueCount])),
      seasonUsed: Object.fromEntries(SIDES.map(side => [side, profile[side].rates.usedSeason])),
      sharedTable: Boolean(sharedTable),
      previous: now >= kickoff,
    },
  };
}
