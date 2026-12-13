import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { classify } from '../src/index.js';

function run(file) {
  const output = execFileSync(process.execPath, [fileURLToPath(new URL('../examples/' + file, import.meta.url))], { encoding: 'utf8' });
  return JSON.parse(output);
}
test('meeting notes preserve the line, distinguish undated and relative deadlines, and ignore prose', () => {
  const note = readFileSync(new URL('../examples/meeting.md', import.meta.url), 'utf8');
  const result = classify(note.replaceAll('\n', '\r\n'), '2027-02-05');
  assert.deepEqual(result.commitments.map(x => [x.due, x.dueText]), [['2027-02-12', '2027-02-12'], [null, 'next Friday'], [null, null]]);
  assert.equal(result.commitments[0].evidence, 'Action: Verify the password-reset links by 2027-02-12.');
  assert.equal(result.commitments.length, 3);
  assert.equal(result.review, true);
  const queues = run('review-queue.mjs');
  assert.deepEqual(queues.datedDrafts, result.commitments.slice(0, 1));
  assert.deepEqual(queues.needsReview, result.commitments.slice(1));
});
test('agent example accepts literal evidence but rejects a paraphrase or an unavailable source', () => {
  const result = run('agent-review.mjs');
  assert.equal(result.matchingQuote.links[0].target, 'support-checklist');
  assert.equal(result.matchingQuote.commitments[0].due, '2027-02-12');
  assert.equal(result.alteredQuote, null);
  assert.equal(result.outOfScopeTarget, null);
});
