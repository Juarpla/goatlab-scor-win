import { readFileSync, writeFileSync } from 'node:fs';

const MAX_RUNS = 200;

function readHealth(file) {
  const health = JSON.parse(readFileSync(file, 'utf8'));
  if (!Number.isFinite(Date.parse(health?.updatedAt)) || !Array.isArray(health.runs)
    || health.runs.some(run => !Number.isFinite(Date.parse(run?.at)))) {
    throw new Error('Invalid telemetry history');
  }
  return health;
}

// Git expects the merged contents in %A. Both writers append run records and
// trim the same bounded history, so keep the newest distinct records from both.
const [currentPath, incomingPath] = process.argv.slice(2);
try {
  const current = readHealth(currentPath);
  const incoming = readHealth(incomingPath);
  const updatedAt = Date.parse(current.updatedAt) >= Date.parse(incoming.updatedAt)
    ? current.updatedAt : incoming.updatedAt;
  const distinct = new Map([...current.runs, ...incoming.runs].map(run => [JSON.stringify(run), run]));
  const runs = [...distinct.values()]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(-MAX_RUNS);
  writeFileSync(currentPath, JSON.stringify({ updatedAt, runs }, null, 2) + '\n');
} catch (error) {
  console.error(`Could not merge llm-health.json: ${error.message}`);
  process.exitCode = 1;
}
