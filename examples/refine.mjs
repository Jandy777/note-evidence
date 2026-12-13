import { classify, refineWithContext } from '../src/index.js';

const source = 'Project: River Sensor\nAction: Check the calibration kit by 2027-01-16.';
const current = { id: 'draft', source };
const permittedNotes = new Map([
  ['baseline', { source: 'The calibration kit contains synthetic reference samples.' }],
]);
const draft = {
  category: 'Project', tags: ['calibration'], project: 'River Sensor', review: false,
  links: [{
    target: 'baseline',
    explanation: 'Both passages refer to the calibration kit.',
    sourceEvidence: 'Check the calibration kit',
    targetEvidence: 'calibration kit contains synthetic reference samples',
  }],
};
const metadata = await refineWithContext(
  classify(source, '2027-01-01'), draft, current,
  async (id) => permittedNotes.get(id) ?? null,
);
if (!metadata) throw new Error('Example refinement was rejected.');
console.log(JSON.stringify(metadata, null, 2));
