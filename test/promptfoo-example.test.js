import test from 'node:test';
import assert from 'node:assert/strict';
import check from '../examples/promptfoo/assert.cjs';

test('the optional Echo callback distinguishes quote presence from explanation accuracy', async () => {
  const left = 'Project: Help Center\nAction: Review the migration guide by 2027-02-12.';
  const right = 'The migration guide draft is waiting on technical review.';
  const proposed = {
    target: 'target', explanation: 'All reviewers approved the migration guide.',
    sourceEvidence: 'Review the migration guide', targetEvidence: 'waiting on technical review',
  };
  const run = (output, expected) => check(output, { vars: {left, right, expected} });
  assert.equal((await run(JSON.stringify(proposed), 'match')).pass, true);
  assert.equal((await run({...proposed, targetEvidence: 'waiting on editorial review'}, 'reject')).pass, true);
  assert.equal((await run({...proposed, target: 'not-supplied'}, 'reject')).pass, true);
  assert.equal((await run('not JSON', 'reject')).pass, false);
});
