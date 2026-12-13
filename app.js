import { classify, refineWithContext } from './organization.js';

const el = (id) => document.getElementById(id);
const fixtures = {
  meeting: {
    source: "Project: Help Center Refresh\nDecision: Keep the old support links working during the launch.\nDiscussion: The help page audit is complete.\nAction: Verify the password-reset links by 2027-02-12.\nTODO: Ask the support team for feedback by next Friday.\nAction: Draft the release checklist.\nStatus: Test accounts only. No customer data was reviewed.\n",
    target: 'The support checklist includes password-reset links and redirects.',
    left: 'Verify the password-reset links',
    right: 'includes password-reset links and redirects',
    reference: '2027-02-05',
  },
  commitments: {
    source: 'Project: River Sensor\nAction: Compare the baseline readings by 2027-01-16.\nTODO: Label the calibration kit by next week.',
    target: 'The calibration kit contains synthetic reference samples. Recheck the kit before the field trial.',
    left: 'Label the calibration kit',
    right: 'calibration kit contains synthetic reference samples',
  },
  research: {
    source: 'Materials experiment: Measure expansion under a fixed load.\nI will compare the two coupons by 2027-01-20.',
    target: 'The two coupons were cut from the same synthetic test sheet.',
    left: 'compare the two coupons',
    right: 'two coupons were cut from the same',
  },
  blank: {source:'',target:'',left:'',right:''},
};
const limits = (text) => new TextEncoder().encode(text).length <= 1_048_576;
function node(tag, text, className) {
  const n = document.createElement(tag);
  n.textContent = text;
  if (className) n.className = className;
  return n;
}
function update(id, message, error = false) {
  const n = el(id);
  n.textContent = message;
  n.classList.toggle('error', error);
}
function getAnalysis() {
  const source = el('source').value;
  const ref = el('reference').value;
  if (!source.trim()) throw new Error('Add note text to analyze.');
  if (!limits(source)) throw new Error('Keep the note under 1 MiB.');
  const d = new Date(ref);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ref) || !Number.isFinite(+d) || d.toISOString().slice(0,10) !== ref) {
    throw new Error('Choose a valid reference date.');
  }
  return {source, result:classify(source, ref)};
}
function analyze() {
  const out = el('output');
  out.replaceChildren();
  el('json').textContent = '';
  el('json-panel').hidden = true;
  try {
    const {result:r} = getAnalysis();
    update('status', r.review ? 'Review suggested' : 'No review flag');
    out.append(node('p', r.category + (r.project ? ' · ' + r.project : ''), 'meta'));
    if (r.tags.length) {
      const tags = node('div','','tags');
      tags.setAttribute('aria-label','Tags');
      for (const tag of r.tags) tags.append(node('span',tag,'tag'));
      out.append(tags);
    }
    for (const c of r.commitments) {
      const card = node('div','','commit');
      card.append(node('strong',c.action),node('small', c.due ? 'Due ' + c.due : c.dueText ? 'Unresolved: ' + c.dueText : 'No deadline found'),node('blockquote',c.evidence));
      out.append(card);
    }
    if (!r.commitments.length) out.append(node('p','No explicit commitments detected.','hint'));
    el('json').textContent = JSON.stringify(r, null, 2);
    el('json-panel').hidden = false;
  } catch(error) {
    update('status', error.message, true);
  }
}
function loadFixture() {
  const f = fixtures[el('sample').value];
  for (const [id,value] of [['source',f.source],['target',f.target],['source-quote',f.left],['target-quote',f.right]]) el(id).value = value;
  el('reference').value = f.reference || '2027-01-05';
  update('link-status','');
  analyze();
}
async function inspectLink() {
  const sourceQuote = el('source-quote').value;
  const targetQuote = el('target-quote').value;
  const target = el('target').value;
  try {
    const {source, result} = getAnalysis();
    if (!target.trim()) throw new Error('Add the target note.');
    if (!limits(target)) throw new Error('Keep the target note under 1 MiB.');
    if ([sourceQuote,targetQuote].some(q => q.trim().length < 8 || q.length > 300)) {
      throw new Error('Enter two quotes with at least 8 and at most 300 characters.');
    }
    const checked = await refineWithContext(result, {
      category: result.category, tags:result.tags, project:result.project, review:result.review,
      links:[{target:'target', explanation:'Demo proposal based on the two quoted passages.', sourceEvidence:sourceQuote,targetEvidence:targetQuote}],
    }, {id:'source',source}, (id) => id === 'target' ? {source:target} : null);
    update('link-status', checked ? 'Match: both quotes occur verbatim.' : 'No match: at least one quote is missing or altered.', !checked);
  } catch(error) {
    update('link-status',error.message,true);
  }
}
el('sample').addEventListener('change', loadFixture);
el('analyze').addEventListener('click', analyze);
el('check-link').addEventListener('click', inspectLink);
for (const id of ['source','reference','target','source-quote','target-quote']) {
  el(id).addEventListener('input', () => update('link-status',''));
}
for (const id of ['source','reference']) {
  el(id).addEventListener('input', () => {
    el('output').replaceChildren();
    el('json').textContent = '';
    el('json-panel').hidden = true;
    update('status','Note edited. Analyze to refresh.');
  });
}
loadFixture();
