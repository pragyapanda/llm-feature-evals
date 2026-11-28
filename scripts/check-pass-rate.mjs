// Reads a promptfoo results file, prints a markdown summary per prompt and model,
// and exits 1 if the overall pass rate is below the threshold in eval-threshold.json.
//
// Usage: node scripts/check-pass-rate.mjs [results.json] [eval-threshold.json]
// If GITHUB_STEP_SUMMARY is set (GitHub Actions), the summary is appended there too.

import { readFileSync, appendFileSync } from 'node:fs';

const resultsPath = process.argv[2] ?? 'results/latest.json';
const thresholdPath = process.argv[3] ?? 'eval-threshold.json';

const { min_pass_rate: minPassRate } = JSON.parse(readFileSync(thresholdPath, 'utf8'));
const rows = JSON.parse(readFileSync(resultsPath, 'utf8')).results.results;

const pct = (x) => `${(x * 100).toFixed(1)}%`;
const groups = new Map();
for (const r of rows) {
  // promptfoo stores file prompt labels as "v1: prompts/v1.txt: <text>", so keep the part before the first colon.
  const prompt = String(r.prompt?.label ?? '?').split(':')[0];
  const key = `${prompt} | ${r.provider?.label || r.provider?.id || '?'}`;
  const g = groups.get(key) ?? { total: 0, passed: 0, latency: 0, cost: 0, failures: [] };
  g.total += 1;
  g.latency += r.latencyMs ?? 0;
  g.cost += r.cost ?? 0;
  if (r.success) g.passed += 1;
  else {
    const failed = (r.gradingResult?.componentResults ?? [])
      .filter((c) => !c.pass)
      .map((c) => `${c.assertion?.metric ?? c.assertion?.type}: ${c.reason}`);
    g.failures.push(`${r.testCase?.description ?? 'test'}: ${failed.join('; ') || r.error || 'failed'}`);
  }
  groups.set(key, g);
}

const passed = rows.filter((r) => r.success).length;
const passRate = rows.length ? passed / rows.length : 0;
const ok = passRate >= minPassRate;

const lines = [
  `## LLM eval: ${ok ? 'PASS' : 'FAIL'}`,
  '',
  `Overall pass rate ${pct(passRate)} (${passed}/${rows.length}). Threshold ${pct(minPassRate)} from \`${thresholdPath}\`.`,
  '',
  '| Prompt | Model | Pass rate | Avg latency (ms) | Avg cost per call ($) |',
  '| --- | --- | --- | --- | --- |',
];
for (const [key, g] of groups) {
  const [prompt, model] = key.split(' | ');
  lines.push(`| ${prompt} | ${model} | ${pct(g.passed / g.total)} (${g.passed}/${g.total}) | ${Math.round(g.latency / g.total)} | ${(g.cost / g.total).toFixed(5)} |`);
}
lines.push('', '<details><summary>Failures (first 5 per combination)</summary>', '');
for (const [key, g] of groups) {
  for (const f of g.failures.slice(0, 5)) lines.push(`- **${key}**, ${f.replace(/\s+/g, ' ').slice(0, 300)}`);
}
lines.push('', '</details>', '');

const summary = lines.join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
process.exit(ok ? 0 : 1);
