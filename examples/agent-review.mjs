import { classify, refineWithContext } from '../src/index.js';

// This simulates model output. No credentials, model call, or data writes.
const source = 'Project: Help Center Refresh\nAction: Verify the password-reset links by 2027-02-12.';
const item = { id: 'meeting', source };
const lookupForCurrentWorkspace = new Map([
  ['support-checklist', { source: 'The support checklist includes password-reset links and redirects.' }],
]);
const proposal = {
  category: 'Project',
  tags: ['support', 'password-reset'],
  project: 'Help Center Refresh',
  review: true,
  links: [{
    target: 'support-checklist',
    explanation: 'The meeting and checklist both mention password-reset links.',
    sourceEvidence: 'Verify the password-reset links',
    targetEvidence: 'includes password-reset links and redirects',
  }],
};
const base = classify(source, '2027-02-05');
const check = value => refineWithContext(base, value, item, id => lookupForCurrentWorkspace.get(id) ?? null);
const revised = props => ({ ...proposal, links: [{ ...proposal.links[0], ...props }] });
const matchingQuote = await check(proposal);
const alteredQuote = await check(revised({ targetEvidence: 'requires a new password system' }));
const outOfScopeTarget = await check(revised({ target: 'other-workspace-note' }));
if (!matchingQuote || alteredQuote !== null || outOfScopeTarget !== null) throw new Error('Unexpected proposal check result.');
console.log(JSON.stringify({ matchingQuote, alteredQuote, outOfScopeTarget }, null, 2));
// The host still decides whether the matched passages support the proposal.
