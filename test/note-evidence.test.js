import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MAX_SOURCE_BYTES, classify, refine, relationship, refineWithContext } from '../src/index.js';

const date = '2027-01-01';
const item = { id: 'draft', source: 'Project: River Sensor\nAction: Set the calibration kit by 2027-01-16.' };
const base = classify(item.source, date);
const value = {
  category: 'Project', tags: ['Calibration', 'calibration'], project: 'River Sensor', review: false,
  links: [{
    target: 'baseline', explanation: 'Both passages refer to the calibration kit.',
    sourceEvidence: 'Set the calibration kit', targetEvidence: 'calibration kit needs a reference sample',
  }],
};
const scoped = async (id) => id === 'baseline' ? { source: 'The calibration kit needs a reference sample.' } : null;
const cli = fileURLToPath(new URL('../bin/note-evidence.js', import.meta.url));

test('classifies reproducibly and preserves verbatim evidence and reference date', () => {
  assert.deepEqual(classify(item.source, date), base);
  assert.equal(base.project, 'River Sensor');
  assert.deepEqual(base.commitments[0], {
    action: 'Set the calibration kit', due: '2027-01-16', dueText: '2027-01-16',
    evidence: 'Action: Set the calibration kit by 2027-01-16.', reference: date,
  });
});
test('flags impossible and ambiguous deadlines rather than inferring dates', () => {
  const result = classify('Project: Beach\nTODO: Check equipment by 2027-02-29.\nAction: Pack supplies by next week.', date);
  assert.equal(result.review, true);
  assert.deepEqual(result.commitments.map(({ due }) => due), [null, null]);
});
test('rejects invalid reference dates, types and oversized UTF-8 source', () => {
  assert.throws(() => classify('', '2027-02-29'), /calendar day/);
  assert.throws(() => classify('', 'tomorrow'), /YYYY-MM-DD/);
  assert.throws(() => classify({}, date), /text/);
  assert.throws(() => classify('é'.repeat(MAX_SOURCE_BYTES / 2 + 1), date), /1 MiB/);
});
test('relationships are explained by shared projects or tags', () => {
  assert.match(relationship(base, classify('Project: river sensor', date)), /Both notes belong/);
  assert.equal(relationship(base, { ...base, suppressed: true }), null);
  assert.equal(relationship({ tags: ['sample', 'river'] }, { tags: ['sample', 'river'] }), 'Both notes discuss sample, river.');
});
test('normalizes refinement without replacing the original commitment evidence', () => {
  assert.deepEqual(refine(base, value).tags, ['calibration']);
  assert.deepEqual(refine(base, value).commitments, base.commitments);
  assert.equal(refine(base, { ...value, category: '' }), null);
});
test('accepts links only if both exact quotes occur in caller-visible sources', async () => {
  assert.deepEqual((await refineWithContext(base, value, item, scoped)).links, value.links);
  for (const change of [{ sourceEvidence: 'invented source quote' }, { targetEvidence: 'invented target quote' }, { target: 'other-workspace' }, { target: 'draft' }]) {
    const altered = { ...value, links: [{ ...value.links[0], ...change }] };
    assert.equal(await refineWithContext(base, altered, item, scoped), null);
  }
  assert.equal(await refineWithContext(base, { ...value, links: [...value.links, ...value.links] }, item, scoped), null);
});
test('commitment count is bounded and no categories means review', () => {
  const result = classify(Array.from({ length: 20 }, (_, i) => 'TODO: Review ' + i).join('\n'), date);
  assert.equal(result.commitments.length, 8);
  assert.equal(result.category, 'Unclassified');
  assert.equal(result.review, true);
});
test('CLI handles file and stdin consistently', () => {
  const path = fileURLToPath(new URL('../examples/sample.txt', import.meta.url));
  const file = spawnSync(process.execPath, [cli, '--date', date, path], { encoding: 'utf8' });
  assert.equal(file.status, 0, file.stderr);
  const input = spawnSync(process.execPath, [cli, '--date', date, '-'], { input: item.source, encoding: 'utf8' });
  assert.equal(input.status, 0, input.stderr);
  assert.deepEqual(JSON.parse(input.stdout), base);
  assert.equal(JSON.parse(file.stdout).review, true);
});
test('CLI errors do not echo source contents', () => {
  for (const [args, input] of [
    [['--date', '2027-02-29'], 'SYNTHETIC-private-marker'],
    [['--date', date], Buffer.from([0xff])],
    [[], 'SYNTHETIC-private-marker'],
  ]) {
    const result = spawnSync(process.execPath, [cli, ...args], { input });
    assert.equal(result.status, 2);
    assert.equal(result.stdout.length, 0);
    assert.doesNotMatch(result.stderr.toString(), /SYNTHETIC-private-marker/);
  }
});

test('project labels are line-local, preserve first usable header and handle long runs of blank lines', () => {
  assert.equal(classify('Project:\nNot a project name', date).project, null);
  assert.equal(classify('Project:  \r\n  Project: River Sensor\r\nProject: Marker', date).project, 'River Sensor');
  assert.equal(classify('\n'.repeat(30000) + 'Project: River Sensor', date).project, 'River Sensor');
});
