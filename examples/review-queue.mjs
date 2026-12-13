import { readFileSync } from 'node:fs';
import { classify } from '../src/index.js';

const note = readFileSync(new URL('./meeting.md', import.meta.url), 'utf8');
const result = classify(note, '2027-02-05');
const queues = { datedDrafts: [], needsReview: [] };
for (const item of result.commitments) {
  const queue = item.due === null ? queues.needsReview : queues.datedDrafts;
  queue.push(item);
}
console.log(JSON.stringify({ noteNeedsReview: result.review, ...queues }, null, 2));
// A dated draft is not an approval to write to a task manager.
