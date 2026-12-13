'use strict';

// Promptfoo supplies a trusted test fixture here; it does not grant any access
// to other notes. Keep this example local and use synthetic data only.
module.exports = async function checkExpectedQuoteOutcome(output, context) {
  const { classify, refineWithContext } = await import('../../src/index.js');
  const { left, right, expected } = context.vars;
  const base = classify(left, '2027-02-10');
  let proposal;
  try { proposal = typeof output === 'string' ? JSON.parse(output) : output; }
  catch { return { pass: false, score: 0, reason: 'Expected a JSON proposal.' }; }
  const result = await refineWithContext(base, {
    category: base.category, tags: base.tags, project: base.project, review: base.review,
    links: [proposal],
  }, { id: 'source', source: left }, id => id === 'target' ? { id, source: right } : null);
  const observed = result?.links.length ? 'match' : 'reject';
  return { pass: expected === observed, score: Number(expected === observed),
    reason: `Expected ${expected}; observed ${observed}. Measures exact quote presence only.` };
};
