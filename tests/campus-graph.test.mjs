import test from 'node:test';
import assert from 'node:assert/strict';
import { runCampusUnitTests } from '../js/unit-tests.js';

const cases = runCampusUnitTests();

for (const tc of cases) {
  test(`${tc.id} · ${tc.operation} (${tc.input})`, () => {
    assert.equal(tc.passed, true, `Expected "${tc.expected}", got "${tc.actual}"`);
  });
}
