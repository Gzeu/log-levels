import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, formatText, formatJson } from '../src/core.js';

const EXAMPLE = "2026-01-01T10:00:00Z INFO server started\n2026-01-01T10:00:01Z ERROR db connection refused id=17\n2026-01-01T10:00:02Z ERROR db connection refused id=18\n2026-01-01T10:00:03Z WARN retry scheduled\n2026-01-01T10:00:04Z ERROR db connection refused id=19\n";
test('analyzes the bundled example', () => {
  const r = analyze(EXAMPLE);
  assert.ok(r && typeof r.summary === 'string');
  assert.ok(Array.isArray(r.items));
  const check = function(r, assert) {
      assert.equal(r.metrics.ERROR, 3);
      assert.ok(r.items.some(x => x.id === "ERROR_CLUSTER" && x.where === "x3"));
    };
  check(r, assert);
});
test('formats text and JSON reports', () => {
  const r = analyze(EXAMPLE);
  assert.match(formatText(r), /Log Levels/);
  assert.equal(JSON.parse(formatJson(r)).items.length, r.items.length);
});
test('handles empty input without throwing', () => {
  const r = analyze('');
  assert.ok(Array.isArray(r.items));
});
